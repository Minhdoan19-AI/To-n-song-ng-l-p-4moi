import { useState } from 'react';
import type { Language } from '../types.ts';

interface PeriodColumn {
  key: string;
  period: 'millions' | 'thousands' | 'ones';
  placeVi: string;
  placeEn: string;
  digit: string;
  placeValueText?: string;
}

const PERIOD_STYLES = {
  millions: {
    headerBg: 'bg-violet-600 text-white border-violet-500',
    subBg: 'bg-violet-50 text-violet-900 border-violet-200',
    cellActive: 'bg-violet-100 ring-2 ring-inset ring-violet-500 text-violet-950',
    badge: 'bg-violet-100 text-violet-800 border-violet-300',
    labelVi: 'Lớp triệu',
    labelEn: 'Millions period',
  },
  thousands: {
    headerBg: 'bg-sky-600 text-white border-sky-500',
    subBg: 'bg-sky-50 text-sky-900 border-sky-200',
    cellActive: 'bg-sky-100 ring-2 ring-inset ring-sky-500 text-sky-950',
    badge: 'bg-sky-100 text-sky-800 border-sky-300',
    labelVi: 'Lớp nghìn',
    labelEn: 'Thousands period',
  },
  ones: {
    headerBg: 'bg-emerald-600 text-white border-emerald-500',
    subBg: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    cellActive: 'bg-emerald-100 ring-2 ring-inset ring-emerald-500 text-emerald-950',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    labelVi: 'Lớp đơn vị',
    labelEn: 'Ones period',
  },
} as const;

export function PeriodPlaceTableVisual({
  visualData,
  lang,
}: {
  visualData: any;
  lang: Language;
}) {
  const data = visualData.data || {};
  const columns = (data.columns || []) as PeriodColumn[];
  const highlightKey = data.highlightKey as string | undefined;
  const hidePlaceHeaders = Boolean(data.hidePlaceHeaders);
  const hidePeriodHeaders = Boolean(data.hidePeriodHeaders);
  const hideInspectInfo = Boolean(data.hideInspectInfo);
  const [selectedKey, setSelectedKey] = useState<string | null>(highlightKey || null);

  // Group columns consecutively by period for colSpan
  const periodGroups: Array<{ period: PeriodColumn['period']; count: number }> = [];
  for (const col of columns) {
    const last = periodGroups[periodGroups.length - 1];
    if (last && last.period === col.period) {
      last.count += 1;
    } else {
      periodGroups.push({ period: col.period, count: 1 });
    }
  }

  const activeCol = columns.find((c) => c.key === selectedKey) || null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs sm:text-sm font-bold text-slate-800">
          {lang === 'vi' ? visualData.titleVi : visualData.titleEn}
        </p>
        {!hideInspectInfo && (
          <span className="text-[11px] font-semibold text-sky-700">
            {lang === 'vi'
              ? 'Chạm vào chữ số để làm nổi bật hàng và lớp'
              : 'Tap a digit to highlight its place and period'}
          </span>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[540px] border-collapse bg-white rounded-xl overflow-hidden border border-slate-200 shadow-2xs">
          <thead>
            {!hidePeriodHeaders && (
              <tr>
                {periodGroups.map((grp, idx) => {
                  const st = PERIOD_STYLES[grp.period];
                  return (
                    <th
                      key={`${grp.period}-${idx}`}
                      colSpan={grp.count}
                      className={`py-2 px-2 text-center text-xs sm:text-sm font-extrabold border-r last:border-r-0 ${st.headerBg}`}
                    >
                      <div>{st.labelVi}</div>
                      <div className="text-[11px] font-medium opacity-90">{st.labelEn}</div>
                    </th>
                  );
                })}
              </tr>
            )}
            <tr>
              {columns.map((col) => {
                const st = PERIOD_STYLES[col.period];
                const isSelected = activeCol?.key === col.key;
                return (
                  <th
                    key={col.key}
                    className={`py-2 px-1.5 text-center text-[11px] sm:text-xs font-bold border-b border-r last:border-r-0 transition-colors ${
                      isSelected ? st.cellActive : st.subBg
                    }`}
                  >
                    {hidePlaceHeaders ? (
                      <span className="font-math text-slate-400">?</span>
                    ) : (
                      <>
                        <div>{col.placeVi}</div>
                        <div className="text-[10px] font-medium opacity-80">{col.placeEn}</div>
                      </>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            <tr>
              {columns.map((col) => {
                const st = PERIOD_STYLES[col.period];
                const isSelected = activeCol?.key === col.key;
                const isEmpty = col.digit === '' || col.digit === '·';
                return (
                  <td
                    key={col.key}
                    className={`p-0 border-r last:border-r-0 border-slate-200 text-center transition-colors ${
                      isSelected ? st.cellActive : 'bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedKey((prev) => (prev === col.key ? null : col.key))
                      }
                      className="w-full py-3.5 px-2 font-math text-xl sm:text-2xl font-extrabold text-slate-900 hover:bg-slate-50/70 transition-colors cursor-pointer"
                    >
                      {isEmpty ? '·' : col.digit}
                    </button>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>

      {activeCol && !hideInspectInfo && (
        <div
          className={`flex flex-wrap items-center gap-2 px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold ${
            PERIOD_STYLES[activeCol.period].badge
          }`}
        >
          <span>
            {lang === 'vi' ? 'Chữ số đang chọn:' : 'Selected digit:'}{' '}
            <strong className="font-math text-base">{activeCol.digit}</strong>
          </span>
          {!hidePlaceHeaders && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {lang === 'vi'
                  ? `Hàng: ${activeCol.placeVi}`
                  : `Place: ${activeCol.placeEn}`}
              </span>
            </>
          )}
          {!hidePeriodHeaders && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {lang === 'vi'
                  ? `Lớp: ${PERIOD_STYLES[activeCol.period].labelVi}`
                  : `Period: ${PERIOD_STYLES[activeCol.period].labelEn}`}
              </span>
            </>
          )}
          {activeCol.placeValueText && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-math">
                {lang === 'vi'
                  ? `Giá trị: ${activeCol.placeValueText}`
                  : `Value: ${activeCol.placeValueText}`}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function DigitCardsVisual({
  visualData,
  lang,
}: {
  visualData: any;
  lang: Language;
}) {
  const data = visualData.data || {};
  const cards = (data.cards || []) as Array<{
    text: string;
    labelVi?: string;
    labelEn?: string;
    tone?: 'sky' | 'emerald' | 'violet' | 'amber' | 'rose';
  }>;
  const equationText = data.equationText as string | undefined;

  const toneMap: Record<string, string> = {
    sky: 'bg-sky-50 border-sky-300 text-sky-900',
    emerald: 'bg-emerald-50 border-emerald-300 text-emerald-900',
    violet: 'bg-violet-50 border-violet-300 text-violet-900',
    amber: 'bg-amber-50 border-amber-300 text-amber-900',
    rose: 'bg-rose-50 border-rose-300 text-rose-900',
  };

  return (
    <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 sm:p-5 space-y-3">
      <p className="text-xs sm:text-sm font-bold text-indigo-900">
        {lang === 'vi' ? visualData.titleVi : visualData.titleEn}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-2.5 py-2">
        {cards.map((c, idx) => (
          <div
            key={idx}
            className={`px-3.5 py-2.5 rounded-xl border-2 text-center shadow-2xs ${
              toneMap[c.tone || 'sky']
            }`}
          >
            <div className="font-math text-lg sm:text-xl font-extrabold">{c.text}</div>
            {(c.labelVi || c.labelEn) && (
              <div className="text-[11px] font-semibold opacity-80 mt-0.5">
                {lang === 'vi' ? c.labelVi : c.labelEn}
              </div>
            )}
          </div>
        ))}
      </div>

      {equationText && (
        <div className="text-center font-math text-sm sm:text-base font-bold text-slate-800 bg-white rounded-xl py-2 px-3 border border-indigo-100">
          {equationText}
        </div>
      )}
    </div>
  );
}

export function RoundingNumberLineVisual({
  visualData,
  lang,
}: {
  visualData: any;
  lang: Language;
}) {
  const data = visualData.data || {};
  const minVal = Number(data.minVal ?? 0);
  const maxVal = Number(data.maxVal ?? 100000);
  const midVal = Math.round((minVal + maxVal) / 2);
  const targetVal = Number(data.targetVal ?? midVal);
  const targetLabel = String(data.targetLabel || targetVal.toLocaleString('en-US').replace(/,/g, ' '));
  const minLabel = String(data.minLabel || minVal.toLocaleString('en-US').replace(/,/g, ' '));
  const midLabel = String(data.midLabel || midVal.toLocaleString('en-US').replace(/,/g, ' '));
  const maxLabel = String(data.maxLabel || maxVal.toLocaleString('en-US').replace(/,/g, ' '));
  const showArrow = Boolean(data.showArrow);
  const roundDirection = data.roundDirection as 'up' | 'down' | undefined;

  const xStart = 60;
  const xEnd = 540;
  const ratio = Math.max(0, Math.min(1, (targetVal - minVal) / Math.max(1, maxVal - minVal)));
  const xTarget = xStart + ratio * (xEnd - xStart);
  const xMid = (xStart + xEnd) / 2;
  const arrowEndX = roundDirection === 'up' ? xEnd : xStart;

  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 sm:p-5 space-y-2.5">
      <p className="text-xs sm:text-sm font-bold text-amber-900">
        {lang === 'vi' ? visualData.titleVi : visualData.titleEn}
      </p>

      <svg
        viewBox="0 0 600 155"
        className="w-full h-auto bg-white rounded-xl border border-amber-100"
        aria-label={lang === 'vi' ? visualData.titleVi : visualData.titleEn}
      >
        {/* Main axis */}
        <line x1={xStart - 18} y1="92" x2={xEnd + 18} y2="92" stroke="#64748B" strokeWidth="3.5" strokeLinecap="round" />

        {/* Minor 10,000 ticks */}
        {Array.from({ length: 11 }, (_, i) => {
          const tx = xStart + (i / 10) * (xEnd - xStart);
          const isMajor = i === 0 || i === 10;
          const isMid = i === 5;
          return (
            <line
              key={i}
              x1={tx}
              y1={isMajor ? 76 : isMid ? 80 : 85}
              x2={tx}
              y2={isMajor ? 108 : isMid ? 104 : 99}
              stroke={isMajor ? '#0284C7' : isMid ? '#64748B' : '#CBD5E1'}
              strokeWidth={isMajor ? 3.5 : isMid ? 2.5 : 2}
              strokeDasharray={isMid ? '4 2' : undefined}
            />
          );
        })}

        {/* Directional rounding arc */}
        {showArrow && roundDirection && (
          <>
            <path
              d={`M ${xTarget} 76 Q ${(xTarget + arrowEndX) / 2} 28 ${arrowEndX} 72`}
              fill="none"
              stroke={roundDirection === 'up' ? '#059669' : '#0284C7'}
              strokeWidth="3"
              strokeDasharray="6 4"
            />
            <polygon
              points={
                roundDirection === 'up'
                  ? `${arrowEndX},76 ${arrowEndX - 10},66 ${arrowEndX - 2},61`
                  : `${arrowEndX},76 ${arrowEndX + 10},66 ${arrowEndX + 2},61`
              }
              fill={roundDirection === 'up' ? '#059669' : '#0284C7'}
            />
          </>
        )}

        {/* Target point */}
        <circle cx={xTarget} cy="92" r="8.5" fill="#F97316" stroke="#FFFFFF" strokeWidth="2.5" />
        <rect x={xTarget - 48} y="24" width="96" height="28" rx="8" fill="#FFF7ED" stroke="#F97316" strokeWidth="2" />
        <text
          x={xTarget}
          y="43"
          textAnchor="middle"
          fill="#C2410C"
          fontSize="13.5"
          fontWeight="800"
          fontFamily="IBM Plex Mono, monospace"
        >
          {targetLabel}
        </text>
        <line x1={xTarget} y1="52" x2={xTarget} y2="82" stroke="#F97316" strokeWidth="2" />

        {/* Labels */}
        <text x={xStart} y="132" textAnchor="middle" fill="#0369A1" fontSize="13.5" fontWeight="800" fontFamily="IBM Plex Mono, monospace">
          {minLabel}
        </text>
        <text x={xMid} y="132" textAnchor="middle" fill="#64748B" fontSize="12" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
          {midLabel}
        </text>
        <text x={xEnd} y="132" textAnchor="middle" fill="#047857" fontSize="13.5" fontWeight="800" fontFamily="IBM Plex Mono, monospace">
          {maxLabel}
        </text>
      </svg>
    </div>
  );
}

export function ComparePlaceTableVisual({
  visualData,
  lang,
}: {
  visualData: any;
  lang: Language;
}) {
  const data = visualData.data || {};
  const headers = (data.headers || []) as Array<{ placeVi: string; placeEn: string; period: 'millions' | 'thousands' | 'ones' }>;
  const num1Digits = (data.num1Digits || []) as string[];
  const num2Digits = (data.num2Digits || []) as string[];
  const diffColIndex = typeof data.diffColIndex === 'number' ? data.diffColIndex : -1;

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 sm:p-5 space-y-3">
      <p className="text-xs sm:text-sm font-bold text-emerald-900">
        {lang === 'vi' ? visualData.titleVi : visualData.titleEn}
      </p>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[460px] border-collapse bg-white rounded-xl overflow-hidden border border-slate-200">
          <thead>
            <tr>
              {headers.map((h, i) => {
                const st = PERIOD_STYLES[h.period];
                const isDiff = i === diffColIndex;
                return (
                  <th
                    key={i}
                    className={`py-2 px-1.5 text-center text-[11px] font-bold border-b border-r last:border-r-0 ${
                      isDiff ? 'bg-amber-100 text-amber-900 border-amber-300' : st.subBg
                    }`}
                  >
                    <div>{lang === 'vi' ? h.placeVi : h.placeEn}</div>
                    {isDiff && (
                      <div className="text-[10px] text-orange-700 font-extrabold mt-0.5">↓</div>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-slate-100">
              {num1Digits.map((d, i) => (
                <td
                  key={i}
                  className={`py-3 px-2 text-center font-math text-xl font-extrabold border-r last:border-r-0 border-slate-200 ${
                    i === diffColIndex ? 'bg-amber-50 text-orange-700' : 'text-slate-900'
                  }`}
                >
                  {d === '' ? '·' : d}
                </td>
              ))}
            </tr>
            <tr>
              {num2Digits.map((d, i) => (
                <td
                  key={i}
                  className={`py-3 px-2 text-center font-math text-xl font-extrabold border-r last:border-r-0 border-slate-200 ${
                    i === diffColIndex ? 'bg-amber-50 text-orange-700' : 'text-slate-900'
                  }`}
                >
                  {d === '' ? '·' : d}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function NaturalNumberLineVisual({
  visualData,
  lang,
}: {
  visualData: any;
  lang: Language;
}) {
  const data = visualData.data || {};
  const ticks = (data.ticks || []) as Array<{
    label: string;
    highlight?: boolean;
    marker?: string;
  }>;
  const jumpLabel = data.jumpLabel as string | undefined;

  const xStart = 48;
  const xEnd = 534;
  const step = ticks.length > 1 ? (xEnd - xStart) / (ticks.length - 1) : 100;

  return (
    <div className="rounded-2xl border border-sky-200 bg-sky-50/40 p-4 sm:p-5 space-y-2.5">
      <p className="text-xs sm:text-sm font-bold text-sky-900">
        {lang === 'vi' ? visualData.titleVi : visualData.titleEn}
      </p>

      <svg
        viewBox="0 0 600 135"
        className="w-full h-auto bg-white rounded-xl border border-sky-100"
        aria-label={lang === 'vi' ? visualData.titleVi : visualData.titleEn}
      >
        <line x1={xStart - 18} y1="74" x2={xEnd + 28} y2="74" stroke="#0284C7" strokeWidth="3.5" strokeLinecap="round" />
        <polygon points={`${xEnd + 28},66 ${xEnd + 44},74 ${xEnd + 28},82`} fill="#0284C7" />

        {jumpLabel && ticks.length >= 2 && (
          <>
            <path
              d={`M ${xStart} 56 Q ${xStart + step / 2} 22 ${xStart + step} 56`}
              fill="none"
              stroke="#10B981"
              strokeWidth="2.5"
            />
            <polygon
              points={`${xStart + step},58 ${xStart + step - 8},49 ${xStart + step + 1},47`}
              fill="#10B981"
            />
            <text
              x={xStart + step / 2}
              y="26"
              textAnchor="middle"
              fill="#047857"
              fontSize="12"
              fontWeight="800"
              fontFamily="IBM Plex Mono, monospace"
            >
              {jumpLabel}
            </text>
          </>
        )}

        {ticks.map((tk, idx) => {
          const x = xStart + idx * step;
          const isHl = Boolean(tk.highlight) || tk.label === '?';
          return (
            <g key={idx}>
              <line x1={x} y1="62" x2={x} y2="86" stroke="#334155" strokeWidth="2.5" />
              <circle
                cx={x}
                cy="74"
                r={isHl ? 7 : 5}
                fill={isHl ? '#F97316' : '#0284C7'}
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              {tk.marker && (
                <text
                  x={x}
                  y="48"
                  textAnchor="middle"
                  fill="#7C3AED"
                  fontSize="13"
                  fontWeight="800"
                  fontFamily="Outfit, sans-serif"
                >
                  {tk.marker}
                </text>
              )}
              <text
                x={x}
                y="112"
                textAnchor="middle"
                fill={isHl ? '#EA580C' : '#0F172A'}
                fontSize="13"
                fontWeight="800"
                fontFamily="IBM Plex Mono, monospace"
              >
                {tk.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function NumberQuestionVisual({
  visualData,
  lang,
}: {
  visualData: any;
  lang: Language;
}) {
  if (!visualData) return null;

  switch (visualData.kind) {
    case 'period_place_table':
      return <PeriodPlaceTableVisual visualData={visualData} lang={lang} />;
    case 'digit_cards':
      return <DigitCardsVisual visualData={visualData} lang={lang} />;
    case 'rounding_number_line':
      return <RoundingNumberLineVisual visualData={visualData} lang={lang} />;
    case 'compare_place_table':
      return <ComparePlaceTableVisual visualData={visualData} lang={lang} />;
    case 'natural_number_line':
      return <NaturalNumberLineVisual visualData={visualData} lang={lang} />;
    default:
      return null;
  }
}
