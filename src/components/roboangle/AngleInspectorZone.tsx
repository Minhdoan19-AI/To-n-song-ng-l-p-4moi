import { useState } from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import { audioManager } from '../../services/audioManager.ts';
import type { Language } from '../../types.ts';

interface InspectorCase {
  id: string;
  robotNameVi: string;
  robotNameEn: string;
  deg: number;
  wrongLabelVi: string;
  wrongLabelEn: string;
}

interface AngleInspectorZoneProps {
  lang: Language;
  config: { cases: InspectorCase[] };
  alreadySolved: boolean;
  submitting: boolean;
  onSubmitAnswer: (answer: { selections: Record<string, string> }) => void;
}

const ANGLE_OPTIONS = [
  { id: 'acute', labelVi: 'Góc nhọn', labelEn: 'Acute angle' },
  { id: 'right', labelVi: 'Góc vuông', labelEn: 'Right angle' },
  { id: 'obtuse', labelVi: 'Góc tù', labelEn: 'Obtuse angle' },
  { id: 'straight', labelVi: 'Góc bẹt', labelEn: 'Straight angle' },
];

export function AngleInspectorZone({
  lang,
  config,
  alreadySolved,
  submitting,
  onSubmitAnswer,
}: AngleInspectorZoneProps) {
  const initial = () => {
    if (!alreadySolved) return {};
    const map: Record<string, string> = {};
    for (const c of config.cases) {
      map[c.id] = c.deg < 90 ? 'acute' : c.deg === 90 ? 'right' : c.deg === 180 ? 'straight' : 'obtuse';
    }
    return map;
  };

  const [selections, setSelections] = useState<Record<string, string>>(initial);

  const allPicked = config.cases.every((c) => Boolean(selections[c.id]));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {config.cases.map((c) => {
          const cx = 100;
          const cy = 96;
          const len = 62;
          const rad = (-c.deg * Math.PI) / 180;
          const x2 = cx + len * Math.cos(rad);
          const y2 = cy + len * Math.sin(rad);
          const arcR = 24;
          const ax2 = cx + arcR * Math.cos(rad);
          const ay2 = cy + arcR * Math.sin(rad);

          return (
            <div
              key={c.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="text-xs font-extrabold text-slate-900">
                  {lang === 'vi' ? c.robotNameVi : c.robotNameEn}
                </div>

                <div className="rounded-xl bg-slate-900 p-2">
                  <svg viewBox="0 0 200 120" className="w-full h-28">
                    <path
                      d={`M ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 0 0 ${ax2} ${ay2}`}
                      fill="none"
                      stroke="#fb923c"
                      strokeWidth="2.5"
                    />
                    <line x1={cx} y1={cy} x2={cx + len} y2={cy} stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
                    <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
                    <circle cx={cx} cy={cy} r="5" fill="#f97316" stroke="#fff" strokeWidth="1.5" />
                    <text x="18" y="28" fill="#fde047" fontSize="18" fontWeight="900">
                      {c.deg}°
                    </text>
                  </svg>
                </div>

                <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'vi' ? 'Nhãn sai:' : 'Wrong tag:'}{' '}
                    <span className="line-through">
                      {lang === 'vi' ? c.wrongLabelVi : c.wrongLabelEn}
                    </span>
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-slate-600">
                  {lang === 'vi' ? 'Chọn nhãn đúng:' : 'Pick accurate label:'}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {ANGLE_OPTIONS.map((opt) => {
                    const active = selections[c.id] === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          audioManager.play('assembly');
                          setSelections((prev) => ({ ...prev, [c.id]: opt.id }));
                        }}
                        className={`px-2.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-emerald-50'
                        }`}
                      >
                        {lang === 'vi' ? opt.labelVi : opt.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={submitting || !allPicked}
          onClick={() => onSubmitAnswer({ selections })}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
        >
          <Check className="w-4 h-4" />
          <span>
            {submitting
              ? lang === 'vi'
                ? 'Đang kiểm tra...'
                : 'Checking...'
              : lang === 'vi'
              ? 'Xác nhận sửa lỗi lắp ráp'
              : 'Submit Inspector Fixes'}
          </span>
        </button>
      </div>
    </div>
  );
}
