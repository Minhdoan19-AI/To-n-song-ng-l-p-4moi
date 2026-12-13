import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  KeyRound,
  Trophy,
  Sparkles,
  RotateCcw,
  Home,
  CheckCircle2,
  AlertCircle,
  Lock,
  Unlock,
  Volume2,
  Star,
} from 'lucide-react';
import { api } from '../../services/api.ts';
import { audioManager } from '../../services/audioManager.ts';
import type { GameCodeShard, GameProgressRecord, Language } from '../../types.ts';
import { CartoonImage } from '../CartoonIllustrations.tsx';

interface CityGateChallengeProps {
  gameId: string;
  shards: GameCodeShard[];
  progress: GameProgressRecord;
  lang: Language;
  studentName?: string;
  studentClass?: string;
  onBackToMap: () => void;
  onBackHome: () => void;
  onResetGame: () => void;
  onProgressUpdated: (next: GameProgressRecord) => void;
}

const SHARD_COLOR_CLASS: Record<GameCodeShard['color'], string> = {
  sky: 'bg-sky-50 border-sky-400 text-sky-900',
  orange: 'bg-orange-50 border-orange-400 text-orange-900',
  emerald: 'bg-emerald-50 border-emerald-400 text-emerald-900',
  violet: 'bg-violet-50 border-violet-400 text-violet-900',
  amber: 'bg-amber-50 border-amber-400 text-amber-900',
};

const CHIBI_GATE_IMAGE = '/src/assets/images/math_gate_chibi_finale_1796825284218.jpg';

export function CityGateChallenge({
  gameId,
  shards,
  progress,
  lang,
  studentName,
  studentClass,
  onBackToMap,
  onBackHome,
  onResetGame,
  onProgressUpdated,
}: CityGateChallengeProps) {
  // Shuffle shard tray display order deterministically so puzzle isn't pre-sorted 1-2-3-4-5
  const trayShards = [shards[2], shards[0], shards[4], shards[1], shards[3]].filter(Boolean);

  const [placements, setPlacements] = useState<Record<number, string>>({});
  const [selectedShardId, setSelectedShardId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [justUnlocked, setJustUnlocked] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isUnlocked = progress.gateUnlocked;

  // Fireworks & confetti when city is restored
  useEffect(() => {
    if (!isUnlocked && !justUnlocked) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const colors = ['#0284C7', '#10B981', '#F59E0B', '#F97316', '#EC4899', '#8B5CF6'];
    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      color: string;
      alpha: number;
      decay: number;
    }> = [];

    const spawnBurst = () => {
      const cx = width * (0.2 + Math.random() * 0.6);
      const cy = height * (0.15 + Math.random() * 0.3);
      const col = colors[Math.floor(Math.random() * colors.length)];
      for (let i = 0; i < 36; i++) {
        const angle = (Math.PI * 2 * i) / 36;
        const speed = 1.6 + Math.random() * 4.2;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 5,
          color: col,
          alpha: 1,
          decay: 0.015,
        });
      }
    };

    spawnBurst();
    const timer = window.setInterval(spawnBurst, 1200);
    let raf = 0;
    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.04;
        p.alpha -= p.decay;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(timer);
      window.removeEventListener('resize', onResize);
    };
  }, [isUnlocked, justUnlocked]);

  const placedIds = new Set(Object.values(placements));
  const availableShards = trayShards.filter((s) => !placedIds.has(s.id));

  const placeShard = (slotNum: number, shardId: string) => {
    audioManager.play('drag_drop');
    setErrorMsg('');
    setPlacements((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(next)) {
        if (next[Number(key)] === shardId) delete next[Number(key)];
      }
      next[slotNum] = shardId;
      return next;
    });
    setSelectedShardId(null);
  };

  const removeSlotShard = (slotNum: number) => {
    audioManager.play('click');
    setPlacements((prev) => {
      const next = { ...prev };
      delete next[slotNum];
      return next;
    });
  };

  const handleUnlockGate = async () => {
    setErrorMsg('');
    if (Object.keys(placements).length < 5) {
      audioManager.play('incorrect');
      setErrorMsg(
        lang === 'vi'
          ? 'Em hãy đặt đủ 5 mảnh mật khẩu vào 5 ô trên Cánh cổng Toán học nhé!'
          : 'Please place all 5 password shards into the 5 gate lock slots!'
      );
      return;
    }

    audioManager.play('click');
    setSubmitting(true);
    try {
      const res = await api.unlockGameGate(gameId, placements);
      onProgressUpdated(res.progress);
      if (res.unlocked) {
        setJustUnlocked(true);
        audioManager.play('game_victory');
      } else {
        audioManager.play('incorrect');
        setErrorMsg(
          lang === 'vi'
            ? res.messageVi || 'Vị trí mảnh mật khẩu chưa khớp.'
            : res.messageEn || 'Shards do not match the slots yet.'
        );
      }
    } catch (err: any) {
      audioManager.play('incorrect');
      setErrorMsg(err.message || 'Không thể mở cổng');
    } finally {
      setSubmitting(false);
    }
  };

  const completionPercent = Math.round((progress.correctCount / 15) * 100);
  const issuedDate = (() => {
    const raw = progress.completedAt || progress.updatedAt || new Date().toISOString();
    try {
      return new Date(raw).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return '2026';
    }
  })();

  const recipientDisplayName =
    studentName && studentName.trim().length > 0
      ? studentName
      : lang === 'vi'
      ? 'Học sinh xuất sắc'
      : 'Outstanding Student';

  return (
    <div className="relative max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {(isUnlocked || justUnlocked) && (
        <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-20" />
      )}

      {/* Top Back Bar */}
      <div className="relative z-30 flex items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 p-4">
        <button
          type="button"
          onClick={() => {
            audioManager.play('click');
            onBackToMap();
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-bold text-slate-700 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'vi' ? 'Bản đồ Thành phố' : 'City Map'}</span>
        </button>

        <div className="font-display font-extrabold text-base sm:text-lg text-slate-900 text-center">
          {lang === 'vi'
            ? 'Cánh cổng Toán học Trung tâm – The Math Gate'
            : 'The Central Math Gate – Cánh cổng Toán học'}
        </div>

        <div className="font-math text-sm font-bold text-amber-700 tabular-nums">
          {progress.score} {lang === 'vi' ? 'điểm' : 'pts'}
        </div>
      </div>

      {/* Main Gate Showcase Container */}
      <div
        className={`relative z-30 rounded-3xl border overflow-hidden p-5 sm:p-8 space-y-6 transition-all ${
          isUnlocked
            ? 'bg-gradient-to-b from-amber-50 via-white to-sky-50 border-amber-300 shadow-xl'
            : 'bg-gradient-to-b from-slate-900 via-sky-950 to-slate-900 border-slate-700 text-white shadow-lg'
        }`}
      >
        {/* CHIBI 2D CARTOON CENTRAL MATH GATE ILLUSTRATION */}
        <div className="relative w-full aspect-[16/9] max-h-[360px] rounded-2xl overflow-hidden border-2 border-amber-300/90 shadow-md bg-sky-100">
          <CartoonImage
            src={CHIBI_GATE_IMAGE}
            alt={
              lang === 'vi'
                ? 'Cổng Toán học Trung tâm và các nhân vật chibi dễ thương'
                : 'The Central Math Gate and cheering chibi characters'
            }
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-slate-950/15" />

          <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/80 text-white text-xs font-extrabold border border-amber-300/40">
            {isUnlocked ? (
              <>
                <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                <span>
                  {lang === 'vi' ? 'Cổng đã mở khóa' : 'Gate Unlocked'}
                </span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-amber-300" />
                <span>
                  {lang === 'vi' ? 'Chặng cuối · 5 Khóa Mật mã' : 'Final Stage · 5 Lock Slots'}
                </span>
              </>
            )}
          </div>

          {isUnlocked && (
            <button
              type="button"
              onClick={() => audioManager.play('game_victory', { forceTest: true })}
              className="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-md cursor-pointer"
              title={lang === 'vi' ? 'Phát nhạc chúc mừng chiến thắng' : 'Play Victory Fanfare'}
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{lang === 'vi' ? 'Nhạc chúc mừng' : 'Victory Fanfare'}</span>
            </button>
          )}

          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-white flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-amber-300">
                {isUnlocked
                  ? 'CITY RESTORED · THÀNH PHỐ ĐÃ ĐƯỢC KHÔI PHỤC!'
                  : lang === 'vi'
                  ? 'CÁNH CỔNG TOÁN HỌC TRUNG TÂM'
                  : 'THE CENTRAL MATH GATE'}
              </div>
              <div className="font-display text-lg sm:text-2xl font-extrabold leading-tight">
                {isUnlocked
                  ? lang === 'vi'
                    ? 'Cả Thành phố những con số đang hân hoan chúc mừng em!'
                    : 'The entire City of Numbers is cheering for your victory!'
                  : lang === 'vi'
                  ? 'Ghép đủ 5 mảnh mật mã để đánh thức Thành phố những con số!'
                  : 'Fit all 5 password shards to awaken The City of Numbers!'}
              </div>
            </div>
          </div>
        </div>

        {isUnlocked ? (
          /* ==================== OFFICIAL VICTORY CERTIFICATE & TITLE CONFERRAL ==================== */
          <div className="space-y-6">
            <article className="relative rounded-3xl border-4 border-amber-400 bg-gradient-to-br from-amber-50 via-yellow-50/90 to-orange-50/80 p-3 sm:p-5 shadow-xl text-slate-900">
              {/* Inner Ceremonial Gold Frame */}
              <div className="relative rounded-2xl border-2 border-dashed border-amber-400/90 bg-white/70 px-5 py-7 sm:px-10 sm:py-9 text-center space-y-6">
                {/* Corner Stars */}
                <Star className="hidden sm:block absolute top-4 left-4 w-5 h-5 text-amber-400 fill-amber-300" />
                <Star className="hidden sm:block absolute top-4 right-4 w-5 h-5 text-amber-400 fill-amber-300" />
                <Star className="hidden sm:block absolute bottom-4 left-4 w-5 h-5 text-amber-400 fill-amber-300" />
                <Star className="hidden sm:block absolute bottom-4 right-4 w-5 h-5 text-amber-400 fill-amber-300" />

                {/* Top Ceremonial Crest & Certificate Header */}
                <div className="space-y-2">
                  <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 text-white shadow-md flex items-center justify-center ring-4 ring-amber-200/80">
                    <Award className="w-9 h-9" />
                  </div>
                  <p className="text-xs font-extrabold tracking-[0.18em] uppercase text-amber-700 pt-1">
                    {lang === 'vi'
                      ? 'HỌC VIỆN TOÁN SONG NGỮ LỚP 4 · MATHS WORLD'
                      : 'GRADE 4 BILINGUAL MATH ACADEMY · MATHS WORLD'}
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                    {lang === 'vi'
                      ? 'GIẤY CHỨNG NHẬN CHIẾN THẮNG'
                      : 'CERTIFICATE OF VICTORY'}
                  </h2>
                  <p className="text-xs sm:text-sm font-bold text-sky-800">
                    {lang === 'vi'
                      ? 'TRÒ CHƠI ÔN TẬP CHỦ ĐỀ 1 · THÀNH PHỐ NHỮNG CON SỐ'
                      : 'TOPIC 1 REVISION ADVENTURE · THE CITY OF NUMBERS'}
                  </p>
                </div>

                {/* Recipient Name & Class */}
                <div className="space-y-1.5 py-2 border-y border-amber-200/80 max-w-2xl mx-auto">
                  <p className="text-xs sm:text-sm font-semibold text-slate-600">
                    {lang === 'vi'
                      ? 'Trân trọng trao tặng và phong danh hiệu cho học sinh:'
                      : 'This certificate and official title is proudly conferred upon:'}
                  </p>
                  <div className="font-display text-2xl sm:text-3xl font-extrabold text-sky-900">
                    {recipientDisplayName}
                  </div>
                  {studentClass && (
                    <div className="text-xs sm:text-sm font-bold text-slate-600">
                      {lang === 'vi' ? `Lớp ${studentClass}` : `Class ${studentClass}`}
                    </div>
                  )}
                </div>

                {/* Official Title Conferral Ribbon */}
                <div className="max-w-xl mx-auto">
                  <div className="inline-flex flex-col items-center px-6 sm:px-8 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 text-white shadow-md ring-4 ring-amber-200/70">
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-amber-100">
                      <Trophy className="w-3.5 h-3.5 text-amber-200" />
                      <span>
                        {lang === 'vi'
                          ? 'CHÍNH THỨC PHONG DANH HIỆU'
                          : 'OFFICIAL TITLE CONFERRED'}
                      </span>
                      <Trophy className="w-3.5 h-3.5 text-amber-200" />
                    </div>
                    <div className="font-display text-lg sm:text-2xl font-extrabold tracking-wide mt-0.5">
                      {progress.titleEarned || 'Math Explorer – Nhà thám hiểm Toán học'}
                    </div>
                  </div>
                </div>

                {/* Citation */}
                <p className="text-sm text-slate-700 max-w-2xl mx-auto leading-relaxed">
                  {lang === 'vi'
                    ? 'Đã xuất sắc vượt qua trọn vẹn 5 khu vực thử thách, thu thập đủ 5 mảnh mật mã và mở khóa thành công Cổng Toán học Trung tâm để khôi phục ánh sáng cho Thành phố những con số.'
                    : 'For conquering all 5 challenge zones, collecting every password shard, and unlocking The Central Math Gate to restore The City of Numbers.'}
                </p>

                {/* Engraved Achievement Summary Cells */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center max-w-3xl mx-auto">
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                    <div className="text-xs font-bold text-amber-800">
                      {lang === 'vi' ? 'Tổng điểm' : 'Total Score'}
                    </div>
                    <div className="font-math tabular-nums text-2xl font-extrabold text-amber-950 mt-0.5">
                      {progress.score}/330
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                    <div className="text-xs font-bold text-emerald-800">
                      {lang === 'vi' ? 'Câu trả lời đúng' : 'Solved'}
                    </div>
                    <div className="font-math tabular-nums text-2xl font-extrabold text-emerald-900 mt-0.5">
                      {progress.correctCount}/15
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200">
                    <div className="text-xs font-bold text-sky-800">
                      {lang === 'vi' ? 'Hoàn thành' : 'Completion'}
                    </div>
                    <div className="font-math tabular-nums text-2xl font-extrabold text-sky-900 mt-0.5">
                      {completionPercent}%
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-orange-50 border border-orange-200">
                    <div className="text-xs font-bold text-orange-800">
                      {lang === 'vi' ? 'Khu vực & Mã' : 'Zones & Shards'}
                    </div>
                    <div className="font-math tabular-nums text-2xl font-extrabold text-orange-900 mt-0.5">
                      {progress.completedZones.length}/5
                    </div>
                  </div>
                </div>

                {/* 5 Collected Shards Medallions */}
                <div className="space-y-2 max-w-3xl mx-auto">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {lang === 'vi'
                      ? '5 Huy hiệu Mật mã đã chinh phục'
                      : '5 Password Code Medallions Earned'}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {shards.map((sh) => (
                      <div
                        key={sh.id}
                        className="px-2.5 py-2 rounded-xl bg-white border border-amber-300 shadow-2xs text-center"
                      >
                        <div className="font-math text-sm font-extrabold text-amber-700">
                          {sh.codeSymbol}
                        </div>
                        <div className="text-[11px] font-bold text-slate-700 truncate">
                          {lang === 'vi' ? sh.nameVi : sh.nameEn}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Official Seal & Date Signature Row */}
                <div className="pt-4 border-t border-amber-200/80 grid grid-cols-1 sm:grid-cols-3 items-center gap-4 text-xs text-slate-600 max-w-2xl mx-auto">
                  <div className="sm:text-left">
                    <div className="font-bold text-slate-500">
                      {lang === 'vi' ? 'Ngày chứng nhận' : 'Date Issued'}
                    </div>
                    <div className="font-math tabular-nums font-extrabold text-slate-800 mt-0.5">
                      {issuedDate}
                    </div>
                  </div>

                  {/* Official Golden Wax Seal SVG */}
                  <div className="flex justify-center">
                    <div className="inline-flex flex-col items-center">
                      <svg
                        viewBox="0 0 80 80"
                        className="w-16 h-16 drop-shadow-xs"
                        aria-hidden="true"
                      >
                        <circle
                          cx="40"
                          cy="40"
                          r="34"
                          fill="#F59E0B"
                          stroke="#B45309"
                          strokeWidth="3"
                        />
                        <circle
                          cx="40"
                          cy="40"
                          r="27"
                          fill="#FEF3C7"
                          stroke="#D97706"
                          strokeWidth="2"
                          strokeDasharray="4 2"
                        />
                        <polygon
                          points="40,18 45,31 59,32 48,41 52,55 40,47 28,55 32,41 21,32 35,31"
                          fill="#D97706"
                        />
                      </svg>
                    </div>
                  </div>

                  <div className="sm:text-right">
                    <div className="font-bold text-slate-500">
                      {lang === 'vi' ? 'Đơn vị cấp chứng nhận' : 'Awarded By'}
                    </div>
                    <div className="font-display font-extrabold text-sky-800 mt-0.5">
                      MATHS WORLD ACADEMY
                    </div>
                  </div>
                </div>
              </div>
            </article>

            {/* Navigation Actions */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  audioManager.play('click');
                  onBackToMap();
                }}
                className="px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-display font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{lang === 'vi' ? 'Xem lại Bản đồ Thành phố' : 'Back to City Map'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  audioManager.play('click');
                  onResetGame();
                }}
                className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-display font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{lang === 'vi' ? 'Chơi lại từ đầu' : 'Play Again'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  audioManager.play('click');
                  onBackHome();
                }}
                className="px-5 py-3 rounded-xl border border-slate-200 bg-white text-slate-900 hover:bg-slate-50 font-display font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>{lang === 'vi' ? 'Quay về Trang chủ' : 'Back to Home'}</span>
              </button>
            </div>
          </div>
        ) : (
          /* ==================== LOCKED GATE: PLACE 5 SHARDS ==================== */
          <div className="space-y-6 text-left bg-white text-slate-900 rounded-2xl p-5 sm:p-6">
            <div className="space-y-1 text-center">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700">
                <Lock className="w-4 h-4" />
                <span>
                  {lang === 'vi'
                    ? 'THỬ THÁCH CUỐI CÙNG · GIẢI MÃ CÁNH CỔNG'
                    : 'FINAL CHALLENGE · UNLOCK THE MATH GATE'}
                </span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                {lang === 'vi'
                  ? 'Đặt 5 mảnh mật khẩu vào đúng 5 ô khóa trên Cánh cổng!'
                  : 'Place all 5 Password Shards into their matching gate slots!'}
              </h2>
              <p className="text-sm text-slate-600">
                {lang === 'vi'
                  ? 'Kéo thả (hoặc chạm vào mảnh mật khẩu rồi chạm vào ô khóa tương ứng) để kích hoạt nguồn năng lượng cho Thành phố những con số.'
                  : 'Drag (or tap a shard then tap a lock slot) to power up and open The Math Gate.'}
              </p>
            </div>

            {/* Available Shards Tray */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <p className="text-xs font-semibold text-slate-600 mb-2.5">
                {lang === 'vi'
                  ? 'Kho mảnh mật khẩu em đã thu thập:'
                  : 'Your collected Password Shards:'}
              </p>
              <div className="flex flex-wrap gap-2.5 min-h-[54px]">
                {availableShards.length === 0 ? (
                  <span className="text-sm font-semibold text-emerald-700 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    {lang === 'vi'
                      ? 'Đã gắn hết 5 mảnh mật khẩu lên cổng! Nhấn nút bên dưới để mở cổng.'
                      : 'All 5 shards placed! Press Unlock below.'}
                  </span>
                ) : (
                  availableShards.map((sh) => {
                    const active = selectedShardId === sh.id;
                    return (
                      <button
                        key={sh.id}
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/plain', sh.id);
                          setSelectedShardId(sh.id);
                        }}
                        onClick={() => {
                          audioManager.play('click');
                          setSelectedShardId((prev) => (prev === sh.id ? null : sh.id));
                        }}
                        className={`px-4 py-2.5 rounded-xl border-2 font-display font-bold text-sm flex items-center gap-2 transition-all cursor-grab active:cursor-grabbing ${
                          active
                            ? 'border-orange-500 bg-orange-50 text-orange-900 scale-105 shadow-sm'
                            : SHARD_COLOR_CLASS[sh.color]
                        }`}
                      >
                        <KeyRound className="w-4 h-4 shrink-0" />
                        <span className="font-math font-extrabold">{sh.codeSymbol}</span>
                        <span>{lang === 'vi' ? sh.nameVi : sh.nameEn}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* 5 Gate Slots */}
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {shards.map((targetShard) => {
                const slotNum = targetShard.zoneNumber;
                const placedId = placements[slotNum];
                const placedObj = shards.find((s) => s.id === placedId);

                return (
                  <div
                    key={slotNum}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const id = e.dataTransfer.getData('text/plain') || selectedShardId;
                      if (id) placeShard(slotNum, id);
                    }}
                    onClick={() => {
                      if (selectedShardId) {
                        placeShard(slotNum, selectedShardId);
                      } else if (placedObj) {
                        removeSlotShard(slotNum);
                      }
                    }}
                    className={`p-3.5 rounded-2xl border-2 text-center flex flex-col justify-between gap-2 min-h-[145px] transition-all cursor-pointer ${
                      placedObj
                        ? 'border-emerald-500 bg-emerald-50/70'
                        : selectedShardId
                        ? 'border-dashed border-orange-400 bg-orange-50/50'
                        : 'border-dashed border-slate-300 bg-slate-50/70'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-500">
                        {lang === 'vi' ? `Ô khóa ${slotNum}` : `Slot ${slotNum}`}
                      </div>
                      <div className="text-xs font-semibold text-slate-700 mt-1">
                        {lang === 'vi' ? targetShard.slotHintVi : targetShard.slotHintEn}
                      </div>
                    </div>

                    {placedObj ? (
                      <div className="p-2 rounded-xl bg-white border border-emerald-300 font-display text-xs font-bold text-emerald-900 space-y-0.5">
                        <div className="font-math text-sm font-extrabold">
                          {placedObj.codeSymbol}
                        </div>
                        <div>{lang === 'vi' ? placedObj.nameVi : placedObj.nameEn} ×</div>
                      </div>
                    ) : (
                      <div className="py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-400">
                        {lang === 'vi' ? 'Đặt mảnh vào đây' : 'Drop shard here'}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="text-center pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={handleUnlockGate}
                className="inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-display text-base sm:text-lg font-extrabold shadow-lg transition-all cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-5 h-5" />
                <span>
                  {submitting
                    ? lang === 'vi'
                      ? 'Đang mở Cánh cổng...'
                      : 'Unlocking Gate...'
                    : lang === 'vi'
                    ? 'Mở Cánh cổng Toán học (+50 điểm)'
                    : 'Unlock The Math Gate (+50 pts)'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
