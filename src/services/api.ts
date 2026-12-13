import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  getRedirectResult,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updatePassword,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  DESIGNATED_ADMIN_EMAIL,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase.ts';
import type {
  GameCatalogTopicItem,
  GamePayloadResponse,
  GameProgressRecord,
  LearningResultRecord,
  LessonSummary,
  NumberExpressBadgeTier,
  NumberExpressGameDefinition,
  NumberExpressProgressRecord,
  NumberExpressRunRecord,
  NumberExpressStageId,
  QuestionClient,
  QuestionFull,
  RoboAngleCustomization,
  RoboAngleGameDefinition,
  RoboAngleProgressRecord,
  RoboAngleRunRecord,
  RoboAngleSpaceId,
  SiteSettings,
  TopicCompletionSummary,
  TopicSummary,
  UserProfile,
} from '../types.ts';

const DEFAULT_HERO_SETTINGS: SiteSettings = {
  heroImageUrl: '/src/assets/images/hero_math_world_1796710837870.jpg',
  heroTitle: 'MATHS WORLD – TOÁN HỌC SONG NGỮ LỚP 4',
  heroSubtitle: 'Learn Math – Practice Math – Improve Your Skills',
  heroDescription:
    'Hệ thống học tập Toán lớp 4 song ngữ Việt – Anh bám sát Chương trình Giáo dục phổ thông 2018.',
  updatedAt: '',
};

interface SeedCurriculumPayload {
  topics: Array<{
    id: string;
    orderNum: number;
    titleVi: string;
    titleEn: string;
    descriptionVi: string;
    descriptionEn: string;
    imageUrl: string;
  }>;
  lessons: Array<{
    id: string;
    topicId: string;
    orderNum: number;
    titleVi: string;
    titleEn: string;
    descriptionVi: string;
    descriptionEn: string;
    imageUrl: string;
  }>;
  questions: QuestionClient[];
}

const CACHE_TTL_MS = 5 * 60 * 1000;

let seedCurriculumCache: SeedCurriculumPayload | null = null;
let seedCurriculumInFlight: Promise<SeedCurriculumPayload> | null = null;

type MergedCurriculumData = {
  topics: SeedCurriculumPayload['topics'];
  lessons: SeedCurriculumPayload['lessons'];
  seedQuestions: QuestionClient[];
};

let mergedCurriculumCache: { data: MergedCurriculumData; expiresAt: number } | null = null;
let mergedCurriculumInFlight: Promise<MergedCurriculumData> | null = null;

const userProfileCache = new Map<string, UserProfile>();
const userProfileInFlight = new Map<string, Promise<UserProfile | null>>();

const learningResultsCache = new Map<string, LearningResultRecord[]>();
const learningResultsInFlight = new Map<string, Promise<LearningResultRecord[]>>();

const questionOverridesCache = new Map<
  string,
  { map: Map<string, Record<string, any>>; expiresAt: number }
>();

const draftExistsSet = new Set<string>();
const draftContentCache = new Map<
  string,
  {
    currentIndex: number;
    answers: Record<string, any>;
    flagged: string[];
    startedAt: string;
    updatedAt: string;
  } | null
>();
const draftLessonIdsCache = new Map<string, Set<string>>();

let siteSettingsCache: SiteSettings | null = null;
let siteSettingsExistsCache: boolean | null = null;

interface GameMetaPayload {
  meta: {
    id: string;
    titleVi: string;
    titleEn: string;
    subtitleVi: string;
    subtitleEn: string;
    backgroundImageUrl: string;
    totalZones: number;
    totalQuestions: number;
    maxScore: number;
  };
  roboangleMeta?: {
    id: string;
    titleVi: string;
    titleEn: string;
    subtitleVi: string;
    subtitleEn: string;
    descriptionVi: string;
    descriptionEn: string;
    backgroundImageUrl: string;
    robiAvatarUrl: string;
    totalZones: number;
    totalQuestions: number;
    maxScore: number;
  };
  numberExpressMeta?: {
    id: string;
    titleVi: string;
    titleEn: string;
    subtitleVi: string;
    subtitleEn: string;
    descriptionVi: string;
    descriptionEn: string;
    backgroundImageUrl: string;
    controlRoomImageUrl: string;
    numiAvatarUrl: string;
    grandStationImageUrl: string;
    totalZones: number;
    totalQuestions: number;
    maxScore: number;
  };
}

let gameMetaCache: GameMetaPayload | null = null;
const gameDefCache = new Map<string, GamePayloadResponse['game']>();
const gameProgressCache = new Map<string, GameProgressRecord>();
let roboAngleDefCache: RoboAngleGameDefinition | null = null;
const roboAngleProgressCache = new Map<string, RoboAngleProgressRecord>();
const roboAngleRunsCache = new Map<string, RoboAngleRunRecord[]>();
let numberExpressDefCache: NumberExpressGameDefinition | null = null;
const numberExpressProgressCache = new Map<string, NumberExpressProgressRecord>();
const numberExpressRunsCache = new Map<string, NumberExpressRunRecord[]>();
const gameWriteQueues = new Map<string, Promise<void>>();
const questionInvalidationListeners = new Set<(questionId: string) => void>();

export function onQuestionUpdated(listener: (questionId: string) => void): () => void {
  questionInvalidationListeners.add(listener);
  return () => {
    questionInvalidationListeners.delete(listener);
  };
}

function enqueueGameWrite(docId: string, op: () => Promise<void>): void {
  const prev = gameWriteQueues.get(docId) || Promise.resolve();
  const next = prev.then(op, op).catch((err) => {
    console.error('Background game progress sync error:', err);
  });
  gameWriteQueues.set(docId, next);
}

function clearAllSessionCaches(): void {
  seedCurriculumCache = null;
  seedCurriculumInFlight = null;
  mergedCurriculumCache = null;
  mergedCurriculumInFlight = null;
  userProfileCache.clear();
  userProfileInFlight.clear();
  learningResultsCache.clear();
  learningResultsInFlight.clear();
  questionOverridesCache.clear();
  draftExistsSet.clear();
  draftContentCache.clear();
  draftLessonIdsCache.clear();
  gameMetaCache = null;
  gameDefCache.clear();
  gameProgressCache.clear();
  roboAngleDefCache = null;
  roboAngleProgressCache.clear();
  roboAngleRunsCache.clear();
  numberExpressDefCache = null;
  numberExpressProgressCache.clear();
  numberExpressRunsCache.clear();
}

function toIsoString(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function getCurrentUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    const err = new Error('Vui lòng đăng nhập để tiếp tục.') as Error & { status?: number };
    err.status = 401;
    throw err;
  }
  return uid;
}

async function getIdTokenOrThrow(): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    const err = new Error('Authentication required') as Error & { status?: number };
    err.status = 401;
    throw err;
  }
  return user.getIdToken();
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const token = await getIdTokenOrThrow();
  const res = await fetch(url, {
    credentials: 'include',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init?.headers || {}),
    },
    ...init,
  });

  const contentType = res.headers.get('content-type') || '';
  let data: any = {};
  if (contentType.includes('application/json')) {
    data = await res.json().catch(() => ({}));
  } else {
    const text = await res.text().catch(() => '');
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      if (res.ok) {
        throw new Error('Unexpected non-JSON response from server');
      }
      data = {};
    }
  }

  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`) as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

function mapUserDoc(uid: string, data: Record<string, any>): UserProfile {
  return {
    id: String(data.id || uid),
    fullName: String(data.fullName || 'Học sinh'),
    username: String(data.username || ''),
    usernameNormalized: data.usernameNormalized ? String(data.usernameNormalized) : undefined,
    className: String(data.className || '4A'),
    role: data.role === 'admin' ? 'admin' : 'student',
    status: data.status === 'locked' ? 'locked' : 'active',
    createdAt: toIsoString(data.createdAt),
    soundEffects: Boolean(data.soundEffects ?? true),
    bgMusic: Boolean(data.bgMusic ?? false),
    volume: Number.isFinite(Number(data.volume)) ? Number(data.volume) : 75,
    topic1Celebrated: Boolean(data.topic1Celebrated ?? false),
  };
}

const STUDENT_AUTH_DOMAIN = 'students.mathsworld.app';
const STUDENT_USERNAME_REGEX = /^[a-zA-Z0-9_]{5,20}$/;
let activeStudentRegistrationPromise: Promise<unknown> | null = null;
let activeAdminSignInPromise: Promise<unknown> | null = null;
let adminRedirectPromise: Promise<{ profile: UserProfile | null; error: string | null }> | null =
  null;

function isInsideIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

function mapAdminGoogleAuthError(err: unknown): Error {
  const code = (err as { code?: string })?.code || '';
  const host = typeof window !== 'undefined' ? window.location.hostname : '';

  switch (code) {
    case 'auth/unauthorized-domain':
      return new Error(
        `Tên miền hiện tại (${host || 'unknown'}) chưa được cấp phép đăng nhập Google trên Firebase. Quản trị viên hãy vào Firebase Console → Authentication → Settings → Authorized domains và thêm "${host}".`
      );
    case 'auth/popup-blocked':
      return new Error(
        'Trình duyệt đã chặn cửa sổ đăng nhập Google. Vui lòng bật Cho phép cửa sổ bật lên (Pop-ups) cho trang web này hoặc mở trang trong một tab trình duyệt độc lập rồi thử lại.'
      );
    case 'auth/popup-closed-by-user':
      return new Error('Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.');
    case 'auth/cancelled-popup-request':
      return new Error('Yêu cầu đăng nhập trước đó đã bị hủy do mở cửa sổ mới. Vui lòng thử lại.');
    case 'auth/operation-not-allowed':
      return new Error(
        'Phương thức đăng nhập Google chưa được bật trong Firebase Authentication (Sign-in method).'
      );
    case 'auth/network-request-failed':
      return new Error(
        'Lỗi kết nối mạng khi xác thực Google. Vui lòng kiểm tra kết nối Internet và thử lại.'
      );
    case 'auth/user-disabled':
      return new Error('Tài khoản Google này đã bị vô hiệu hóa trên Firebase.');
    case 'auth/web-storage-unsupported':
      return new Error(
        'Trình duyệt đang chặn lưu trữ phiên đăng nhập (cookie/storage bên thứ ba). Hãy tắt chế độ ẩn danh hoặc cho phép cookie rồi thử lại.'
      );
    case 'auth/account-exists-with-different-credential':
      return new Error('Email này đã tồn tại với phương thức đăng nhập khác trên Firebase.');
    default:
      return err instanceof Error ? err : new Error('Đăng nhập Google thất bại.');
  }
}

async function ensureAdminGoogleProfile(fbUser: User): Promise<UserProfile> {
  const email = (fbUser.email || '').trim().toLowerCase();

  if (email !== DESIGNATED_ADMIN_EMAIL) {
    await signOut(auth).catch(() => {});
    throw new Error(
      `Chỉ tài khoản Google ${DESIGNATED_ADMIN_EMAIL} được phép đăng nhập Quản trị viên. Học sinh vui lòng đăng nhập bằng Tên đăng nhập và Mật khẩu.`
    );
  }

  let profile = await getUserProfileDoc(fbUser.uid, true);

  if (!profile) {
    const displayName = (fbUser.displayName || 'Quản trị viên').trim().slice(0, 80);
    const username = email.slice(0, 120);
    const payload = {
      id: fbUser.uid,
      fullName: displayName.length >= 2 ? displayName : 'Quản trị viên',
      username,
      email,
      className: 'Admin',
      role: 'admin',
      status: 'active',
      soundEffects: true,
      bgMusic: false,
      volume: 75,
      topic1Celebrated: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'users', fbUser.uid), payload);
      profile = (await getUserProfileDoc(fbUser.uid, true))!;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${fbUser.uid}`);
    }
  }

  if (profile.status !== 'active') {
    await signOut(auth).catch(() => {});
    throw new Error(
      'Tài khoản này đang bị tạm khóa. Vui lòng liên hệ giáo viên/quản trị viên.'
    );
  }

  return profile;
}

export function validateStudentUsername(raw: string): {
  display: string;
  normalized: string;
} {
  const display = raw.trim();
  if (!STUDENT_USERNAME_REGEX.test(display)) {
    throw new Error(
      'Tên đăng nhập phải dài 5–20 ký tự, chỉ gồm chữ không dấu (a–z, A–Z), số (0–9) hoặc dấu gạch dưới (_), không khoảng trắng.'
    );
  }
  return {
    display,
    normalized: display.toLowerCase(),
  };
}

function toStudentInternalEmail(usernameNormalized: string): string {
  return `${usernameNormalized}@${STUDENT_AUTH_DOMAIN}`;
}

function mapGameProgressDoc(data: Record<string, any>): GameProgressRecord {
  return {
    gameId: String(data.gameId || 'city-of-numbers-topic-1'),
    status: data.status === 'completed' ? 'completed' : 'in_progress',
    unlockedZone: Number(data.unlockedZone ?? 1),
    completedZones: Array.isArray(data.completedZones) ? data.completedZones.map(Number) : [],
    solvedQuestionIds: Array.isArray(data.solvedQuestionIds)
      ? data.solvedQuestionIds.map(String)
      : [],
    earnedCodes: Array.isArray(data.earnedCodes) ? data.earnedCodes.map(String) : [],
    gateUnlocked: Boolean(data.gateUnlocked),
    wrongAttempts: Number(data.wrongAttempts ?? 0),
    correctCount: Number(data.correctCount ?? 0),
    score: Number(data.score ?? 0),
    titleEarned: String(data.titleEarned || ''),
    startedAt: String(data.startedAt || new Date().toISOString()),
    updatedAt: toIsoString(data.updatedAt),
    completedAt: data.completedAt ? String(data.completedAt) : null,
  };
}

const DEFAULT_ROBOANGLE_CUSTOMIZATION: RoboAngleCustomization = {
  bodyColor: 'color_sky',
  eyeStyle: 'eyes_happy',
  antennaStyle: 'antenna_orb',
  hatStyle: 'hat_none',
  badgeStyle: 'badge_gear',
};

function mapRoboAngleProgressDoc(data: Record<string, any>): RoboAngleProgressRecord {
  const spaceRaw = String(data.currentSpace || 'calibration') as RoboAngleSpaceId;
  const currentSpace: RoboAngleSpaceId =
    spaceRaw === 'assembly' || spaceRaw === 'arena' ? spaceRaw : 'calibration';
  const cust = data.customization && typeof data.customization === 'object' ? data.customization : {};

  return {
    gameId: 'roboangle-topic-2',
    status: data.status === 'completed' ? 'completed' : 'in_progress',
    currentSpace,
    completedMission1: Boolean(data.completedMission1),
    completedMission2: Boolean(data.completedMission2),
    completedFinal: Boolean(data.completedFinal),
    completedTaskIds: Array.isArray(data.completedTaskIds) ? data.completedTaskIds.map(String) : [],
    unlockedParts: Array.isArray(data.unlockedParts) ? data.unlockedParts.map(String) : [],
    unlockedAccessories: Array.isArray(data.unlockedAccessories)
      ? data.unlockedAccessories.map(String)
      : [],
    customization: {
      bodyColor: String(cust.bodyColor || DEFAULT_ROBOANGLE_CUSTOMIZATION.bodyColor).slice(0, 32),
      eyeStyle: String(cust.eyeStyle || DEFAULT_ROBOANGLE_CUSTOMIZATION.eyeStyle).slice(0, 32),
      antennaStyle: String(
        cust.antennaStyle || DEFAULT_ROBOANGLE_CUSTOMIZATION.antennaStyle
      ).slice(0, 32),
      hatStyle: String(cust.hatStyle || DEFAULT_ROBOANGLE_CUSTOMIZATION.hatStyle).slice(0, 32),
      badgeStyle: String(cust.badgeStyle || DEFAULT_ROBOANGLE_CUSTOMIZATION.badgeStyle).slice(
        0,
        32
      ),
    },
    score: Number(data.score ?? 0),
    bestScore: Number(data.bestScore ?? 0),
    attemptsCount: Math.max(1, Number(data.attemptsCount ?? 1)),
    wrongAttempts: Number(data.wrongAttempts ?? 0),
    titleEarned: String(data.titleEarned || ''),
    startedAt: String(data.startedAt || new Date().toISOString()),
    updatedAt: toIsoString(data.updatedAt),
    completedAt: data.completedAt ? String(data.completedAt) : null,
  };
}

const VALID_NUMBER_EXPRESS_STAGES: NumberExpressStageId[] = [
  'sys-1',
  'sys-2',
  'sys-3',
  'sys-4',
  'sys-5',
  'sys-6',
  'grand-challenge',
];

function mapNumberExpressProgressDoc(data: Record<string, any>): NumberExpressProgressRecord {
  const stageRaw = String(data.currentStage || 'sys-1') as NumberExpressStageId;
  const currentStage: NumberExpressStageId = VALID_NUMBER_EXPRESS_STAGES.includes(stageRaw)
    ? stageRaw
    : 'sys-1';
  const badgeRaw = String(data.badgeTier || 'none') as NumberExpressBadgeTier;
  const badgeTier: NumberExpressBadgeTier =
    badgeRaw === 'gold' || badgeRaw === 'silver' || badgeRaw === 'bronze' ? badgeRaw : 'none';

  return {
    gameId: 'number-express-topic-3',
    status: data.status === 'completed' ? 'completed' : 'in_progress',
    currentStage,
    completedSystemIds: Array.isArray(data.completedSystemIds)
      ? data.completedSystemIds
          .map(String)
          .filter((id): id is NumberExpressStageId =>
            VALID_NUMBER_EXPRESS_STAGES.includes(id as NumberExpressStageId)
          )
      : [],
    completedTaskIds: Array.isArray(data.completedTaskIds) ? data.completedTaskIds.map(String) : [],
    completedFinal: Boolean(data.completedFinal),
    score: Number(data.score ?? 0),
    bestScore: Number(data.bestScore ?? 0),
    correctCount: Number(data.correctCount ?? 0),
    wrongAttempts: Number(data.wrongAttempts ?? 0),
    attemptsCount: Math.max(1, Number(data.attemptsCount ?? 1)),
    elapsedSeconds: Math.max(0, Number(data.elapsedSeconds ?? 0)),
    badgeTier,
    titleEarned: String(data.titleEarned || ''),
    startedAt: String(data.startedAt || new Date().toISOString()),
    updatedAt: toIsoString(data.updatedAt),
    completedAt: data.completedAt ? String(data.completedAt) : null,
  };
}

async function fetchSeedCurriculum(): Promise<SeedCurriculumPayload> {
  if (seedCurriculumCache) return seedCurriculumCache;
  if (seedCurriculumInFlight) return seedCurriculumInFlight;
  seedCurriculumInFlight = request<SeedCurriculumPayload>('/api/curriculum/seed')
    .then((data) => {
      seedCurriculumCache = data;
      return data;
    })
    .finally(() => {
      seedCurriculumInFlight = null;
    });
  return seedCurriculumInFlight;
}

async function fetchMergedTopicsAndLessons(forceRefresh = false): Promise<MergedCurriculumData> {
  if (
    !forceRefresh &&
    mergedCurriculumCache &&
    Date.now() < mergedCurriculumCache.expiresAt
  ) {
    return mergedCurriculumCache.data;
  }
  if (!forceRefresh && mergedCurriculumInFlight) {
    return mergedCurriculumInFlight;
  }

  const task = (async (): Promise<MergedCurriculumData> => {
    const seed = await fetchSeedCurriculum();

    const topicsMap = new Map<string, (typeof seed.topics)[number]>();
    for (const t of seed.topics) {
      topicsMap.set(t.id, { ...t });
    }

    const lessonsMap = new Map<string, (typeof seed.lessons)[number]>();
    for (const l of seed.lessons) {
      lessonsMap.set(l.id, { ...l });
    }

    try {
      const [tSnap, lSnap] = await Promise.all([
        getDocs(
          query(collection(db, 'curriculumTopics'), where('published', '==', true), limit(100))
        ),
        getDocs(
          query(collection(db, 'curriculumLessons'), where('published', '==', true), limit(200))
        ),
      ]);

      tSnap.forEach((d) => {
        const data = d.data();
        topicsMap.set(d.id, {
          id: d.id,
          orderNum: Number(data.orderNum ?? 99),
          titleVi: String(data.titleVi || ''),
          titleEn: String(data.titleEn || ''),
          descriptionVi: String(data.descriptionVi || ''),
          descriptionEn: String(data.descriptionEn || ''),
          imageUrl: String(
            data.imageUrl || '/src/assets/images/topic_review_extension_1796710840903.jpg'
          ),
        });
      });

      lSnap.forEach((d) => {
        const data = d.data();
        lessonsMap.set(d.id, {
          id: d.id,
          topicId: String(data.topicId || 'topic-1'),
          orderNum: Number(data.orderNum ?? 99),
          titleVi: String(data.titleVi || ''),
          titleEn: String(data.titleEn || ''),
          descriptionVi: String(data.descriptionVi || ''),
          descriptionEn: String(data.descriptionEn || ''),
          imageUrl: String(
            data.imageUrl || '/src/assets/images/lesson_numbers_place_value_1796710839167.jpg'
          ),
        });
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'curriculumTopics/curriculumLessons');
    }

    const topics = Array.from(topicsMap.values()).sort((a, b) => a.orderNum - b.orderNum);
    const lessons = Array.from(lessonsMap.values()).sort((a, b) => a.orderNum - b.orderNum);
    const result: MergedCurriculumData = { topics, lessons, seedQuestions: seed.questions };
    mergedCurriculumCache = { data: result, expiresAt: Date.now() + CACHE_TTL_MS };
    return result;
  })();

  mergedCurriculumInFlight = task;
  try {
    return await task;
  } finally {
    if (mergedCurriculumInFlight === task) {
      mergedCurriculumInFlight = null;
    }
  }
}

async function fetchQuestionOverrides(
  lessonId: string,
  forceRefresh = false
): Promise<Map<string, Record<string, any>>> {
  const cached = questionOverridesCache.get(lessonId);
  if (!forceRefresh && cached && Date.now() < cached.expiresAt) {
    return cached.map;
  }
  const ovMap = new Map<string, Record<string, any>>();
  try {
    const qSnap = await getDocs(
      query(
        collection(db, 'curriculumQuestions'),
        where('lessonId', '==', lessonId),
        where('published', '==', true),
        limit(30)
      )
    );
    qSnap.forEach((d) => ovMap.set(d.id, d.data()));
    questionOverridesCache.set(lessonId, { map: ovMap, expiresAt: Date.now() + CACHE_TTL_MS });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'curriculumQuestions');
  }
  return ovMap;
}

async function fetchUserLearningResults(
  uid: string,
  forceRefresh = false
): Promise<LearningResultRecord[]> {
  if (!forceRefresh && learningResultsCache.has(uid)) {
    return learningResultsCache.get(uid)!;
  }
  if (!forceRefresh && learningResultsInFlight.has(uid)) {
    return learningResultsInFlight.get(uid)!;
  }

  const path = 'learningResults';
  const task = (async () => {
    try {
      const snap = await getDocs(
        query(collection(db, path), where('userId', '==', uid), limit(200))
      );
      const list: LearningResultRecord[] = [];
      snap.forEach((d) => {
        const data = d.data();
        list.push({
          id: String(data.id || d.id),
          userId: String(data.userId || uid),
          lessonId: String(data.lessonId || ''),
          lessonOrderNum: Number(data.lessonOrderNum ?? 1),
          lessonTitleVi: String(data.lessonTitleVi || ''),
          lessonTitleEn: String(data.lessonTitleEn || ''),
          topicId: String(data.topicId || 'topic-1'),
          startedAt: String(data.startedAt || ''),
          completedAt: String(data.completedAt || ''),
          score: Number(data.score ?? 0),
          correctCount: Number(data.correctCount ?? 0),
          incorrectCount: Number(data.incorrectCount ?? 0),
          status: String(data.status || 'completed'),
          details: Array.isArray(data.details) ? data.details : undefined,
          reviewTopics: Array.isArray(data.reviewTopics) ? data.reviewTopics : undefined,
        });
      });
      list.sort((a, b) => b.completedAt.localeCompare(a.completedAt));
      learningResultsCache.set(uid, list);
      return list;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  })();

  learningResultsInFlight.set(uid, task);
  try {
    return await task;
  } finally {
    if (learningResultsInFlight.get(uid) === task) {
      learningResultsInFlight.delete(uid);
    }
  }
}

function buildTopic1Summary(
  topics: Array<{ id: string; titleVi: string; titleEn: string }>,
  lessons: Array<{ id: string; topicId: string; orderNum: number; titleVi: string; titleEn: string }>,
  results: LearningResultRecord[]
): TopicCompletionSummary {
  const topic1 = topics.find((t) => t.id === 'topic-1');
  const topic1Lessons = lessons
    .filter((l) => l.topicId === 'topic-1')
    .sort((a, b) => a.orderNum - b.orderNum);

  let completedLessons = 0;
  let totalAttempts = 0;
  let totalCorrectAnswers = 0;

  const lessonSummaries = topic1Lessons.map((l) => {
    const lResults = results.filter((r) => r.lessonId === l.id && r.status === 'completed');
    const attempts = lResults.length;
    const bestScore = attempts > 0 ? Math.max(...lResults.map((r) => r.score)) : 0;
    const latestScore = attempts > 0 ? lResults[0].score : 0;
    if (attempts > 0) completedLessons += 1;
    totalAttempts += attempts;
    totalCorrectAnswers += lResults.reduce((acc, r) => acc + r.correctCount, 0);

    return {
      lessonId: l.id,
      orderNum: l.orderNum,
      titleVi: l.titleVi,
      titleEn: l.titleEn,
      bestScore,
      latestScore,
      attempts,
    };
  });

  const completionPercent =
    topic1Lessons.length > 0 ? Math.round((completedLessons / topic1Lessons.length) * 100) : 0;

  return {
    topicId: 'topic-1',
    titleVi: topic1?.titleVi ?? 'CHỦ ĐỀ 1: ÔN TẬP VÀ BỔ SUNG',
    titleEn: topic1?.titleEn ?? 'TOPIC 1: REVIEW AND EXTENSION',
    lessons: lessonSummaries,
    totalAttempts,
    totalCorrectAnswers,
    completionPercent,
  };
}

async function getUserProfileDoc(uid: string, forceRefresh = false): Promise<UserProfile | null> {
  if (!forceRefresh && userProfileCache.has(uid)) {
    return userProfileCache.get(uid)!;
  }
  if (!forceRefresh && userProfileInFlight.has(uid)) {
    return userProfileInFlight.get(uid)!;
  }

  const path = `users/${uid}`;
  const task = (async () => {
    try {
      const snap = await getDoc(doc(db, 'users', uid));
      if (!snap.exists()) return null;
      const mapped = mapUserDoc(uid, snap.data());
      userProfileCache.set(uid, mapped);
      return mapped;
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  })();

  userProfileInFlight.set(uid, task);
  try {
    return await task;
  } finally {
    if (userProfileInFlight.get(uid) === task) {
      userProfileInFlight.delete(uid);
    }
  }
}

export const api = {
  // ==================== AUTHENTICATION (STUDENT USERNAME+PASSWORD & ADMIN GOOGLE) ====================
  waitForPendingRegistration: async (): Promise<void> => {
    if (activeStudentRegistrationPromise) {
      await activeStudentRegistrationPromise.catch(() => {});
    }
  },

  waitForPendingAuthSync: async (): Promise<void> => {
    await Promise.all([
      activeStudentRegistrationPromise
        ? activeStudentRegistrationPromise.catch(() => {})
        : Promise.resolve(),
      activeAdminSignInPromise ? activeAdminSignInPromise.catch(() => {}) : Promise.resolve(),
      adminRedirectPromise ? adminRedirectPromise.catch(() => {}) : Promise.resolve(),
    ]);
  },

  registerStudentWithUsername: async (payload: {
    fullName: string;
    className: string;
    username: string;
    password: string;
    confirmPassword: string;
  }): Promise<UserProfile> => {
    const fullName = payload.fullName.trim();
    const className = payload.className.trim();
    if (fullName.length < 2 || fullName.length > 80) {
      throw new Error('Họ và tên học sinh phải từ 2 đến 80 ký tự.');
    }
    if (className.length < 1 || className.length > 24) {
      throw new Error('Vui lòng nhập tên lớp học (ví dụ: 4A).');
    }

    const { display: usernameDisplay, normalized: usernameNormalized } = validateStudentUsername(
      payload.username
    );

    if (payload.password.length < 8 || payload.password.length > 128) {
      throw new Error('Mật khẩu phải có ít nhất 8 ký tự.');
    }
    if (payload.password !== payload.confirmPassword) {
      throw new Error('Mật khẩu xác nhận không khớp. Vui lòng nhập lại cho giống nhau nhé!');
    }

    const run = (async (): Promise<UserProfile> => {
      const internalEmail = toStudentInternalEmail(usernameNormalized);
      let createdFbUser: User | null = null;
      try {
        const cred = await createUserWithEmailAndPassword(auth, internalEmail, payload.password);
        createdFbUser = cred.user;
        const uid = cred.user.uid;

        const batch = writeBatch(db);
        batch.set(doc(db, 'usernames', usernameNormalized), {
          uid,
          usernameNormalized,
          usernameDisplay,
          createdAt: serverTimestamp(),
        });
        batch.set(doc(db, 'users', uid), {
          id: uid,
          fullName,
          username: usernameDisplay,
          usernameNormalized,
          email: '',
          className,
          role: 'student',
          status: 'active',
          soundEffects: true,
          bgMusic: false,
          volume: 75,
          topic1Celebrated: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();

        const created = await getUserProfileDoc(uid, true);
        if (!created) {
          throw new Error('Không thể khởi tạo hồ sơ học sinh.');
        }
        return created;
      } catch (err: any) {
        if (createdFbUser) {
          try {
            await deleteUser(createdFbUser);
          } catch {
            await signOut(auth).catch(() => {});
          }
        }
        const code = err?.code || '';
        if (code === 'auth/email-already-in-use') {
          throw new Error('Tên đăng nhập này đã có bạn khác sử dụng. Hãy chọn tên khác nhé!');
        }
        if (code === 'auth/weak-password') {
          throw new Error('Mật khẩu phải có ít nhất 8 ký tự.');
        }
        if (code === 'auth/operation-not-allowed') {
          throw new Error(
            'Firebase Console chưa bật phương thức đăng nhập Email/Password. Vui lòng liên hệ quản trị viên.'
          );
        }
        if (code === 'auth/too-many-requests') {
          throw new Error('Bạn thao tác quá nhanh. Vui lòng đợi một lát rồi thử lại nhé!');
        }
        throw err;
      }
    })();

    activeStudentRegistrationPromise = run;
    try {
      return await run;
    } finally {
      if (activeStudentRegistrationPromise === run) {
        activeStudentRegistrationPromise = null;
      }
    }
  },

  loginStudentWithUsername: async (payload: {
    username: string;
    password: string;
  }): Promise<UserProfile> => {
    const rawUsername = payload.username.trim();
    if (!rawUsername || !payload.password) {
      throw new Error('Vui lòng nhập đầy đủ Tên đăng nhập và Mật khẩu.');
    }
    if (!STUDENT_USERNAME_REGEX.test(rawUsername)) {
      throw new Error('Tên đăng nhập hoặc mật khẩu không đúng. Vui lòng kiểm tra lại nhé!');
    }

    const usernameNormalized = rawUsername.toLowerCase();
    const internalEmail = toStudentInternalEmail(usernameNormalized);

    try {
      const cred = await signInWithEmailAndPassword(auth, internalEmail, payload.password);
      const profile = await getUserProfileDoc(cred.user.uid, true);
      if (!profile) {
        await signOut(auth);
        throw new Error('Không tìm thấy hồ sơ học sinh. Vui lòng liên hệ giáo viên.');
      }
      if (profile.status !== 'active') {
        await signOut(auth);
        throw new Error(
          'Tài khoản này đang bị tạm khóa. Vui lòng liên hệ giáo viên hoặc quản trị viên.'
        );
      }
      return profile;
    } catch (err: any) {
      const code = err?.code || '';
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/user-not-found' ||
        code === 'auth/wrong-password' ||
        code === 'auth/invalid-email'
      ) {
        throw new Error('Tên đăng nhập hoặc mật khẩu không đúng. Vui lòng kiểm tra lại nhé!');
      }
      if (code === 'auth/user-disabled') {
        throw new Error(
          'Tài khoản này đang bị tạm khóa. Vui lòng liên hệ giáo viên hoặc quản trị viên.'
        );
      }
      if (code === 'auth/too-many-requests') {
        throw new Error(
          'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng đợi vài phút rồi thử lại nhé!'
        );
      }
      if (code === 'auth/operation-not-allowed') {
        throw new Error(
          'Firebase Console chưa bật phương thức đăng nhập Email/Password. Vui lòng liên hệ quản trị viên.'
        );
      }
      throw err;
    }
  },

  changeStudentPassword: async (payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<{ ok: true }> => {
    const fbUser = auth.currentUser;
    if (!fbUser || !fbUser.email || !fbUser.email.endsWith(`@${STUDENT_AUTH_DOMAIN}`)) {
      throw new Error('Chỉ tài khoản học sinh mới hỗ trợ đổi mật khẩu trực tiếp tại đây.');
    }
    if (!payload.currentPassword) {
      throw new Error('Vui lòng nhập mật khẩu hiện tại.');
    }
    if (payload.newPassword.length < 8 || payload.newPassword.length > 128) {
      throw new Error('Mật khẩu mới phải có ít nhất 8 ký tự.');
    }
    if (payload.newPassword !== payload.confirmPassword) {
      throw new Error('Mật khẩu xác nhận không khớp.');
    }
    try {
      const cred = EmailAuthProvider.credential(fbUser.email, payload.currentPassword);
      await reauthenticateWithCredential(fbUser, cred);
      await updatePassword(fbUser, payload.newPassword);
      return { ok: true };
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        throw new Error('Mật khẩu hiện tại không đúng.');
      }
      if (code === 'auth/weak-password') {
        throw new Error('Mật khẩu mới phải có ít nhất 8 ký tự.');
      }
      throw err;
    }
  },

  signInAdminWithGoogle: async (): Promise<UserProfile> => {
    const run = (async (): Promise<UserProfile> => {
      try {
        const cred = await signInWithPopup(auth, googleProvider);
        return await ensureAdminGoogleProfile(cred.user);
      } catch (err: any) {
        const code = err?.code || '';
        if (
          (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') &&
          !isInsideIframe()
        ) {
          try {
            await signInWithRedirect(auth, googleProvider);
            return await new Promise<UserProfile>((_resolve, reject) => {
              window.setTimeout(() => {
                reject(mapAdminGoogleAuthError(err));
              }, 4000);
            });
          } catch (redirectErr) {
            throw mapAdminGoogleAuthError(redirectErr);
          }
        }
        throw mapAdminGoogleAuthError(err);
      }
    })();

    activeAdminSignInPromise = run;
    try {
      return await run;
    } finally {
      if (activeAdminSignInPromise === run) {
        activeAdminSignInPromise = null;
      }
    }
  },

  completeAdminGoogleRedirect: async (): Promise<{
    profile: UserProfile | null;
    error: string | null;
  }> => {
    if (adminRedirectPromise) {
      return adminRedirectPromise;
    }

    const task = (async (): Promise<{ profile: UserProfile | null; error: string | null }> => {
      try {
        const result = await getRedirectResult(auth);
        if (!result || !result.user) {
          return { profile: null, error: null };
        }
        const profile = await ensureAdminGoogleProfile(result.user);
        return { profile, error: null };
      } catch (err) {
        return {
          profile: null,
          error: mapAdminGoogleAuthError(err).message,
        };
      }
    })();

    adminRedirectPromise = task;
    return task;
  },

  getUserProfile: async (uid: string): Promise<UserProfile | null> => {
    const profile = await getUserProfileDoc(uid);
    if (profile && profile.status !== 'active') {
      await signOut(auth);
      throw new Error(
        'Tài khoản này đang bị tạm khóa. Vui lòng liên hệ giáo viên/quản trị viên. / Account is locked.'
      );
    }
    return profile;
  },

  logout: async () => {
    await signOut(auth);
    clearAllSessionCaches();
    return { ok: true };
  },

  // ==================== ACCOUNT PROFILE & AUDIO PREFERENCES ====================
  updateProfile: async (payload: { fullName: string; className: string }) => {
    const uid = getCurrentUid();
    const fullName = payload.fullName.trim();
    const className = payload.className.trim();

    if (fullName.length < 2 || fullName.length > 80) {
      throw new Error('Họ tên phải từ 2 đến 80 ký tự');
    }
    if (className.length < 1 || className.length > 24) {
      throw new Error('Tên lớp không hợp lệ');
    }

    const path = `users/${uid}`;
    try {
      const current = await getUserProfileDoc(uid);
      await updateDoc(doc(db, 'users', uid), {
        fullName,
        className,
        updatedAt: serverTimestamp(),
      });
      const updated: UserProfile = current
        ? { ...current, fullName, className }
        : (await getUserProfileDoc(uid, true))!;
      userProfileCache.set(uid, updated);
      return { user: updated };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  updateAudioPreferences: async (payload: {
    soundEffects?: boolean;
    bgMusic?: boolean;
    volume?: number;
  }) => {
    const uid = getCurrentUid();
    const current = await getUserProfileDoc(uid);
    if (!current) throw new Error('User profile missing');

    const soundEffects =
      payload.soundEffects !== undefined ? Boolean(payload.soundEffects) : current.soundEffects;
    const bgMusic = payload.bgMusic !== undefined ? Boolean(payload.bgMusic) : current.bgMusic;
    const rawVol = payload.volume !== undefined ? Number(payload.volume) : current.volume;
    const volume = Number.isFinite(rawVol) ? Math.max(0, Math.min(100, Math.round(rawVol))) : 75;

    const path = `users/${uid}`;
    try {
      const updated: UserProfile = { ...current, soundEffects, bgMusic, volume };
      userProfileCache.set(uid, updated);
      await updateDoc(doc(db, 'users', uid), {
        soundEffects,
        bgMusic,
        volume,
        updatedAt: serverTimestamp(),
      });
      return { user: updated };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  // ==================== SITE SETTINGS (HERO BANNER) ====================
  getSiteSettings: async (): Promise<SiteSettings> => {
    if (siteSettingsCache) return siteSettingsCache;
    try {
      const snap = await getDoc(doc(db, 'siteSettings', 'main'));
      if (!snap.exists()) {
        siteSettingsExistsCache = false;
        siteSettingsCache = { ...DEFAULT_HERO_SETTINGS, updatedAt: new Date().toISOString() };
        return siteSettingsCache;
      }
      siteSettingsExistsCache = true;
      const data = snap.data();
      siteSettingsCache = {
        heroImageUrl:
          typeof data.heroImageUrl === 'string'
            ? data.heroImageUrl
            : DEFAULT_HERO_SETTINGS.heroImageUrl,
        heroTitle: String(data.heroTitle || DEFAULT_HERO_SETTINGS.heroTitle),
        heroSubtitle: String(data.heroSubtitle || DEFAULT_HERO_SETTINGS.heroSubtitle),
        heroDescription: String(data.heroDescription || DEFAULT_HERO_SETTINGS.heroDescription),
        updatedAt: toIsoString(data.updatedAt),
      };
      return siteSettingsCache;
    } catch {
      return { ...DEFAULT_HERO_SETTINGS, updatedAt: new Date().toISOString() };
    }
  },

  updateSiteSettings: async (payload: Partial<SiteSettings>): Promise<SiteSettings> => {
    const ref = doc(db, 'siteSettings', 'main');
    try {
      let exists = siteSettingsExistsCache;
      let current: Record<string, any> = siteSettingsCache || DEFAULT_HERO_SETTINGS;
      if (exists === null) {
        const existing = await getDoc(ref);
        exists = existing.exists();
        if (existing.exists()) current = existing.data();
      }
      const nextFields = {
        heroImageUrl:
          typeof payload.heroImageUrl === 'string'
            ? payload.heroImageUrl.trim().slice(0, 500)
            : String(current.heroImageUrl ?? DEFAULT_HERO_SETTINGS.heroImageUrl),
        heroTitle:
          typeof payload.heroTitle === 'string' && payload.heroTitle.trim().length > 0
            ? payload.heroTitle.trim().slice(0, 160)
            : String(current.heroTitle || DEFAULT_HERO_SETTINGS.heroTitle),
        heroSubtitle:
          typeof payload.heroSubtitle === 'string'
            ? payload.heroSubtitle.trim().slice(0, 200)
            : String(current.heroSubtitle ?? DEFAULT_HERO_SETTINGS.heroSubtitle),
        heroDescription:
          typeof payload.heroDescription === 'string'
            ? payload.heroDescription.trim().slice(0, 500)
            : String(current.heroDescription ?? DEFAULT_HERO_SETTINGS.heroDescription),
      };

      if (exists) {
        await updateDoc(ref, {
          ...nextFields,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...nextFields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        siteSettingsExistsCache = true;
      }

      const saved: SiteSettings = {
        ...nextFields,
        updatedAt: new Date().toISOString(),
      };
      siteSettingsCache = saved;
      return saved;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteSettings/main');
    }
  },

  uploadBanner: async (dataUrl: string) => {
    const uploaded = await request<{ heroImageUrl: string; updatedAt: string }>(
      '/api/admin/banner-upload',
      {
        method: 'POST',
        body: JSON.stringify({ dataUrl }),
      }
    );
    await api.updateSiteSettings({ heroImageUrl: uploaded.heroImageUrl });
    return uploaded;
  },

  deleteBannerImage: async () => {
    const updated = await api.updateSiteSettings({ heroImageUrl: '' });
    return { heroImageUrl: updated.heroImageUrl, updatedAt: updated.updatedAt };
  },

  // ==================== TOPICS, LESSONS & QUIZ ====================
  getTopics: async (): Promise<{ topics: TopicSummary[] }> => {
    const uid = getCurrentUid();
    const [profile, { topics, lessons }, results] = await Promise.all([
      getUserProfileDoc(uid),
      fetchMergedTopicsAndLessons(),
      fetchUserLearningResults(uid),
    ]);

    const completedLessonSet = new Set(
      results.filter((r) => r.status === 'completed').map((r) => r.lessonId)
    );

    const summaries: TopicSummary[] = topics.map((t) => {
      const topicLessons = lessons.filter((l) => l.topicId === t.id);
      const completedCount = topicLessons.filter((l) => completedLessonSet.has(l.id)).length;
      return {
        id: t.id,
        orderNum: t.orderNum,
        titleVi: t.titleVi,
        titleEn: t.titleEn,
        descriptionVi: t.descriptionVi,
        descriptionEn: t.descriptionEn,
        imageUrl: t.imageUrl,
        lessonCount: topicLessons.length,
        completedLessonsCount: completedCount,
        topicCompleted: topicLessons.length > 0 && completedCount >= topicLessons.length,
        topic1Celebrated: Boolean(profile?.topic1Celebrated),
      };
    });

    return { topics: summaries };
  },

  getTopicLessons: async (
    topicId: string
  ): Promise<{ topic: TopicSummary; lessons: LessonSummary[] }> => {
    const uid = getCurrentUid();
    const [profile, { topics, lessons, seedQuestions }, results] = await Promise.all([
      getUserProfileDoc(uid),
      fetchMergedTopicsAndLessons(),
      fetchUserLearningResults(uid),
    ]);

    const topic = topics.find((t) => t.id === topicId);
    if (!topic) {
      throw new Error('Topic not found');
    }

    let draftLessonIds = draftLessonIdsCache.get(uid);
    if (!draftLessonIds) {
      draftLessonIds = new Set<string>();
      try {
        const dSnap = await getDocs(
          query(collection(db, 'lessonDrafts'), where('userId', '==', uid), limit(50))
        );
        dSnap.forEach((d) => {
          const lid = d.data().lessonId;
          if (typeof lid === 'string') {
            draftLessonIds!.add(lid);
            draftExistsSet.add(`${uid}_${lid}`);
          }
        });
        draftLessonIdsCache.set(uid, draftLessonIds);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'lessonDrafts');
      }
    }

    const topicLessons = lessons.filter((l) => l.topicId === topicId);
    const completedSet = new Set(
      results.filter((r) => r.status === 'completed').map((r) => r.lessonId)
    );

    const lessonSummaries: LessonSummary[] = topicLessons.map((l) => {
      const lResults = results.filter((r) => r.lessonId === l.id && r.status === 'completed');
      const attemptCount = lResults.length;
      const latestScore = attemptCount > 0 ? lResults[0].score : null;
      const bestScore = attemptCount > 0 ? Math.max(...lResults.map((r) => r.score)) : null;
      const status =
        attemptCount > 0 ? 'completed' : draftLessonIds.has(l.id) ? 'in_progress' : 'not_started';
      const questionCount = seedQuestions.filter((q) => q.lessonId === l.id).length;

      return {
        id: l.id,
        topicId: l.topicId,
        orderNum: l.orderNum,
        titleVi: l.titleVi,
        titleEn: l.titleEn,
        descriptionVi: l.descriptionVi,
        descriptionEn: l.descriptionEn,
        imageUrl: l.imageUrl,
        questionCount,
        status,
        latestScore,
        bestScore,
        attemptCount,
      };
    });

    const completedCount = topicLessons.filter((l) => completedSet.has(l.id)).length;

    return {
      topic: {
        ...topic,
        lessonCount: topicLessons.length,
        completedLessonsCount: completedCount,
        topicCompleted: topicLessons.length > 0 && completedCount >= topicLessons.length,
        topic1Celebrated: Boolean(profile?.topic1Celebrated),
      },
      lessons: lessonSummaries,
    };
  },

  getLessonQuiz: async (
    lessonId: string
  ): Promise<{ lesson: LessonSummary; questions: QuestionClient[] }> => {
    const { lessons, seedQuestions } = await fetchMergedTopicsAndLessons();
    const lesson = lessons.find((l) => l.id === lessonId);
    if (!lesson) {
      throw new Error('Lesson not found');
    }

    const overrides = await fetchQuestionOverrides(lessonId);

    const questions = seedQuestions
      .filter((q) => q.lessonId === lessonId)
      .sort((a, b) => a.orderNum - b.orderNum)
      .map((q) => {
        const ov = overrides.get(q.id);
        if (!ov) return q;
        return {
          ...q,
          promptEn: String(ov.promptEn || q.promptEn),
          promptVi: String(ov.promptVi || q.promptVi),
          hintEn: String(ov.hintEn ?? q.hintEn),
          hintVi: String(ov.hintVi ?? q.hintVi),
        };
      });

    return {
      lesson: {
        ...lesson,
        questionCount: questions.length,
        status: 'not_started',
        latestScore: null,
        bestScore: null,
        attemptCount: 0,
      },
      questions,
    };
  },

  getDraft: async (lessonId: string) => {
    const uid = getCurrentUid();
    const draftId = `${uid}_${lessonId}`;
    if (draftContentCache.has(draftId)) {
      return { draft: draftContentCache.get(draftId) ?? null };
    }
    const path = `lessonDrafts/${draftId}`;
    try {
      const snap = await getDoc(doc(db, 'lessonDrafts', draftId));
      if (!snap.exists()) {
        draftContentCache.set(draftId, null);
        return { draft: null };
      }
      draftExistsSet.add(draftId);
      const data = snap.data();
      const mapped = {
        currentIndex: Number(data.currentIndex ?? 0),
        answers: (data.answers && typeof data.answers === 'object' ? data.answers : {}) as Record<
          string,
          any
        >,
        flagged: Array.isArray(data.flagged) ? data.flagged.map(String) : [],
        startedAt: String(data.startedAt || new Date().toISOString()),
        updatedAt: toIsoString(data.updatedAt),
      };
      draftContentCache.set(draftId, mapped);
      return { draft: mapped };
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  },

  saveDraft: async (
    lessonId: string,
    payload: {
      currentIndex: number;
      answers: Record<string, any>;
      flagged: string[];
      startedAt: string;
    }
  ) => {
    const uid = getCurrentUid();
    const draftId = `${uid}_${lessonId}`;
    const ref = doc(db, 'lessonDrafts', draftId);
    const path = `lessonDrafts/${draftId}`;

    const cleanIndex = Math.max(0, Math.min(30, Math.round(Number(payload.currentIndex || 0))));
    const rawAnswers =
      payload.answers && typeof payload.answers === 'object' ? payload.answers : {};
    const cleanAnswers = Object.fromEntries(Object.entries(rawAnswers).slice(0, 30));
    const cleanFlagged = Array.isArray(payload.flagged)
      ? payload.flagged.slice(0, 30).map(String)
      : [];
    const cleanStartedAt =
      String(payload.startedAt || new Date().toISOString()).slice(0, 64) ||
      new Date().toISOString();

    draftContentCache.set(draftId, {
      currentIndex: cleanIndex,
      answers: cleanAnswers,
      flagged: cleanFlagged,
      startedAt: cleanStartedAt,
      updatedAt: new Date().toISOString(),
    });
    const cachedLessonSet = draftLessonIdsCache.get(uid);
    if (cachedLessonSet) cachedLessonSet.add(lessonId);

    try {
      let alreadyExists = draftExistsSet.has(draftId);
      if (!alreadyExists) {
        const existing = await getDoc(ref);
        alreadyExists = existing.exists();
      }
      if (alreadyExists) {
        draftExistsSet.add(draftId);
        await updateDoc(ref, {
          currentIndex: cleanIndex,
          answers: cleanAnswers,
          flagged: cleanFlagged,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          userId: uid,
          lessonId,
          currentIndex: cleanIndex,
          answers: cleanAnswers,
          flagged: cleanFlagged,
          startedAt: cleanStartedAt,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        draftExistsSet.add(draftId);
      }
      return { ok: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  checkQuestion: (lessonId: string, questionId: string, answer: any) =>
    request<{
      isCorrect: boolean;
      earnedPoints: number;
      hintEn: string;
      hintVi: string;
    }>(`/api/lessons/${lessonId}/check-question`, {
      method: 'POST',
      body: JSON.stringify({ questionId, answer }),
    }),

  submitLesson: async (
    lessonId: string,
    payload: { answers: Record<string, any>; startedAt: string }
  ): Promise<{
    result: LearningResultRecord;
    justCompletedTopic: boolean;
    topicSummary: TopicCompletionSummary | null;
  }> => {
    const uid = getCurrentUid();

    // Grade authoritatively on Express server + load cached overrides in parallel
    const [serverRes, ovMap] = await Promise.all([
      request<{ result: LearningResultRecord }>(`/api/lessons/${lessonId}/submit`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
      fetchQuestionOverrides(lessonId).catch(() => new Map<string, Record<string, any>>()),
    ]);

    let mergedResult = serverRes.result;
    if (ovMap.size > 0 && Array.isArray(mergedResult.details)) {
      mergedResult = {
        ...mergedResult,
        details: mergedResult.details.map((d) => {
          const ov = ovMap.get(d.questionId);
          if (!ov) return d;
          return {
            ...d,
            promptEn: String(ov.promptEn || d.promptEn),
            promptVi: String(ov.promptVi || d.promptVi),
            explanationEn: String(ov.explanationEn || d.explanationEn),
            explanationVi: String(ov.explanationVi || d.explanationVi),
          };
        }),
      };
    }

    const resultId = `res_${crypto.randomUUID().replace(/-/g, '')}`;
    const resultRecord: LearningResultRecord = {
      ...mergedResult,
      id: resultId,
      userId: uid,
    };

    try {
      await setDoc(doc(db, 'learningResults', resultId), {
        id: resultId,
        userId: uid,
        lessonId: resultRecord.lessonId,
        topicId: resultRecord.topicId,
        lessonOrderNum: Math.round(Number(resultRecord.lessonOrderNum ?? 1)),
        lessonTitleVi: String(resultRecord.lessonTitleVi).slice(0, 180),
        lessonTitleEn: String(resultRecord.lessonTitleEn).slice(0, 180),
        startedAt: String(resultRecord.startedAt).slice(0, 64),
        completedAt: String(resultRecord.completedAt).slice(0, 64),
        score: Math.round(Number(resultRecord.score)),
        correctCount: Math.round(Number(resultRecord.correctCount)),
        incorrectCount: Math.round(Number(resultRecord.incorrectCount)),
        status: 'completed',
        details: (resultRecord.details || []).slice(0, 30),
        reviewTopics: (resultRecord.reviewTopics || []).slice(0, 30),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `learningResults/${resultId}`);
    }

    // Update write-through results cache immediately
    const existingList = learningResultsCache.get(uid);
    if (existingList) {
      learningResultsCache.set(uid, [resultRecord, ...existingList]);
    }

    // Clear draft cache & Firestore draft in background (only delete if draft exists)
    const draftId = `${uid}_${lessonId}`;
    const hadDraft = draftExistsSet.has(draftId);
    draftExistsSet.delete(draftId);
    draftContentCache.set(draftId, null);
    const cachedLessonSet = draftLessonIdsCache.get(uid);
    if (cachedLessonSet) cachedLessonSet.delete(lessonId);
    if (hadDraft) {
      void deleteDoc(doc(db, 'lessonDrafts', draftId)).catch(() => {});
    }

    // Check Topic 1 completion celebration (hits caches cleanly)
    let justCompletedTopic = false;
    let topicSummary: TopicCompletionSummary | null = null;

    if (resultRecord.topicId === 'topic-1') {
      const [profile, { topics, lessons }, allResults] = await Promise.all([
        getUserProfileDoc(uid),
        fetchMergedTopicsAndLessons(),
        fetchUserLearningResults(uid),
      ]);

      const topic1Lessons = lessons.filter((l) => l.topicId === 'topic-1');
      const completedLessonIds = new Set(
        allResults.filter((r) => r.status === 'completed').map((r) => r.lessonId)
      );

      if (
        topic1Lessons.length > 0 &&
        topic1Lessons.every((l) => completedLessonIds.has(l.id)) &&
        profile &&
        !profile.topic1Celebrated
      ) {
        userProfileCache.set(uid, { ...profile, topic1Celebrated: true });
        try {
          await updateDoc(doc(db, 'users', uid), {
            topic1Celebrated: true,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
        }
        justCompletedTopic = true;
        topicSummary = buildTopic1Summary(topics, lessons, allResults);
      }
    }

    return {
      result: resultRecord,
      justCompletedTopic,
      topicSummary,
    };
  },

  speakEnglishQuestion: async (payload: {
    questionId?: string;
    text?: string;
    cacheOnly?: boolean;
  }): Promise<Blob> => {
    const token = await getIdTokenOrThrow();
    const res = await fetch('/api/tts/speak', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      const err = new Error(
        typeof data.error === 'string' && data.error.trim()
          ? data.error
          : 'Giọng đọc AI hiện tạm thời không khả dụng.'
      ) as Error & { status?: number; code?: string; fallbackAvailable?: boolean };
      err.status = res.status;
      err.code = typeof data.code === 'string' ? data.code : undefined;
      err.fallbackAvailable = Boolean(data.fallbackAvailable ?? res.status >= 429);
      throw err;
    }
    return res.blob();
  },

  // ==================== RESULTS ====================
  getMyResults: async () => {
    const uid = getCurrentUid();
    const [{ topics, lessons }, history] = await Promise.all([
      fetchMergedTopicsAndLessons(),
      fetchUserLearningResults(uid),
    ]);
    const topicSummary = buildTopic1Summary(topics, lessons, history);
    return { history, topicSummary };
  },

  getResultDetail: async (resultId: string): Promise<{ result: LearningResultRecord }> => {
    const uid = auth.currentUser?.uid;
    if (uid && learningResultsCache.has(uid)) {
      const hit = learningResultsCache.get(uid)!.find((r) => r.id === resultId);
      if (hit && Array.isArray(hit.details)) {
        return { result: hit };
      }
    }
    const path = `learningResults/${resultId}`;
    try {
      const snap = await getDoc(doc(db, 'learningResults', resultId));
      if (!snap.exists()) {
        throw new Error('Learning result not found');
      }
      const data = snap.data();
      return {
        result: {
          id: String(data.id || snap.id),
          userId: String(data.userId),
          lessonId: String(data.lessonId),
          lessonOrderNum: Number(data.lessonOrderNum ?? 1),
          lessonTitleVi: String(data.lessonTitleVi || ''),
          lessonTitleEn: String(data.lessonTitleEn || ''),
          topicId: String(data.topicId || 'topic-1'),
          startedAt: String(data.startedAt || ''),
          completedAt: String(data.completedAt || ''),
          score: Number(data.score ?? 0),
          correctCount: Number(data.correctCount ?? 0),
          incorrectCount: Number(data.incorrectCount ?? 0),
          status: String(data.status || 'completed'),
          details: Array.isArray(data.details) ? data.details : [],
          reviewTopics: Array.isArray(data.reviewTopics) ? data.reviewTopics : [],
        },
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  },

  // ==================== ADMIN DASHBOARD ====================
  getAdminOverview: async () => {
    const [{ lessons }, studentsSnap, resultsSnap] = await Promise.all([
      fetchMergedTopicsAndLessons(),
      getDocs(query(collection(db, 'users'), where('role', '==', 'student'), limit(300))).catch(
        (err) => handleFirestoreError(err, OperationType.LIST, 'users')
      ),
      getDocs(query(collection(db, 'learningResults'), limit(500))).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, 'learningResults')
      ),
    ]);

    const studentIds = new Set<string>();
    studentsSnap.forEach((d) => studentIds.add(d.id));

    const allResults: LearningResultRecord[] = [];
    resultsSnap.forEach((d) => {
      const data = d.data();
      allResults.push({
        id: d.id,
        userId: String(data.userId || ''),
        lessonId: String(data.lessonId || ''),
        lessonOrderNum: Number(data.lessonOrderNum ?? 1),
        lessonTitleVi: String(data.lessonTitleVi || ''),
        lessonTitleEn: String(data.lessonTitleEn || ''),
        topicId: String(data.topicId || 'topic-1'),
        startedAt: String(data.startedAt || ''),
        completedAt: String(data.completedAt || ''),
        score: Number(data.score ?? 0),
        correctCount: Number(data.correctCount ?? 0),
        incorrectCount: Number(data.incorrectCount ?? 0),
        status: String(data.status || 'completed'),
        details: Array.isArray(data.details) ? data.details : [],
      });
    });

    const activeLearnersSet = new Set(
      allResults.filter((r) => studentIds.has(r.userId)).map((r) => r.userId)
    );

    const lessonStats = lessons.map((l) => {
      const lRes = allResults.filter((r) => r.lessonId === l.id);
      const attempts = lRes.length;
      const avgScore =
        attempts > 0
          ? Math.round((lRes.reduce((s, r) => s + r.score, 0) / attempts) * 10) / 10
          : 0;
      const uniqueStudents = new Set(lRes.map((r) => r.userId)).size;
      return {
        lessonId: l.id,
        orderNum: l.orderNum,
        titleVi: l.titleVi,
        titleEn: l.titleEn,
        attempts,
        avgScore,
        uniqueStudents,
      };
    });

    const qStatsMap = new Map<
      string,
      {
        questionId: string;
        lessonId: string;
        orderNum: number;
        promptVi: string;
        correct: number;
        total: number;
      }
    >();

    for (const r of allResults) {
      for (const d of r.details || []) {
        const prev = qStatsMap.get(d.questionId) || {
          questionId: d.questionId,
          lessonId: r.lessonId,
          orderNum: d.orderNum,
          promptVi: d.promptVi,
          correct: 0,
          total: 0,
        };
        prev.total += 1;
        if (d.isCorrect) prev.correct += 1;
        qStatsMap.set(d.questionId, prev);
      }
    }

    const questionAccuracy = Array.from(qStatsMap.values()).map((q) => ({
      ...q,
      correctRate: q.total > 0 ? Math.round((q.correct / q.total) * 100) : 0,
    }));

    return {
      totalStudents: studentsSnap.size,
      activeLearners: activeLearnersSet.size,
      totalAttempts: allResults.length,
      lessonStats,
      questionAccuracy,
    };
  },

  getAdminStudents: async (q = '') => {
    const [studentsSnap, resultsSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), where('role', '==', 'student'), limit(300))).catch(
        (err) => handleFirestoreError(err, OperationType.LIST, 'users')
      ),
      getDocs(query(collection(db, 'learningResults'), limit(500))).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, 'learningResults')
      ),
    ]);

    const resultsByUser = new Map<string, Array<{ lessonId: string; score: number }>>();
    resultsSnap.forEach((d) => {
      const data = d.data();
      const uid = String(data.userId || '');
      const arr = resultsByUser.get(uid) || [];
      arr.push({ lessonId: String(data.lessonId || ''), score: Number(data.score ?? 0) });
      resultsByUser.set(uid, arr);
    });

    const search = q.trim().toLowerCase();
    const students: Array<{
      id: string;
      fullName: string;
      username: string;
      className: string;
      status: 'active' | 'locked';
      createdAt: string;
      attempts: number;
      completedLessons: number;
      avgScore: number;
    }> = [];

    studentsSnap.forEach((d) => {
      const profile = mapUserDoc(d.id, d.data());
      if (
        search &&
        !profile.fullName.toLowerCase().includes(search) &&
        !profile.username.toLowerCase().includes(search) &&
        !profile.className.toLowerCase().includes(search)
      ) {
        return;
      }
      const userRes = resultsByUser.get(profile.id) || [];
      const attempts = userRes.length;
      const completedLessons = new Set(userRes.map((r) => r.lessonId)).size;
      const avgScore =
        attempts > 0
          ? Math.round((userRes.reduce((s, r) => s + r.score, 0) / attempts) * 10) / 10
          : 0;
      students.push({
        id: profile.id,
        fullName: profile.fullName,
        username: profile.username,
        className: profile.className,
        status: profile.status,
        createdAt: profile.createdAt,
        attempts,
        completedLessons,
        avgScore,
      });
    });

    students.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { students };
  },

  getAdminStudentDetail: async (id: string) => {
    const student = await getUserProfileDoc(id);
    if (!student || student.role !== 'student') {
      throw new Error('Student not found');
    }
    const history = await fetchUserLearningResults(id);
    return { student, history };
  },

  setStudentStatus: async (id: string, status: 'active' | 'locked') => {
    const path = `users/${id}`;
    try {
      await updateDoc(doc(db, 'users', id), {
        status,
        updatedAt: serverTimestamp(),
      });
      return { ok: true, status };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  createTopic: async (payload: {
    titleVi: string;
    titleEn: string;
    descriptionVi: string;
    descriptionEn: string;
  }) => {
    const { topics } = await fetchMergedTopicsAndLessons();
    const maxOrder = topics.reduce((m, t) => Math.max(m, t.orderNum), 0);
    const id = `topic_${crypto.randomUUID().slice(0, 8)}`;
    const record = {
      id,
      orderNum: maxOrder + 1,
      titleVi: payload.titleVi.trim().slice(0, 180),
      titleEn: payload.titleEn.trim().slice(0, 180),
      descriptionVi: payload.descriptionVi.trim().slice(0, 500),
      descriptionEn: payload.descriptionEn.trim().slice(0, 500),
      imageUrl: '/src/assets/images/topic_review_extension_1796710840903.jpg',
      published: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'curriculumTopics', id), record);
      mergedCurriculumCache = null;
      return record;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `curriculumTopics/${id}`);
    }
  },

  updateTopic: async (id: string, payload: Partial<TopicSummary>) => {
    const { topics } = await fetchMergedTopicsAndLessons();
    const existing = topics.find((t) => t.id === id);
    if (!existing) throw new Error('Topic not found');

    const ref = doc(db, 'curriculumTopics', id);
    try {
      const snap = await getDoc(ref);
      const next = {
        orderNum: existing.orderNum,
        titleVi: String(payload.titleVi ?? existing.titleVi).trim().slice(0, 180),
        titleEn: String(payload.titleEn ?? existing.titleEn).trim().slice(0, 180),
        descriptionVi: String(payload.descriptionVi ?? existing.descriptionVi).trim().slice(0, 500),
        descriptionEn: String(payload.descriptionEn ?? existing.descriptionEn).trim().slice(0, 500),
        imageUrl: String(payload.imageUrl ?? existing.imageUrl).trim().slice(0, 500),
        published: true,
      };
      if (snap.exists()) {
        await updateDoc(ref, { ...next, updatedAt: serverTimestamp() });
      } else {
        await setDoc(ref, { id, ...next, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
      mergedCurriculumCache = null;
      return { ok: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `curriculumTopics/${id}`);
    }
  },

  createLesson: async (payload: {
    topicId: string;
    titleVi: string;
    titleEn: string;
    descriptionVi: string;
    descriptionEn: string;
  }) => {
    const { lessons } = await fetchMergedTopicsAndLessons();
    const topicLessons = lessons.filter((l) => l.topicId === payload.topicId);
    const maxOrder = topicLessons.reduce((m, l) => Math.max(m, l.orderNum), 0);
    const id = `lesson_${crypto.randomUUID().slice(0, 8)}`;

    const record = {
      id,
      topicId: payload.topicId,
      orderNum: maxOrder + 1,
      titleVi: payload.titleVi.trim().slice(0, 180),
      titleEn: payload.titleEn.trim().slice(0, 180),
      descriptionVi: payload.descriptionVi.trim().slice(0, 500),
      descriptionEn: payload.descriptionEn.trim().slice(0, 500),
      imageUrl: '/src/assets/images/lesson_numbers_place_value_1796710839167.jpg',
      published: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'curriculumLessons', id), record);
      mergedCurriculumCache = null;
      return record;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `curriculumLessons/${id}`);
    }
  },

  updateLesson: async (id: string, payload: Partial<LessonSummary>) => {
    const { lessons } = await fetchMergedTopicsAndLessons();
    const existing = lessons.find((l) => l.id === id);
    if (!existing) throw new Error('Lesson not found');

    const ref = doc(db, 'curriculumLessons', id);
    try {
      const snap = await getDoc(ref);
      const next = {
        topicId: existing.topicId,
        orderNum: existing.orderNum,
        titleVi: String(payload.titleVi ?? existing.titleVi).trim().slice(0, 180),
        titleEn: String(payload.titleEn ?? existing.titleEn).trim().slice(0, 180),
        descriptionVi: String(payload.descriptionVi ?? existing.descriptionVi).trim().slice(0, 500),
        descriptionEn: String(payload.descriptionEn ?? existing.descriptionEn).trim().slice(0, 500),
        imageUrl: String(payload.imageUrl ?? existing.imageUrl).trim().slice(0, 500),
        published: true,
      };
      if (snap.exists()) {
        await updateDoc(ref, { ...next, updatedAt: serverTimestamp() });
      } else {
        await setDoc(ref, { id, ...next, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
      mergedCurriculumCache = null;
      return { ok: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `curriculumLessons/${id}`);
    }
  },

  getAdminLessonQuestions: async (lessonId: string): Promise<{ questions: QuestionFull[] }> => {
    const [seedRes, ovMap] = await Promise.all([
      request<{ questions: QuestionFull[] }>(`/api/admin/lessons/${lessonId}/questions`),
      fetchQuestionOverrides(lessonId),
    ]);
    return {
      questions: seedRes.questions.map((q) => {
        const ov = ovMap.get(q.id);
        if (!ov) return q;
        return {
          ...q,
          promptEn: String(ov.promptEn || q.promptEn),
          promptVi: String(ov.promptVi || q.promptVi),
          hintEn: String(ov.hintEn ?? q.hintEn),
          hintVi: String(ov.hintVi ?? q.hintVi),
          explanationEn: String(ov.explanationEn ?? q.explanationEn),
          explanationVi: String(ov.explanationVi ?? q.explanationVi),
        };
      }),
    };
  },

  updateAdminQuestion: async (id: string, payload: Partial<QuestionFull>) => {
    const lessonId = String(payload.lessonId || '');
    const ref = doc(db, 'curriculumQuestions', id);
    try {
      const snap = await getDoc(ref);
      const existingData = snap.exists() ? snap.data() : null;
      const targetLessonId = lessonId || String(existingData?.lessonId || '');
      if (!targetLessonId) {
        throw new Error('Missing lessonId for question override');
      }

      const next = {
        promptEn: String(payload.promptEn ?? existingData?.promptEn ?? '').trim().slice(0, 1000),
        promptVi: String(payload.promptVi ?? existingData?.promptVi ?? '').trim().slice(0, 1000),
        hintEn: String(payload.hintEn ?? existingData?.hintEn ?? '').trim().slice(0, 1000),
        hintVi: String(payload.hintVi ?? existingData?.hintVi ?? '').trim().slice(0, 1000),
        explanationEn: String(payload.explanationEn ?? existingData?.explanationEn ?? '')
          .trim()
          .slice(0, 2000),
        explanationVi: String(payload.explanationVi ?? existingData?.explanationVi ?? '')
          .trim()
          .slice(0, 2000),
        published: true,
      };

      if (snap.exists()) {
        await updateDoc(ref, { ...next, updatedAt: serverTimestamp() });
      } else {
        await setDoc(ref, {
          id,
          lessonId: targetLessonId,
          ...next,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      questionOverridesCache.delete(targetLessonId);
      for (const listener of questionInvalidationListeners) {
        listener(id);
      }
      return { ok: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `curriculumQuestions/${id}`);
    }
  },

  // ==================== GAME SUBSYSTEM (CATALOG, CITY OF NUMBERS, ROBOANGLE & NUMBER EXPRESS) ====================
  getGameCatalog: async (): Promise<{ topics: GameCatalogTopicItem[] }> => {
    const uid = getCurrentUid();
    const GAME_ID = 'city-of-numbers-topic-1';
    const ROBO_GAME_ID = 'roboangle-topic-2';
    const NX_GAME_ID = 'number-express-topic-3';

    const [{ topics, lessons }, results, gameMetaRes] = await Promise.all([
      fetchMergedTopicsAndLessons(),
      fetchUserLearningResults(uid),
      gameMetaCache && gameMetaCache.roboangleMeta && gameMetaCache.numberExpressMeta
        ? Promise.resolve(gameMetaCache)
        : request<GameMetaPayload>('/api/games/meta').then((m) => {
            gameMetaCache = m;
            return m;
          }),
    ]);

    const progressKey = `${uid}_${GAME_ID}`;
    const roboKey = `${uid}_${ROBO_GAME_ID}`;
    const nxKey = `${uid}_${NX_GAME_ID}`;

    let mappedProgress: GameProgressRecord | null = gameProgressCache.get(progressKey) ?? null;
    let mappedRobo: RoboAngleProgressRecord | null = roboAngleProgressCache.get(roboKey) ?? null;
    let mappedNx: NumberExpressProgressRecord | null = numberExpressProgressCache.get(nxKey) ?? null;

    await Promise.all([
      (async () => {
        if (mappedProgress) return;
        try {
          await (gameWriteQueues.get(progressKey) || Promise.resolve());
          const gSnap = await getDoc(doc(db, 'gameProgress', progressKey));
          if (gSnap.exists()) {
            mappedProgress = mapGameProgressDoc(gSnap.data());
            gameProgressCache.set(progressKey, mappedProgress);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `gameProgress/${progressKey}`);
        }
      })(),
      (async () => {
        if (mappedRobo) return;
        try {
          await (gameWriteQueues.get(roboKey) || Promise.resolve());
          const rSnap = await getDoc(doc(db, 'roboangleProgress', roboKey));
          if (rSnap.exists()) {
            mappedRobo = mapRoboAngleProgressDoc(rSnap.data());
            roboAngleProgressCache.set(roboKey, mappedRobo);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `roboangleProgress/${roboKey}`);
        }
      })(),
      (async () => {
        if (mappedNx) return;
        try {
          await (gameWriteQueues.get(nxKey) || Promise.resolve());
          const nxSnap = await getDoc(doc(db, 'numberExpressProgress', nxKey));
          if (nxSnap.exists()) {
            mappedNx = mapNumberExpressProgressDoc(nxSnap.data());
            numberExpressProgressCache.set(nxKey, mappedNx);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `numberExpressProgress/${nxKey}`);
        }
      })(),
    ]);

    const completedSet = new Set(
      results.filter((r) => r.status === 'completed').map((r) => r.lessonId)
    );
    const meta = gameMetaRes.meta;
    const roboMeta = gameMetaRes.roboangleMeta;
    const nxMeta = gameMetaRes.numberExpressMeta;

    const items: GameCatalogTopicItem[] = topics.map((t) => {
      const tLessons = lessons.filter((l) => l.topicId === t.id);
      const completedCount = tLessons.filter((l) => completedSet.has(l.id)).length;
      const topicCompleted = tLessons.length > 0 && completedCount >= tLessons.length;

      if (t.id === 'topic-1') {
        return {
          topicId: t.id,
          orderNum: t.orderNum,
          topicTitleVi: t.titleVi,
          topicTitleEn: t.titleEn,
          topicDescriptionVi: t.descriptionVi,
          topicDescriptionEn: t.descriptionEn,
          lessonCount: tLessons.length,
          completedLessonsCount: completedCount,
          topicCompleted,
          game: {
            id: meta.id,
            titleVi: meta.titleVi,
            titleEn: meta.titleEn,
            subtitleVi: meta.subtitleVi,
            subtitleEn: meta.subtitleEn,
            descriptionVi:
              'Khám phá bản đồ 5 khu vực Toán học song ngữ (tương ứng 5 bài học Chủ đề 1), thu thập đủ 5 mảnh mật mã để mở Cổng Toán học Trung tâm!',
            descriptionEn:
              'Explore the 5-zone bilingual City Map aligned with Topic 1 Lessons 1–5, collect all 5 password shards, and unlock the Central Math Gate!',
            backgroundImageUrl: meta.backgroundImageUrl,
            totalZones: meta.totalZones,
            totalQuestions: meta.totalQuestions,
            maxScore: meta.maxScore,
            unlocked: topicCompleted,
            unlockRequirementVi: `Hoàn thành toàn bộ ${tLessons.length} bài học ôn tập ở Chủ đề 1 để mở khóa trò chơi này.`,
            unlockRequirementEn: `Complete all ${tLessons.length} revision lessons in Topic 1 to unlock this game.`,
            progress: {
              status: mappedProgress?.status || 'in_progress',
              score: mappedProgress?.score || 0,
              correctCount: mappedProgress?.correctCount || 0,
              completedZonesCount: mappedProgress?.completedZones.length || 0,
              earnedShardsCount: mappedProgress?.earnedCodes.length || 0,
              gateUnlocked: mappedProgress?.gateUnlocked || false,
              titleEarned: mappedProgress?.titleEarned || '',
            },
          },
        };
      }

      if (t.id === 'topic-2' && roboMeta) {
        const missionsDone =
          (mappedRobo?.completedMission1 ? 1 : 0) +
          (mappedRobo?.completedMission2 ? 1 : 0) +
          (mappedRobo?.completedFinal ? 1 : 0);
        const partsCount = mappedRobo?.unlockedParts.length || 0;

        return {
          topicId: t.id,
          orderNum: t.orderNum,
          topicTitleVi: t.titleVi,
          topicTitleEn: t.titleEn,
          topicDescriptionVi: t.descriptionVi,
          topicDescriptionEn: t.descriptionEn,
          lessonCount: tLessons.length,
          completedLessonsCount: completedCount,
          topicCompleted,
          game: {
            id: roboMeta.id,
            titleVi: roboMeta.titleVi,
            titleEn: roboMeta.titleEn,
            subtitleVi: roboMeta.subtitleVi,
            subtitleEn: roboMeta.subtitleEn,
            descriptionVi: roboMeta.descriptionVi,
            descriptionEn: roboMeta.descriptionEn,
            backgroundImageUrl: roboMeta.backgroundImageUrl,
            totalZones: roboMeta.totalZones,
            totalQuestions: roboMeta.totalQuestions,
            maxScore: roboMeta.maxScore,
            unitLabelVi: 'không gian',
            unitLabelEn: 'lab spaces',
            itemLabelVi: 'nhiệm vụ',
            itemLabelEn: 'tasks',
            stat2LabelVi: 'Giai đoạn',
            stat2LabelEn: 'Stages',
            stat2Value: `${missionsDone}/3`,
            stat3LabelVi: 'Linh kiện',
            stat3LabelEn: 'Robot Parts',
            stat3Value: `${partsCount}/3`,
            revisitLabelVi: 'Vào lại Xưởng chế tạo Robot',
            revisitLabelEn: 'Revisit Robot Lab',
            unlocked: topicCompleted,
            unlockRequirementVi: `Hoàn thành toàn bộ ${tLessons.length} bài học ôn tập ở Chủ đề 2 để mở khóa trò chơi này.`,
            unlockRequirementEn: `Complete all ${tLessons.length} revision lessons in Topic 2 to unlock this game.`,
            progress: {
              status: mappedRobo?.status || 'in_progress',
              score: Math.max(mappedRobo?.score || 0, mappedRobo?.bestScore || 0),
              correctCount: mappedRobo?.completedTaskIds.length || 0,
              completedZonesCount: missionsDone,
              earnedShardsCount: partsCount,
              gateUnlocked: Boolean(mappedRobo?.completedFinal),
              titleEarned: mappedRobo?.titleEarned || '',
            },
          },
        };
      }

      if (t.id === 'topic-3' && nxMeta) {
        const stagesDone = mappedNx?.completedSystemIds.length || 0;
        const tasksDone = mappedNx?.completedTaskIds.length || 0;

        return {
          topicId: t.id,
          orderNum: t.orderNum,
          topicTitleVi: t.titleVi,
          topicTitleEn: t.titleEn,
          topicDescriptionVi: t.descriptionVi,
          topicDescriptionEn: t.descriptionEn,
          lessonCount: tLessons.length,
          completedLessonsCount: completedCount,
          topicCompleted,
          game: {
            id: nxMeta.id,
            titleVi: nxMeta.titleVi,
            titleEn: nxMeta.titleEn,
            subtitleVi: nxMeta.subtitleVi,
            subtitleEn: nxMeta.subtitleEn,
            descriptionVi: nxMeta.descriptionVi,
            descriptionEn: nxMeta.descriptionEn,
            backgroundImageUrl: nxMeta.backgroundImageUrl,
            totalZones: nxMeta.totalZones,
            totalQuestions: nxMeta.totalQuestions,
            maxScore: nxMeta.maxScore,
            unitLabelVi: 'chặng',
            unitLabelEn: 'stages',
            itemLabelVi: 'thao tác',
            itemLabelEn: 'tasks',
            stat2LabelVi: 'Chặng tàu',
            stat2LabelEn: 'Stages',
            stat2Value: `${stagesDone}/7`,
            stat3LabelVi: 'Thao tác',
            stat3LabelEn: 'Tasks',
            stat3Value: `${tasksDone}/21`,
            revisitLabelVi: 'Vào lại Chuyến tàu Number Express',
            revisitLabelEn: 'Revisit Number Express',
            unlocked: topicCompleted,
            unlockRequirementVi: `Hoàn thành toàn bộ ${tLessons.length} bài học ôn tập ở Chủ đề 3 để mở khóa trò chơi này.`,
            unlockRequirementEn: `Complete all ${tLessons.length} revision lessons in Topic 3 to unlock this game.`,
            progress: {
              status: mappedNx?.status || 'in_progress',
              score: Math.max(mappedNx?.score || 0, mappedNx?.bestScore || 0),
              correctCount: tasksDone,
              completedZonesCount: stagesDone,
              earnedShardsCount: tasksDone,
              gateUnlocked: Boolean(mappedNx?.completedFinal),
              titleEarned: mappedNx?.titleEarned || '',
            },
          },
        };
      }

      return {
        topicId: t.id,
        orderNum: t.orderNum,
        topicTitleVi: t.titleVi,
        topicTitleEn: t.titleEn,
        topicDescriptionVi: t.descriptionVi,
        topicDescriptionEn: t.descriptionEn,
        lessonCount: tLessons.length,
        completedLessonsCount: completedCount,
        topicCompleted,
        game: null,
      };
    });

    return { topics: items };
  },

  getGame: async (gameId = 'city-of-numbers-topic-1'): Promise<GamePayloadResponse> => {
    const uid = getCurrentUid();
    const [{ lessons }, results, gameDef] = await Promise.all([
      fetchMergedTopicsAndLessons(),
      fetchUserLearningResults(uid),
      gameDefCache.has(gameId)
        ? Promise.resolve(gameDefCache.get(gameId)!)
        : request<{ game: GamePayloadResponse['game'] }>(`/api/game/${gameId}`).then((r) => {
            gameDefCache.set(gameId, r.game);
            return r.game;
          }),
    ]);

    const topic1Lessons = lessons.filter((l) => l.topicId === 'topic-1');
    const completedSet = new Set(
      results.filter((r) => r.status === 'completed').map((r) => r.lessonId)
    );
    const completedLessonsCount = topic1Lessons.filter((l) => completedSet.has(l.id)).length;

    if (topic1Lessons.length === 0 || completedLessonsCount < topic1Lessons.length) {
      throw new Error(
        `Trò chơi Chủ đề 1 chỉ mở khóa sau khi bạn hoàn thành toàn bộ ${topic1Lessons.length} bài học ôn tập của Chủ đề 1 (${completedLessonsCount}/${topic1Lessons.length} bài đã hoàn thành).`
      );
    }

    const docId = `${uid}_${gameId}`;
    const cachedProgress = gameProgressCache.get(docId);
    if (cachedProgress) {
      return { game: gameDef, progress: cachedProgress };
    }

    const ref = doc(db, 'gameProgress', docId);
    try {
      await (gameWriteQueues.get(docId) || Promise.resolve());
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const mapped = mapGameProgressDoc(snap.data());
        gameProgressCache.set(docId, mapped);
        return {
          game: gameDef,
          progress: mapped,
        };
      }
      const nowIso = new Date().toISOString();
      await setDoc(ref, {
        userId: uid,
        gameId,
        status: 'in_progress',
        unlockedZone: 1,
        completedZones: [],
        solvedQuestionIds: [],
        earnedCodes: [],
        gateUnlocked: false,
        wrongAttempts: 0,
        correctCount: 0,
        score: 0,
        titleEarned: '',
        startedAt: nowIso,
        completedAt: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const initialProgress: GameProgressRecord = {
        gameId,
        status: 'in_progress',
        unlockedZone: 1,
        completedZones: [],
        solvedQuestionIds: [],
        earnedCodes: [],
        gateUnlocked: false,
        wrongAttempts: 0,
        correctCount: 0,
        score: 0,
        titleEarned: '',
        startedAt: nowIso,
        updatedAt: nowIso,
        completedAt: null,
      };
      gameProgressCache.set(docId, initialProgress);
      return {
        game: gameDef,
        progress: initialProgress,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `gameProgress/${docId}`);
    }
  },

  submitGameAnswer: async (gameId: string, questionId: string, answer: any) => {
    const uid = getCurrentUid();
    const docId = `${uid}_${gameId}`;
    const ref = doc(db, 'gameProgress', docId);

    let currentProgress = gameProgressCache.get(docId);
    if (!currentProgress) {
      try {
        await (gameWriteQueues.get(docId) || Promise.resolve());
        const snap = await getDoc(ref);
        if (!snap.exists()) throw new Error('Game progress not initialized');
        currentProgress = mapGameProgressDoc(snap.data());
        gameProgressCache.set(docId, currentProgress);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `gameProgress/${docId}`);
      }
    }

    const res = await request<{
      isCorrect: boolean;
      pointsEarned: number;
      bonusPoints: number;
      unlockedNextZone: number | null;
      earnedShard: {
        zoneNumber: number;
        id: string;
        codeSymbol: string;
        nameEn: string;
        nameVi: string;
      } | null;
      allShardsCollected: boolean;
      hintEn: string;
      hintVi: string;
      explanationEn: string;
      explanationVi: string;
      progress: GameProgressRecord;
    }>(`/api/game/${gameId}/answer`, {
      method: 'POST',
      body: JSON.stringify({ questionId, answer, currentProgress }),
    });

    const next = res.progress;
    gameProgressCache.set(docId, next);

    enqueueGameWrite(docId, async () => {
      try {
        await updateDoc(ref, {
          unlockedZone: Math.round(next.unlockedZone),
          completedZones: next.completedZones,
          solvedQuestionIds: next.solvedQuestionIds,
          earnedCodes: next.earnedCodes,
          wrongAttempts: Math.round(next.wrongAttempts),
          correctCount: Math.round(next.correctCount),
          score: Math.round(next.score),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `gameProgress/${docId}`);
      }
    });

    return res;
  },

  unlockGameGate: async (gameId: string, placements: Record<number, string>) => {
    const uid = getCurrentUid();
    const docId = `${uid}_${gameId}`;
    const ref = doc(db, 'gameProgress', docId);

    let currentProgress = gameProgressCache.get(docId);
    if (!currentProgress) {
      try {
        await (gameWriteQueues.get(docId) || Promise.resolve());
        const snap = await getDoc(ref);
        if (!snap.exists()) throw new Error('Game progress not initialized');
        currentProgress = mapGameProgressDoc(snap.data());
        gameProgressCache.set(docId, currentProgress);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `gameProgress/${docId}`);
      }
    }

    const res = await request<{
      unlocked: boolean;
      bonusAwarded: number;
      messageVi?: string;
      messageEn?: string;
      progress: GameProgressRecord;
    }>(`/api/game/${gameId}/unlock-gate`, {
      method: 'POST',
      body: JSON.stringify({ placements, currentProgress }),
    });

    if (res.unlocked && !currentProgress.gateUnlocked) {
      const next = res.progress;
      gameProgressCache.set(docId, next);
      enqueueGameWrite(docId, async () => {
        try {
          await updateDoc(ref, {
            status: 'completed',
            gateUnlocked: true,
            score: Math.round(next.score),
            titleEarned: String(next.titleEarned || '').slice(0, 120),
            completedAt: String(next.completedAt || new Date().toISOString()).slice(0, 64),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `gameProgress/${docId}`);
        }
      });
    }

    return res;
  },

  resetGame: async (gameId: string): Promise<{ progress: GameProgressRecord }> => {
    const uid = getCurrentUid();
    const docId = `${uid}_${gameId}`;
    const ref = doc(db, 'gameProgress', docId);
    const nowIso = new Date().toISOString();

    try {
      await (gameWriteQueues.get(docId) || Promise.resolve());
      await deleteDoc(ref);
      await setDoc(ref, {
        userId: uid,
        gameId,
        status: 'in_progress',
        unlockedZone: 1,
        completedZones: [],
        solvedQuestionIds: [],
        earnedCodes: [],
        gateUnlocked: false,
        wrongAttempts: 0,
        correctCount: 0,
        score: 0,
        titleEarned: '',
        startedAt: nowIso,
        completedAt: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const resetProgress: GameProgressRecord = {
        gameId,
        status: 'in_progress',
        unlockedZone: 1,
        completedZones: [],
        solvedQuestionIds: [],
        earnedCodes: [],
        gateUnlocked: false,
        wrongAttempts: 0,
        correctCount: 0,
        score: 0,
        titleEarned: '',
        startedAt: nowIso,
        updatedAt: nowIso,
        completedAt: null,
      };
      gameProgressCache.set(docId, resetProgress);
      return { progress: resetProgress };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `gameProgress/${docId}`);
    }
  },

  // ==================== ROBOANGLE (TOPIC 2 ROBOT ENGINEERING LAB) ====================
  getRoboAngleGame: async (
    gameId = 'roboangle-topic-2'
  ): Promise<{ game: RoboAngleGameDefinition; progress: RoboAngleProgressRecord }> => {
    const uid = getCurrentUid();
    const [{ lessons }, results, gameDef] = await Promise.all([
      fetchMergedTopicsAndLessons(),
      fetchUserLearningResults(uid),
      roboAngleDefCache
        ? Promise.resolve(roboAngleDefCache)
        : request<{ game: RoboAngleGameDefinition }>(`/api/roboangle/${gameId}`).then((r) => {
            roboAngleDefCache = r.game;
            return r.game;
          }),
    ]);

    const topic2Lessons = lessons.filter((l) => l.topicId === 'topic-2');
    const completedSet = new Set(
      results.filter((r) => r.status === 'completed').map((r) => r.lessonId)
    );
    const completedLessonsCount = topic2Lessons.filter((l) => completedSet.has(l.id)).length;

    if (topic2Lessons.length === 0 || completedLessonsCount < topic2Lessons.length) {
      throw new Error(
        `Game ROBOANGLE (Chủ đề 2) chỉ mở khóa sau khi bạn hoàn thành toàn bộ ${topic2Lessons.length} bài học ôn tập của Chủ đề 2 (${completedLessonsCount}/${topic2Lessons.length} bài đã hoàn thành).`
      );
    }

    const docId = `${uid}_${gameId}`;
    const cached = roboAngleProgressCache.get(docId);
    if (cached) {
      return { game: gameDef, progress: cached };
    }

    const ref = doc(db, 'roboangleProgress', docId);
    try {
      await (gameWriteQueues.get(docId) || Promise.resolve());
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const mapped = mapRoboAngleProgressDoc(snap.data());
        roboAngleProgressCache.set(docId, mapped);
        return { game: gameDef, progress: mapped };
      }

      const nowIso = new Date().toISOString();
      await setDoc(ref, {
        userId: uid,
        gameId: 'roboangle-topic-2',
        status: 'in_progress',
        currentSpace: 'calibration',
        completedMission1: false,
        completedMission2: false,
        completedFinal: false,
        completedTaskIds: [],
        unlockedParts: [],
        unlockedAccessories: [],
        customization: { ...DEFAULT_ROBOANGLE_CUSTOMIZATION },
        score: 0,
        bestScore: 0,
        attemptsCount: 1,
        wrongAttempts: 0,
        titleEarned: '',
        startedAt: nowIso,
        completedAt: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const initial: RoboAngleProgressRecord = {
        gameId: 'roboangle-topic-2',
        status: 'in_progress',
        currentSpace: 'calibration',
        completedMission1: false,
        completedMission2: false,
        completedFinal: false,
        completedTaskIds: [],
        unlockedParts: [],
        unlockedAccessories: [],
        customization: { ...DEFAULT_ROBOANGLE_CUSTOMIZATION },
        score: 0,
        bestScore: 0,
        attemptsCount: 1,
        wrongAttempts: 0,
        titleEarned: '',
        startedAt: nowIso,
        updatedAt: nowIso,
        completedAt: null,
      };
      roboAngleProgressCache.set(docId, initial);
      return { game: gameDef, progress: initial };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `roboangleProgress/${docId}`);
    }
  },

  verifyRoboAngleTask: async (taskId: string, answer: any) => {
    const uid = getCurrentUid();
    const gameId = 'roboangle-topic-2';
    const docId = `${uid}_${gameId}`;
    const ref = doc(db, 'roboangleProgress', docId);

    let currentProgress = roboAngleProgressCache.get(docId);
    if (!currentProgress) {
      try {
        await (gameWriteQueues.get(docId) || Promise.resolve());
        const snap = await getDoc(ref);
        if (!snap.exists()) throw new Error('ROBOANGLE progress not initialized');
        currentProgress = mapRoboAngleProgressDoc(snap.data());
        roboAngleProgressCache.set(docId, currentProgress);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `roboangleProgress/${docId}`);
      }
    }

    const res = await request<{
      isCorrect: boolean;
      pointsEarned: number;
      bonusAwarded: number;
      missionJustCompleted: RoboAngleSpaceId | null;
      justCompletedGame: boolean;
      feedbackVi: string;
      feedbackEn: string;
      explanationVi: string;
      explanationEn: string;
      progress: RoboAngleProgressRecord;
    }>(`/api/roboangle/${gameId}/verify-task`, {
      method: 'POST',
      body: JSON.stringify({ taskId, answer, currentProgress }),
    });

    const next = res.progress;
    roboAngleProgressCache.set(docId, next);

    enqueueGameWrite(docId, async () => {
      try {
        await updateDoc(ref, {
          currentSpace: next.currentSpace,
          completedMission1: next.completedMission1,
          completedMission2: next.completedMission2,
          completedFinal: next.completedFinal,
          completedTaskIds: next.completedTaskIds.slice(0, 40),
          unlockedParts: next.unlockedParts.slice(0, 10),
          unlockedAccessories: next.unlockedAccessories.slice(0, 20),
          score: Math.round(next.score),
          bestScore: Math.round(next.bestScore),
          wrongAttempts: Math.round(next.wrongAttempts),
          status: next.status,
          titleEarned: String(next.titleEarned || '').slice(0, 120),
          completedAt: String(next.completedAt || '').slice(0, 64),
          updatedAt: serverTimestamp(),
        });

        if (res.justCompletedGame) {
          const runId = `roborun_${crypto.randomUUID().replace(/-/g, '')}`;
          const completedAtIso = next.completedAt || new Date().toISOString();
          await setDoc(doc(db, 'roboangleRuns', runId), {
            id: runId,
            userId: uid,
            gameId: 'roboangle-topic-2',
            attemptNumber: Math.round(next.attemptsCount),
            score: Math.round(next.score),
            completedMission1: next.completedMission1,
            completedMission2: next.completedMission2,
            completedFinal: next.completedFinal,
            wrongAttempts: Math.round(next.wrongAttempts),
            titleEarned: String(next.titleEarned || '').slice(0, 120),
            startedAt: String(next.startedAt).slice(0, 64),
            completedAt: String(completedAtIso).slice(0, 64),
            createdAt: serverTimestamp(),
          });

          const existingRuns = roboAngleRunsCache.get(uid);
          if (existingRuns) {
            roboAngleRunsCache.set(uid, [
              {
                id: runId,
                userId: uid,
                gameId: 'roboangle-topic-2',
                attemptNumber: Math.round(next.attemptsCount),
                score: Math.round(next.score),
                completedMission1: next.completedMission1,
                completedMission2: next.completedMission2,
                completedFinal: next.completedFinal,
                wrongAttempts: Math.round(next.wrongAttempts),
                titleEarned: String(next.titleEarned || ''),
                startedAt: next.startedAt,
                completedAt: completedAtIso,
              },
              ...existingRuns,
            ]);
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `roboangleProgress/${docId}`);
      }
    });

    return res;
  },

  switchRoboAngleSpace: async (space: RoboAngleSpaceId): Promise<RoboAngleProgressRecord | null> => {
    const uid = getCurrentUid();
    const docId = `${uid}_roboangle-topic-2`;
    const current = roboAngleProgressCache.get(docId);
    if (!current) return null;
    if (current.currentSpace === space) return current;

    const next: RoboAngleProgressRecord = {
      ...current,
      currentSpace: space,
      updatedAt: new Date().toISOString(),
    };
    roboAngleProgressCache.set(docId, next);

    if (current.status !== 'completed') {
      enqueueGameWrite(docId, async () => {
        try {
          await updateDoc(doc(db, 'roboangleProgress', docId), {
            currentSpace: space,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `roboangleProgress/${docId}`);
        }
      });
    }
    return next;
  },

  saveRoboAngleCustomization: async (
    customization: RoboAngleCustomization
  ): Promise<RoboAngleProgressRecord | null> => {
    const uid = getCurrentUid();
    const docId = `${uid}_roboangle-topic-2`;
    const clean: RoboAngleCustomization = {
      bodyColor: String(customization.bodyColor || 'color_sky').slice(0, 32),
      eyeStyle: String(customization.eyeStyle || 'eyes_happy').slice(0, 32),
      antennaStyle: String(customization.antennaStyle || 'antenna_orb').slice(0, 32),
      hatStyle: String(customization.hatStyle || 'hat_none').slice(0, 32),
      badgeStyle: String(customization.badgeStyle || 'badge_gear').slice(0, 32),
    };

    const current = roboAngleProgressCache.get(docId);
    if (current) {
      roboAngleProgressCache.set(docId, {
        ...current,
        customization: clean,
        updatedAt: new Date().toISOString(),
      });
    }

    try {
      await (gameWriteQueues.get(docId) || Promise.resolve());
      await updateDoc(doc(db, 'roboangleProgress', docId), {
        customization: clean,
        updatedAt: serverTimestamp(),
      });
      return roboAngleProgressCache.get(docId) || null;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `roboangleProgress/${docId}`);
    }
  },

  resetRoboAngleRun: async (): Promise<{ progress: RoboAngleProgressRecord }> => {
    const uid = getCurrentUid();
    const docId = `${uid}_roboangle-topic-2`;
    const ref = doc(db, 'roboangleProgress', docId);
    const nowIso = new Date().toISOString();

    try {
      await (gameWriteQueues.get(docId) || Promise.resolve());
      let current = roboAngleProgressCache.get(docId);
      if (!current) {
        const snap = await getDoc(ref);
        if (!snap.exists()) throw new Error('ROBOANGLE progress not found');
        current = mapRoboAngleProgressDoc(snap.data());
      }

      const nextAttempt = Math.min(10000, current.attemptsCount + 1);

      await updateDoc(ref, {
        status: 'in_progress',
        currentSpace: 'calibration',
        completedMission1: false,
        completedMission2: false,
        completedFinal: false,
        completedTaskIds: [],
        score: 0,
        wrongAttempts: 0,
        attemptsCount: nextAttempt,
        startedAt: nowIso,
        completedAt: '',
        updatedAt: serverTimestamp(),
      });

      const resetProgress: RoboAngleProgressRecord = {
        ...current,
        status: 'in_progress',
        currentSpace: 'calibration',
        completedMission1: false,
        completedMission2: false,
        completedFinal: false,
        completedTaskIds: [],
        score: 0,
        wrongAttempts: 0,
        attemptsCount: nextAttempt,
        startedAt: nowIso,
        updatedAt: nowIso,
        completedAt: null,
      };
      roboAngleProgressCache.set(docId, resetProgress);
      return { progress: resetProgress };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `roboangleProgress/${docId}`);
    }
  },

  getRoboAngleRuns: async (): Promise<RoboAngleRunRecord[]> => {
    const uid = getCurrentUid();
    if (roboAngleRunsCache.has(uid)) {
      return roboAngleRunsCache.get(uid)!;
    }
    try {
      const snap = await getDocs(
        query(collection(db, 'roboangleRuns'), where('userId', '==', uid), limit(25))
      );
      const list: RoboAngleRunRecord[] = [];
      snap.forEach((d) => {
        const data = d.data();
        list.push({
          id: String(data.id || d.id),
          userId: String(data.userId || uid),
          gameId: 'roboangle-topic-2',
          attemptNumber: Number(data.attemptNumber ?? 1),
          score: Number(data.score ?? 0),
          completedMission1: Boolean(data.completedMission1),
          completedMission2: Boolean(data.completedMission2),
          completedFinal: Boolean(data.completedFinal),
          wrongAttempts: Number(data.wrongAttempts ?? 0),
          titleEarned: String(data.titleEarned || ''),
          startedAt: String(data.startedAt || ''),
          completedAt: String(data.completedAt || ''),
        });
      });
      list.sort((a, b) => b.completedAt.localeCompare(a.completedAt));
      roboAngleRunsCache.set(uid, list);
      return list;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'roboangleRuns');
    }
  },

  // ==================== NUMBER EXPRESS (TOPIC 3 GAME) ====================
  getNumberExpressGame: async (
    gameId = 'number-express-topic-3'
  ): Promise<{ game: NumberExpressGameDefinition; progress: NumberExpressProgressRecord }> => {
    const uid = getCurrentUid();
    const [{ lessons }, results, gameDef] = await Promise.all([
      fetchMergedTopicsAndLessons(),
      fetchUserLearningResults(uid),
      numberExpressDefCache
        ? Promise.resolve(numberExpressDefCache)
        : request<{ game: NumberExpressGameDefinition }>(`/api/number-express/${gameId}`).then((r) => {
            numberExpressDefCache = r.game;
            return r.game;
          }),
    ]);

    const topic3Lessons = lessons.filter((l) => l.topicId === 'topic-3');
    const completedSet = new Set(
      results.filter((r) => r.status === 'completed').map((r) => r.lessonId)
    );
    const completedLessonsCount = topic3Lessons.filter((l) => completedSet.has(l.id)).length;

    if (topic3Lessons.length === 0 || completedLessonsCount < topic3Lessons.length) {
      throw new Error(
        `Game Number Express (Chủ đề 3) chỉ mở khóa sau khi bạn hoàn thành toàn bộ ${topic3Lessons.length} bài học ôn tập của Chủ đề 3 (${completedLessonsCount}/${topic3Lessons.length} bài đã hoàn thành).`
      );
    }

    const docId = `${uid}_${gameId}`;
    const cached = numberExpressProgressCache.get(docId);
    if (cached) {
      return { game: gameDef, progress: cached };
    }

    const ref = doc(db, 'numberExpressProgress', docId);
    try {
      await (gameWriteQueues.get(docId) || Promise.resolve());
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const mapped = mapNumberExpressProgressDoc(snap.data());
        numberExpressProgressCache.set(docId, mapped);
        return { game: gameDef, progress: mapped };
      }

      const nowIso = new Date().toISOString();
      await setDoc(ref, {
        userId: uid,
        gameId: 'number-express-topic-3',
        status: 'in_progress',
        currentStage: 'sys-1',
        completedSystemIds: [],
        completedTaskIds: [],
        completedFinal: false,
        score: 0,
        bestScore: 0,
        correctCount: 0,
        wrongAttempts: 0,
        attemptsCount: 1,
        elapsedSeconds: 0,
        badgeTier: 'none',
        titleEarned: '',
        startedAt: nowIso,
        completedAt: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const initial: NumberExpressProgressRecord = {
        gameId: 'number-express-topic-3',
        status: 'in_progress',
        currentStage: 'sys-1',
        completedSystemIds: [],
        completedTaskIds: [],
        completedFinal: false,
        score: 0,
        bestScore: 0,
        correctCount: 0,
        wrongAttempts: 0,
        attemptsCount: 1,
        elapsedSeconds: 0,
        badgeTier: 'none',
        titleEarned: '',
        startedAt: nowIso,
        updatedAt: nowIso,
        completedAt: null,
      };
      numberExpressProgressCache.set(docId, initial);
      return { game: gameDef, progress: initial };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `numberExpressProgress/${docId}`);
    }
  },

  verifyNumberExpressTask: async (taskId: string, answer: any, elapsedSeconds: number) => {
    const uid = getCurrentUid();
    const gameId = 'number-express-topic-3';
    const docId = `${uid}_${gameId}`;
    const ref = doc(db, 'numberExpressProgress', docId);

    let currentProgress = numberExpressProgressCache.get(docId);
    if (!currentProgress) {
      try {
        await (gameWriteQueues.get(docId) || Promise.resolve());
        const snap = await getDoc(ref);
        if (!snap.exists()) throw new Error('Number Express progress not initialized');
        currentProgress = mapNumberExpressProgressDoc(snap.data());
        numberExpressProgressCache.set(docId, currentProgress);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `numberExpressProgress/${docId}`);
      }
    }

    const safeElapsed = Math.max(
      currentProgress.elapsedSeconds || 0,
      Math.min(86400, Math.round(elapsedSeconds))
    );
    const res = await request<{
      isCorrect: boolean;
      pointsEarned: number;
      bonusAwarded: number;
      stageJustCompleted: NumberExpressStageId | null;
      nextStageUnlocked: NumberExpressStageId | null;
      justCompletedGame: boolean;
      feedbackVi: string;
      feedbackEn: string;
      explanationVi: string;
      explanationEn: string;
      progress: NumberExpressProgressRecord;
    }>(`/api/number-express/${gameId}/verify-task`, {
      method: 'POST',
      body: JSON.stringify({
        taskId,
        answer,
        currentProgress: { ...currentProgress, elapsedSeconds: safeElapsed },
      }),
    });

    const next = res.progress;
    numberExpressProgressCache.set(docId, next);

    enqueueGameWrite(docId, async () => {
      try {
        await updateDoc(ref, {
          currentStage: next.currentStage,
          completedSystemIds: next.completedSystemIds.slice(0, 10),
          completedTaskIds: next.completedTaskIds.slice(0, 40),
          completedFinal: next.completedFinal,
          score: Math.round(next.score),
          bestScore: Math.round(next.bestScore),
          correctCount: Math.round(next.correctCount),
          wrongAttempts: Math.round(next.wrongAttempts),
          elapsedSeconds: Math.round(next.elapsedSeconds),
          badgeTier: next.badgeTier,
          titleEarned: String(next.titleEarned || '').slice(0, 120),
          status: next.status,
          completedAt: String(next.completedAt || '').slice(0, 64),
          updatedAt: serverTimestamp(),
        });

        if (res.justCompletedGame) {
          const runId = `nxrun_${crypto.randomUUID().replace(/-/g, '')}`;
          const completedAtIso = next.completedAt || new Date().toISOString();
          await setDoc(doc(db, 'numberExpressRuns', runId), {
            id: runId,
            userId: uid,
            gameId: 'number-express-topic-3',
            attemptNumber: Math.round(next.attemptsCount),
            score: Math.round(next.score),
            correctCount: Math.round(next.correctCount),
            wrongAttempts: Math.round(next.wrongAttempts),
            completedSystemsCount: next.completedSystemIds.length,
            completedFinal: next.completedFinal,
            elapsedSeconds: Math.round(next.elapsedSeconds),
            badgeTier: next.badgeTier,
            titleEarned: String(next.titleEarned || '').slice(0, 120),
            startedAt: String(next.startedAt).slice(0, 64),
            completedAt: String(completedAtIso).slice(0, 64),
            createdAt: serverTimestamp(),
          });

          const existingRuns = numberExpressRunsCache.get(uid);
          if (existingRuns) {
            numberExpressRunsCache.set(uid, [
              {
                id: runId,
                userId: uid,
                gameId: 'number-express-topic-3',
                attemptNumber: Math.round(next.attemptsCount),
                score: Math.round(next.score),
                correctCount: Math.round(next.correctCount),
                wrongAttempts: Math.round(next.wrongAttempts),
                completedSystemsCount: next.completedSystemIds.length,
                completedFinal: next.completedFinal,
                elapsedSeconds: Math.round(next.elapsedSeconds),
                badgeTier: next.badgeTier,
                titleEarned: String(next.titleEarned || ''),
                startedAt: next.startedAt,
                completedAt: completedAtIso,
              },
              ...existingRuns,
            ]);
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `numberExpressProgress/${docId}`);
      }
    });

    return res;
  },

  switchNumberExpressStage: async (
    stage: NumberExpressStageId,
    elapsedSeconds?: number
  ): Promise<NumberExpressProgressRecord | null> => {
    const uid = getCurrentUid();
    const docId = `${uid}_number-express-topic-3`;
    const current = numberExpressProgressCache.get(docId);
    if (!current) return null;

    const safeElapsed =
      typeof elapsedSeconds === 'number'
        ? Math.max(current.elapsedSeconds, Math.min(86400, Math.round(elapsedSeconds)))
        : current.elapsedSeconds;

    if (current.currentStage === stage && safeElapsed === current.elapsedSeconds) {
      return current;
    }

    const next: NumberExpressProgressRecord = {
      ...current,
      currentStage: stage,
      elapsedSeconds: safeElapsed,
      updatedAt: new Date().toISOString(),
    };
    numberExpressProgressCache.set(docId, next);

    if (current.status !== 'completed') {
      enqueueGameWrite(docId, async () => {
        try {
          await updateDoc(doc(db, 'numberExpressProgress', docId), {
            currentStage: stage,
            elapsedSeconds: safeElapsed,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `numberExpressProgress/${docId}`);
        }
      });
    }
    return next;
  },

  saveNumberExpressElapsed: async (elapsedSeconds: number): Promise<void> => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const docId = `${uid}_number-express-topic-3`;
    const current = numberExpressProgressCache.get(docId);
    if (!current || current.status === 'completed') return;
    const safeElapsed = Math.max(0, Math.min(86400, Math.round(elapsedSeconds)));
    if (safeElapsed <= current.elapsedSeconds) return;

    numberExpressProgressCache.set(docId, {
      ...current,
      elapsedSeconds: safeElapsed,
      updatedAt: new Date().toISOString(),
    });

    enqueueGameWrite(docId, async () => {
      try {
        await updateDoc(doc(db, 'numberExpressProgress', docId), {
          elapsedSeconds: safeElapsed,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Silent background save
      }
    });
  },

  resetNumberExpressRun: async (): Promise<{ progress: NumberExpressProgressRecord }> => {
    const uid = getCurrentUid();
    const docId = `${uid}_number-express-topic-3`;
    const ref = doc(db, 'numberExpressProgress', docId);
    const nowIso = new Date().toISOString();

    try {
      await (gameWriteQueues.get(docId) || Promise.resolve());
      let current = numberExpressProgressCache.get(docId);
      if (!current) {
        const snap = await getDoc(ref);
        if (!snap.exists()) throw new Error('Number Express progress not found');
        current = mapNumberExpressProgressDoc(snap.data());
      }

      const nextAttempt = Math.min(10000, current.attemptsCount + 1);

      await updateDoc(ref, {
        status: 'in_progress',
        currentStage: 'sys-1',
        completedSystemIds: [],
        completedTaskIds: [],
        completedFinal: false,
        score: 0,
        correctCount: 0,
        wrongAttempts: 0,
        elapsedSeconds: 0,
        badgeTier: 'none',
        titleEarned: '',
        attemptsCount: nextAttempt,
        startedAt: nowIso,
        completedAt: '',
        updatedAt: serverTimestamp(),
      });

      const resetProgress: NumberExpressProgressRecord = {
        ...current,
        status: 'in_progress',
        currentStage: 'sys-1',
        completedSystemIds: [],
        completedTaskIds: [],
        completedFinal: false,
        score: 0,
        correctCount: 0,
        wrongAttempts: 0,
        elapsedSeconds: 0,
        badgeTier: 'none',
        titleEarned: '',
        attemptsCount: nextAttempt,
        startedAt: nowIso,
        updatedAt: nowIso,
        completedAt: null,
      };
      numberExpressProgressCache.set(docId, resetProgress);
      return { progress: resetProgress };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `numberExpressProgress/${docId}`);
    }
  },

  getNumberExpressRuns: async (): Promise<NumberExpressRunRecord[]> => {
    const uid = getCurrentUid();
    if (numberExpressRunsCache.has(uid)) {
      return numberExpressRunsCache.get(uid)!;
    }
    try {
      const snap = await getDocs(
        query(collection(db, 'numberExpressRuns'), where('userId', '==', uid), limit(25))
      );
      const list: NumberExpressRunRecord[] = [];
      snap.forEach((d) => {
        const data = d.data();
        const badgeRaw = String(data.badgeTier || 'none') as NumberExpressBadgeTier;
        list.push({
          id: String(data.id || d.id),
          userId: String(data.userId || uid),
          gameId: 'number-express-topic-3',
          attemptNumber: Number(data.attemptNumber ?? 1),
          score: Number(data.score ?? 0),
          correctCount: Number(data.correctCount ?? 0),
          wrongAttempts: Number(data.wrongAttempts ?? 0),
          completedSystemsCount: Number(data.completedSystemsCount ?? 0),
          completedFinal: Boolean(data.completedFinal),
          elapsedSeconds: Number(data.elapsedSeconds ?? 0),
          badgeTier:
            badgeRaw === 'gold' || badgeRaw === 'silver' || badgeRaw === 'bronze'
              ? badgeRaw
              : 'none',
          titleEarned: String(data.titleEarned || ''),
          startedAt: String(data.startedAt || ''),
          completedAt: String(data.completedAt || ''),
        });
      });
      list.sort((a, b) => b.completedAt.localeCompare(a.completedAt));
      numberExpressRunsCache.set(uid, list);
      return list;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'numberExpressRuns');
    }
  },
};
