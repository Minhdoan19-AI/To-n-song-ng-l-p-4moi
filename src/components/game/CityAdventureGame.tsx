import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Compass,
  KeyRound,
  Lock,
  MapPin,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Unlock,
} from 'lucide-react';
import { api } from '../../services/api.ts';
import { audioManager } from '../../services/audioManager.ts';
import type { GamePayloadResponse, GameProgressRecord, Language } from '../../types.ts';
import { CartoonImage } from '../CartoonIllustrations.tsx';
import { ZoneChallengeView } from './ZoneChallengeView.tsx';
import { CityGateChallenge } from './CityGateChallenge.tsx';

interface CityAdventureGameProps {
  lang: Language;
  studentName?: string;
  studentClass?: string;
  onBackToCatalog: () => void;
  onGoToTopicLessons: () => void;
  onBackHome: () => void;
}

type GameScreen = 'MAP' | 'ZONE' | 'GATE';

const SHARD_TRAY_STYLE: Record<string, string> = {
  sky: 'bg-sky-50 border-sky-400 text-sky-900',
  orange: 'bg-orange-50 border-orange-400 text-orange-900',
  emerald: 'bg-emerald-50 border-emerald-400 text-emerald-900',
  violet: 'bg-violet-50 border-violet-400 text-violet-900',
  amber: 'bg-amber-50 border-amber-400 text-amber-900',
};

export function CityAdventureGame({
  lang,
  studentName,
  studentClass,
  onBackToCatalog,
  onGoToTopicLessons,
  onBackHome,
}: CityAdventureGameProps) {
  const GAME_ID = 'city-of-numbers-topic-1';
  const [payload, setPayload] = useState<GamePayloadResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isTopicLocked, setIsTopicLocked] = useState(false);
  const [screen, setScreen] = useState<GameScreen>('MAP');
  const [activeZoneNum, setActiveZoneNum] = useState<number>(1);
  const [litZoneNum, setLitZoneNum] = useState<number | null>(null);
  const [litGate, setLitGate] = useState(false);
  const [mapNotice, setMapNotice] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const transitionTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const loadGame = async () => {
    setLoading(true);
    setError('');
    setIsTopicLocked(false);
    try {
      const data = await api.getGame(GAME_ID);
      setPayload(data);
      if (data.progress.gateUnlocked) {
        setActiveZoneNum(5);
      } else {
        setActiveZoneNum(Math.min(5, Math.max(1, data.progress.unlockedZone)));
      }
    } catch (err: any) {
      const msg =
        err.message ||
        (lang === 'vi'
          ? 'Không thể tải dữ liệu trò chơi.'
          : 'Unable to load game data.');
      setError(msg);
      if (
        msg.includes('hoàn thành toàn bộ') ||
        msg.toLowerCase().includes('chủ đề 1')
      ) {
        setIsTopicLocked(true);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGame();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleProgressUpdated = (next: GameProgressRecord) => {
    setPayload((prev) => (prev ? { ...prev, progress: next } : prev));
  };

  const handleOpenZone = (zoneNumber: number) => {
    if (!payload) return;
    if (zoneNumber > payload.progress.unlockedZone) {
      audioManager.play('incorrect');
      setMapNotice(
        lang === 'vi'
          ? `Khu vực ${zoneNumber} chưa mở khóa. Hãy hoàn thành Khu vực ${zoneNumber - 1} trước nhé!`
          : `Zone ${zoneNumber} is locked. Complete Zone ${zoneNumber - 1} first!`
      );
      return;
    }

    setMapNotice('');
    audioManager.play('click');
    setLitZoneNum(zoneNumber);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }

    const enterZone = () => {
      setLitZoneNum(null);
      setActiveZoneNum(zoneNumber);
      setScreen('ZONE');
      window.scrollTo(0, 0);
    };

    if (reducedMotion) {
      enterZone();
    } else {
      transitionTimerRef.current = window.setTimeout(enterZone, 55);
    }
  };

  const handleOpenGate = () => {
    if (!payload) return;
    if (payload.progress.earnedCodes.length < 5) {
      audioManager.play('incorrect');
      setMapNotice(
        lang === 'vi'
          ? `Em cần thu thập đủ 5 mảnh mật khẩu từ 5 khu vực trước khi mở Cổng Toán học (${payload.progress.earnedCodes.length}/5).`
          : `Collect all 5 password shards from the 5 zones before opening the Math Gate (${payload.progress.earnedCodes.length}/5).`
      );
      return;
    }

    setMapNotice('');
    audioManager.play('click');
    setLitGate(true);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }

    const enterGate = () => {
      setLitGate(false);
      setScreen('GATE');
      window.scrollTo(0, 0);
    };

    if (reducedMotion) {
      enterGate();
    } else {
      transitionTimerRef.current = window.setTimeout(enterGate, 55);
    }
  };

  const handleConfirmReset = async () => {
    audioManager.play('click');
    setResetting(true);
    try {
      const res = await api.resetGame(GAME_ID);
      handleProgressUpdated(res.progress);
      setActiveZoneNum(1);
      setScreen('MAP');
      setConfirmReset(false);
    } catch (err: any) {
      setError(err.message || 'Reset failed');
    } finally {
      setResetting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 text-center space-y-3">
        <div className="inline-flex w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 items-center justify-center">
          <Compass className="w-6 h-6 animate-spin" />
        </div>
        <p className="text-sm font-semibold text-slate-600">
          {lang === 'vi'
            ? 'Đang mở bản đồ Thành phố những con số...'
            : 'Opening The City of Numbers map...'}
        </p>
      </div>
    );
  }

  if (error || !payload) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div
          className={`rounded-3xl border p-6 sm:p-8 space-y-4 ${
            isTopicLocked
              ? 'border-amber-200 bg-amber-50'
              : 'border-rose-200 bg-rose-50'
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-white border border-amber-200 mx-auto flex items-center justify-center">
            <Lock
              className={`w-6 h-6 ${
                isTopicLocked ? 'text-amber-600' : 'text-rose-600'
              }`}
            />
          </div>
          <p className="font-display text-lg font-extrabold text-slate-900">
            {isTopicLocked
              ? lang === 'vi'
                ? 'Trò chơi Chủ đề 1 đang tạm khóa'
                : 'Topic 1 Game Is Locked'
              : lang === 'vi'
              ? 'Không thể tải trò chơi'
              : 'Could Not Load Game'}
          </p>
          <p className="text-sm text-slate-700 leading-relaxed">{error}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {isTopicLocked ? (
              <button
                type="button"
                onClick={onGoToTopicLessons}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>
                  {lang === 'vi'
                    ? 'Học & Ôn tập Chủ đề 1 ngay'
                    : 'Complete Topic 1 Lessons'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={loadGame}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold cursor-pointer"
              >
                {lang === 'vi' ? 'Thử lại' : 'Retry'}
              </button>
            )}
            <button
              type="button"
              onClick={onBackToCatalog}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold cursor-pointer"
            >
              {lang === 'vi' ? 'Về Danh mục Game' : 'Back to Game Catalog'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { game, progress } = payload;
  const activeZone =
    game.zones.find((z) => z.zoneNumber === activeZoneNum) || game.zones[0];
  const allShardsCollected = progress.earnedCodes.length >= 5;

  // Coordinates matching zone.mapPosition (plus Gate at 50, 17)
  const z1 = game.zones[0]?.mapPosition || { xPercent: 50, yPercent: 52 };
  const z2 = game.zones[1]?.mapPosition || { xPercent: 28, yPercent: 75 };
  const z3 = game.zones[2]?.mapPosition || { xPercent: 78, yPercent: 70 };
  const z4 = game.zones[3]?.mapPosition || { xPercent: 82, yPercent: 32 };
  const z5 = game.zones[4]?.mapPosition || { xPercent: 14, yPercent: 40 };
  const gatePos = { xPercent: 50, yPercent: 17 };

  const stripPrefix = (name: string) =>
    name.replace(/^(Khu vực|Zone)\s*\d+:\s*/i, '');

  return (
    <div className="relative min-h-[calc(100vh-4rem)]">
      {/* SUBTLE ATMOSPHERIC TOPIC 1 GAME BACKDROP */}
      {game.backgroundImageUrl && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none opacity-15"
        >
          <img
            src={game.backgroundImageUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-6">
        {/* TOP GAME HUD */}
        <header className="rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-xs p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  audioManager.play('click');
                  if (screen !== 'MAP') {
                    setScreen('MAP');
                  } else {
                    onBackToCatalog();
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>
                  {screen !== 'MAP'
                    ? lang === 'vi'
                      ? 'Bản đồ'
                      : 'City Map'
                    : lang === 'vi'
                    ? 'Danh mục Game'
                    : 'Game Catalog'}
                </span>
              </button>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 truncate">
                    {lang === 'vi' ? game.titleVi : game.titleEn}
                  </h1>
                  {progress.gateUnlocked && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-900 text-xs font-bold">
                      <Trophy className="w-3.5 h-3.5 text-amber-600" />
                      <span>{progress.titleEarned || 'Math Explorer'}</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 truncate">
                  {lang === 'vi' ? game.subtitleVi : game.subtitleEn}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm font-bold text-amber-900 font-math tabular-nums">
                {lang === 'vi' ? 'Điểm:' : 'Score:'} {progress.score} / {game.maxScore}
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-xs sm:text-sm font-bold text-sky-900 font-math tabular-nums">
                {lang === 'vi' ? 'Câu hỏi:' : 'Puzzles:'} {progress.correctCount} /{' '}
                {game.totalQuestions}
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm font-bold text-emerald-900 font-math tabular-nums">
                {lang === 'vi' ? 'Khu vực:' : 'Zones:'} {progress.completedZones.length} / 5
              </div>

              <button
                type="button"
                onClick={() => {
                  audioManager.play('click');
                  setConfirmReset(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                title={lang === 'vi' ? 'Chơi lại từ đầu' : 'Restart adventure'}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{lang === 'vi' ? 'Chơi lại' : 'Reset'}</span>
              </button>
            </div>
          </div>

          {/* 5 PASSWORD SHARDS TRAY */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <KeyRound className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                {lang === 'vi'
                  ? '5 Mảnh ghép mật mã (Code Shards):'
                  : '5 Password Shards Collected:'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {game.shards.map((shard) => {
                const owned = progress.earnedCodes.includes(shard.id);
                return (
                  <div
                    key={shard.id}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold transition-colors ${
                      owned
                        ? SHARD_TRAY_STYLE[shard.color] || 'bg-sky-50 border-sky-400 text-sky-900'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    {owned ? (
                      <Unlock className="w-3 h-3 shrink-0" />
                    ) : (
                      <Lock className="w-3 h-3 shrink-0" />
                    )}
                    <span className="font-math tabular-nums">{shard.codeSymbol}</span>
                    <span className="hidden sm:inline">
                      · {lang === 'vi' ? shard.nameVi : shard.nameEn}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </header>

        {/* SCREEN ROUTER */}
        {screen === 'ZONE' && (
          <ZoneChallengeView
            key={`zone-${activeZone.zoneNumber}`}
            gameId={GAME_ID}
            zone={activeZone}
            progress={progress}
            lang={lang}
            onBackToMap={() => setScreen('MAP')}
            onProgressUpdated={handleProgressUpdated}
            onProceedNextZone={(nextZoneNum) => {
              setActiveZoneNum(nextZoneNum);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenGate={() => {
              setScreen('GATE');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {screen === 'GATE' && (
          <CityGateChallenge
            gameId={GAME_ID}
            shards={game.shards}
            progress={progress}
            lang={lang}
            studentName={studentName}
            studentClass={studentClass}
            onBackToMap={() => setScreen('MAP')}
            onBackHome={onBackHome}
            onResetGame={() => setConfirmReset(true)}
            onProgressUpdated={handleProgressUpdated}
          />
        )}

        {screen === 'MAP' && (
          <div className="space-y-6">
            {/* STORY BANNER */}
            <section className="rounded-2xl border border-sky-200 bg-white/95 backdrop-blur-xs p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
              <div className="space-y-1.5 max-w-3xl">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-700">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>
                    {lang === 'vi'
                      ? 'Bản đồ Thành phố những con số · Chọn trực tiếp 1 khu vực đang mở trên bản đồ'
                      : 'The City of Numbers Map · Click an unlocked zone directly on the map'}
                  </span>
                </div>
                <p className="text-sm sm:text-base font-medium text-slate-700 leading-relaxed">
                  {lang === 'vi' ? game.storyIntroVi : game.storyIntroEn}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {allShardsCollected ? (
                  <button
                    type="button"
                    onClick={handleOpenGate}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-extrabold shadow-sm cursor-pointer whitespace-nowrap"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>
                      {progress.gateUnlocked
                        ? lang === 'vi'
                          ? 'Xem Vinh danh Cổng Thành phố'
                          : 'View City Victory Gate'
                        : lang === 'vi'
                        ? 'Mở Cổng Toán học ngay!'
                        : 'Unlock Central Math Gate!'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleOpenZone(progress.unlockedZone)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-extrabold shadow-sm cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-4 h-4" />
                    <span>
                      {lang === 'vi'
                        ? `Vào Khu vực ${progress.unlockedZone}`
                        : `Play Zone ${progress.unlockedZone}`}
                    </span>
                  </button>
                )}
              </div>
            </section>

            {/* HELPFUL FEEDBACK BANNER IF LOCKED ZONE CLICKED */}
            {mapNotice && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 flex items-center justify-between gap-3">
                <span>{mapNotice}</span>
                <button
                  type="button"
                  onClick={() => setMapNotice('')}
                  className="text-xs font-bold underline cursor-pointer shrink-0"
                >
                  {lang === 'vi' ? 'Đóng' : 'Dismiss'}
                </button>
              </div>
            )}

            {/* INTERACTIVE VISUAL CITY MAP WITH 5 ZONE IMAGES + NAMES */}
            <section className="rounded-3xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm">
              <div className="relative w-full aspect-[16/9] min-h-[340px] rounded-2xl overflow-hidden bg-sky-100 border border-slate-200">
                <CartoonImage
                  src={game.mapImageUrl}
                  alt={lang === 'vi' ? game.titleVi : game.titleEn}
                  className="w-full h-full object-cover select-none"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/45 via-slate-950/10 to-sky-950/15 pointer-events-none" />

                {/* ADVENTURE PATH LINES CONNECTING ZONES 1->2->3->4->5->GATE */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full pointer-events-none z-[5]"
                >
                  <line
                    x1={z1.xPercent}
                    y1={z1.yPercent}
                    x2={z2.xPercent}
                    y2={z2.yPercent}
                    stroke={
                      progress.unlockedZone >= 2 ? '#fbbf24' : 'rgba(255,255,255,0.75)'
                    }
                    strokeWidth={progress.unlockedZone >= 2 ? '0.9' : '0.65'}
                    strokeDasharray="1.8 1.3"
                  />
                  <line
                    x1={z2.xPercent}
                    y1={z2.yPercent}
                    x2={z3.xPercent}
                    y2={z3.yPercent}
                    stroke={
                      progress.unlockedZone >= 3 ? '#fbbf24' : 'rgba(255,255,255,0.75)'
                    }
                    strokeWidth={progress.unlockedZone >= 3 ? '0.9' : '0.65'}
                    strokeDasharray="1.8 1.3"
                  />
                  <line
                    x1={z3.xPercent}
                    y1={z3.yPercent}
                    x2={z4.xPercent}
                    y2={z4.yPercent}
                    stroke={
                      progress.unlockedZone >= 4 ? '#fbbf24' : 'rgba(255,255,255,0.75)'
                    }
                    strokeWidth={progress.unlockedZone >= 4 ? '0.9' : '0.65'}
                    strokeDasharray="1.8 1.3"
                  />
                  <line
                    x1={z4.xPercent}
                    y1={z4.yPercent}
                    x2={z5.xPercent}
                    y2={z5.yPercent}
                    stroke={
                      progress.unlockedZone >= 5 ? '#fbbf24' : 'rgba(255,255,255,0.75)'
                    }
                    strokeWidth={progress.unlockedZone >= 5 ? '0.9' : '0.65'}
                    strokeDasharray="1.8 1.3"
                  />
                  <line
                    x1={z5.xPercent}
                    y1={z5.yPercent}
                    x2={gatePos.xPercent}
                    y2={gatePos.yPercent}
                    stroke={allShardsCollected ? '#fbbf24' : 'rgba(255,255,255,0.75)'}
                    strokeWidth={allShardsCollected ? '0.95' : '0.65'}
                    strokeDasharray="1.8 1.3"
                  />
                </svg>

                {/* CENTRAL MATH GATE HOTSPOT (Top Center) */}
                <button
                  type="button"
                  onClick={handleOpenGate}
                  style={{ left: `${gatePos.xPercent}%`, top: `${gatePos.yPercent}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 px-3 sm:px-4 py-2 rounded-2xl border-2 shadow-xl flex items-center gap-2 transition-all duration-200 ${
                    litGate
                      ? 'scale-110 ring-4 ring-amber-300 shadow-[0_0_28px_rgba(251,191,36,0.95)] brightness-110 bg-amber-400 border-white text-slate-950 cursor-pointer'
                      : progress.gateUnlocked
                      ? 'bg-emerald-600/95 border-emerald-200 text-white hover:scale-105 hover:ring-4 hover:ring-emerald-300/60 cursor-pointer'
                      : allShardsCollected
                      ? 'bg-amber-500 border-white text-white hover:scale-105 hover:ring-4 hover:ring-amber-300/80 cursor-pointer'
                      : 'bg-slate-900/85 border-slate-400/70 text-slate-200 cursor-not-allowed'
                  }`}
                >
                  {progress.gateUnlocked ? (
                    <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-amber-200 shrink-0" />
                  ) : allShardsCollected ? (
                    <KeyRound className="w-4 h-4 sm:w-5 sm:h-5 text-white shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-slate-300 shrink-0" />
                  )}
                  <div className="text-left leading-tight">
                    <div className="text-[11px] sm:text-xs font-extrabold whitespace-nowrap">
                      {lang === 'vi' ? 'Cổng Toán học' : 'Math Gate'}
                    </div>
                    <div className="text-[10px] font-semibold opacity-95 whitespace-nowrap font-math tabular-nums">
                      {progress.gateUnlocked
                        ? lang === 'vi'
                          ? 'Đã mở khóa'
                          : 'Unlocked'
                        : `${progress.earnedCodes.length}/5 Shards`}
                    </div>
                  </div>
                </button>

                {/* 5 VISUAL ZONE CARDS ON MAP (IMAGE + NAME + LIGHT-UP ON CLICK) */}
                {game.zones.map((zone) => {
                  const isCompleted = progress.completedZones.includes(zone.zoneNumber);
                  const isUnlocked = zone.zoneNumber <= progress.unlockedZone;
                  const isCurrent =
                    !isCompleted && zone.zoneNumber === progress.unlockedZone;
                  const isLit = litZoneNum === zone.zoneNumber;

                  return (
                    <button
                      key={zone.zoneNumber}
                      type="button"
                      onClick={() => handleOpenZone(zone.zoneNumber)}
                      style={{
                        left: `${zone.mapPosition.xPercent}%`,
                        top: `${zone.mapPosition.yPercent}%`,
                      }}
                      className={`group absolute -translate-x-1/2 -translate-y-1/2 rounded-2xl p-1 sm:p-1.5 border-2 shadow-xl flex flex-col items-center transition-all duration-200 ${
                        isLit
                          ? 'z-30 scale-110 bg-amber-50 border-amber-300 ring-4 ring-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.95)] brightness-110 cursor-pointer'
                          : isCompleted
                          ? 'z-10 bg-white/95 border-emerald-400 hover:scale-105 hover:brightness-105 hover:ring-4 hover:ring-emerald-300/70 hover:z-20 cursor-pointer'
                          : isCurrent
                          ? 'z-20 bg-white border-amber-400 ring-2 ring-amber-300/80 hover:scale-105 hover:brightness-105 hover:ring-4 hover:ring-amber-300 cursor-pointer'
                          : isUnlocked
                          ? 'z-10 bg-white/95 border-sky-400 hover:scale-105 hover:brightness-105 hover:ring-4 hover:ring-sky-300/70 hover:z-20 cursor-pointer'
                          : 'z-10 bg-slate-900/85 border-slate-500/70 opacity-85 cursor-not-allowed'
                      }`}
                    >
                      {/* Miniature Zone 2D Cartoon Illustration */}
                      <div className="relative w-16 h-10 sm:w-24 sm:h-14 md:w-28 md:h-[68px] rounded-xl overflow-hidden bg-slate-200">
                        <CartoonImage
                          src={zone.imageUrl}
                          alt={lang === 'vi' ? zone.nameVi : zone.nameEn}
                          className={`w-full h-full object-cover transition-transform duration-200 ${
                            isUnlocked
                              ? 'group-hover:scale-105'
                              : 'grayscale brightness-75'
                          }`}
                        />

                        {/* Zone Number / Status Corner Marker */}
                        <span
                          className={`absolute top-1 left-1 w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-extrabold font-math shadow-xs ${
                            isCompleted
                              ? 'bg-emerald-600 text-white'
                              : isUnlocked
                              ? 'bg-sky-600 text-white'
                              : 'bg-slate-900/90 text-slate-300'
                          }`}
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : isUnlocked ? (
                            zone.zoneNumber
                          ) : (
                            <Lock className="w-3 h-3" />
                          )}
                        </span>
                      </div>

                      {/* Zone Name Label */}
                      <div className="mt-1 px-1 max-w-[92px] sm:max-w-[126px] md:max-w-[144px] text-center">
                        <div
                          className={`text-[10px] sm:text-xs font-extrabold leading-tight truncate ${
                            isUnlocked ? 'text-slate-900' : 'text-slate-200'
                          }`}
                        >
                          {stripPrefix(lang === 'vi' ? zone.nameVi : zone.nameEn)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* ACCESSIBLE 5 ZONES + MATH GATE CARD GRID */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-sky-600" />
                  <span>
                    {lang === 'vi'
                      ? '5 Khu vực Thử thách & Cổng Thành phố'
                      : '5 Challenge Zones & Central City Gate'}
                  </span>
                </h2>
                <span className="text-xs font-semibold text-slate-600 bg-white/90 px-3 py-1 rounded-lg border border-slate-200">
                  {lang === 'vi'
                    ? '+10đ / câu đúng · +20đ / khu vực · Không trừ điểm khi sai'
                    : '+10 pts / puzzle · +20 pts / zone · No wrong-answer penalty'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {game.zones.map((zone) => {
                  const isCompleted = progress.completedZones.includes(zone.zoneNumber);
                  const isUnlocked = zone.zoneNumber <= progress.unlockedZone;
                  const solvedInZone = zone.questions.filter((q) =>
                    progress.solvedQuestionIds.includes(q.id)
                  ).length;
                  const isLit = litZoneNum === zone.zoneNumber;

                  return (
                    <article
                      key={zone.zoneNumber}
                      className={`rounded-2xl border bg-white overflow-hidden flex flex-col transition-all duration-200 ${
                        isLit
                          ? 'border-amber-400 ring-4 ring-amber-300 shadow-lg brightness-105'
                          : isUnlocked
                          ? 'border-slate-200 hover:shadow-md'
                          : 'border-slate-200 opacity-75'
                      }`}
                    >
                      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                        <CartoonImage
                          src={zone.imageUrl}
                          alt={lang === 'vi' ? zone.nameVi : zone.nameEn}
                          className={`w-full h-full object-cover ${
                            isUnlocked ? '' : 'grayscale opacity-70'
                          }`}
                        />
                        <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/75 text-white text-xs font-bold font-math">
                          {lang === 'vi' ? `Khu vực ${zone.zoneNumber}` : `Zone ${zone.zoneNumber}`}
                        </div>
                        <div
                          className={`absolute top-3 right-3 px-2.5 py-1 rounded-lg text-xs font-bold ${
                            isCompleted
                              ? 'bg-emerald-600 text-white'
                              : isUnlocked
                              ? 'bg-sky-600 text-white'
                              : 'bg-slate-800 text-slate-200'
                          }`}
                        >
                          {isCompleted
                            ? lang === 'vi'
                              ? 'Đã hoàn thành'
                              : 'Completed'
                            : isUnlocked
                            ? lang === 'vi'
                              ? 'Đang mở khóa'
                              : 'Unlocked'
                            : lang === 'vi'
                            ? 'Chưa mở khóa'
                            : 'Locked'}
                        </div>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                        <div className="space-y-1.5">
                          <p className="text-xs font-bold text-sky-700">
                            {lang === 'vi' ? zone.lessonRefVi : zone.lessonRefEn}
                          </p>
                          <h3 className="font-display text-base font-extrabold text-slate-900">
                            {lang === 'vi' ? zone.nameVi : zone.nameEn}
                          </h3>
                          <p className="text-xs text-slate-600">
                            {lang === 'vi' ? 'Đồng hành:' : 'Guide:'}{' '}
                            <span className="font-bold text-slate-800">
                              {lang === 'vi' ? zone.characterNameVi : zone.characterNameEn}
                            </span>
                          </p>
                          <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                            {lang === 'vi' ? zone.missionVi : zone.missionEn}
                          </p>
                        </div>

                        <div className="space-y-3 pt-2 border-t border-slate-100">
                          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                            <span className="font-math tabular-nums">
                              {lang === 'vi' ? 'Tiến độ:' : 'Progress:'} {solvedInZone}/3
                            </span>
                            <span className="inline-flex items-center gap-1 text-amber-700 font-bold">
                              <KeyRound className="w-3.5 h-3.5" />
                              <span className="font-math">{zone.rewardShard.codeSymbol}</span>
                            </span>
                          </div>

                          <button
                            type="button"
                            disabled={!isUnlocked}
                            onClick={() => handleOpenZone(zone.zoneNumber)}
                            className={`w-full py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                              isCompleted
                                ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 cursor-pointer'
                                : isUnlocked
                                ? 'bg-sky-600 hover:bg-sky-700 text-white cursor-pointer'
                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            {isCompleted ? (
                              <>
                                <CheckCircle2 className="w-4 h-4" />
                                <span>
                                  {lang === 'vi' ? 'Xem lại / Ôn tập' : 'Review Zone'}
                                </span>
                              </>
                            ) : isUnlocked ? (
                              <>
                                <Play className="w-4 h-4" />
                                <span>
                                  {lang === 'vi' ? 'Bắt đầu Khu vực' : 'Start Zone'}
                                </span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-4 h-4" />
                                <span>
                                  {lang === 'vi'
                                    ? `Hoàn thành Khu vực ${zone.zoneNumber - 1}`
                                    : `Complete Zone ${zone.zoneNumber - 1}`}
                                </span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}

                {/* 6th CARD: CENTRAL MATH GATE WITH CHIBI 2D ILLUSTRATION */}
                <article
                  className={`rounded-2xl border overflow-hidden flex flex-col bg-white ${
                    progress.gateUnlocked
                      ? 'border-emerald-300 bg-emerald-50/40'
                      : allShardsCollected
                      ? 'border-amber-300 bg-amber-50/40'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="relative aspect-[4/3] bg-amber-50 overflow-hidden">
                    <CartoonImage
                      src="/src/assets/images/math_gate_chibi_finale_1796825284218.jpg"
                      alt={
                        lang === 'vi'
                          ? 'Cổng Toán học Trung tâm – Chặng cuối'
                          : 'Central Math Gate – Final Stage'
                      }
                      className={`w-full h-full object-cover ${
                        allShardsCollected ? '' : 'saturate-75 opacity-85'
                      }`}
                    />
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-amber-600 text-white text-xs font-bold">
                      {lang === 'vi' ? 'Chặng cuối' : 'Final Stage'}
                    </div>
                    <div
                      className={`absolute top-3 right-3 px-2.5 py-1 rounded-lg text-xs font-bold ${
                        progress.gateUnlocked
                          ? 'bg-emerald-600 text-white'
                          : allShardsCollected
                          ? 'bg-amber-500 text-white'
                          : 'bg-slate-800 text-slate-200'
                      }`}
                    >
                      {progress.gateUnlocked
                        ? lang === 'vi'
                          ? 'Đã mở khóa'
                          : 'Unlocked'
                        : allShardsCollected
                        ? lang === 'vi'
                          ? 'Sẵn sàng mở cổng'
                          : 'Ready to Unlock'
                        : lang === 'vi'
                        ? 'Cần 5 mảnh mã'
                        : 'Needs 5 Shards'}
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-1.5">
                      <p className="text-xs font-extrabold text-amber-700">
                        {lang === 'vi' ? 'Chặng cuối · +50 điểm thưởng' : 'Grand Finale · +50 bonus pts'}
                      </p>
                      <h3 className="font-display text-base font-extrabold text-slate-900">
                        {lang === 'vi'
                          ? 'Cổng Toán học Trung tâm'
                          : 'Central Math Gate'}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {lang === 'vi'
                          ? 'Ghép đủ 5 mảnh mật mã từ Khu vực 1 đến 5 để mở cổng và nhận Chứng nhận Nhà thám hiểm Toán học!'
                          : 'Place all 5 collected shards from Zone 1 to 5 to open the gate and earn the Math Explorer Certificate!'}
                      </p>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-slate-200/80">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-700 font-math tabular-nums">
                        <span>{lang === 'vi' ? 'Mảnh ghép đã có:' : 'Shards ready:'}</span>
                        <span>{progress.earnedCodes.length} / 5</span>
                      </div>

                      <button
                        type="button"
                        disabled={!allShardsCollected}
                        onClick={handleOpenGate}
                        className={`w-full py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                          progress.gateUnlocked
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                            : allShardsCollected
                            ? 'bg-amber-500 hover:bg-amber-600 text-white cursor-pointer'
                            : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {progress.gateUnlocked ? (
                          <>
                            <Trophy className="w-4 h-4" />
                            <span>
                              {lang === 'vi' ? 'Xem Chứng nhận Chiến thắng' : 'View Victory Summary'}
                            </span>
                          </>
                        ) : allShardsCollected ? (
                          <>
                            <Unlock className="w-4 h-4" />
                            <span>
                              {lang === 'vi' ? 'Mở Cổng Thành phố' : 'Open City Gate'}
                            </span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-4 h-4" />
                            <span>
                              {lang === 'vi'
                                ? 'Thu thập đủ 5 mảnh ghép'
                                : 'Collect all 5 shards'}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              </div>
            </section>
          </div>
        )}

        {/* RESET CONFIRMATION MODAL */}
        {confirmReset && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl">
              <h3 className="font-display text-lg font-extrabold text-slate-900">
                {lang === 'vi'
                  ? 'Chơi lại hành trình Thành phố những con số?'
                  : 'Restart The City of Numbers?'}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'vi'
                  ? 'Tiến trình chơi game Thành phố những con số sẽ được đặt lại về Khu vực 1 để bạn thử sức lại từ đầu. Điểm bài học trên lớp vẫn được giữ nguyên.'
                  : 'Your City of Numbers game progress will reset back to Zone 1 so you can play again. Your lesson quiz scores remain completely untouched.'}
              </p>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={resetting}
                  onClick={() => setConfirmReset(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold cursor-pointer"
                >
                  {lang === 'vi' ? 'Hủy' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={resetting}
                  onClick={handleConfirmReset}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold cursor-pointer"
                >
                  {resetting
                    ? lang === 'vi'
                      ? 'Đang đặt lại...'
                      : 'Resetting...'
                    : lang === 'vi'
                    ? 'Chơi lại từ đầu'
                    : 'Restart Now'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
