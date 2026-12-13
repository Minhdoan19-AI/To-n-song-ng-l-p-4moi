import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  HelpCircle,
  Lock,
  Music,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { api } from '../../services/api.ts';
import { audioManager } from '../../services/audioManager.ts';
import type {
  Language,
  RoboAngleCustomization,
  RoboAngleGameDefinition,
  RoboAngleProgressRecord,
  RoboAngleRunRecord,
  RoboAngleSpaceId,
} from '../../types.ts';
import { CartoonImage } from '../CartoonIllustrations.tsx';
import { AngleInspectorZone } from './AngleInspectorZone.tsx';
import { AngleRepairBench } from './AngleRepairBench.tsx';
import { InteractiveProtractorLab } from './InteractiveProtractorLab.tsx';
import { JointCalibrationBench } from './JointCalibrationBench.tsx';
import { JointSortingZone } from './JointSortingZone.tsx';
import { PoseableRobotCanvas, type RobotPoseState } from './PoseableRobotCanvas.tsx';
import { RobiAssistant, type RobiMood } from './RobiAssistant.tsx';
import { TestingArenaShowdown } from './TestingArenaShowdown.tsx';

interface RoboAngleGameProps {
  lang: Language;
  studentName: string;
  studentClass: string;
  onBackToCatalog: () => void;
  onGoToTopicLessons: () => void;
}

const DEFAULT_ASSEMBLY_POSE: RobotPoseState = {
  leftShoulderDeg: 35,
  leftElbowDeg: 135,
  rightShoulderDeg: 35,
  rightElbowDeg: 120,
  leftHipDeg: 25,
  rightHipDeg: 25,
};

export function RoboAngleGame({
  lang,
  studentName,
  studentClass,
  onBackToCatalog,
  onGoToTopicLessons,
}: RoboAngleGameProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [game, setGame] = useState<RoboAngleGameDefinition | null>(null);
  const [progress, setProgress] = useState<RoboAngleProgressRecord | null>(null);
  const [runs, setRuns] = useState<RoboAngleRunRecord[]>([]);

  const [activeSpaceId, setActiveSpaceId] = useState<RoboAngleSpaceId>('calibration');
  const [taskIndexBySpace, setTaskIndexBySpace] = useState<Record<RoboAngleSpaceId, number>>({
    calibration: 0,
    assembly: 0,
    arena: 0,
  });

  const [assemblyPose, setAssemblyPose] = useState<RobotPoseState>(DEFAULT_ASSEMBLY_POSE);
  const [submitting, setSubmitting] = useState(false);

  const [robiMood, setRobiMood] = useState<RobiMood>('idle');
  const [robiMsgVi, setRobiMsgVi] = useState('');
  const [robiMsgEn, setRobiMsgEn] = useState('');
  const [showHint, setShowHint] = useState(false);

  const [missionBanner, setMissionBanner] = useState<{
    space: RoboAngleSpaceId;
    titleVi: string;
    titleEn: string;
    messageVi: string;
    messageEn: string;
    bonusPoints: number;
  } | null>(null);

  const [justCompletedNow, setJustCompletedNow] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [paused, setPaused] = useState(false);
  const [sfxEnabled, setSfxEnabled] = useState(() => audioManager.isSoundEffectsEnabled());
  const [labMusicOn, setLabMusicOn] = useState(false);

  const startedSoundPlayedRef = useRef(false);

  const loadRoboAngle = async () => {
    setLoading(true);
    setError('');
    try {
      const [gameRes, runList] = await Promise.all([
        api.getRoboAngleGame('roboangle-topic-2'),
        api.getRoboAngleRuns().catch(() => []),
      ]);
      setGame(gameRes.game);
      setProgress(gameRes.progress);
      setRuns(runList);
      setActiveSpaceId(gameRes.progress.currentSpace);
      setJustCompletedNow(false);

      // Select first incomplete task in each space
      const nextIndices: Record<RoboAngleSpaceId, number> = {
        calibration: 0,
        assembly: 0,
        arena: 0,
      };
      for (const sp of gameRes.game.spaces) {
        const firstOpen = sp.tasks.findIndex(
          (t) => !gameRes.progress.completedTaskIds.includes(t.id)
        );
        nextIndices[sp.id] = firstOpen >= 0 ? firstOpen : 0;
      }
      setTaskIndexBySpace(nextIndices);

      setRobiMood(gameRes.progress.completedFinal ? 'happy' : 'idle');
      setRobiMsgVi(gameRes.game.storyIntroVi);
      setRobiMsgEn(gameRes.game.storyIntroEn);

      if (!startedSoundPlayedRef.current) {
        startedSoundPlayedRef.current = true;
        audioManager.play('lab_start');
      }
    } catch (err: any) {
      setError(
        err.message ||
          (lang === 'vi'
            ? 'Không thể tải Xưởng chế tạo Robot ROBOANGLE.'
            : 'Unable to load ROBOANGLE Lab.')
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoboAngle();
    return () => {
      audioManager.stopLabMusic();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeSpace = game?.spaces.find((s) => s.id === activeSpaceId) || game?.spaces[0] || null;
  const activeTaskIdx = taskIndexBySpace[activeSpaceId] || 0;
  const activeTask = activeSpace?.tasks[activeTaskIdx] || activeSpace?.tasks[0] || null;

  useEffect(() => {
    if (activeTask?.type === 'robot_pose' && activeTask.config?.initialPose) {
      setAssemblyPose(activeTask.config.initialPose);
    }
    setShowHint(false);
  }, [activeTask?.id]);

  const handleSelectSpace = async (spaceId: RoboAngleSpaceId) => {
    if (!progress || !game) return;
    if (spaceId === 'arena' && (!progress.completedMission1 || !progress.completedMission2)) {
      audioManager.play('incorrect');
      setRobiMood('thinking');
      setRobiMsgVi(
        'Sân khấu Kiểm định đang khóa! Hãy hoàn thành Phòng Hiệu Chuẩn (Bài 1) và Khu Lắp Ráp Robot (Bài 2) trước nhé.'
      );
      setRobiMsgEn(
        'The Testing Arena is locked! Complete both Calibration Lab (Lesson 1) and Robot Assembly Zone (Lesson 2) first.'
      );
      return;
    }

    audioManager.play('click');
    setMissionBanner(null);
    setActiveSpaceId(spaceId);
    const sp = game.spaces.find((s) => s.id === spaceId);
    if (sp) {
      setRobiMood('idle');
      setRobiMsgVi(sp.storyVi);
      setRobiMsgEn(sp.storyEn);
    }
    const updated = await api.switchRoboAngleSpace(spaceId).catch(() => null);
    if (updated) setProgress(updated);
  };

  const handleVerifyTask = async (taskId: string, answer: any) => {
    if (!game || !progress) return;
    setSubmitting(true);
    setRobiMood('thinking');

    try {
      const res = await api.verifyRoboAngleTask(taskId, answer);
      setProgress(res.progress);

      if (!res.isCorrect) {
        audioManager.play('incorrect');
        setRobiMood('sad');
        setRobiMsgVi(res.feedbackVi);
        setRobiMsgEn(res.feedbackEn);
        return;
      }

      if (res.justCompletedGame) {
        audioManager.play('game_victory');
        setJustCompletedNow(true);
        setRobiMood('celebrating');
        setRobiMsgVi(
          `Chúc mừng ${studentName}! Robot đã vượt qua kiểm định và em đạt danh hiệu KỸ SƯ ROBOT NHÍ!`
        );
        setRobiMsgEn(
          `Congratulations ${studentName}! Your Robot passed every test and earned JUNIOR ROBOT ENGINEER!`
        );
        // Refresh runs shortly after Firestore write finishes
        window.setTimeout(() => {
          api
            .getRoboAngleRuns()
            .then((r) => setRuns(r))
            .catch(() => {});
        }, 400);
        return;
      }

      if (res.missionJustCompleted) {
        audioManager.play('lesson_complete');
        setRobiMood('celebrating');
        const sp = game.spaces.find((s) => s.id === res.missionJustCompleted);
        if (sp) {
          setMissionBanner({
            space: sp.id,
            titleVi: sp.rewardTitleVi,
            titleEn: sp.rewardTitleEn,
            messageVi: sp.rewardMessageVi,
            messageEn: sp.rewardMessageEn,
            bonusPoints: sp.bonusPoints,
          });
          setRobiMsgVi(sp.rewardMessageVi);
          setRobiMsgEn(sp.rewardMessageEn);
        }
        return;
      }

      audioManager.play('correct');
      setRobiMood('happy');
      setRobiMsgVi(`${res.feedbackVi} ${res.explanationVi}`.trim());
      setRobiMsgEn(`${res.feedbackEn} ${res.explanationEn}`.trim());

      // Auto advance to next unsolved task inside this space if available
      if (activeSpace) {
        const nextOpen = activeSpace.tasks.findIndex(
          (t, idx) => idx > activeTaskIdx && !res.progress.completedTaskIds.includes(t.id)
        );
        if (nextOpen >= 0) {
          setTaskIndexBySpace((prev) => ({ ...prev, [activeSpace.id]: nextOpen }));
        }
      }
    } catch (err: any) {
      audioManager.play('incorrect');
      setRobiMood('sad');
      setRobiMsgVi(err.message || 'Có lỗi khi kiểm tra nhiệm vụ.');
      setRobiMsgEn(err.message || 'Unable to verify task.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveCustomization = async (nextCustom: RoboAngleCustomization) => {
    const updated = await api.saveRoboAngleCustomization(nextCustom).catch(() => null);
    if (updated) setProgress(updated);
  };

  const handlePlayAgain = async () => {
    setLoading(true);
    try {
      const res = await api.resetRoboAngleRun();
      setProgress(res.progress);
      setActiveSpaceId('calibration');
      setTaskIndexBySpace({ calibration: 0, assembly: 0, arena: 0 });
      setMissionBanner(null);
      setJustCompletedNow(false);
      setRobiMood('idle');
      if (game) {
        setRobiMsgVi(game.storyIntroVi);
        setRobiMsgEn(game.storyIntroEn);
      }
      audioManager.play('lab_start');
    } catch (err: any) {
      setError(err.message || 'Không thể bắt đầu lượt chơi mới.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-center text-slate-600 font-semibold">
        {lang === 'vi'
          ? 'Đang khởi động Xưởng chế tạo Robot ROBOANGLE...'
          : 'Booting up ROBOANGLE Engineering Lab...'}
      </div>
    );
  }

  if (error || !game || !progress) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 sm:p-8 text-center space-y-4">
          <Lock className="w-10 h-10 text-amber-600 mx-auto" />
          <h2 className="font-display text-xl font-extrabold text-slate-900">
            {lang === 'vi' ? 'Không thể mở ROBOANGLE' : 'ROBOANGLE Locked'}
          </h2>
          <p className="text-sm text-slate-700">{error}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onGoToTopicLessons}
              className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold cursor-pointer"
            >
              {lang === 'vi' ? 'Vào học Chủ đề 2' : 'Go to Topic 2 Lessons'}
            </button>
            <button
              type="button"
              onClick={onBackToCatalog}
              className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-bold cursor-pointer"
            >
              {lang === 'vi' ? 'Về danh mục Game' : 'Back to Catalog'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const arenaUnlocked = progress.completedMission1 && progress.completedMission2;
  const missionsDone =
    (progress.completedMission1 ? 1 : 0) +
    (progress.completedMission2 ? 1 : 0) +
    (progress.completedFinal ? 1 : 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Top Workshop HUD */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                audioManager.play('click');
                audioManager.stopLabMusic();
                onBackToCatalog();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{lang === 'vi' ? 'Danh mục Game' : 'Catalog'}</span>
            </button>
            <div>
              <h1 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                {lang === 'vi' ? game.titleVi : game.titleEn}
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                {lang === 'vi'
                  ? `Kỹ sư nhí: ${studentName} (${studentClass}) · Lần #${progress.attemptsCount}`
                  : `Engineer: ${studentName} (${studentClass}) · Run #${progress.attemptsCount}`}
              </p>
            </div>
          </div>

          {/* Score + Parts + Independent Audio / Help / Pause Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 font-math tabular-nums text-sm font-extrabold flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-500" />
              <span>
                {progress.score}/{game.maxScore}
              </span>
            </div>

            <div className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 font-math tabular-nums text-xs font-bold">
              {lang === 'vi' ? 'Giai đoạn' : 'Stages'}: {missionsDone}/3
            </div>

            <button
              type="button"
              onClick={() => {
                const next = !sfxEnabled;
                setSfxEnabled(next);
                audioManager.setSoundEffectsEnabled(next);
                if (next) audioManager.play('click');
              }}
              title={lang === 'vi' ? 'Bật/Tắt hiệu ứng âm thanh' : 'Toggle Sound Effects'}
              className={`p-2 rounded-xl border text-xs font-bold cursor-pointer ${
                sfxEnabled
                  ? 'bg-cyan-50 border-cyan-200 text-cyan-800'
                  : 'bg-slate-100 border-slate-200 text-slate-500'
              }`}
            >
              {sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !labMusicOn;
                setLabMusicOn(next);
                audioManager.setLabMusicEnabled(next);
              }}
              title={lang === 'vi' ? 'Nhạc nền Xưởng Robot' : 'Lab Background Music'}
              className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                labMusicOn
                  ? 'bg-violet-50 border-violet-200 text-violet-800'
                  : 'bg-slate-100 border-slate-200 text-slate-600'
              }`}
            >
              <Music className="w-4 h-4" />
              <span className="hidden sm:inline">
                {lang === 'vi' ? 'Nhạc xưởng' : 'Lab Music'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioManager.play('click');
                setShowHelpModal(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-sky-600" />
              <span className="hidden sm:inline">{lang === 'vi' ? 'Hướng dẫn' : 'Guide'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioManager.play('click');
                setPaused((p) => !p);
              }}
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
              aria-label="Pause"
            >
              {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* 3 Space Navigation Tabs + Unlocked Parts Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {game.spaces.map((sp) => {
            const active = sp.id === activeSpaceId;
            const locked = sp.id === 'arena' && !arenaUnlocked;
            const completed =
              (sp.id === 'calibration' && progress.completedMission1) ||
              (sp.id === 'assembly' && progress.completedMission2) ||
              (sp.id === 'arena' && progress.completedFinal);
            const spSolvedCount = sp.tasks.filter((t) =>
              progress.completedTaskIds.includes(t.id)
            ).length;

            return (
              <button
                key={sp.id}
                type="button"
                onClick={() => handleSelectSpace(sp.id)}
                className={`p-3 rounded-2xl border text-left transition-all flex items-center justify-between gap-2 ${
                  locked
                    ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                    : active
                    ? sp.id === 'calibration'
                      ? 'bg-cyan-600 text-white border-cyan-700 shadow-sm cursor-pointer'
                      : sp.id === 'assembly'
                      ? 'bg-orange-500 text-white border-orange-600 shadow-sm cursor-pointer'
                      : 'bg-violet-600 text-white border-violet-700 shadow-sm cursor-pointer'
                    : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100 cursor-pointer'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold opacity-85 truncate">
                    {lang === 'vi' ? sp.lessonRefVi : sp.lessonRefEn}
                  </div>
                  <div className="font-display font-extrabold text-sm truncate mt-0.5">
                    {lang === 'vi' ? sp.nameVi : sp.nameEn}
                  </div>
                </div>
                <div className="shrink-0 flex items-center gap-1.5 text-xs font-extrabold font-math tabular-nums">
                  {locked ? (
                    <Lock className="w-4 h-4" />
                  ) : completed ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : null}
                  <span>
                    {spSolvedCount}/{sp.tasks.length}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Collected Parts Status Bar */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 text-xs font-bold text-slate-600">
          <span className="text-slate-700">
            {lang === 'vi' ? 'Linh kiện Robot đã chế tạo:' : 'Robot Parts Built:'}
          </span>
          {[
            {
              id: 'angle_sensor',
              icon: Cpu,
              vi: 'Bộ cảm biến góc',
              en: 'Angle Sensor',
            },
            {
              id: 'robot_frame',
              icon: Wrench,
              vi: 'Bộ khung Robot',
              en: 'Robot Frame',
            },
            {
              id: 'golden_badge',
              icon: ShieldCheck,
              vi: 'Huy hiệu Kỹ sư Nhí',
              en: 'Engineer Badge',
            },
          ].map((part) => {
            const has = progress.unlockedParts.includes(part.id);
            const Icon = part.icon;
            return (
              <span
                key={part.id}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${
                  has
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-slate-50 border-slate-200 text-slate-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{lang === 'vi' ? part.vi : part.en}</span>
              </span>
            );
          })}
        </div>
      </div>

      {/* ROBI Animated Companion Bar */}
      <RobiAssistant
        lang={lang}
        mood={robiMood}
        messageVi={robiMsgVi}
        messageEn={robiMsgEn}
        hintVi={activeTask?.hintVi}
        hintEn={activeTask?.hintEn}
        showHint={showHint}
        onToggleHint={() => setShowHint((v) => !v)}
        avatarUrl={game.robiAvatarUrl}
      />

      {/* Mission Completion Celebration Banner (Space 1 & Space 2) */}
      {missionBanner && (
        <div className="rounded-3xl border-2 border-emerald-400 bg-gradient-to-r from-emerald-50 via-cyan-50 to-amber-50 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-800">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>
                +{missionBanner.bonusPoints} {lang === 'vi' ? 'điểm thưởng' : 'bonus pts'} ·{' '}
                {lang === 'vi' ? missionBanner.titleVi : missionBanner.titleEn}
              </span>
            </div>
            <p className="font-display text-base sm:text-lg font-extrabold text-slate-900">
              {lang === 'vi' ? missionBanner.messageVi : missionBanner.messageEn}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const nextSpace: RoboAngleSpaceId =
                missionBanner.space === 'calibration' ? 'assembly' : 'arena';
              handleSelectSpace(nextSpace);
            }}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-xs shrink-0 cursor-pointer"
          >
            <span>
              {missionBanner.space === 'calibration'
                ? lang === 'vi'
                  ? 'Sang Khu Lắp Ráp Robot'
                  : 'Enter Assembly Zone'
                : arenaUnlocked
                ? lang === 'vi'
                  ? 'Vào Sân Khấu Kiểm Định'
                  : 'Enter Testing Arena'
                : lang === 'vi'
                ? 'Về Phòng Hiệu Chuẩn'
                : 'Go to Calibration Lab'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Active Space Workbench */}
      {activeSpace && activeSpaceId !== 'arena' && (
        <div className="space-y-4">
          {/* Space Header Backdrop */}
          <div className="relative rounded-3xl overflow-hidden border border-slate-200 min-h-[130px] flex items-end">
            <CartoonImage
              src={activeSpace.backgroundImageUrl}
              alt={lang === 'vi' ? activeSpace.nameVi : activeSpace.nameEn}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/20" />
            <div className="relative z-10 p-5 text-white w-full flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-cyan-300">
                  {lang === 'vi' ? activeSpace.lessonRefVi : activeSpace.lessonRefEn}
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold">
                  {lang === 'vi' ? activeSpace.nameVi : activeSpace.nameEn}
                </h2>
                <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
                  {lang === 'vi' ? activeSpace.subtitleVi : activeSpace.subtitleEn}
                </p>
              </div>
            </div>
          </div>

          {/* Task Selector Chips */}
          <div className="flex flex-wrap gap-2">
            {activeSpace.tasks.map((t, idx) => {
              const solved = progress.completedTaskIds.includes(t.id);
              const active = idx === activeTaskIdx;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    audioManager.play('click');
                    setTaskIndexBySpace((prev) => ({ ...prev, [activeSpace.id]: idx }));
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? activeSpaceId === 'calibration'
                        ? 'bg-cyan-600 text-white border-cyan-700'
                        : 'bg-orange-500 text-white border-orange-600'
                      : solved
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {solved && <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>
                    {idx + 1}. {lang === 'vi' ? t.badgeVi : t.badgeEn}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Task Panel */}
          {activeTask && (
            <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
              <div>
                <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                  {lang === 'vi' ? activeTask.titleVi : activeTask.titleEn}
                </h3>
                <p className="text-sm text-slate-600 mt-1">
                  {lang === 'vi' ? activeTask.promptVi : activeTask.promptEn}
                </p>
              </div>

              {activeTask.type === 'protractor_measure' && (
                <InteractiveProtractorLab
                  lang={lang}
                  taskId={activeTask.id}
                  config={activeTask.config}
                  alreadySolved={progress.completedTaskIds.includes(activeTask.id)}
                  submitting={submitting}
                  onSubmitAnswer={(ans) => handleVerifyTask(activeTask.id, ans)}
                />
              )}

              {activeTask.type === 'angle_repair' && (
                <AngleRepairBench
                  key={activeTask.id}
                  lang={lang}
                  config={activeTask.config}
                  alreadySolved={progress.completedTaskIds.includes(activeTask.id)}
                  submitting={submitting}
                  onSubmitAnswer={(ans) => handleVerifyTask(activeTask.id, ans)}
                />
              )}

              {activeTask.type === 'joint_calibration' && (
                <JointCalibrationBench
                  lang={lang}
                  taskId={activeTask.id}
                  config={activeTask.config}
                  alreadySolved={progress.completedTaskIds.includes(activeTask.id)}
                  submitting={submitting}
                  onSubmitAnswer={(ans) => handleVerifyTask(activeTask.id, ans)}
                />
              )}

              {activeTask.type === 'joint_sorting' && (
                <JointSortingZone
                  key={activeTask.id}
                  lang={lang}
                  config={activeTask.config}
                  alreadySolved={progress.completedTaskIds.includes(activeTask.id)}
                  submitting={submitting}
                  onSubmitAnswer={(ans) => handleVerifyTask(activeTask.id, ans)}
                />
              )}

              {activeTask.type === 'robot_pose' && (
                <PoseableRobotCanvas
                  key={activeTask.id}
                  lang={lang}
                  customization={progress.customization}
                  unlockedParts={progress.unlockedParts}
                  pose={assemblyPose}
                  onChangePose={setAssemblyPose}
                  interactive
                  targetLimb={activeTask.config.targetLimb}
                  targetCategory={activeTask.config.targetCategory}
                  minValidDeg={activeTask.config.minValidDeg}
                  maxValidDeg={activeTask.config.maxValidDeg}
                  initialPose={activeTask.config.initialPose}
                  submitting={submitting}
                  onConfirmPose={(deg) => handleVerifyTask(activeTask.id, { angleDeg: deg })}
                />
              )}

              {activeTask.type === 'angle_inspector' && (
                <AngleInspectorZone
                  key={activeTask.id}
                  lang={lang}
                  config={activeTask.config}
                  alreadySolved={progress.completedTaskIds.includes(activeTask.id)}
                  submitting={submitting}
                  onSubmitAnswer={(ans) => handleVerifyTask(activeTask.id, ans)}
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* Space 3: Testing Arena Showdown */}
      {activeSpace && activeSpaceId === 'arena' && (
        <div className="space-y-4">
          <div className="relative rounded-3xl overflow-hidden border border-violet-300 min-h-[125px] flex items-end">
            <CartoonImage
              src={activeSpace.backgroundImageUrl}
              alt={lang === 'vi' ? activeSpace.nameVi : activeSpace.nameEn}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-indigo-950/60 to-transparent" />
            <div className="relative z-10 p-5 text-white">
              <div className="text-xs font-bold text-amber-300">
                {lang === 'vi' ? activeSpace.lessonRefVi : activeSpace.lessonRefEn}
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold">
                {lang === 'vi' ? activeSpace.nameVi : activeSpace.nameEn}
              </h2>
            </div>
          </div>

          <TestingArenaShowdown
            lang={lang}
            studentName={studentName}
            studentClass={studentClass}
            tasks={activeSpace.tasks}
            progress={progress}
            customizationCatalog={game.customizationCatalog}
            runs={runs}
            activeTaskIndex={taskIndexBySpace.arena || 0}
            onSelectTaskIndex={(idx) =>
              setTaskIndexBySpace((prev) => ({ ...prev, arena: idx }))
            }
            submitting={submitting}
            justCompletedNow={justCompletedNow}
            onVerifyTask={handleVerifyTask}
            onSaveCustomization={handleSaveCustomization}
            onPlayAgain={handlePlayAgain}
          />
        </div>
      )}

      {/* Help Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold text-slate-900">
                {lang === 'vi' ? 'Hướng dẫn Xưởng ROBOANGLE' : 'ROBOANGLE Lab Guide'}
              </h3>
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ul className="space-y-2 text-sm text-slate-700 leading-relaxed">
              <li>
                <strong>1. {lang === 'vi' ? 'Phòng Hiệu Chuẩn' : 'Calibration Lab'}:</strong>{' '}
                {lang === 'vi'
                  ? 'Kéo chấm đỏ tâm thước đo góc vào đúng đỉnh của góc, xoay vạch 0° trùng một cạnh rồi đọc số đo ở cạnh còn lại. Hoàn thành để nhận Bộ cảm biến góc (+30đ).'
                  : 'Place the red center dot on the vertex, align 0° along a ray, and read the degree measure on the other ray to earn the Angle Sensor (+30 pts).'}
              </li>
              <li>
                <strong>2. {lang === 'vi' ? 'Khu Lắp Ráp Robot' : 'Robot Assembly Zone'}:</strong>{' '}
                {lang === 'vi'
                  ? 'Phân loại góc nhọn (< 90°), góc tù (90° < x < 180°), góc bẹt (180°), kéo trực tiếp tay/chân Robot tạo tư thế và sửa nhãn sai (+30đ).'
                  : 'Sort acute/obtuse/straight joints, directly drag Robot limbs to form requested angles, and fix mislabeled prototypes (+30 pts).'}
              </li>
              <li>
                <strong>3. {lang === 'vi' ? 'Sân Khấu Kiểm Định' : 'Testing Arena'}:</strong>{' '}
                {lang === 'vi'
                  ? 'Vượt qua 3 thử thách trực tiếp để nhận danh hiệu KỸ SƯ ROBOT NHÍ (+50đ) và mở Xưởng Tùy Biến Robot!'
                  : 'Pass 3 final challenges to earn JUNIOR ROBOT ENGINEER (+50 pts) and unlock the Customization Studio!'}
              </li>
            </ul>
            <button
              type="button"
              onClick={() => setShowHelpModal(false)}
              className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer"
            >
              {lang === 'vi' ? 'Đã hiểu, quay lại xưởng!' : 'Got it, back to lab!'}
            </button>
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {paused && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center space-y-4 shadow-xl">
            <h3 className="font-display text-xl font-extrabold text-slate-900">
              {lang === 'vi' ? 'Xưởng đang tạm dừng' : 'Lab Paused'}
            </h3>
            <p className="text-sm text-slate-600">
              {lang === 'vi'
                ? 'Tiến trình và điểm số của em đã được lưu tự động.'
                : 'Your progress and score are saved automatically.'}
            </p>
            <button
              type="button"
              onClick={() => {
                audioManager.play('click');
                setPaused(false);
              }}
              className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer"
            >
              {lang === 'vi' ? 'Tiếp tục chế tạo Robot' : 'Resume Building'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
