import type { Language } from '../types.ts';
import { AngleQuestionVisual } from './AngleVisuals.tsx';
import { NumberQuestionVisual } from './NumberVisuals.tsx';

interface QuestionVisualProps {
  visualData: any;
  lang: Language;
}

const ANGLE_VISUAL_KINDS = new Set([
  'angle_single',
  'protractor_measure',
  'angle_multi_grid',
  'composite_figure',
]);

const NUMBER_VISUAL_KINDS = new Set([
  'period_place_table',
  'digit_cards',
  'rounding_number_line',
  'compare_place_table',
  'natural_number_line',
]);

export function QuestionVisual({ visualData, lang }: QuestionVisualProps) {
  if (!visualData) return null;

  if (ANGLE_VISUAL_KINDS.has(visualData.kind)) {
    return <AngleQuestionVisual visualData={visualData} lang={lang} />;
  }

  if (NUMBER_VISUAL_KINDS.has(visualData.kind)) {
    return <NumberQuestionVisual visualData={visualData} lang={lang} />;
  }

  if (visualData.kind === 'place_value_table') {
    const columns = (visualData.data?.columns || []) as Array<{
      labelEn: string;
      labelVi: string;
      digit: number;
    }>;

    return (
      <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-4 sm:p-5">
        <p className="text-xs font-bold text-sky-800 mb-3">
          {lang === 'vi' ? visualData.titleVi : visualData.titleEn}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse bg-white rounded-xl overflow-hidden border border-sky-200">
            <thead>
              <tr className="bg-sky-600 text-white">
                {columns.map((col, idx) => (
                  <th
                    key={idx}
                    className="py-2.5 px-3 text-center text-xs sm:text-sm font-bold border-r last:border-r-0 border-sky-500"
                  >
                    <div>{col.labelVi}</div>
                    <div className="text-[11px] font-medium text-sky-100">{col.labelEn}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {columns.map((col, idx) => (
                  <td
                    key={idx}
                    className="py-4 px-3 text-center font-math text-2xl sm:text-3xl font-extrabold text-slate-900 border-r last:border-r-0 border-slate-200"
                  >
                    {col.digit}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (visualData.kind === 'data_table') {
    const headers = (visualData.data?.headers || []) as string[];
    const rows = (visualData.data?.rows || []) as string[][];

    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 sm:p-5">
        <p className="text-xs font-bold text-amber-800 mb-3">
          {lang === 'vi' ? visualData.titleVi : visualData.titleEn}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse bg-white rounded-xl overflow-hidden border border-amber-200">
            <thead>
              <tr className="bg-amber-500 text-white">
                {headers.map((h, i) => (
                  <th
                    key={i}
                    className="py-2.5 px-4 text-left text-xs sm:text-sm font-bold border-r last:border-r-0 border-amber-400"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="border-t border-amber-100">
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className={`py-3 px-4 text-sm sm:text-base ${
                        cIdx === row.length - 1
                          ? 'font-math font-bold text-slate-900'
                          : 'font-medium text-slate-700'
                      }`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (visualData.kind === 'house_row') {
    const houses = (visualData.data?.houses || []) as string[];
    const palette = ['#38BDF8', '#34D399', '#FBBF24', '#F472B6', '#A78BFA'];

    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:p-5">
        <p className="text-xs font-bold text-emerald-800 mb-3">
          {lang === 'vi' ? visualData.titleVi : visualData.titleEn}
        </p>
        <div className="flex flex-wrap items-end justify-center gap-3 sm:gap-5 py-3">
          {houses.map((num, idx) => (
            <div key={idx} className="flex flex-col items-center">
              <svg viewBox="0 0 80 86" className="w-16 h-18 sm:w-20 sm:h-22">
                <polygon
                  points="40,6 74,34 6,34"
                  fill={num === '?' ? '#F97316' : palette[idx % palette.length]}
                />
                <rect
                  x="14"
                  y="34"
                  width="52"
                  height="46"
                  rx="6"
                  fill="#FFFFFF"
                  stroke={num === '?' ? '#F97316' : '#CBD5E1'}
                  strokeWidth="3"
                />
                <text
                  x="40"
                  y="64"
                  textAnchor="middle"
                  fill={num === '?' ? '#EA580C' : '#0F172A'}
                  fontSize="20"
                  fontWeight="800"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {num}
                </text>
              </svg>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
}
