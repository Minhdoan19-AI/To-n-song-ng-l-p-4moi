import { useState } from 'react';
import { Wrench } from 'lucide-react';
import { audioManager } from '../../services/audioManager.ts';
import type { Language } from '../../types.ts';

interface AngleRepairConfig {
  vertexLabel: string;
  ray1Label: string;
  ray2Label: string;
  measureDeg: number;
  brokenGaugeText: string;
  vertexOptions: string[];
  sideOptions: string[];
  unitOptions: string[];
  gaugeFixOptions: string[];
}

interface AngleRepairBenchProps {
  lang: Language;
  config: AngleRepairConfig;
  alreadySolved: boolean;
  submitting: boolean;
  onSubmitAnswer: (answer: {
    vertex: string;
    sides: string[];
    unit: string;
    gaugeFix: string;
  }) => void;
}

export function AngleRepairBench({
  lang,
  config,
  alreadySolved,
  submitting,
  onSubmitAnswer,
}: AngleRepairBenchProps) {
  const [vertex, setVertex] = useState<string>(alreadySolved ? config.vertexLabel : '');
  const [sides, setSides] = useState<string[]>(
    alreadySolved ? [`${config.vertexLabel}${config.ray1Label}`, `${config.vertexLabel}${config.ray2Label}`] : []
  );
  const [unit, setUnit] = useState<string>(alreadySolved ? '°' : '');
  const [gaugeFix, setGaugeFix] = useState<string>(alreadySolved ? '90°' : '');

  const toggleSide = (s: string) => {
    audioManager.play('assembly');
    setSides((prev) => {
      if (prev.includes(s)) return prev.filter((x) => x !== s);
      if (prev.length >= 2) return [prev[1], s];
      return [...prev, s];
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        {/* Blueprint Schematic SVG */}
        <div className="md:col-span-5 rounded-2xl border border-slate-200 bg-slate-900 p-4 text-white">
          <div className="text-xs font-bold text-cyan-300 mb-2 flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5" />
            <span>
              {lang === 'vi' ? 'Bản vẽ góc bị lỗi nhãn' : 'Damaged Angle Schematic'}
            </span>
          </div>
          <svg viewBox="0 0 260 190" className="w-full h-auto">
            <path d="M 55 150 L 220 150" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 55 150 L 145 36" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 92 150 A 37 37 0 0 0 78 121" fill="none" stroke="#fb923c" strokeWidth="3" />
            <circle cx="55" cy="150" r="6" fill="#fb923c" stroke="#fff" strokeWidth="2" />
            <text x="38" y="166" fill="#f8fafc" fontSize="16" fontWeight="800">
              {config.vertexLabel}
            </text>
            <text x="218" y="168" fill="#f8fafc" fontSize="16" fontWeight="800">
              {config.ray1Label}
            </text>
            <text x="148" y="34" fill="#f8fafc" fontSize="16" fontWeight="800">
              {config.ray2Label}
            </text>
            <rect x="148" y="14" width="96" height="32" rx="8" fill="#1e293b" stroke="#f59e0b" />
            <text x="196" y="34" textAnchor="middle" fill="#fde68a" fontSize="12" fontWeight="800">
              {gaugeFix || `${config.brokenGaugeText} (!)`}
            </text>
          </svg>
        </div>

        {/* Repair Slots */}
        <div className="md:col-span-7 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
            <div className="text-xs font-bold text-slate-700">
              {lang === 'vi'
                ? '1. Chọn Đỉnh của góc BAC:'
                : '1. Select Vertex of angle BAC:'}
            </div>
            <div className="flex flex-wrap gap-2">
              {config.vertexOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    audioManager.play('assembly');
                    setVertex(opt);
                  }}
                  className={`min-w-[48px] px-4 py-2 rounded-xl border text-sm font-extrabold transition-colors cursor-pointer ${
                    vertex === opt
                      ? 'bg-sky-600 text-white border-sky-700'
                      : 'bg-white text-slate-800 border-slate-300 hover:bg-sky-50'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
            <div className="text-xs font-bold text-slate-700">
              {lang === 'vi'
                ? '2. Chọn đúng 2 Cạnh của góc BAC:'
                : '2. Select the 2 Sides of angle BAC:'}
            </div>
            <div className="flex flex-wrap gap-2">
              {config.sideOptions.map((opt) => {
                const active = sides.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleSide(opt)}
                    className={`min-w-[56px] px-4 py-2 rounded-xl border text-sm font-extrabold transition-colors cursor-pointer ${
                      active
                        ? 'bg-cyan-600 text-white border-cyan-700'
                        : 'bg-white text-slate-800 border-slate-300 hover:bg-cyan-50'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
              <div className="text-xs font-bold text-slate-700">
                {lang === 'vi' ? '3. Đơn vị đo góc:' : '3. Angle unit:'}
              </div>
              <div className="flex flex-wrap gap-2">
                {config.unitOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      audioManager.play('assembly');
                      setUnit(opt);
                    }}
                    className={`min-w-[46px] px-3 py-2 rounded-xl border text-sm font-extrabold transition-colors cursor-pointer ${
                      unit === opt
                        ? 'bg-orange-500 text-white border-orange-600'
                        : 'bg-white text-slate-800 border-slate-300 hover:bg-orange-50'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
              <div className="text-xs font-bold text-slate-700">
                {lang === 'vi' ? '4. Sửa đồng hồ bị sai đơn vị:' : '4. Fix broken gauge:'}
              </div>
              <div className="flex flex-wrap gap-2">
                {config.gaugeFixOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      audioManager.play('assembly');
                      setGaugeFix(opt);
                    }}
                    className={`px-3 py-2 rounded-xl border text-xs sm:text-sm font-extrabold font-math transition-colors cursor-pointer ${
                      gaugeFix === opt
                        ? 'bg-emerald-600 text-white border-emerald-700'
                        : 'bg-white text-slate-800 border-slate-300 hover:bg-emerald-50'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={submitting}
          onClick={() => onSubmitAnswer({ vertex, sides, unit, gaugeFix })}
          className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
        >
          {submitting
            ? lang === 'vi'
              ? 'Đang kiểm tra...'
              : 'Checking...'
            : lang === 'vi'
            ? 'Hoàn tất sửa bảng thông số'
            : 'Apply Blueprint Repairs'}
        </button>
      </div>
    </div>
  );
}
