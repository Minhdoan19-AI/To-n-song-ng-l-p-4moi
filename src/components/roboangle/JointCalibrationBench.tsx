import { useRef, useState } from 'react';
import { RotateCcw, Sliders } from 'lucide-react';
import { audioManager } from '../../services/audioManager.ts';
import type { Language } from '../../types.ts';

interface JointConfig {
  jointLabelVi: string;
  jointLabelEn: string;
  initialDeg: number;
  targetDeg: number;
  toleranceDeg: number;
  minDeg: number;
  maxDeg: number;
}

interface JointCalibrationBenchProps {
  lang: Language;
  taskId: string;
  config: JointConfig;
  alreadySolved: boolean;
  submitting: boolean;
  onSubmitAnswer: (answer: { angleDeg: number }) => void;
}

export function JointCalibrationBench({
  lang,
  taskId,
  config,
  alreadySolved,
  submitting,
  onSubmitAnswer,
}: JointCalibrationBenchProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [angleDeg, setAngleDeg] = useState<number>(
    alreadySolved ? config.targetDeg : config.initialDeg
  );
  const [dragging, setDragging] = useState(false);

  const cx = 195;
  const cy = 215;
  const armLen = 138;
  const refLen = 152;

  const rad = (-angleDeg * Math.PI) / 180;
  const tipX = cx + armLen * Math.cos(rad);
  const tipY = cy + armLen * Math.sin(rad);

  const arcR = 46;
  const arcX1 = cx + arcR;
  const arcY1 = cy;
  const arcX2 = cx + arcR * Math.cos(rad);
  const arcY2 = cy + arcR * Math.sin(rad);

  const updateAngleFromPointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 420;
    const y = ((clientY - rect.top) / rect.height) * 260;

    let deg = (Math.atan2(-(y - cy), x - cx) * 180) / Math.PI;
    if (deg < -90) deg += 360;
    const clamped = Math.round(Math.max(config.minDeg, Math.min(config.maxDeg, deg)));
    setAngleDeg(clamped);
  };

  const inTarget = Math.abs(angleDeg - config.targetDeg) <= config.toleranceDeg;

  return (
    <div key={taskId} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs font-bold">
            <Sliders className="w-3.5 h-3.5" />
            <span>{lang === 'vi' ? config.jointLabelVi : config.jointLabelEn}</span>
          </span>
          <span
            className={`px-3 py-1 rounded-xl border text-xs font-extrabold font-math tabular-nums ${
              inTarget
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            {lang === 'vi' ? 'Hiện tại' : 'Current'}: {angleDeg}° / {lang === 'vi' ? 'Mục tiêu' : 'Target'}: {config.targetDeg}°
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            audioManager.play('click');
            setAngleDeg(config.initialDeg);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'vi' ? 'Đặt lại khớp' : 'Reset Joint'}</span>
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-900 overflow-hidden select-none">
        <svg
          ref={svgRef}
          viewBox="0 0 420 260"
          className="w-full h-auto max-h-[320px] touch-none"
          onPointerMove={(e) => {
            if (dragging) updateAngleFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            if (dragging) {
              setDragging(false);
              audioManager.play('assembly');
            }
          }}
          onPointerCancel={() => setDragging(false)}
        >
          <defs>
            <pattern id={`cal-grid-${taskId}`} width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(56, 189, 248, 0.14)" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="420" height="260" fill={`url(#cal-grid-${taskId})`} />

          {/* Base Mount */}
          <rect x={cx - 42} y={cy + 6} width="84" height="24" rx="8" fill="#334155" stroke="#64748b" strokeWidth="2" />

          {/* Fixed Horizontal Reference Axis */}
          <line
            x1={cx}
            y1={cy}
            x2={cx + refLen}
            y2={cy}
            stroke="#94a3b8"
            strokeWidth="3"
            strokeDasharray="6 4"
            strokeLinecap="round"
          />
          <text x={cx + refLen + 6} y={cy + 4} fill="#cbd5e1" fontSize="12" fontWeight="700">
            0°
          </text>

          {/* Angle Sector Arc */}
          <path
            d={`M ${cx} ${cy} L ${arcX1} ${arcY1} A ${arcR} ${arcR} 0 0 0 ${arcX2} ${arcY2} Z`}
            fill={inTarget ? 'rgba(16, 185, 129, 0.25)' : 'rgba(56, 189, 248, 0.22)'}
          />
          <path
            d={`M ${arcX1} ${arcY1} A ${arcR} ${arcR} 0 0 0 ${arcX2} ${arcY2}`}
            fill="none"
            stroke={inTarget ? '#34d399' : '#38bdf8'}
            strokeWidth="3"
          />

          {/* Robotic Arm Segment */}
          <line
            x1={cx}
            y1={cy}
            x2={tipX}
            y2={tipY}
            stroke={inTarget ? '#10b981' : '#0ea5e9'}
            strokeWidth="16"
            strokeLinecap="round"
          />
          <line
            x1={cx}
            y1={cy}
            x2={tipX}
            y2={tipY}
            stroke="#e0f2fe"
            strokeWidth="4"
            strokeDasharray="10 8"
            strokeLinecap="round"
          />

          {/* Elbow Joint Hub */}
          <circle cx={cx} cy={cy} r="13" fill="#f97316" stroke="#ffffff" strokeWidth="3" />
          <circle cx={cx} cy={cy} r="4.5" fill="#ffffff" />

          {/* Draggable Arm Tip Handle */}
          <g
            className="cursor-grab active:cursor-grabbing"
            onPointerDown={(e) => {
              e.stopPropagation();
              (e.currentTarget as Element).setPointerCapture(e.pointerId);
              setDragging(true);
              audioManager.play('click');
            }}
          >
            <circle
              cx={tipX}
              cy={tipY}
              r="18"
              fill={inTarget ? 'rgba(16, 185, 129, 0.28)' : 'rgba(249, 115, 22, 0.28)'}
              stroke={inTarget ? '#34d399' : '#fb923c'}
              strokeWidth="2.5"
            />
            <circle cx={tipX} cy={tipY} r="8" fill="#ffffff" />
          </g>

          {/* Live Readout Label */}
          <rect x="16" y="16" width="110" height="44" rx="12" fill="rgba(15, 23, 42, 0.85)" stroke="#38bdf8" />
          <text x="71" y="44" textAnchor="middle" fill="#f8fafc" fontSize="20" fontWeight="800">
            {angleDeg}°
          </text>
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-slate-600 mr-1">
            {lang === 'vi' ? 'Tinh chỉnh góc:' : 'Fine-tune:'}
          </span>
          {[-10, -5, -1, 1, 5, 10].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                audioManager.play('click');
                setAngleDeg((v) => Math.max(config.minDeg, Math.min(config.maxDeg, v + d)));
              }}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-sky-50 text-xs font-bold text-slate-800 font-math tabular-nums cursor-pointer"
            >
              {d > 0 ? `+${d}°` : `${d}°`}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={() => {
            audioManager.play('assembly');
            onSubmitAnswer({ angleDeg });
          }}
          className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
        >
          {submitting
            ? lang === 'vi'
              ? 'Đang kiểm tra...'
              : 'Checking...'
            : lang === 'vi'
            ? 'Khóa góc hiệu chuẩn'
            : 'Lock Calibrated Angle'}
        </button>
      </div>
    </div>
  );
}
