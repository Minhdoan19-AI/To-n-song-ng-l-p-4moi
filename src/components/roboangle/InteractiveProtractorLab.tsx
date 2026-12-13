import { useMemo, useRef, useState } from 'react';
import { CheckCircle2, Move, RotateCcw, RotateCw } from 'lucide-react';
import { audioManager } from '../../services/audioManager.ts';
import type { Language } from '../../types.ts';

interface ProtractorConfig {
  angleName: string;
  vertexLabel: string;
  ray1Label: string;
  ray2Label: string;
  vertexX: number;
  vertexY: number;
  baseAngleDeg: number;
  targetDeg: number;
  toleranceDeg: number;
  centerTolerancePx: number;
  alignToleranceDeg: number;
}

interface InteractiveProtractorLabProps {
  lang: Language;
  taskId: string;
  config: ProtractorConfig;
  alreadySolved: boolean;
  submitting: boolean;
  darkStage?: boolean;
  onSubmitAnswer: (answer: {
    centerDistPx: number;
    baselineDiffDeg: number;
    protractorRotDeg: number;
    measuredDeg: number;
  }) => void;
}

function normalizeDegDelta(a: number, b: number): number {
  const diff = (((a - b) % 360) + 540) % 360 - 180;
  return Math.abs(diff);
}

export function InteractiveProtractorLab({
  lang,
  taskId,
  config,
  alreadySolved,
  submitting,
  darkStage = false,
  onSubmitAnswer,
}: InteractiveProtractorLabProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [px, setPx] = useState<number>(alreadySolved ? config.vertexX : 115);
  const [py, setPy] = useState<number>(alreadySolved ? config.vertexY : 135);
  const [rotDeg, setRotDeg] = useState<number>(alreadySolved ? config.baseAngleDeg : -25);
  const [measuredInput, setMeasuredInput] = useState<string>(
    alreadySolved ? String(config.targetDeg) : ''
  );
  const [dragMode, setDragMode] = useState<'none' | 'move' | 'rotate'>('none');
  const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  const toSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 220, y: 180 };
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 440;
    const y = ((clientY - rect.top) / rect.height) * 300;
    return { x, y };
  };

  const centerDistPx = useMemo(
    () => Math.hypot(px - config.vertexX, py - config.vertexY),
    [px, py, config.vertexX, config.vertexY]
  );

  const baselineDiffDeg = useMemo(() => {
    const d1 = normalizeDegDelta(rotDeg, config.baseAngleDeg);
    const d2 = normalizeDegDelta(rotDeg, config.baseAngleDeg + 180);
    return Math.min(d1, d2);
  }, [rotDeg, config.baseAngleDeg]);

  const isCentered = centerDistPx <= config.centerTolerancePx;
  const isAligned = baselineDiffDeg <= config.alignToleranceDeg;

  const rayLen = 172;
  const rad1 = (-config.baseAngleDeg * Math.PI) / 180;
  const rad2 = (-(config.baseAngleDeg + config.targetDeg) * Math.PI) / 180;
  const r1x = config.vertexX + rayLen * Math.cos(rad1);
  const r1y = config.vertexY + rayLen * Math.sin(rad1);
  const r2x = config.vertexX + rayLen * Math.cos(rad2);
  const r2y = config.vertexY + rayLen * Math.sin(rad2);

  // Small angle arc at vertex
  const arcR = 34;
  const ax1 = config.vertexX + arcR * Math.cos(rad1);
  const ay1 = config.vertexY + arcR * Math.sin(rad1);
  const ax2 = config.vertexX + arcR * Math.cos(rad2);
  const ay2 = config.vertexY + arcR * Math.sin(rad2);
  const largeArc = config.targetDeg > 180 ? 1 : 0;

  const protractorR = 118;

  const ticks = useMemo(() => {
    const arr: Array<{
      deg: number;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      tx: number;
      ty: number;
      major: boolean;
      medium: boolean;
    }> = [];
    for (let d = 0; d <= 180; d += 2) {
      const major = d % 10 === 0;
      const medium = d % 5 === 0 && !major;
      const rad = (-d * Math.PI) / 180;
      const innerR = major ? protractorR - 14 : medium ? protractorR - 10 : protractorR - 6;
      const textR = protractorR - 23;
      arr.push({
        deg: d,
        x1: protractorR * Math.cos(rad),
        y1: protractorR * Math.sin(rad),
        x2: innerR * Math.cos(rad),
        y2: innerR * Math.sin(rad),
        tx: textR * Math.cos(rad),
        ty: textR * Math.sin(rad),
        major,
        medium,
      });
    }
    return arr;
  }, []);

  const handlePointerDownMove = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const pt = toSvgCoords(e.clientX, e.clientY);
    dragOffsetRef.current = { dx: pt.x - px, dy: pt.y - py };
    setDragMode('move');
    audioManager.play('drag_drop');
  };

  const handlePointerDownRotate = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    setDragMode('rotate');
    audioManager.play('click');
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (dragMode === 'none') return;
    const pt = toSvgCoords(e.clientX, e.clientY);
    if (dragMode === 'move') {
      const nx = Math.max(45, Math.min(395, pt.x - dragOffsetRef.current.dx));
      const ny = Math.max(55, Math.min(265, pt.y - dragOffsetRef.current.dy));
      setPx(nx);
      setPy(ny);
    } else if (dragMode === 'rotate') {
      // Handle sits at local 90° (top of protractor), so pointer angle - 90° equals baseline rotDeg
      const pointerDeg = (Math.atan2(-(pt.y - py), pt.x - px) * 180) / Math.PI;
      setRotDeg(Math.round(pointerDeg - 90));
    }
  };

  const handlePointerUp = () => {
    if (dragMode !== 'none') {
      setDragMode('none');
      audioManager.play('drag_drop');
    }
  };

  const handleResetTool = () => {
    audioManager.play('click');
    setPx(115);
    setPy(135);
    setRotDeg(-25);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(measuredInput.trim());
    onSubmitAnswer({
      centerDistPx: Math.round(centerDistPx * 10) / 10,
      baselineDiffDeg: Math.round(baselineDiffDeg * 10) / 10,
      protractorRotDeg: rotDeg,
      measuredDeg: Number.isFinite(numeric) && measuredInput.trim() !== '' ? numeric : NaN,
    });
  };

  const gridStroke = darkStage ? 'rgba(56, 189, 248, 0.16)' : '#e2e8f0';
  const rayStroke = darkStage ? '#38bdf8' : '#0284c7';
  const labelFill = darkStage ? '#f8fafc' : '#0f172a';

  return (
    <div key={taskId} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${
              isCentered
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            {isCentered ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Move className="w-3.5 h-3.5" />}
            <span>
              {lang === 'vi'
                ? isCentered
                  ? `Tâm thước khớp đỉnh ${config.vertexLabel}`
                  : `Đặt tâm thước vào đỉnh ${config.vertexLabel}`
                : isCentered
                ? `Centered on ${config.vertexLabel}`
                : `Center on vertex ${config.vertexLabel}`}
            </span>
          </span>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${
              isAligned
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            {isAligned ? <CheckCircle2 className="w-3.5 h-3.5" /> : <RotateCw className="w-3.5 h-3.5" />}
            <span>
              {lang === 'vi'
                ? isAligned
                  ? `Vạch 0° trùng cạnh ${config.vertexLabel}${config.ray1Label}`
                  : `Xoay 0° trùng cạnh ${config.vertexLabel}${config.ray1Label}`
                : isAligned
                ? `0° aligned with ${config.vertexLabel}${config.ray1Label}`
                : `Align 0° with ray ${config.vertexLabel}${config.ray1Label}`}
            </span>
          </span>
        </div>

        <button
          type="button"
          onClick={handleResetTool}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'vi' ? 'Đặt lại thước' : 'Reset Tool'}</span>
        </button>
      </div>

      {/* Interactive SVG Canvas */}
      <div
        className={`relative rounded-2xl border overflow-hidden select-none ${
          darkStage
            ? 'bg-slate-950 border-cyan-500/40 shadow-inner'
            : 'bg-slate-50 border-slate-200'
        }`}
      >
        <svg
          ref={svgRef}
          viewBox="0 0 440 300"
          className="w-full h-auto max-h-[360px] touch-none"
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          {/* Blueprint Grid */}
          <defs>
            <pattern id={`grid-${taskId}`} width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke={gridStroke} strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="440" height="300" fill={`url(#grid-${taskId})`} />

          {/* Angle Arc */}
          <path
            d={`M ${ax1} ${ay1} A ${arcR} ${arcR} 0 ${largeArc} 0 ${ax2} ${ay2}`}
            fill="none"
            stroke="#f97316"
            strokeWidth="3"
          />

          {/* Ray 1 */}
          <line
            x1={config.vertexX}
            y1={config.vertexY}
            x2={r1x}
            y2={r1y}
            stroke={rayStroke}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Ray 2 */}
          <line
            x1={config.vertexX}
            y1={config.vertexY}
            x2={r2x}
            y2={r2y}
            stroke={rayStroke}
            strokeWidth="3.5"
            strokeLinecap="round"
          />

          {/* Vertex & Point Labels */}
          <circle
            cx={config.vertexX}
            cy={config.vertexY}
            r="5.5"
            fill="#f97316"
            stroke="#ffffff"
            strokeWidth="2"
          />
          <text
            x={config.vertexX - 14}
            y={config.vertexY + 18}
            fill={labelFill}
            fontSize="15"
            fontWeight="800"
          >
            {config.vertexLabel}
          </text>
          <text
            x={r1x + (r1x >= config.vertexX ? 6 : -16)}
            y={r1y + (r1y >= config.vertexY ? 14 : -6)}
            fill={labelFill}
            fontSize="15"
            fontWeight="800"
          >
            {config.ray1Label}
          </text>
          <text
            x={r2x + (r2x >= config.vertexX ? 6 : -16)}
            y={r2y + (r2y >= config.vertexY ? 14 : -6)}
            fill={labelFill}
            fontSize="15"
            fontWeight="800"
          >
            {config.ray2Label}
          </text>

          {/* Draggable & Rotatable Semi-Circular Protractor */}
          <g transform={`translate(${px}, ${py}) rotate(${-rotDeg})`}>
            {/* Semi-circle translucent body */}
            <path
              d={`M ${-protractorR} 0 A ${protractorR} ${protractorR} 0 0 1 ${protractorR} 0 Z`}
              fill="rgba(224, 242, 254, 0.58)"
              stroke="#0369a1"
              strokeWidth="2"
              className="cursor-grab active:cursor-grabbing"
              onPointerDown={handlePointerDownMove}
            />
            {/* Inner cutout arc */}
            <path
              d={`M -62 0 A 62 62 0 0 1 62 0 Z`}
              fill="rgba(255, 255, 255, 0.35)"
              stroke="#38bdf8"
              strokeWidth="1"
              strokeDasharray="3 3"
              className="cursor-grab active:cursor-grabbing"
              onPointerDown={handlePointerDownMove}
            />
            {/* Baseline 0° - 180° */}
            <line
              x1={-protractorR}
              y1={0}
              x2={protractorR}
              y2={0}
              stroke="#0c4a6e"
              strokeWidth="2"
              pointerEvents="none"
            />
            {/* 90° Center Vertical Line */}
            <line
              x1={0}
              y1={0}
              x2={0}
              y2={-protractorR}
              stroke="rgba(12, 74, 110, 0.35)"
              strokeWidth="1.2"
              strokeDasharray="4 3"
              pointerEvents="none"
            />

            {/* Degree Ticks & Numbers */}
            {ticks.map((t) => (
              <g key={t.deg} pointerEvents="none">
                <line
                  x1={t.x1}
                  y1={t.y1}
                  x2={t.x2}
                  y2={t.y2}
                  stroke={t.major ? '#0c4a6e' : '#0284c7'}
                  strokeWidth={t.major ? 1.6 : t.medium ? 1.1 : 0.7}
                />
                {t.major && t.deg % 20 === 0 && (
                  <text
                    x={t.tx}
                    y={t.ty + 3}
                    textAnchor="middle"
                    fill="#0c4a6e"
                    fontSize="8.5"
                    fontWeight="800"
                  >
                    {t.deg}
                  </text>
                )}
              </g>
            ))}

            {/* 0° Highlight Label on right ray */}
            <text x={protractorR - 14} y={-5} fill="#b91c1c" fontSize="9.5" fontWeight="900" pointerEvents="none">
              0°
            </text>

            {/* Center Target Handle */}
            <g className="cursor-grab active:cursor-grabbing" onPointerDown={handlePointerDownMove}>
              <circle
                cx={0}
                cy={0}
                r={14}
                fill="rgba(239, 68, 68, 0.16)"
                stroke="#ef4444"
                strokeWidth="1.5"
              />
              <circle cx={0} cy={0} r={4} fill="#ef4444" />
            </g>

            {/* Rotation Handle at top (90° stem) */}
            <g className="cursor-pointer" onPointerDown={handlePointerDownRotate}>
              <line x1={0} y1={-protractorR} x2={0} y2={-protractorR - 18} stroke="#f97316" strokeWidth="2.5" />
              <circle
                cx={0}
                cy={-protractorR - 20}
                r={11}
                fill="#f97316"
                stroke="#ffffff"
                strokeWidth="2"
              />
              <circle cx={0} cy={-protractorR - 20} r={3.5} fill="#ffffff" />
            </g>
          </g>
        </svg>
      </div>

      {/* Fine Rotation Controls + Degree Submission */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-slate-600 mr-1">
            {lang === 'vi' ? 'Xoay thước:' : 'Rotate:'}
          </span>
          {[-5, -1, 1, 5].map((delta) => (
            <button
              key={delta}
              type="button"
              onClick={() => {
                audioManager.play('click');
                setRotDeg((r) => r + delta);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-sky-50 text-xs font-bold text-slate-800 font-math tabular-nums cursor-pointer"
            >
              {delta > 0 ? `+${delta}°` : `${delta}°`}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
          <label className="text-xs sm:text-sm font-bold text-slate-800">
            {lang === 'vi' ? `Số đo góc ${config.angleName}:` : `Measure of ∠${config.angleName}:`}
          </label>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={0}
              max={180}
              step={1}
              value={measuredInput}
              onChange={(e) => setMeasuredInput(e.target.value)}
              placeholder="?"
              className="w-24 px-3 py-2 rounded-xl border border-slate-300 bg-white text-center font-math tabular-nums font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <span className="font-math font-extrabold text-slate-700 text-lg">°</span>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
          >
            {submitting
              ? lang === 'vi'
                ? 'Đang kiểm tra...'
                : 'Checking...'
              : lang === 'vi'
              ? 'Xác nhận kết quả'
              : 'Verify Angle'}
          </button>
        </form>
      </div>
    </div>
  );
}
