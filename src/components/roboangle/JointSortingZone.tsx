import { useState } from 'react';
import { Check, Eye, RotateCcw } from 'lucide-react';
import { audioManager } from '../../services/audioManager.ts';
import type { AngleCategory, Language } from '../../types.ts';

interface JointItem {
  id: string;
  label: string;
  deg: number;
  tiltDeg: number;
}

interface JointSortingZoneProps {
  lang: Language;
  config: { joints: JointItem[] };
  alreadySolved: boolean;
  submitting: boolean;
  onSubmitAnswer: (answer: { placements: Record<string, string> }) => void;
}

const BINS: Array<{
  id: Exclude<AngleCategory, 'right'>;
  titleVi: string;
  titleEn: string;
  descVi: string;
  descEn: string;
  colorClass: string;
  headerClass: string;
}> = [
  {
    id: 'acute',
    titleVi: 'Góc nhọn',
    titleEn: 'Acute Angle',
    descVi: 'Bé hơn góc vuông (< 90°)',
    descEn: 'Smaller than 90°',
    colorClass: 'border-cyan-300 bg-cyan-50/70',
    headerClass: 'bg-cyan-600 text-white',
  },
  {
    id: 'obtuse',
    titleVi: 'Góc tù',
    titleEn: 'Obtuse Angle',
    descVi: 'Lớn hơn góc vuông, bé hơn góc bẹt',
    descEn: 'Between 90° and 180°',
    colorClass: 'border-orange-300 bg-orange-50/70',
    headerClass: 'bg-orange-500 text-white',
  },
  {
    id: 'straight',
    titleVi: 'Góc bẹt',
    titleEn: 'Straight Angle',
    descVi: 'Bằng 2 góc vuông (180°)',
    descEn: 'Straight line (180°)',
    colorClass: 'border-violet-300 bg-violet-50/70',
    headerClass: 'bg-violet-600 text-white',
  },
];

function JointSvgPreview({
  deg,
  tiltDeg,
  showRightAngleHelper,
}: {
  deg: number;
  tiltDeg: number;
  showRightAngleHelper: boolean;
}) {
  const cx = 60;
  const cy = 62;
  const len = 40;
  const r1 = (-tiltDeg * Math.PI) / 180;
  const r2 = (-(tiltDeg + deg) * Math.PI) / 180;
  const r90 = (-(tiltDeg + 90) * Math.PI) / 180;

  const x1 = cx + len * Math.cos(r1);
  const y1 = cy + len * Math.sin(r1);
  const x2 = cx + len * Math.cos(r2);
  const y2 = cy + len * Math.sin(r2);

  const arcR = 16;
  const ax1 = cx + arcR * Math.cos(r1);
  const ay1 = cy + arcR * Math.sin(r1);
  const ax2 = cx + arcR * Math.cos(r2);
  const ay2 = cy + arcR * Math.sin(r2);

  const hx = cx + 36 * Math.cos(r90);
  const hy = cy + 36 * Math.sin(r90);

  return (
    <svg viewBox="0 0 120 90" className="w-full h-20">
      {showRightAngleHelper && (
        <g opacity="0.85">
          <line x1={cx} y1={cy} x2={hx} y2={hy} stroke="#10b981" strokeWidth="2" strokeDasharray="3 3" />
          <line
            x1={cx}
            y1={cy}
            x2={cx + 36 * Math.cos(r1)}
            y2={cy + 36 * Math.sin(r1)}
            stroke="#10b981"
            strokeWidth="2"
            strokeDasharray="3 3"
          />
        </g>
      )}
      <path
        d={`M ${ax1} ${ay1} A ${arcR} ${arcR} 0 0 0 ${ax2} ${ay2}`}
        fill="none"
        stroke="#f97316"
        strokeWidth="2.5"
      />
      <line x1={cx} y1={cy} x2={x1} y2={y1} stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round" />
      <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#0284c7" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx={cx} cy={cy} r="5" fill="#f97316" stroke="#ffffff" strokeWidth="1.5" />
    </svg>
  );
}

export function JointSortingZone({
  lang,
  config,
  alreadySolved,
  submitting,
  onSubmitAnswer,
}: JointSortingZoneProps) {
  const initialPlacements = () => {
    if (!alreadySolved) return {};
    const map: Record<string, string> = {};
    for (const j of config.joints) {
      map[j.id] = j.deg < 90 ? 'acute' : j.deg === 180 ? 'straight' : 'obtuse';
    }
    return map;
  };

  const [placements, setPlacements] = useState<Record<string, string>>(initialPlacements);
  const [selectedJointId, setSelectedJointId] = useState<string | null>(null);
  const [draggingJointId, setDraggingJointId] = useState<string | null>(null);
  const [showHelper, setShowHelper] = useState(false);

  const assignJoint = (jointId: string, binId: string) => {
    audioManager.play('assembly');
    setPlacements((prev) => ({ ...prev, [jointId]: binId }));
    setSelectedJointId(null);
  };

  const unassignedJoints = config.joints.filter((j) => !placements[j.id]);
  const allAssigned = config.joints.every((j) => Boolean(placements[j.id]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            audioManager.play('click');
            setShowHelper((v) => !v);
          }}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
            showHelper
              ? 'bg-emerald-600 text-white border-emerald-700'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-emerald-50'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>
            {lang === 'vi'
              ? showHelper
                ? 'Đang bật vạch góc vuông 90°'
                : 'Bật thước so sánh góc vuông 90°'
              : showHelper
              ? '90° Right-Angle Guide ON'
              : 'Show 90° Right-Angle Guide'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            audioManager.play('click');
            setPlacements({});
            setSelectedJointId(null);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'vi' ? 'Xếp lại từ đầu' : 'Reset Bins'}</span>
        </button>
      </div>

      {/* Conveyor Belt Unassigned Joints */}
      <div className="rounded-2xl border border-slate-200 bg-slate-100 p-4 space-y-3">
        <div className="text-xs font-bold text-slate-700">
          {lang === 'vi'
            ? unassignedJoints.length > 0
              ? 'Khớp nối trên băng chuyền (kéo hoặc bấm chọn khớp rồi bấm vào hộp loại góc bên dưới):'
              : 'Tất cả 6 khớp nối đã được xếp vào hộp! Nhấn "Kiểm tra phân loại" để xác nhận.'
            : unassignedJoints.length > 0
            ? 'Joints on conveyor (drag or click a joint, then click a bin below):'
            : 'All 6 joints placed! Press "Verify Sorting" to confirm.'}
        </div>

        {unassignedJoints.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
            {unassignedJoints.map((j) => {
              const selected = selectedJointId === j.id;
              return (
                <button
                  key={j.id}
                  type="button"
                  draggable
                  onDragStart={() => {
                    setDraggingJointId(j.id);
                    audioManager.play('drag_drop');
                  }}
                  onDragEnd={() => setDraggingJointId(null)}
                  onClick={() => {
                    audioManager.play('click');
                    setSelectedJointId((prev) => (prev === j.id ? null : j.id));
                  }}
                  className={`rounded-xl border p-2 bg-white text-center transition-all cursor-grab active:cursor-grabbing ${
                    selected
                      ? 'border-sky-600 ring-2 ring-sky-300 shadow-sm'
                      : 'border-slate-300 hover:border-sky-400'
                  }`}
                >
                  <JointSvgPreview
                    deg={j.deg}
                    tiltDeg={j.tiltDeg}
                    showRightAngleHelper={showHelper}
                  />
                  <div className="text-[11px] font-extrabold text-slate-800 mt-1">{j.label}</div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 3 Angle Category Bins */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {BINS.map((bin) => {
          const binJoints = config.joints.filter((j) => placements[j.id] === bin.id);
          return (
            <div
              key={bin.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (draggingJointId) {
                  assignJoint(draggingJointId, bin.id);
                  setDraggingJointId(null);
                }
              }}
              onClick={() => {
                if (selectedJointId) {
                  assignJoint(selectedJointId, bin.id);
                }
              }}
              className={`rounded-2xl border-2 overflow-hidden transition-all min-h-[175px] flex flex-col ${
                bin.colorClass
              } ${selectedJointId ? 'ring-2 ring-sky-400/70 cursor-pointer' : ''}`}
            >
              <div className={`px-3.5 py-2.5 ${bin.headerClass}`}>
                <div className="font-display font-extrabold text-sm">
                  {lang === 'vi' ? bin.titleVi : bin.titleEn}
                </div>
                <div className="text-[11px] opacity-90">
                  {lang === 'vi' ? bin.descVi : bin.descEn}
                </div>
              </div>

              <div className="p-2.5 flex-1 grid grid-cols-2 gap-2 content-start">
                {binJoints.map((j) => (
                  <button
                    key={j.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      audioManager.play('click');
                      setPlacements((prev) => {
                        const next = { ...prev };
                        delete next[j.id];
                        return next;
                      });
                    }}
                    title={lang === 'vi' ? 'Bấm để đưa lại băng chuyền' : 'Click to remove'}
                    className="rounded-xl border border-slate-200 bg-white p-1.5 text-center hover:border-rose-300 cursor-pointer"
                  >
                    <JointSvgPreview
                      deg={j.deg}
                      tiltDeg={j.tiltDeg}
                      showRightAngleHelper={showHelper}
                    />
                    <div className="text-[10px] font-extrabold text-slate-700">{j.label} ×</div>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={submitting || !allAssigned}
          onClick={() => onSubmitAnswer({ placements })}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
        >
          <Check className="w-4 h-4" />
          <span>
            {submitting
              ? lang === 'vi'
                ? 'Đang kiểm tra...'
                : 'Checking...'
              : lang === 'vi'
              ? 'Kiểm tra phân loại khớp'
              : 'Verify Joint Sorting'}
          </span>
        </button>
      </div>
    </div>
  );
}
