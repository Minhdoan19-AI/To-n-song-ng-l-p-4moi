import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { createServer as createViteServer } from 'vite';
import { SEED_LESSONS, SEED_QUESTIONS, SEED_TOPICS } from './server/seedData.ts';
import { gradeQuestion } from './server/grading.ts';
import { synthesizeEnglishQuestionAudio, TtsServiceError } from './server/tts.ts';
import {
  buildGameClientDefinition,
  CITY_GAME_META,
  CITY_OF_NUMBERS_GAME_ID,
  CITY_SHARDS,
  CITY_ZONES,
  findGameQuestionById,
  gradeGameQuestion,
} from './server/gameData.ts';
import {
  applyRoboAngleCompletionRewards,
  buildRoboAngleDefinition,
  findRoboAngleTask,
  gradeRoboAngleTask,
  ROBOANGLE_GAME_ID,
  ROBOANGLE_META,
  sanitizeIncomingRoboAngleProgress,
} from './server/roboangleData.ts';
import {
  applyNumberExpressRewards,
  buildNumberExpressDefinition,
  findNumberExpressTask,
  gradeNumberExpressTask,
  isNumberExpressStageUnlocked,
  NUMBER_EXPRESS_GAME_ID,
  NUMBER_EXPRESS_META,
  sanitizeIncomingNumberExpressProgress,
} from './server/numberExpressData.ts';
import type {
  GameProgressRecord,
  QuestionClient,
  QuestionResultDetail,
  QuestionType,
} from './src/types.ts';

const PORT = 3000;
const DESIGNATED_ADMIN_EMAIL = 'doanhien170102@gmail.com';
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Load Firebase projectId from provisioned config and initialize firebase-admin/auth for verifyIdToken (no IAM needed)
const firebaseConfigRaw = fs.readFileSync(
  path.resolve(process.cwd(), 'firebase-applet-config.json'),
  'utf8'
);
const firebaseConfig = JSON.parse(firebaseConfigRaw) as { projectId: string };
if (!firebaseConfig.projectId || firebaseConfig.projectId === 'remixed-project-id') {
  throw new Error('Firebase project is not provisioned in firebase-applet-config.json');
}

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

interface AuthedRequest extends Request {
  authUid?: string;
  authEmail?: string;
  isAdmin?: boolean;
}

function verifySameOriginOnMutation(req: Request, res: Response, next: NextFunction): void {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    next();
    return;
  }
  const origin = req.headers.origin;
  if (!origin) {
    next();
    return;
  }
  try {
    const originHost = new URL(origin).host;
    const forwardedHost = req.headers['x-forwarded-host'];
    const expectedHost =
      typeof forwardedHost === 'string' && forwardedHost.length > 0
        ? forwardedHost.split(',')[0].trim()
        : req.headers.host;

    if (expectedHost && originHost !== expectedHost) {
      res.status(403).json({ error: 'Invalid request origin' });
      return;
    }
  } catch {
    res.status(403).json({ error: 'Invalid origin header' });
    return;
  }
  next();
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (!match) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(match[1].trim());
    const signInProvider = decoded.firebase?.sign_in_provider || '';
    const email = (decoded.email || '').trim().toLowerCase();

    const isVerifiedGoogleAdmin =
      signInProvider === 'google.com' &&
      decoded.email_verified === true &&
      email === DESIGNATED_ADMIN_EMAIL;

    const isStudentPasswordAccount =
      signInProvider === 'password' &&
      /^[a-z0-9_]{5,20}@students\.mathsworld\.app$/.test(email) &&
      email !== DESIGNATED_ADMIN_EMAIL;

    const isVerifiedGoogleUser = decoded.email_verified === true;

    if (!isVerifiedGoogleAdmin && !isStudentPasswordAccount && !isVerifiedGoogleUser) {
      res.status(403).json({ error: 'Authenticated account required' });
      return;
    }

    req.authUid = decoded.uid;
    req.authEmail = email;
    req.isAdmin = isVerifiedGoogleAdmin;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  void requireAuth(req, res, () => {
    if (!req.isAdmin) {
      res.status(403).json({ error: 'Administrator privileges required' });
      return;
    }
    next();
  });
}

function sanitizeIncomingGameProgress(raw: any): GameProgressRecord {
  const now = new Date().toISOString();
  const solved = Array.isArray(raw?.solvedQuestionIds)
    ? raw.solvedQuestionIds.filter((x: unknown) => typeof x === 'string').slice(0, 30)
    : [];
  const completedZones = Array.isArray(raw?.completedZones)
    ? raw.completedZones
        .map(Number)
        .filter((n: number) => Number.isInteger(n) && n >= 1 && n <= 5)
    : [];
  const earnedCodes = Array.isArray(raw?.earnedCodes)
    ? raw.earnedCodes.filter((x: unknown) => typeof x === 'string').slice(0, 5)
    : [];

  return {
    gameId: CITY_OF_NUMBERS_GAME_ID,
    status: raw?.status === 'completed' ? 'completed' : 'in_progress',
    unlockedZone: Math.max(1, Math.min(5, Math.round(Number(raw?.unlockedZone ?? 1)))),
    completedZones,
    solvedQuestionIds: solved,
    earnedCodes,
    gateUnlocked: Boolean(raw?.gateUnlocked),
    wrongAttempts: Math.max(0, Math.round(Number(raw?.wrongAttempts ?? 0))),
    correctCount: solved.length,
    score: Math.max(0, Math.min(500, Math.round(Number(raw?.score ?? 0)))),
    titleEarned: String(raw?.titleEarned || '').slice(0, 120),
    startedAt: typeof raw?.startedAt === 'string' && raw.startedAt ? raw.startedAt : now,
    updatedAt: now,
    completedAt: typeof raw?.completedAt === 'string' && raw.completedAt ? raw.completedAt : null,
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));
  app.use('/api', verifySameOriginOnMutation);

  app.use('/audio', express.static(path.resolve(process.cwd(), 'public/audio')));
  app.use('/uploads', express.static(UPLOADS_DIR));

  // ==================== CURRICULUM SEED (NO ANSWERS EXPOSED TO STUDENTS) ====================
  app.get('/api/curriculum/seed', requireAuth, (_req: AuthedRequest, res: Response) => {
    const clientQuestions: QuestionClient[] = SEED_QUESTIONS.map((q) => ({
      id: q.id,
      lessonId: q.lessonId,
      orderNum: q.orderNum,
      type: q.type,
      promptEn: q.promptEn,
      promptVi: q.promptVi,
      hintEn: q.hintEn,
      hintVi: q.hintVi,
      options: q.options,
      visualData: q.visualData ?? null,
      rubric: q.rubric ?? null,
      points: q.points,
    }));

    res.json({
      topics: SEED_TOPICS,
      lessons: SEED_LESSONS,
      questions: clientQuestions,
    });
  });

  // ==================== AUTHORITATIVE QUESTION & LESSON GRADING ====================
  app.post('/api/lessons/:lessonId/check-question', requireAuth, (req: AuthedRequest, res: Response) => {
    const { lessonId } = req.params;
    const questionId = String(req.body?.questionId || '');
    const answer = req.body?.answer;

    const q = SEED_QUESTIONS.find((item) => item.id === questionId && item.lessonId === lessonId);
    if (!q) {
      res.status(404).json({ error: 'Question not found' });
      return;
    }

    const outcome = gradeQuestion(q.type as QuestionType, q.options, q.correctAnswer, answer, q.points, {
      questionId: q.id,
      rubric: q.rubric ?? null,
    });

    let hintEn = '';
    let hintVi = '';
    if (!outcome.isCorrect) {
      const customVi = outcome.feedbackVi || outcome.inputErrorVi || '';
      const customEn = outcome.feedbackEn || outcome.inputErrorEn || '';
      hintVi = [customVi, q.hintVi].filter(Boolean).join('\n');
      hintEn = [customEn, q.hintEn].filter(Boolean).join('\n');
    }

    res.json({
      isCorrect: outcome.isCorrect,
      earnedPoints: outcome.earnedPoints,
      hintEn,
      hintVi,
    });
  });

  app.post('/api/lessons/:lessonId/submit', requireAuth, (req: AuthedRequest, res: Response) => {
    const userId = req.authUid!;
    const { lessonId } = req.params;

    const lesson = SEED_LESSONS.find((l) => l.id === lessonId);
    const lessonQuestions = SEED_QUESTIONS.filter((q) => q.lessonId === lessonId).sort(
      (a, b) => a.orderNum - b.orderNum
    );

    if (!lesson) {
      res.status(404).json({ error: 'Lesson not found' });
      return;
    }

    const answers =
      req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
    const startedAt =
      typeof req.body?.startedAt === 'string' && req.body.startedAt.length > 0
        ? req.body.startedAt
        : new Date().toISOString();
    const completedAt = new Date().toISOString();

    let totalScore = 0;
    let correctCount = 0;
    let incorrectCount = 0;
    const reviewTopicsMap = new Map<string, { en: string; vi: string }>();

    const details: QuestionResultDetail[] = lessonQuestions.map((q) => {
      const studentAnswer = answers[q.id] ?? null;
      const outcome = gradeQuestion(
        q.type as QuestionType,
        q.options,
        q.correctAnswer,
        studentAnswer,
        q.points,
        { questionId: q.id, rubric: q.rubric ?? null }
      );

      totalScore += outcome.earnedPoints;
      if (outcome.isCorrect) {
        correctCount += 1;
      } else {
        incorrectCount += 1;
        reviewTopicsMap.set(q.reviewTopicEn, {
          en: q.reviewTopicEn,
          vi: q.reviewTopicVi,
        });
      }

      return {
        questionId: q.id,
        orderNum: q.orderNum,
        type: q.type as QuestionType,
        promptEn: q.promptEn,
        promptVi: q.promptVi,
        studentAnswer,
        correctAnswer: q.correctAnswer,
        isCorrect: outcome.isCorrect,
        earnedPoints: outcome.earnedPoints,
        maxPoints: outcome.maxPoints,
        explanationEn: q.explanationEn,
        explanationVi: q.explanationVi,
        reviewTopicEn: q.reviewTopicEn,
        reviewTopicVi: q.reviewTopicVi,
        rubric: q.rubric ?? null,
      };
    });

    res.status(200).json({
      result: {
        id: `res_${crypto.randomUUID().replace(/-/g, '')}`,
        userId,
        lessonId,
        lessonOrderNum: lesson.orderNum,
        lessonTitleVi: lesson.titleVi,
        lessonTitleEn: lesson.titleEn,
        topicId: lesson.topicId,
        startedAt,
        completedAt,
        score: totalScore,
        correctCount,
        incorrectCount,
        status: 'completed',
        details,
        reviewTopics: Array.from(reviewTopicsMap.values()),
      },
    });
  });

  // ==================== ENGLISH TEXT-TO-SPEECH (GEMINI) ====================
  app.post('/api/tts/speak', requireAuth, async (req: AuthedRequest, res: Response) => {
    let textToSpeak = '';
    try {
      const questionId =
        typeof req.body?.questionId === 'string' ? req.body.questionId.trim() : '';
      const rawBodyText =
        typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const cacheOnly = Boolean(req.body?.cacheOnly);

      if (questionId) {
        const gameQ = findGameQuestionById(questionId);
        if (gameQ) {
          textToSpeak = gameQ.promptEn;
        } else {
          const roboTask = findRoboAngleTask(questionId);
          if (roboTask) {
            textToSpeak = roboTask.promptEn;
          } else {
            const seedQ = SEED_QUESTIONS.find((q) => q.id === questionId);
            if (seedQ) {
              textToSpeak = String(seedQ.promptEn || '').trim();
            } else if (rawBodyText) {
              // Support dynamic/admin-created questions stored in Firestore
              textToSpeak = rawBodyText;
            } else {
              res.status(404).json({
                code: 'TTS_INVALID_INPUT',
                error: 'Không tìm thấy nội dung câu hỏi tiếng Anh.',
                fallbackAvailable: false,
              });
              return;
            }
          }
        }
      } else if (rawBodyText) {
        textToSpeak = rawBodyText;
      }

      if (!textToSpeak) {
        res.status(400).json({
          code: 'TTS_INVALID_INPUT',
          error: 'Thiếu nội dung câu hỏi tiếng Anh để đọc.',
          fallbackAvailable: false,
        });
        return;
      }

      const result = await synthesizeEnglishQuestionAudio(textToSpeak, { cacheOnly });
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('X-TTS-Source', result.source);
      res.setHeader('Cache-Control', 'private, max-age=86400');
      res.send(result.buffer);
    } catch (err: any) {
      if (err instanceof TtsServiceError) {
        res.status(err.statusCode).json({
          code: err.code,
          error: err.message,
          fallbackAvailable: err.statusCode !== 400,
        });
        return;
      }
      res.status(503).json({
        code: 'TTS_UNAVAILABLE',
        error: 'Giọng đọc AI hiện tạm thời không khả dụng.',
        fallbackAvailable: Boolean(textToSpeak),
      });
    }
  });

  // ==================== TOPIC 1 & TOPIC 2 GAME DEFINITIONS & AUTHORITATIVE GRADING ====================
  app.get('/api/games/meta', requireAuth, (_req: AuthedRequest, res: Response) => {
    res.json({
      meta: {
        ...CITY_GAME_META,
        totalZones: CITY_ZONES.length,
      },
      roboangleMeta: ROBOANGLE_META,
      numberExpressMeta: NUMBER_EXPRESS_META,
    });
  });

  // ==================== NUMBER EXPRESS (TOPIC 3 GAME) ROUTES ====================
  app.get('/api/number-express/:gameId', requireAuth, (req: AuthedRequest, res: Response) => {
    if (req.params.gameId !== NUMBER_EXPRESS_GAME_ID) {
      res.status(404).json({ error: 'Game not found' });
      return;
    }
    res.json({
      game: buildNumberExpressDefinition(),
    });
  });

  app.post('/api/number-express/:gameId/verify-task', requireAuth, (req: AuthedRequest, res: Response) => {
    if (req.params.gameId !== NUMBER_EXPRESS_GAME_ID) {
      res.status(404).json({ error: 'Game not found' });
      return;
    }

    const taskId = String(req.body?.taskId || '').trim();
    const answer = req.body?.answer ?? null;
    const task = findNumberExpressTask(taskId);
    if (!task) {
      res.status(404).json({ error: 'Number Express task not found' });
      return;
    }

    const progress = sanitizeIncomingNumberExpressProgress(req.body?.currentProgress);
    if (!isNumberExpressStageUnlocked(task.stage, progress.completedSystemIds)) {
      res.status(403).json({
        error: 'Hệ thống này chưa mở khóa! Hãy hoàn thành hệ thống vận hành trước đó trước nhé.',
      });
      return;
    }

    const outcome = gradeNumberExpressTask(task, answer);
    const now = new Date().toISOString();

    if (!outcome.isCorrect) {
      const nextWrong = progress.completedTaskIds.includes(task.id)
        ? progress.wrongAttempts
        : progress.wrongAttempts + 1;

      res.json({
        isCorrect: false,
        pointsEarned: 0,
        bonusAwarded: 0,
        stageJustCompleted: null,
        nextStageUnlocked: null,
        justCompletedGame: false,
        feedbackVi: outcome.feedbackVi,
        feedbackEn: outcome.feedbackEn,
        explanationVi: '',
        explanationEn: '',
        progress: {
          ...progress,
          wrongAttempts: nextWrong,
          updatedAt: now,
        },
      });
      return;
    }

    const rewarded = applyNumberExpressRewards(progress, task);

    res.json({
      isCorrect: true,
      pointsEarned: rewarded.pointsEarned,
      bonusAwarded: rewarded.bonusAwarded,
      stageJustCompleted: rewarded.stageJustCompleted,
      nextStageUnlocked: rewarded.nextStageUnlocked,
      justCompletedGame: rewarded.justCompletedGame,
      feedbackVi: outcome.feedbackVi,
      feedbackEn: outcome.feedbackEn,
      explanationVi: outcome.explanationVi,
      explanationEn: outcome.explanationEn,
      progress: rewarded.nextProgress,
    });
  });

  app.get('/api/roboangle/:gameId', requireAuth, (req: AuthedRequest, res: Response) => {
    if (req.params.gameId !== ROBOANGLE_GAME_ID) {
      res.status(404).json({ error: 'Game not found' });
      return;
    }
    res.json({
      game: buildRoboAngleDefinition(),
    });
  });

  app.post('/api/roboangle/:gameId/verify-task', requireAuth, (req: AuthedRequest, res: Response) => {
    if (req.params.gameId !== ROBOANGLE_GAME_ID) {
      res.status(404).json({ error: 'Game not found' });
      return;
    }

    const taskId = String(req.body?.taskId || '').trim();
    const answer = req.body?.answer ?? null;
    const task = findRoboAngleTask(taskId);
    if (!task) {
      res.status(404).json({ error: 'ROBOANGLE task not found' });
      return;
    }

    const progress = sanitizeIncomingRoboAngleProgress(req.body?.currentProgress);
    if (task.space === 'arena' && (!progress.completedMission1 || !progress.completedMission2)) {
      res.status(403).json({
        error:
          'Sân khấu Kiểm định chỉ mở sau khi em hoàn thành Phòng Hiệu Chuẩn (Bài 1) và Khu Lắp Ráp Robot (Bài 2)!',
      });
      return;
    }

    const outcome = gradeRoboAngleTask(task, answer);
    const now = new Date().toISOString();

    if (!outcome.isCorrect) {
      const nextWrong = progress.completedTaskIds.includes(task.id)
        ? progress.wrongAttempts
        : progress.wrongAttempts + 1;

      res.json({
        isCorrect: false,
        pointsEarned: 0,
        bonusAwarded: 0,
        missionJustCompleted: null,
        justCompletedGame: false,
        feedbackVi: outcome.feedbackVi,
        feedbackEn: outcome.feedbackEn,
        explanationVi: '',
        explanationEn: '',
        progress: {
          ...progress,
          wrongAttempts: nextWrong,
          updatedAt: now,
        },
      });
      return;
    }

    const rewarded = applyRoboAngleCompletionRewards(progress, task);

    res.json({
      isCorrect: true,
      pointsEarned: rewarded.pointsEarned,
      bonusAwarded: rewarded.bonusAwarded,
      missionJustCompleted: rewarded.missionJustCompleted,
      justCompletedGame: rewarded.justCompletedGame,
      feedbackVi: outcome.feedbackVi,
      feedbackEn: outcome.feedbackEn,
      explanationVi: outcome.explanationVi,
      explanationEn: outcome.explanationEn,
      progress: rewarded.nextProgress,
    });
  });

  app.get('/api/game/:gameId', requireAuth, (req: AuthedRequest, res: Response) => {
    if (req.params.gameId !== CITY_OF_NUMBERS_GAME_ID) {
      res.status(404).json({ error: 'Game not found' });
      return;
    }
    res.json({
      game: buildGameClientDefinition(),
    });
  });

  app.post('/api/game/:gameId/answer', requireAuth, (req: AuthedRequest, res: Response) => {
    if (req.params.gameId !== CITY_OF_NUMBERS_GAME_ID) {
      res.status(404).json({ error: 'Game not found' });
      return;
    }

    const questionId = String(req.body?.questionId || '').trim();
    const answer = req.body?.answer ?? null;
    const question = findGameQuestionById(questionId);
    if (!question) {
      res.status(404).json({ error: 'Game question not found' });
      return;
    }

    const progress = sanitizeIncomingGameProgress(req.body?.currentProgress);
    if (question.zoneNumber > progress.unlockedZone) {
      res.status(403).json({
        error: 'Khu vực này chưa được mở khóa. Hãy hoàn thành khu vực trước đó nhé!',
      });
      return;
    }

    const outcome = gradeGameQuestion(question, answer);
    const now = new Date().toISOString();

    if (!outcome.isCorrect) {
      const nextWrong = progress.solvedQuestionIds.includes(question.id)
        ? progress.wrongAttempts
        : progress.wrongAttempts + 1;

      const hintVi = [outcome.inputErrorVi, question.hintVi].filter(Boolean).join('\n');
      const hintEn = [outcome.inputErrorEn, question.hintEn].filter(Boolean).join('\n');
      res.json({
        isCorrect: false,
        pointsEarned: 0,
        bonusPoints: 0,
        unlockedNextZone: null,
        earnedShard: null,
        allShardsCollected: false,
        hintEn,
        hintVi,
        explanationEn: '',
        explanationVi: '',
        progress: {
          ...progress,
          wrongAttempts: nextWrong,
          updatedAt: now,
        },
      });
      return;
    }

    const solvedSet = new Set(progress.solvedQuestionIds);
    let pointsEarned = 0;
    if (!solvedSet.has(question.id)) {
      solvedSet.add(question.id);
      pointsEarned = question.points;
    }

    const solvedList = Array.from(solvedSet);
    const zoneDef = CITY_ZONES.find((z) => z.zoneNumber === question.zoneNumber)!;
    const zoneSolvedAll = zoneDef.questions.every((q) => solvedSet.has(q.id));

    const completedZonesSet = new Set(progress.completedZones);
    const earnedCodesSet = new Set(progress.earnedCodes);
    let bonusPoints = 0;
    let unlockedNextZone: number | null = null;
    let earnedShard: (typeof CITY_SHARDS)[number] | null = null;
    let allShardsCollected = false;

    if (zoneSolvedAll && !completedZonesSet.has(zoneDef.zoneNumber)) {
      completedZonesSet.add(zoneDef.zoneNumber);
      bonusPoints += 20;
      earnedShard = zoneDef.rewardShard;
      if (!earnedCodesSet.has(zoneDef.rewardShard.id)) {
        earnedCodesSet.add(zoneDef.rewardShard.id);
      }
      if (zoneDef.zoneNumber < 5 && progress.unlockedZone < zoneDef.zoneNumber + 1) {
        unlockedNextZone = zoneDef.zoneNumber + 1;
      }
      if (earnedCodesSet.size === 5 && progress.earnedCodes.length < 5) {
        bonusPoints += 30;
        allShardsCollected = true;
      }
    }

    const nextUnlockedZone = unlockedNextZone
      ? Math.max(progress.unlockedZone, unlockedNextZone)
      : progress.unlockedZone;
    const nextScore = progress.score + pointsEarned + bonusPoints;

    res.json({
      isCorrect: true,
      pointsEarned,
      bonusPoints,
      unlockedNextZone,
      earnedShard,
      allShardsCollected,
      hintEn: '',
      hintVi: '',
      explanationEn: question.explanationEn,
      explanationVi: question.explanationVi,
      progress: {
        ...progress,
        unlockedZone: nextUnlockedZone,
        completedZones: Array.from(completedZonesSet).sort((a, b) => a - b),
        solvedQuestionIds: solvedList,
        earnedCodes: Array.from(earnedCodesSet),
        correctCount: solvedList.length,
        score: nextScore,
        updatedAt: now,
      },
    });
  });

  app.post('/api/game/:gameId/unlock-gate', requireAuth, (req: AuthedRequest, res: Response) => {
    if (req.params.gameId !== CITY_OF_NUMBERS_GAME_ID) {
      res.status(404).json({ error: 'Game not found' });
      return;
    }

    const progress = sanitizeIncomingGameProgress(req.body?.currentProgress);
    if (progress.earnedCodes.length < 5) {
      res.status(400).json({
        error: 'Em cần thu thập đủ 5 mảnh mật khẩu từ 5 khu vực trước khi mở Cánh cổng Toán học!',
      });
      return;
    }

    const placements = req.body?.placements;
    if (!placements || typeof placements !== 'object') {
      res.status(400).json({ error: 'Vui lòng đặt đủ 5 mảnh mật khẩu vào 5 ô trên cánh cổng!' });
      return;
    }

    const allMatched = CITY_SHARDS.every(
      (sh) =>
        String(placements[sh.zoneNumber] || placements[String(sh.zoneNumber)] || '') === sh.id
    );

    if (!allMatched) {
      res.json({
        unlocked: false,
        bonusAwarded: 0,
        messageVi:
          'Vị trí các mảnh mật khẩu chưa khớp với biểu tượng trên cổng. Hãy kiểm tra lại gợi ý từng ô nhé!',
        messageEn:
          'The password shards do not match the gate slots yet. Check each slot hint and try again!',
        progress,
      });
      return;
    }

    if (progress.gateUnlocked) {
      res.json({
        unlocked: true,
        bonusAwarded: 0,
        progress,
      });
      return;
    }

    const now = new Date().toISOString();
    const bonusAwarded = 50;
    const nextScore = progress.score + bonusAwarded;
    const titleEarned = 'Math Explorer – Nhà thám hiểm Toán học';

    res.json({
      unlocked: true,
      bonusAwarded,
      progress: {
        ...progress,
        gateUnlocked: true,
        status: 'completed',
        score: nextScore,
        titleEarned,
        updatedAt: now,
        completedAt: now,
      },
    });
  });

  // ==================== ADMIN ROUTES ====================
  app.get('/api/admin/lessons/:lessonId/questions', requireAdmin, (req: AuthedRequest, res: Response) => {
    const questions = SEED_QUESTIONS.filter((q) => q.lessonId === req.params.lessonId).sort(
      (a, b) => a.orderNum - b.orderNum
    );
    res.json({ questions });
  });

  app.post('/api/admin/banner-upload', requireAdmin, (req: AuthedRequest, res: Response) => {
    const dataUrl = String(req.body?.dataUrl || '');
    const match = /^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl);
    if (!match) {
      res
        .status(400)
        .json({ error: 'Định dạng ảnh không hợp lệ (chỉ hỗ trợ PNG, JPG, WEBP, GIF)' });
      return;
    }

    const extRaw = match[1].toLowerCase();
    const ext = extRaw === 'jpeg' ? 'jpg' : extRaw;
    const buffer = Buffer.from(match[2], 'base64');

    if (buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Kích thước ảnh vượt quá giới hạn 5MB' });
      return;
    }

    const filename = `banner_${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    const publicUrl = `/uploads/${filename}`;
    res.json({ heroImageUrl: publicUrl, updatedAt: new Date().toISOString() });
  });

  // ==================== VITE / STATIC FRONTEND ====================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MATHS WORLD server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
