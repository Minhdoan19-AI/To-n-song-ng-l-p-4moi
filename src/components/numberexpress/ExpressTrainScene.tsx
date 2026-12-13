import { CheckCircle2, Flag, Gauge, Lock, TrainFront } from 'lucide-react';
import { audioManager } from '../../services/audioManager.ts';
import type {
  Language,
  NumberExpressStageDef,
  NumberExpressStageId,
} from '../../types.ts';

interface ExpressTrainSceneProps {
  lang: Language;
  stages: NumberExpressStageDef[];
  activeStageId: NumberExpressStageId;
  completedSystemIds: NumberExpressStageId[];
  completedTaskIds: string[];
  accelerating: boolean;
  onSelectStage: (stageId: NumberExpressStageId) => void;
}

const SCENERY_PALETTE: Record<
  NumberExpressStageId,
  { skyTop: string; skyBot: string; hill1: string; hill2: string; zoneVi: string; zoneEn: string; speedKm: number }
> = {
  'sys-1': {
    skyTop: '#BAE6FD',
    skyBot: '#E0F2FE',
    hill1: '#86EFAC',
    hill2: '#4ADE80',
    zoneVi: 'Sân ga Khởi hành',
    zoneEn: 'Departure Yard',
    speedKm: 120,
  },
  'sys-2': {
    skyTop: '#DDD6FE',
    skyBot: '#EDE9FE',
    hill1: '#A5B4FC',
    hill2: '#818CF8',
    zoneVi: 'Cầu Hàng & Lớp',
    zoneEn: 'Period Viaduct',
    speedKm: 190,
  },
  'sys-3': {
    skyTop: '#C7D2FE',
    skyBot: '#E0F2FE',
    hill1: '#67E8F9',
    hill2: '#22D3EE',
    zoneVi: 'Đại lộ Lớp Triệu',
    zoneEn: 'Millions Skyline',
    speedKm: 260,
  },
  'sys-4': {
    skyTop: '#FEF3C7',
    skyBot: '#FFEDD5',
    hill1: '#FCD34D',
    hill2: '#F59E0B',
    zoneVi: 'Đồi Dự Báo Tròn Số',
    zoneEn: 'Forecast Ridge',
    speedKm: 320,
  },
  'sys-5': {
    skyTop: '#D1FAE5',
    skyBot: '#ECFDF5',
    hill1: '#6EE7B7',
    hill2: '#10B981',
    zoneVi: 'Hầm Điều Phối Tải',
    zoneEn: 'Dispatch Valley',
    speedKm: 390,
  },
  'sys-6': {
    skyTop: '#CFFAFE',
    skyBot: '#ECFEFF',
    hill1: '#7DD3FC',
    hill2: '#0284C7',
    zoneVi: 'Đồng bằng Dãy Số',
    zoneEn: 'Sequence Plain',
    speedKm: 450,
  },
  'grand-challenge': {
    skyTop: '#FFE4E6',
    skyBot: '#FEF3C7',
    hill1: '#FDA4AF',
    hill2: '#FB7185',
    zoneVi: 'Nhà ga Trung tâm',
    zoneEn: 'Grand Central Approach',
    speedKm: 520,
  },
};

export function ExpressTrainScene({
  lang,
  stages,
  activeStageId,
  completedSystemIds,
  completedTaskIds,
  accelerating,
  onSelectStage,
}: ExpressTrainSceneProps) {
  const scene = SCENERY_PALETTE[activeStageId] || SCENERY_PALETTE['sys-1'];
  const engineStarted = completedSystemIds.includes('sys-1');
  const speedDisplay = engineStarted ? scene.speedKm + completedSystemIds.length * 10 : 40;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
      {/* Panoramic Cockpit Window + Animated Train SVG */}
      <div className="relative">
        <svg
          viewBox="0 0 960 164"
          className="w-full h-32 sm:h-40 block"
          preserveAspectRatio="xMidYMid slice"
          aria-label="Number Express Panoramic Window & Locomotive"
        >
          <defs>
            <linearGradient id="nxSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={scene.skyTop} />
              <stop offset="100%" stopColor={scene.skyBot} />
            </linearGradient>
            <linearGradient id="nxBody" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0284C7" />
              <stop offset="55%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0EA5E9" />
            </linearGradient>
          </defs>

          {/* Dynamic Sky & Scenery */}
          <rect width="960" height="164" fill="url(#nxSky)" />
          <circle cx="845" cy="36" r="22" fill="#FDE047" opacity="0.92" />
          <ellipse cx="140" cy="34" rx="44" ry="14" fill="#FFFFFF" opacity="0.8" />
          <ellipse cx="470" cy="28" rx="58" ry="16" fill="#FFFFFF" opacity="0.75" />
          <ellipse cx="710" cy="44" rx="40" ry="12" fill="#FFFFFF" opacity="0.75" />

          {/* Rolling Hills */}
          <path d="M0,124 Q180,68 380,118 T760,112 T960,104 L960,164 L0,164 Z" fill={scene.hill1} opacity="0.7" />
          <path d="M0,132 Q240,94 490,128 T960,120 L960,164 L0,164 Z" fill={scene.hill2} opacity="0.55" />

          {/* Elevated Viaduct Track */}
          <rect x="0" y="134" width="960" height="30" fill="#334155" />
          <rect x="0" y="132" width="960" height="4" fill="#94A3B8" />
          {Array.from({ length: 24 }).map((_, idx) => (
            <rect
              key={idx}
              x={idx * 42}
              y="138"
              width="20"
              height="6"
              rx="2"
              fill="#64748B"
            />
          ))}

          {/* Speed Streak Lines when Accelerating or Engine Online */}
          {(engineStarted || accelerating) && (
            <g opacity={accelerating ? 0.95 : 0.45}>
              <line x1="20" y1="68" x2="120" y2="68" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
              <line x1="60" y1="90" x2="150" y2="90" stroke="#FDE047" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="35" y1="112" x2="115" y2="112" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            </g>
          )}

          {/* Express Locomotive + Coupled Cars */}
          <g
            transform={accelerating ? 'translate(18, -2)' : 'translate(0, 0)'}
            style={{ transition: 'transform 300ms ease-out' }}
          >
            {/* Coupled 6 Passenger/System Cars (Right to Left behind Engine) */}
            {stages.slice(1).reverse().map((st, idx) => {
              const carX = 48 + idx * 84;
              const isDone = completedSystemIds.includes(st.id);
              const isActive = st.id === activeStageId;
              const fillCar = isDone ? '#10B981' : isActive ? '#F59E0B' : '#94A3B8';
              const winFill = isDone || isActive ? '#FEF9C3' : '#E2E8F0';
              return (
                <g key={st.id}>
                  <rect
                    x={carX}
                    y="82"
                    width="74"
                    height="46"
                    rx="10"
                    fill={fillCar}
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  <rect x={carX + 8} y="92" width="16" height="14" rx="4" fill={winFill} />
                  <rect x={carX + 29} y="92" width="16" height="14" rx="4" fill={winFill} />
                  <rect x={carX + 50} y="92" width="16" height="14" rx="4" fill={winFill} />
                  <rect x={carX + 74} y="108" width="10" height="6" fill="#475569" />
                  <circle cx={carX + 18} cy="130" r="6" fill="#1E293B" stroke="#CBD5E1" strokeWidth="2" />
                  <circle cx={carX + 56} cy="130" r="6" fill="#1E293B" stroke="#CBD5E1" strokeWidth="2" />
                  <text
                    x={carX + 37}
                    y="121"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="10"
                    fontWeight="800"
                    fontFamily="Outfit, sans-serif"
                  >
                    {st.id === 'grand-challenge' ? 'FINAL' : `S${st.orderNum}`}
                  </text>
                </g>
              );
            })}

            {/* Streamlined Bullet Locomotive Head */}
            <path
              d="M556,74 L748,74 C792,74 832,96 846,120 C850,126 844,130 834,130 L556,130 Z"
              fill="url(#nxBody)"
              stroke="#FFFFFF"
              strokeWidth="3"
            />
            {/* Amber Racing Stripe */}
            <path
              d="M558,108 L836,108 L842,118 L558,118 Z"
              fill="#F59E0B"
            />
            {/* Front Panoramic Windshield */}
            <path
              d="M744,80 L796,86 C814,91 826,100 830,106 L744,106 Z"
              fill="#E0F2FE"
              stroke="#0369A1"
              strokeWidth="2"
            />
            {/* Side Cabin Windows */}
            <rect x="578" y="84" width="44" height="18" rx="5" fill="#FEF9C3" />
            <rect x="634" y="84" width="44" height="18" rx="5" fill="#FEF9C3" />
            <rect x="690" y="84" width="40" height="18" rx="5" fill="#FEF9C3" />
            {/* Headlight Beam when Engine Ignited */}
            {engineStarted && (
              <polygon
                points="844,114 955,94 955,134"
                fill="#FEF08A"
                opacity="0.45"
              />
            )}
            <circle cx="836" cy="116" r="5" fill={engineStarted ? '#FEF08A' : '#CBD5E1'} />
            {/* Locomotive Wheels */}
            <circle cx="590" cy="130" r="7" fill="#1E293B" stroke="#CBD5E1" strokeWidth="2.5" />
            <circle cx="645" cy="130" r="7" fill="#1E293B" stroke="#CBD5E1" strokeWidth="2.5" />
            <circle cx="770" cy="130" r="7" fill="#1E293B" stroke="#CBD5E1" strokeWidth="2.5" />
            {/* Digital Engine Badge */}
            <rect x="576" y="106" width="110" height="18" rx="6" fill="#0F172A" opacity="0.85" />
            <text
              x="631"
              y="119"
              textAnchor="middle"
              fill="#38BDF8"
              fontSize="10"
              fontWeight="800"
              fontFamily="IBM Plex Mono, monospace"
            >
              NUM-EXP 03
            </text>
          </g>
        </svg>

        {/* Compact Telemetry Strip overlaid neatly at top-right */}
        <div className="px-4 py-2.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-semibold">
            <TrainFront className="w-4 h-4 text-sky-400" />
            <span>
              {lang === 'vi' ? `Cảnh quan tuyến: ${scene.zoneVi}` : `Route Sector: ${scene.zoneEn}`}
            </span>
          </div>
          <div className="flex items-center gap-4 font-math tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-amber-300 font-bold">
              <Gauge className="w-3.5 h-3.5" />
              {speedDisplay} km/h
            </span>
            <span className="text-emerald-300 font-bold">
              {completedTaskIds.length}/21 {lang === 'vi' ? 'thao tác' : 'tasks'}
            </span>
          </div>
        </div>
      </div>

      {/* 7-Stage Interactive Train Car Selector */}
      <div className="p-3 bg-slate-50 border-t border-slate-200 overflow-x-auto">
        <div className="flex items-stretch gap-2 min-w-[680px]">
          {stages.map((st, idx) => {
            const prevDone =
              idx === 0 || completedSystemIds.includes(stages[idx - 1].id);
            const isDone = completedSystemIds.includes(st.id);
            const isActive = st.id === activeStageId;
            const doneCount = st.tasks.filter((t) => completedTaskIds.includes(t.id)).length;

            return (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  if (!prevDone) {
                    audioManager.play('incorrect');
                    return;
                  }
                  onSelectStage(st.id);
                }}
                className={`flex-1 min-w-[92px] p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                  isActive
                    ? 'border-sky-600 bg-sky-50 shadow-xs'
                    : isDone
                    ? 'border-emerald-300 bg-emerald-50/70 hover:bg-emerald-50'
                    : prevDone
                    ? 'border-slate-200 bg-white hover:border-sky-300'
                    : 'border-slate-200 bg-slate-100 opacity-65 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-math text-[11px] font-extrabold text-slate-500">
                    {st.id === 'grand-challenge' ? 'FINAL' : `HT ${st.orderNum}`}
                  </span>
                  {isDone ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : !prevDone ? (
                    <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  ) : st.id === 'grand-challenge' ? (
                    <Flag className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  ) : null}
                </div>
                <div className="text-xs font-bold text-slate-900 mt-1 line-clamp-1">
                  {st.id === 'grand-challenge'
                    ? lang === 'vi'
                      ? 'Thử thách cuối'
                      : 'Grand Finale'
                    : lang === 'vi'
                    ? st.nameVi.replace(/^Hệ thống \d+:\s*/, '')
                    : st.nameEn.replace(/^System \d+:\s*/, '')}
                </div>
                <div className="font-math tabular-nums text-[11px] text-slate-500 mt-0.5">
                  {doneCount}/{st.tasks.length}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
