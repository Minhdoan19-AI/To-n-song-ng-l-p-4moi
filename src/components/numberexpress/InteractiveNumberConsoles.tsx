import { useState, type DragEvent } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Cpu,
  Delete,
  Eraser,
  Link2,
  Sparkles,
  TrainFront,
  Zap,
} from 'lucide-react';
import { audioManager } from '../../services/audioManager.ts';
import type { Language, NumberExpressTaskClient } from '../../types.ts';

interface ConsoleProps {
  task: NumberExpressTaskClient;
  lang: Language;
  answer: any;
  isSolved: boolean;
  onChangeAnswer: (next: any) => void;
  onSubmit: () => void;
  submitting: boolean;
}

const PERIOD_STYLES = {
  millions: {
    head: 'bg-violet-600 text-white border-violet-700',
    sub: 'bg-violet-50 text-violet-900 border-violet-200',
    cellActive: 'border-violet-600 bg-violet-600 text-white shadow-sm',
    cellIdle: 'border-violet-200 bg-violet-50/40 text-slate-900 hover:border-violet-400',
    labelVi: 'Lớp triệu',
    labelEn: 'Millions period',
  },
  thousands: {
    head: 'bg-sky-600 text-white border-sky-700',
    sub: 'bg-sky-50 text-sky-900 border-sky-200',
    cellActive: 'border-sky-600 bg-sky-600 text-white shadow-sm',
    cellIdle: 'border-sky-200 bg-sky-50/40 text-slate-900 hover:border-sky-400',
    labelVi: 'Lớp nghìn',
    labelEn: 'Thousands period',
  },
  ones: {
    head: 'bg-emerald-600 text-white border-emerald-700',
    sub: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    cellActive: 'border-emerald-600 bg-emerald-600 text-white shadow-sm',
    cellIdle: 'border-emerald-200 bg-emerald-50/40 text-slate-900 hover:border-emerald-400',
    labelVi: 'Lớp đơn vị',
    labelEn: 'Ones period',
  },
} as const;

function formatSpaceNumber(val: number | string): string {
  const digits = String(val).replace(/[^\d]/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function isNumberExpressAnswerReady(task: NumberExpressTaskClient, ans: any): boolean {
  if (!ans || typeof ans !== 'object') return false;
  switch (task.type) {
    case 'digit_assembler':
    case 'place_period_board': {
      const slots = (task.config?.slots ||
        (task.config?.columns || []).filter((c: any) => c.id !== task.config?.lockedColumnId)) as Array<{ id: string }>;
      return slots.length > 0 && slots.every((sl) => Boolean(ans.slotValues?.[sl.id]));
    }
    case 'digit_value_input':
    case 'period_decoder':
      return String(ans.value ?? '').trim().length > 0;
    case 'million_booster':
      return Boolean(ans.packId) && String(ans.hundredThousandsCount ?? '').trim().length > 0;
    case 'table_cell_inspector':
      return Boolean(ans.cellId) && Boolean(ans.periodId);
    case 'manifest_audit':
      return Boolean(ans.boardId);
    case 'station_match': {
      const left = (task.config?.left || []) as Array<{ id: string }>;
      return left.length > 0 && left.every((l) => Boolean(ans.pairs?.[l.id]));
    }
    case 'screen_fix':
      return Boolean(ans.screenId) && Boolean(ans.fixId);
    case 'rounding_number_line':
    case 'track_marker':
      return Boolean(ans.choiceId);
    case 'rounding_buckets': {
      const total = Object.values(ans.bucketItems || {}).reduce(
        (acc: number, arr: any) => acc + (Array.isArray(arr) ? arr.length : 0),
        0
      );
      return total === (task.config?.tiles?.length || 0);
    }
    case 'dispatch_compare': {
      const rows = (task.config?.rows || []) as Array<{ id: string }>;
      return rows.length > 0 && rows.every((r) => Boolean(ans.signs?.[r.id]));
    }
    case 'car_ordering':
      return Array.isArray(ans.orderedIds) && ans.orderedIds.length > 0;
    case 'dispatch_bug_hunt':
      return Boolean(ans.reportId) && Boolean(ans.fixId);
    case 'schedule_fill': {
      const lines = (task.config?.lines || []) as Array<{ id: string }>;
      return lines.length > 0 && lines.every((ln) => String(ans.values?.[ln.id] ?? '').trim().length > 0);
    }
    case 'schedule_anomaly':
      return Boolean(ans.carId) && Boolean(ans.fixId);
    case 'grand_linked_step': {
      if (task.config?.stepNumber === 2) {
        return Array.isArray(ans.orderedIds) && ans.orderedIds.length > 0;
      }
      const inputs = (task.config?.inputs || []) as Array<{ id: string }>;
      return inputs.length > 0 && inputs.every((inp) => String(ans.inputs?.[inp.id] ?? '').trim().length > 0);
    }
    default:
      return false;
  }
}

export function InteractiveNumberConsole({
  task,
  lang,
  answer,
  isSolved,
  onChangeAnswer,
  onSubmit,
  submitting,
}: ConsoleProps) {
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [selectedTile, setSelectedTile] = useState<string | null>(null);
  const [inspectedCellId, setInspectedCellId] = useState<string | null>(null);
  const ans = answer || {};
  const ready = isNumberExpressAnswerReady(task, ans);

  const renderSubmitBar = () => (
    <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
      <div className="text-xs text-slate-600 font-medium">
        {isSolved
          ? lang === 'vi'
            ? 'Nhiệm vụ này đã hoàn thành (+10 điểm đã ghi nhận).'
            : 'Task already cleared (+10 pts recorded).'
          : ready
          ? lang === 'vi'
            ? 'Bảng điều khiển đã sẵn sàng! Bấm Kiểm tra để xác nhận.'
            : 'Console ready! Click Verify to execute.'
          : lang === 'vi'
          ? 'Hoàn thành thao tác trên bảng điều khiển để kích hoạt nút Kiểm tra.'
          : 'Complete the console action to enable Verify.'}
      </div>

      <button
        type="button"
        disabled={!ready || submitting}
        onClick={() => {
          audioManager.play('submit');
          onSubmit();
        }}
        className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-display font-bold text-sm sm:text-base shadow-sm transition-colors cursor-pointer"
      >
        <Zap className="w-4 h-4" />
        <span>
          {submitting
            ? lang === 'vi'
              ? 'Đang kiểm tra...'
              : 'Checking...'
            : lang === 'vi'
            ? 'Kiểm tra & Kích hoạt'
            : 'Verify & Activate'}
        </span>
      </button>
    </div>
  );

  // ==================== 1. DIGIT ASSEMBLER (SYS-1 TASK 1) ====================
  if (task.type === 'digit_assembler') {
    const slots = (task.config?.slots || []) as Array<{ id: string; labelVi: string; labelEn: string }>;
    const tiles = (task.config?.tiles || []) as string[];
    const slotValues = (ans.slotValues || {}) as Record<string, string>;
    const slotIndices = (ans.slotIndices || {}) as Record<string, number>;
    const usedIndices = new Set<number>(Object.values(slotIndices).filter((n) => typeof n === 'number'));

    const placeTile = (slotId: string, tileVal: string, tileIdx?: number) => {
      audioManager.play('drag_drop');
      let chosenIdx = tileIdx;
      if (chosenIdx === undefined) {
        chosenIdx = tiles.findIndex((t, idx) => t === tileVal && !usedIndices.has(idx));
      }
      if (chosenIdx < 0) return;
      const nextValues = { ...slotValues, [slotId]: tileVal };
      const nextIndices = { ...slotIndices, [slotId]: chosenIdx };
      onChangeAnswer({ slotValues: nextValues, slotIndices: nextIndices });
      setSelectedTile(null);
    };

    const clearSlot = (slotId: string) => {
      if (!slotValues[slotId]) return;
      audioManager.play('click');
      const nextValues = { ...slotValues };
      const nextIndices = { ...slotIndices };
      delete nextValues[slotId];
      delete nextIndices[slotId];
      onChangeAnswer({ slotValues: nextValues, slotIndices: nextIndices });
    };

    const assembledPreview = slots.map((s) => slotValues[s.id] || '_').join(' ');

    return (
      <div className="space-y-5">
        <div className="rounded-2xl bg-slate-900 text-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-semibold text-sky-300">
            {lang === 'vi' ? 'Màn hình mã khởi động:' : 'Ignition Code Display:'}
          </div>
          <div className="font-math tabular-nums text-2xl sm:text-3xl font-extrabold tracking-widest text-amber-300">
            {assembledPreview}
          </div>
        </div>

        {/* 6 Place Slots */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          {slots.map((sl) => {
            const val = slotValues[sl.id];
            return (
              <div
                key={sl.id}
                onDragOver={(e: DragEvent) => e.preventDefault()}
                onDrop={(e: DragEvent) => {
                  e.preventDefault();
                  const raw = e.dataTransfer.getData('application/json');
                  if (!raw) return;
                  try {
                    const parsed = JSON.parse(raw);
                    placeTile(sl.id, parsed.val, parsed.idx);
                  } catch {
                    // Ignore
                  }
                }}
                onClick={() => {
                  if (selectedTile) {
                    const parsed = JSON.parse(selectedTile);
                    placeTile(sl.id, parsed.val, parsed.idx);
                  } else if (val) {
                    clearSlot(sl.id);
                  }
                }}
                className={`p-3 rounded-2xl border-2 text-center transition-all cursor-pointer select-none ${
                  val
                    ? 'border-sky-500 bg-sky-50 shadow-xs'
                    : selectedTile
                    ? 'border-dashed border-amber-500 bg-amber-50/70 hover:bg-amber-100/70'
                    : 'border-dashed border-slate-300 bg-slate-50 hover:border-sky-400'
                }`}
              >
                <div className="text-[11px] font-bold text-slate-600">
                  {lang === 'vi' ? sl.labelVi : sl.labelEn}
                </div>
                <div className="mt-1.5 font-math tabular-nums text-2xl sm:text-3xl font-extrabold text-slate-900">
                  {val || '—'}
                </div>
                {val && (
                  <div className="text-[10px] text-sky-700 font-semibold mt-1">
                    {lang === 'vi' ? 'Chạm để gỡ' : 'Tap to clear'}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Draggable Digit Tile Bank */}
        <div className="rounded-2xl bg-slate-100 border border-slate-200 p-4 space-y-2.5">
          <div className="text-xs font-bold text-slate-700">
            {lang === 'vi'
              ? 'Kéo thẻ chữ số lên ô hoặc chạm thẻ rồi chạm ô đích:'
              : 'Drag a digit card to a slot, or tap a card then tap its target slot:'}
          </div>
          <div className="flex flex-wrap gap-2.5">
            {tiles.map((t, idx) => {
              const used = usedIndices.has(idx);
              const payloadStr = JSON.stringify({ val: t, idx });
              const isSelected = selectedTile === payloadStr;
              return (
                <button
                  key={`${t}-${idx}`}
                  type="button"
                  disabled={used}
                  draggable={!used}
                  onDragStart={(e: DragEvent) => {
                    e.dataTransfer.setData('application/json', payloadStr);
                    setSelectedTile(payloadStr);
                  }}
                  onClick={() => {
                    if (used) return;
                    audioManager.play('click');
                    setSelectedTile(isSelected ? null : payloadStr);
                  }}
                  className={`w-12 h-14 rounded-xl font-math tabular-nums text-2xl font-extrabold border-2 transition-all cursor-pointer ${
                    used
                      ? 'border-slate-200 bg-slate-200 text-slate-400 opacity-45 cursor-not-allowed'
                      : isSelected
                      ? 'border-amber-500 bg-amber-400 text-slate-950 scale-105 shadow-sm'
                      : 'border-sky-300 bg-white text-slate-900 hover:border-sky-500 shadow-xs'
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </div>

        {renderSubmitBar()}
      </div>
    );
  }

  // ==================== 2. DIGIT VALUE INPUT WITH KEYPAD (SYS-1 TASK 2) ====================
  if (task.type === 'digit_value_input') {
    const digits = (task.config?.digits || []) as Array<{
      digit: string;
      placeVi: string;
      placeEn: string;
      highlight: boolean;
    }>;
    const val = String(ans.value ?? '');

    const appendChar = (ch: string) => {
      audioManager.play('click');
      if (val.replace(/\s+/g, '').length >= 9) return;
      onChangeAnswer({ value: val + ch });
    };

    return (
      <div className="space-y-5">
        <div className="rounded-2xl bg-slate-900 p-4 sm:p-5 space-y-3">
          <div className="text-xs font-bold text-sky-300">
            {lang === 'vi' ? 'Mạch đồng hồ công suất đầu máy:' : 'Locomotive Power Circuit Display:'}
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {digits.map((d, i) => (
              <div
                key={i}
                className={`p-3 rounded-xl border-2 text-center ${
                  d.highlight
                    ? 'border-amber-400 bg-amber-500/20 text-amber-300 ring-2 ring-amber-400/50'
                    : 'border-slate-700 bg-slate-800 text-white'
                }`}
              >
                <div className="font-math tabular-nums text-2xl sm:text-3xl font-extrabold">
                  {d.digit}
                </div>
                <div className="text-[10px] font-semibold mt-1 opacity-85">
                  {lang === 'vi' ? d.placeVi : d.placeEn}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">
              {lang === 'vi'
                ? 'Nhập giá trị của chữ số 3 được tô sáng:'
                : 'Enter the value of the highlighted digit 3:'}
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={val}
              onChange={(e) => onChangeAnswer({ value: e.target.value })}
              placeholder={lang === 'vi' ? 'Ví dụ: 30 000' : 'e.g. 30,000'}
              className="w-full px-4 py-3.5 rounded-xl border-2 border-sky-300 bg-white font-math tabular-nums text-xl font-extrabold text-slate-900 focus:outline-none focus:border-sky-600"
            />
          </div>

          <div className="grid grid-cols-4 gap-2 bg-slate-100 p-3 rounded-2xl border border-slate-200">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '000'].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => appendChar(k)}
                className="py-2.5 rounded-lg bg-white border border-slate-300 hover:border-sky-500 font-math font-bold text-base text-slate-900 cursor-pointer"
              >
                {k}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                audioManager.play('click');
                onChangeAnswer({ value: val.slice(0, -1) });
              }}
              aria-label="Backspace"
              className="py-2.5 rounded-lg bg-amber-100 border border-amber-300 hover:bg-amber-200 font-bold text-amber-900 flex items-center justify-center cursor-pointer"
            >
              <Delete className="w-4 h-4" />
            </button>
          </div>
        </div>

        {renderSubmitBar()}
      </div>
    );
  }

  // ==================== 3. MILLION BOOSTER (SYS-1 TASK 3) ====================
  if (task.type === 'million_booster') {
    const packs = (task.config?.packs || []) as Array<{
      id: string;
      addValue: number;
      labelVi: string;
      labelEn: string;
    }>;
    const base = Number(task.config?.currentPower ?? 999990);
    const chosenPack = packs.find((p) => p.id === ans.packId);
    const liveTotal = base + (chosenPack?.addValue || 0);
    const pct = Math.min(100, Math.max(60, Math.round((liveTotal / 1000000) * 100)));

    return (
      <div className="space-y-5">
        {/* Live Power Meter */}
        <div className="rounded-2xl bg-slate-900 text-white p-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-sky-300">
              {lang === 'vi' ? 'Đồng hồ công suất hiện tại:' : 'Current Turbine Power:'}
            </span>
            <span
              className={`font-math tabular-nums text-lg font-extrabold ${
                liveTotal === 1000000 ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {formatSpaceNumber(liveTotal)} kW / 1 000 000 kW
            </span>
          </div>
          <div className="w-full h-4 rounded-full bg-slate-700 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                liveTotal === 1000000 ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-700">
            {lang === 'vi' ? '1. Chọn gói pin nạp thêm cho đủ 1 000 000 kW:' : '1. Pick the booster pack to reach 1,000,000 kW:'}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {packs.map((p) => {
              const selected = ans.packId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    audioManager.play('click');
                    onChangeAnswer({ ...ans, packId: p.id });
                  }}
                  className={`p-3.5 rounded-xl border-2 font-math tabular-nums text-base font-extrabold transition-all cursor-pointer ${
                    selected
                      ? 'border-sky-600 bg-sky-50 text-sky-900 shadow-xs'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-sky-400'
                  }`}
                >
                  {lang === 'vi' ? p.labelVi : p.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700">
            2. {lang === 'vi' ? task.config?.questionVi : task.config?.questionEn}
          </label>
          <input
            type="text"
            inputMode="numeric"
            value={String(ans.hundredThousandsCount ?? '')}
            onChange={(e) =>
              onChangeAnswer({ ...ans, hundredThousandsCount: e.target.value })
            }
            placeholder={lang === 'vi' ? 'Nhập số...' : 'Enter number...'}
            className="w-full sm:w-64 px-4 py-3 rounded-xl border-2 border-sky-300 bg-white font-math tabular-nums text-lg font-extrabold text-slate-900 focus:outline-none focus:border-sky-600"
          />
        </div>

        {renderSubmitBar()}
      </div>
    );
  }

  // ==================== 4. INTERACTIVE 9-COL PLACE & PERIOD BOARD (SYS-2 TASK 1) ====================
  if (task.type === 'place_period_board') {
    const columns = (task.config?.columns || []) as Array<{
      id: string;
      period: 'millions' | 'thousands' | 'ones';
      placeVi: string;
      placeEn: string;
      lockedValue?: string;
    }>;
    const tiles = (task.config?.tiles || []) as string[];
    const lockedId = task.config?.lockedColumnId;
    const slotValues = (ans.slotValues || {}) as Record<string, string>;

    const assignDigit = (colId: string, digit: string) => {
      if (colId === lockedId) return;
      audioManager.play('drag_drop');
      onChangeAnswer({ slotValues: { ...slotValues, [colId]: digit } });
      setInspectedCellId(colId);
      setSelectedTile(null);
    };

    const inspectedCol = columns.find((c) => c.id === inspectedCellId);
    const inspectedDigit = inspectedCol ? slotValues[inspectedCol.id] : '';
    const placeMultiplierMap: Record<string, number> = {
      hm: 100000000,
      tm: 10000000,
      m: 1000000,
      ht: 100000,
      tt: 10000,
      th: 1000,
      h: 100,
      t: 10,
      o: 1,
    };

    return (
      <div className="space-y-4">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] border-collapse bg-white rounded-2xl overflow-hidden border-2 border-slate-200">
            <thead>
              <tr>
                <th colSpan={3} className={`py-2 px-2 text-center text-xs sm:text-sm font-extrabold border-r ${PERIOD_STYLES.millions.head}`}>
                  <div>Lớp triệu</div>
                  <div className="text-[11px] font-medium opacity-90">Millions period</div>
                </th>
                <th colSpan={3} className={`py-2 px-2 text-center text-xs sm:text-sm font-extrabold border-r ${PERIOD_STYLES.thousands.head}`}>
                  <div>Lớp nghìn</div>
                  <div className="text-[11px] font-medium opacity-90">Thousands period</div>
                </th>
                <th colSpan={3} className={`py-2 px-2 text-center text-xs sm:text-sm font-extrabold ${PERIOD_STYLES.ones.head}`}>
                  <div>Lớp đơn vị</div>
                  <div className="text-[11px] font-medium opacity-90">Ones period</div>
                </th>
              </tr>
              <tr>
                {columns.map((c) => {
                  const active = inspectedCellId === c.id;
                  return (
                    <th
                      key={c.id}
                      className={`py-2 px-1 text-center text-[11px] font-bold border-b border-r last:border-r-0 ${
                        active ? PERIOD_STYLES[c.period].cellActive : PERIOD_STYLES[c.period].sub
                      }`}
                    >
                      <div>{c.placeVi}</div>
                      <div className="text-[10px] font-medium opacity-80">{c.placeEn}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              <tr>
                {columns.map((c) => {
                  const locked = c.id === lockedId;
                  const val = locked ? c.lockedValue : slotValues[c.id];
                  const active = inspectedCellId === c.id;
                  return (
                    <td key={c.id} className="p-1.5 border-r last:border-r-0 border-slate-200 text-center">
                      <button
                        type="button"
                        disabled={locked}
                        onDragOver={(e: DragEvent) => e.preventDefault()}
                        onDrop={(e: DragEvent) => {
                          e.preventDefault();
                          const d = e.dataTransfer.getData('text/plain');
                          if (d) assignDigit(c.id, d);
                        }}
                        onClick={() => {
                          if (locked) return;
                          if (selectedTile) {
                            assignDigit(c.id, selectedTile);
                          } else {
                            audioManager.play('click');
                            setInspectedCellId(c.id);
                          }
                        }}
                        className={`w-full py-3 rounded-xl font-math tabular-nums text-xl font-extrabold border-2 transition-all ${
                          locked
                            ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                            : active
                            ? PERIOD_STYLES[c.period].cellActive
                            : val
                            ? 'border-sky-400 bg-sky-50 text-slate-900 cursor-pointer'
                            : selectedTile
                            ? 'border-dashed border-amber-500 bg-amber-50 text-slate-500 cursor-pointer'
                            : 'border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:border-sky-400 cursor-pointer'
                        }`}
                      >
                        {val || '?'}
                      </button>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Highlighted Place/Period/Value Inspector Banner */}
        {inspectedCol && inspectedDigit && (
          <div className="px-4 py-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs sm:text-sm text-sky-950 font-semibold flex flex-wrap items-center justify-between gap-2">
            <span>
              {lang === 'vi'
                ? `Ô đang chọn: Chữ số ${inspectedDigit} · Hàng ${inspectedCol.placeVi} · ${PERIOD_STYLES[inspectedCol.period].labelVi}`
                : `Selected: Digit ${inspectedDigit} · ${inspectedCol.placeEn} · ${PERIOD_STYLES[inspectedCol.period].labelEn}`}
            </span>
            <span className="font-math tabular-nums text-sky-800 font-extrabold">
              {lang === 'vi' ? 'Giá trị:' : 'Value:'}{' '}
              {formatSpaceNumber(Number(inspectedDigit) * (placeMultiplierMap[inspectedCol.id] || 1)) || '0'}
            </span>
          </div>
        )}

        {/* Reusable Digit Cards */}
        <div className="rounded-2xl bg-slate-100 border border-slate-200 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700">
              {lang === 'vi'
                ? 'Kéo thả thẻ chữ số (có thể dùng lại thẻ 0) hoặc chạm thẻ rồi chạm ô trên bảng:'
                : 'Drag digit cards (cards can repeat) or tap a card then tap a table cell:'}
            </span>
            <button
              type="button"
              onClick={() => {
                audioManager.play('click');
                onChangeAnswer({ slotValues: {} });
              }}
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-rose-600 cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>{lang === 'vi' ? 'Xóa bảng' : 'Clear'}</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {tiles.map((d) => {
              const active = selectedTile === d;
              return (
                <button
                  key={d}
                  type="button"
                  draggable
                  onDragStart={(e: DragEvent) => {
                    e.dataTransfer.setData('text/plain', d);
                    setSelectedTile(d);
                  }}
                  onClick={() => {
                    audioManager.play('click');
                    setSelectedTile(active ? null : d);
                  }}
                  className={`w-11 h-12 rounded-xl font-math tabular-nums text-xl font-extrabold border-2 transition-all cursor-pointer ${
                    active
                      ? 'border-amber-500 bg-amber-400 text-slate-950 scale-105 shadow-sm'
                      : 'border-sky-300 bg-white text-slate-900 hover:border-sky-500'
                  }`}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>

        {renderSubmitBar()}
      </div>
    );
  }

  // ==================== 5. TABLE CELL INSPECTOR (SYS-2 TASK 2) ====================
  if (task.type === 'table_cell_inspector') {
    const cells = (task.config?.cells || []) as Array<{
      id: string;
      digit: string;
      period: 'millions' | 'thousands' | 'ones';
      placeVi: string;
      placeEn: string;
    }>;
    const periodChoices = (task.config?.periodChoices || []) as Array<{
      id: string;
      labelVi: string;
      labelEn: string;
    }>;
    const activeCell = cells.find((c) => c.id === ans.cellId);
    const multMap: Record<string, number> = {
      hm: 100000000,
      tm: 10000000,
      m: 1000000,
      ht: 100000,
      tt: 10000,
      th: 1000,
      h: 100,
      t: 10,
      o: 1,
    };

    return (
      <div className="space-y-5">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] border-collapse bg-white rounded-2xl overflow-hidden border-2 border-slate-200">
            <thead>
              <tr>
                <th colSpan={3} className={`py-2 px-2 text-center text-xs sm:text-sm font-extrabold border-r ${PERIOD_STYLES.millions.head}`}>
                  <div>Lớp triệu</div>
                  <div className="text-[11px] font-medium opacity-90">Millions period</div>
                </th>
                <th colSpan={3} className={`py-2 px-2 text-center text-xs sm:text-sm font-extrabold border-r ${PERIOD_STYLES.thousands.head}`}>
                  <div>Lớp nghìn</div>
                  <div className="text-[11px] font-medium opacity-90">Thousands period</div>
                </th>
                <th colSpan={3} className={`py-2 px-2 text-center text-xs sm:text-sm font-extrabold ${PERIOD_STYLES.ones.head}`}>
                  <div>Lớp đơn vị</div>
                  <div className="text-[11px] font-medium opacity-90">Ones period</div>
                </th>
              </tr>
              <tr>
                {cells.map((c) => {
                  const selected = ans.cellId === c.id;
                  return (
                    <th
                      key={c.id}
                      className={`py-2 px-1 text-center text-[11px] font-bold border-b border-r last:border-r-0 ${
                        selected ? PERIOD_STYLES[c.period].cellActive : PERIOD_STYLES[c.period].sub
                      }`}
                    >
                      <div>{c.placeVi}</div>
                      <div className="text-[10px] font-medium opacity-80">{c.placeEn}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              <tr>
                {cells.map((c) => {
                  const selected = ans.cellId === c.id;
                  return (
                    <td key={c.id} className="p-1.5 border-r last:border-r-0 border-slate-200 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          audioManager.play('click');
                          onChangeAnswer({ ...ans, cellId: c.id });
                        }}
                        className={`w-full py-3 rounded-xl font-math tabular-nums text-2xl font-extrabold border-2 transition-all cursor-pointer ${
                          selected
                            ? PERIOD_STYLES[c.period].cellActive
                            : PERIOD_STYLES[c.period].cellIdle
                        }`}
                      >
                        {c.digit}
                      </button>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>

        {activeCell && (
          <div className="px-4 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs sm:text-sm font-semibold text-indigo-950 flex flex-wrap items-center justify-between gap-2">
            <span>
              {lang === 'vi'
                ? `Đang chọn chữ số ${activeCell.digit} · Hàng ${activeCell.placeVi} (${PERIOD_STYLES[activeCell.period].labelVi})`
                : `Selected digit ${activeCell.digit} · ${activeCell.placeEn} (${PERIOD_STYLES[activeCell.period].labelEn})`}
            </span>
            <span className="font-math tabular-nums font-extrabold">
              {lang === 'vi' ? 'Giá trị:' : 'Value:'}{' '}
              {formatSpaceNumber(Number(activeCell.digit) * (multMap[activeCell.id] || 1)) || '0'}
            </span>
          </div>
        )}

        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-700">
            {lang === 'vi' ? '2. Chữ số 6 nằm ở lớp nào?' : '2. Which period contains digit 6?'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {periodChoices.map((pc) => {
              const selected = ans.periodId === pc.id;
              return (
                <button
                  key={pc.id}
                  type="button"
                  onClick={() => {
                    audioManager.play('click');
                    onChangeAnswer({ ...ans, periodId: pc.id });
                  }}
                  className={`p-3.5 rounded-xl border-2 font-bold text-sm transition-all cursor-pointer ${
                    selected
                      ? 'border-sky-600 bg-sky-50 text-sky-900 shadow-xs'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-sky-300'
                  }`}
                >
                  {lang === 'vi' ? pc.labelVi : pc.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {renderSubmitBar()}
      </div>
    );
  }

  // ==================== 6. MANIFEST AUDIT (SYS-2 TASK 3) ====================
  if (task.type === 'manifest_audit') {
    const boards = (task.config?.boards || []) as Array<{
      id: string;
      labelVi: string;
      labelEn: string;
      digits: Record<string, string>;
    }>;
    const colOrder = [
      { id: 'm', vi: 'Triệu', en: 'M', cls: 'bg-violet-50 text-violet-900' },
      { id: 'ht', vi: 'Tr.nghìn', en: 'H.Th', cls: 'bg-sky-50 text-sky-900' },
      { id: 'tt', vi: 'Ch.nghìn', en: 'T.Th', cls: 'bg-sky-50 text-sky-900' },
      { id: 'th', vi: 'Nghìn', en: 'Th', cls: 'bg-sky-50 text-sky-900' },
      { id: 'h', vi: 'Trăm', en: 'H', cls: 'bg-emerald-50 text-emerald-900' },
      { id: 't', vi: 'Chục', en: 'T', cls: 'bg-emerald-50 text-emerald-900' },
      { id: 'o', vi: 'Đ.vị', en: 'O', cls: 'bg-emerald-50 text-emerald-900' },
    ];

    return (
      <div className="space-y-4">
        <div className="space-y-3">
          {boards.map((b) => {
            const selected = ans.boardId === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  audioManager.play('click');
                  onChangeAnswer({ boardId: b.id });
                }}
                className={`w-full p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                  selected
                    ? 'border-sky-600 bg-sky-50 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-sky-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-display font-extrabold text-sm text-slate-900">
                    {lang === 'vi' ? b.labelVi : b.labelEn}
                  </span>
                  {selected && <CheckCircle2 className="w-5 h-5 text-sky-600" />}
                </div>
                <div className="grid grid-cols-7 gap-1.5 text-center">
                  {colOrder.map((c) => (
                    <div key={c.id} className={`rounded-lg p-1.5 border border-slate-200 ${c.cls}`}>
                      <div className="text-[10px] font-bold opacity-80">
                        {lang === 'vi' ? c.vi : c.en}
                      </div>
                      <div className="font-math tabular-nums text-lg font-extrabold mt-0.5">
                        {b.digits[c.id]}
                      </div>
                    </div>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {renderSubmitBar()}
      </div>
    );
  }

  // ==================== 7. PERIOD DECODER (SYS-3 TASK 1) ====================
  if (task.type === 'period_decoder') {
    const rawDigits = String(ans.value ?? '').replace(/[^\d]/g, '');
    const padded = rawDigits.slice(0, 9);
    const tailOnes = padded.slice(-3);
    const midThous = padded.length > 3 ? padded.slice(-6, -3) : '';
    const headMill = padded.length > 6 ? padded.slice(0, -6) : '';

    return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-indigo-950 text-white p-5 space-y-2">
          <div className="text-xs font-bold text-indigo-300">
            {lang === 'vi' ? task.config?.stationLabelVi : task.config?.stationLabelEn}
          </div>
          <div className="text-base sm:text-lg font-bold leading-relaxed text-amber-200">
            “{lang === 'vi' ? task.config?.broadcastVi : task.config?.broadcastEn}”
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700">
            {lang === 'vi' ? 'Nhập dãy số giải mã:' : 'Enter decoded number:'}
          </label>
          <input
            type="text"
            inputMode="numeric"
            value={String(ans.value ?? '')}
            onChange={(e) => onChangeAnswer({ value: e.target.value })}
            placeholder={lang === 'vi' ? task.config?.placeholderVi : task.config?.placeholderEn}
            className="w-full px-4 py-3.5 rounded-xl border-2 border-indigo-300 bg-white font-math tabular-nums text-xl font-extrabold text-slate-900 focus:outline-none focus:border-indigo-600"
          />
        </div>

        {padded.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-slate-600">
              {lang === 'vi' ? 'Tách lớp tự động:' : 'Live period split:'}
            </span>
            {headMill && (
              <span className="px-2.5 py-1 rounded-lg bg-violet-100 text-violet-900 font-math font-bold">
                {lang === 'vi' ? 'Triệu:' : 'M:'} {headMill}
              </span>
            )}
            {midThous && (
              <span className="px-2.5 py-1 rounded-lg bg-sky-100 text-sky-900 font-math font-bold">
                {lang === 'vi' ? 'Nghìn:' : 'Th:'} {midThous}
              </span>
            )}
            {tailOnes && (
              <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-math font-bold">
                {lang === 'vi' ? 'Đơn vị:' : 'O:'} {tailOnes}
              </span>
            )}
          </div>
        )}

        {renderSubmitBar()}
      </div>
    );
  }

  // ==================== 8. STATION MATCH (SYS-3 TASK 2) ====================
  if (task.type === 'station_match') {
    const left = (task.config?.left || []) as Array<{ id: string; labelVi: string; labelEn: string }>;
    const right = (task.config?.right || []) as Array<{ id: string; label: string }>;
    const pairs = (ans.pairs || {}) as Record<string, string>;
    const pairColors = [
      'border-sky-500 bg-sky-50 text-sky-950',
      'border-emerald-500 bg-emerald-50 text-emerald-950',
      'border-violet-500 bg-violet-50 text-violet-950',
      'border-amber-500 bg-amber-50 text-amber-950',
    ];

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2.5">
            {left.map((l, idx) => {
              const isSelected = selectedLeftId === l.id;
              const paired = pairs[l.id];
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    audioManager.play('click');
                    setSelectedLeftId(isSelected ? null : l.id);
                  }}
                  className={`w-full p-3.5 rounded-xl border-2 text-left text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'border-sky-600 bg-sky-100 ring-2 ring-sky-300'
                      : paired
                      ? pairColors[idx % pairColors.length]
                      : 'border-slate-200 bg-white hover:border-sky-300'
                  }`}
                >
                  <span>{lang === 'vi' ? l.labelVi : l.labelEn}</span>
                  {paired && (
                    <span className="font-math font-extrabold text-xs px-2 py-0.5 rounded bg-white/80 shrink-0">
                      #{idx + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-2.5">
            {right.map((r) => {
              const matchedLeftIdx = left.findIndex((l) => pairs[l.id] === r.id);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    if (!selectedLeftId) {
                      audioManager.play('click');
                      return;
                    }
                    audioManager.play('matching');
                    const nextPairs = { ...pairs };
                    // Unassign any previous left pointing to r.id
                    for (const k of Object.keys(nextPairs)) {
                      if (nextPairs[k] === r.id) delete nextPairs[k];
                    }
                    nextPairs[selectedLeftId] = r.id;
                    onChangeAnswer({ pairs: nextPairs });
                    setSelectedLeftId(null);
                  }}
                  className={`w-full p-3.5 rounded-xl border-2 text-left font-math tabular-nums text-base sm:text-lg font-extrabold transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    matchedLeftIdx >= 0
                      ? pairColors[matchedLeftIdx % pairColors.length]
                      : selectedLeftId
                      ? 'border-dashed border-sky-400 bg-sky-50/40 hover:bg-sky-50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <span>{r.label}</span>
                  {matchedLeftIdx >= 0 ? (
                    <span className="text-xs px-2 py-0.5 rounded bg-white/80">
                      <Link2 className="w-3.5 h-3.5 inline mr-1" />#{matchedLeftIdx + 1}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {renderSubmitBar()}
      </div>
    );
  }

  // ==================== 9. SCREEN FIX (SYS-3 TASK 3) ====================
  if (task.type === 'screen_fix') {
    const screens = (task.config?.screens || []) as Array<{
      id: string;
      cityVi: string;
      cityEn: string;
      numberText: string;
      wordVi: string;
      wordEn: string;
    }>;
    const fixes = (task.config?.fixChoices || []) as Array<{ id: string; label: string }>;

    return (
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-700">
            {lang === 'vi' ? '1. Chọn màn hình hiển thị sai:' : '1. Tap the glitched screen:'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {screens.map((sc) => {
              const selected = ans.screenId === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    audioManager.play('click');
                    onChangeAnswer({ ...ans, screenId: sc.id });
                  }}
                  className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-rose-500 bg-rose-50 shadow-xs'
                      : 'border-slate-200 bg-slate-900 text-white hover:border-sky-400'
                  }`}
                >
                  <div className={`text-xs font-bold ${selected ? 'text-rose-700' : 'text-sky-300'}`}>
                    {lang === 'vi' ? sc.cityVi : sc.cityEn}
                  </div>
                  <div className={`font-math tabular-nums text-lg font-extrabold mt-1 ${selected ? 'text-slate-900' : 'text-amber-300'}`}>
                    {sc.numberText}
                  </div>
                  <div className={`text-xs mt-1.5 leading-snug ${selected ? 'text-slate-700' : 'text-slate-300'}`}>
                    {lang === 'vi' ? sc.wordVi : sc.wordEn}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-700">
            {lang === 'vi' ? '2. Chọn cách viết số đúng thay thế:' : '2. Choose the corrected number:'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {fixes.map((fx) => {
              const selected = ans.fixId === fx.id;
              return (
                <button
                  key={fx.id}
                  type="button"
                  onClick={() => {
                    audioManager.play('click');
                    onChangeAnswer({ ...ans, fixId: fx.id });
                  }}
                  className={`p-3.5 rounded-xl border-2 font-math tabular-nums text-base font-extrabold transition-all cursor-pointer ${
                    selected
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-400'
                  }`}
                >
                  {fx.label}
                </button>
              );
            })}
          </div>
        </div>

        {renderSubmitBar()}
      </div>
    );
  }

  // ==================== 10. INTERACTIVE ROUNDING NUMBER LINE (SYS-4 TASKS 1 & 2) ====================
  if (task.type === 'rounding_number_line') {
    const originalVal = Number(task.config?.originalVal ?? 1638200);
    const minVal = Number(task.config?.minLandmark ?? 1600000);
    const maxVal = Number(task.config?.maxLandmark ?? 1700000);
    const midVal = Math.round((minVal + maxVal) / 2);
    const choices = (task.config?.choices || []) as Array<{ id: string; value: number; label: string }>;
    const displayDigits = (task.config?.displayDigits || []) as string[];
    const hlIdx = Number(task.config?.highlightDigitIndex ?? 2);

    const xStart = 75;
    const xEnd = 525;
    const toX = (v: number) =>
      xStart + ((v - minVal) / Math.max(1, maxVal - minVal)) * (xEnd - xStart);
    const origX = toX(originalVal);
    const midX = toX(midVal);

    const chosen = choices.find((c) => c.id === ans.choiceId);
    const cursorX = chosen ? toX(chosen.value) : origX;

    return (
      <div className="space-y-5">
        {/* Highlighted Digit Breakdown */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-50 border border-amber-200 p-3.5">
          <span className="text-xs font-bold text-amber-900">
            {lang === 'vi'
              ? 'Số liệu dự báo (tô sáng hàng chục nghìn):'
              : 'Forecast value (ten-thousands digit highlighted):'}
          </span>
          <div className="flex items-center gap-1">
            {displayDigits.map((d, i) => (
              <span
                key={i}
                className={`w-8 h-9 rounded-lg flex items-center justify-center font-math tabular-nums text-lg font-extrabold ${
                  i === hlIdx
                    ? 'bg-amber-500 text-white shadow-xs ring-2 ring-amber-300'
                    : 'bg-white text-slate-900 border border-amber-200'
                }`}
              >
                {d}
              </span>
            ))}
          </div>
        </div>

        {/* Interactive Proportional SVG Number Line */}
        <div className="rounded-2xl border border-sky-200 bg-sky-50/40 p-3 sm:p-4">
          <svg viewBox="0 0 600 170" className="w-full h-auto bg-white rounded-xl border border-sky-100">
            <line x1={xStart - 24} y1="98" x2={xEnd + 24} y2="98" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />

            {/* Lower Landmark */}
            <g
              onClick={() => {
                audioManager.play('click');
                onChangeAnswer({ choiceId: choices[0].id });
              }}
              className="cursor-pointer"
            >
              <line x1={xStart} y1="82" x2={xStart} y2="114" stroke="#0284C7" strokeWidth="3.5" />
              <circle
                cx={xStart}
                cy="98"
                r={ans.choiceId === choices[0]?.id ? 12 : 8}
                fill={ans.choiceId === choices[0]?.id ? '#059669' : '#0284C7'}
                stroke="#FFFFFF"
                strokeWidth="3"
              />
              <text x={xStart} y="140" textAnchor="middle" fill="#0F172A" fontSize="13" fontWeight="800" fontFamily="IBM Plex Mono, monospace">
                {choices[0]?.label}
              </text>
            </g>

            {/* Midpoint Marker */}
            <line x1={midX} y1="74" x2={midX} y2="118" stroke="#94A3B8" strokeWidth="2" strokeDasharray="4 4" />
            <text x={midX} y="140" textAnchor="middle" fill="#64748B" fontSize="11.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
              {formatSpaceNumber(midVal)}
            </text>

            {/* Upper Landmark */}
            <g
              onClick={() => {
                audioManager.play('click');
                onChangeAnswer({ choiceId: choices[1].id });
              }}
              className="cursor-pointer"
            >
              <line x1={xEnd} y1="82" x2={xEnd} y2="114" stroke="#0284C7" strokeWidth="3.5" />
              <circle
                cx={xEnd}
                cy="98"
                r={ans.choiceId === choices[1]?.id ? 12 : 8}
                fill={ans.choiceId === choices[1]?.id ? '#059669' : '#0284C7'}
                stroke="#FFFFFF"
                strokeWidth="3"
              />
              <text x={xEnd} y="140" textAnchor="middle" fill="#0F172A" fontSize="13" fontWeight="800" fontFamily="IBM Plex Mono, monospace">
                {choices[1]?.label}
              </text>
            </g>

            {/* Original Value Pin */}
            <line x1={origX} y1="54" x2={origX} y2="98" stroke="#F97316" strokeWidth="2.5" />
            <circle cx={origX} cy="98" r="6" fill="#F97316" />
            <rect x={origX - 48} y="24" width="96" height="26" rx="8" fill="#FFF7ED" stroke="#F97316" strokeWidth="2" />
            <text x={origX} y="41" textAnchor="middle" fill="#C2410C" fontSize="12.5" fontWeight="800" fontFamily="IBM Plex Mono, monospace">
              {formatSpaceNumber(originalVal)}
            </text>

            {/* Animated Rounding Arc + Train Cursor */}
            {chosen && (
              <>
                <path
                  d={`M ${origX},84 Q ${(origX + cursorX) / 2},48 ${cursorX},82`}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="3"
                  strokeDasharray="6 4"
                />
                <circle cx={cursorX} cy="98" r="14" fill="#059669" opacity="0.22" />
              </>
            )}
          </svg>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {choices.map((ch) => {
            const selected = ans.choiceId === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  audioManager.play('click');
                  onChangeAnswer({ choiceId: ch.id });
                }}
                className={`p-4 rounded-2xl border-2 font-math tabular-nums text-lg font-extrabold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  selected
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-900 shadow-xs'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-sky-400'
                }`}
              >
                <TrainFront className="w-5 h-5" />
                <span>{ch.label}</span>
              </button>
            );
          })}
        </div>

        {renderSubmitBar()}
      </div>
    );
  }

  // ==================== 11. ROUNDING BUCKETS (SYS-4 TASK 3) ====================
  if (task.type === 'rounding_buckets') {
    const tiles = (task.config?.tiles || []) as string[];
    const buckets = (task.config?.buckets || []) as Array<{ id: string; labelVi: string; labelEn: string }>;
    const bucketItems = (ans.bucketItems || {}) as Record<string, string[]>;
    const placedSet = new Set<string>(Object.values(bucketItems).flat());
    const unplaced = tiles.filter((t) => !placedSet.has(t));

    const moveToBucket = (bucketId: string, item: string) => {
      audioManager.play('drag_drop');
      const next: Record<string, string[]> = {};
      for (const b of buckets) {
        next[b.id] = (bucketItems[b.id] || []).filter((x) => x !== item);
      }
      next[bucketId] = [...(next[bucketId] || []), item];
      onChangeAnswer({ bucketItems: next });
      setSelectedTile(null);
    };

    const removeFromBucket = (bucketId: string, item: string) => {
      audioManager.play('click');
      onChangeAnswer({
        bucketItems: {
          ...bucketItems,
          [bucketId]: (bucketItems[bucketId] || []).filter((x) => x !== item),
        },
      });
    };

    return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-slate-100 border border-slate-200 p-3.5 space-y-2">
          <div className="text-xs font-bold text-slate-700">
            {lang === 'vi'
              ? 'Kéo thả thẻ số liệu hoặc chạm thẻ rồi chạm khoang dự báo:'
              : 'Drag forecast cards or tap a card then tap a chamber:'}
          </div>
          <div className="flex flex-wrap gap-2.5">
            {unplaced.length === 0 ? (
              <span className="text-xs font-semibold text-emerald-700">
                {lang === 'vi' ? 'Đã phân loại xong tất cả thẻ!' : 'All cards placed!'}
              </span>
            ) : (
              unplaced.map((t) => (
                <button
                  key={t}
                  type="button"
                  draggable
                  onDragStart={(e: DragEvent) => {
                    e.dataTransfer.setData('text/plain', t);
                    setSelectedTile(t);
                  }}
                  onClick={() => {
                    audioManager.play('click');
                    setSelectedTile(selectedTile === t ? null : t);
                  }}
                  className={`px-4 py-2.5 rounded-xl border-2 font-math tabular-nums text-base font-extrabold cursor-pointer transition-all ${
                    selectedTile === t
                      ? 'border-amber-500 bg-amber-300 text-slate-950 scale-105'
                      : 'border-sky-300 bg-white text-slate-900 hover:border-sky-500'
                  }`}
                >
                  {t}
                </button>
              ))
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {buckets.map((b) => {
            const list = bucketItems[b.id] || [];
            return (
              <div
                key={b.id}
                onDragOver={(e: DragEvent) => e.preventDefault()}
                onDrop={(e: DragEvent) => {
                  e.preventDefault();
                  const t = e.dataTransfer.getData('text/plain');
                  if (t) moveToBucket(b.id, t);
                }}
                onClick={() => {
                  if (selectedTile) moveToBucket(b.id, selectedTile);
                }}
                className={`p-4 rounded-2xl border-2 min-h-[124px] transition-colors ${
                  selectedTile
                    ? 'border-dashed border-amber-500 bg-amber-50/50 cursor-pointer'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="text-xs sm:text-sm font-extrabold text-slate-900 mb-2.5">
                  {lang === 'vi' ? b.labelVi : b.labelEn}
                </div>
                <div className="flex flex-wrap gap-2">
                  {list.map((it) => (
                    <button
                      key={it}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFromBucket(b.id, it);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-sky-100 border border-sky-300 font-math tabular-nums text-sm font-bold text-sky-900 hover:bg-rose-100 cursor-pointer"
                    >
                      {it} ×
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {renderSubmitBar()}
      </div>
    );
  }

  // ==================== 12. DISPATCH COMPARE (SYS-5 TASK 1) ====================
  if (task.type === 'dispatch_compare') {
    const rows = (task.config?.rows || []) as Array<{ id: string; left: string; right: string }>;
    const signs = (ans.signs || {}) as Record<string, string>;

    return (
      <div className="space-y-4">
        <div className="space-y-3">
          {rows.map((r) => (
            <div
              key={r.id}
              className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3"
            >
              <span className="font-math tabular-nums text-sm sm:text-base font-extrabold text-slate-900">
                {r.left}
              </span>
              <div className="flex items-center gap-1.5">
                {['<', '=', '>'].map((sym) => {
                  const active = signs[r.id] === sym;
                  return (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => {
                        audioManager.play('click');
                        onChangeAnswer({ signs: { ...signs, [r.id]: sym } });
                      }}
                      className={`w-11 h-11 rounded-xl border-2 font-math text-lg font-extrabold transition-all cursor-pointer ${
                        active
                          ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                          : 'border-slate-300 bg-white text-slate-800 hover:border-sky-400'
                      }`}
                    >
                      {sym}
                    </button>
                  );
                })}
              </div>
              <span className="font-math tabular-nums text-sm sm:text-base font-extrabold text-slate-900">
                {r.right}
              </span>
            </div>
          ))}
        </div>

        {renderSubmitBar()}
      </div>
    );
  }

  // ==================== 13. CAR ORDERING (SYS-5 TASK 2) & GRAND STEP 2 ====================
  if (task.type === 'car_ordering' || (task.type === 'grand_linked_step' && task.config?.stepNumber === 2)) {
    const items = (task.config?.items || task.config?.orderItems || []) as Array<{
      id: string;
      label?: string;
      labelVi?: string;
      labelEn?: string;
      subVi?: string;
      subEn?: string;
    }>;
    const currentOrder: string[] =
      Array.isArray(ans.orderedIds) && ans.orderedIds.length === items.length
        ? ans.orderedIds
        : items.map((i) => i.id);

    const swap = (idxA: number, idxB: number) => {
      if (idxB < 0 || idxB >= currentOrder.length) return;
      audioManager.play('click');
      const next = [...currentOrder];
      [next[idxA], next[idxB]] = [next[idxB], next[idxA]];
      onChangeAnswer({ orderedIds: next });
    };

    const bulletin = (task.config?.bulletin || []) as Array<any>;

    return (
      <div className="space-y-4">
        {bulletin.length > 0 && (
          <div className="rounded-2xl bg-slate-900 text-white p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-2">
            {bulletin.map((b) => (
              <div key={b.id} className="rounded-xl bg-slate-800 p-2.5">
                <div className="text-[11px] font-bold text-sky-300">
                  {lang === 'vi' ? b.nameVi : b.nameEn}
                </div>
                <div className="font-math tabular-nums text-xs sm:text-sm font-extrabold text-amber-300 mt-0.5">
                  {b.valDisplay || (lang === 'vi' ? b.valDisplayVi : b.valDisplayEn)}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="text-xs font-bold text-sky-800">
          {task.type === 'car_ordering'
            ? lang === 'vi'
              ? task.config?.directionVi
              : task.config?.directionEn
            : lang === 'vi'
            ? 'Thứ tự: TỪ BÉ ĐẾN LỚN (trên xuống dưới)'
            : 'Order: LEAST to GREATEST (top to bottom)'}
        </div>

        <div className="space-y-2.5">
          {currentOrder.map((id, idx) => {
            const item = items.find((i) => i.id === id);
            if (!item) return null;
            return (
              <div
                key={id}
                className="p-3.5 rounded-2xl border-2 border-slate-200 bg-white flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-sky-100 text-sky-800 font-math font-extrabold text-sm flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-math tabular-nums font-extrabold text-slate-900 text-sm sm:text-base">
                      {item.label || (lang === 'vi' ? item.labelVi : item.labelEn)}
                    </div>
                    {(item.subVi || item.subEn) && (
                      <div className="text-xs text-slate-500 font-medium">
                        {lang === 'vi' ? item.subVi : item.subEn}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => swap(idx, idx - 1)}
                    aria-label="Move up"
                    className="w-9 h-9 rounded-lg border border-slate-300 bg-slate-50 hover:bg-sky-50 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === currentOrder.length - 1}
                    onClick={() => swap(idx, idx + 1)}
                    aria-label="Move down"
                    className="w-9 h-9 rounded-lg border border-slate-300 bg-slate-50 hover:bg-sky-50 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Ensure orderedIds gets persisted if user confirms initial order */}
        {!ans.orderedIds && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                audioManager.play('click');
                onChangeAnswer({ orderedIds: currentOrder });
              }}
              className="text-xs font-bold text-sky-700 underline cursor-pointer"
            >
              {lang === 'vi' ? 'Xác nhận thứ tự hiện tại' : 'Lock current order'}
            </button>
          </div>
        )}

        {renderSubmitBar()}
      </div>
    );
  }

  // ==================== 14. DISPATCH BUG HUNT (SYS-5 TASK 3) ====================
  if (task.type === 'dispatch_bug_hunt') {
    const reports = (task.config?.reports || []) as Array<{ id: string; text: string }>;
    const fixes = (task.config?.fixes || []) as Array<{ id: string; text: string }>;

    return (
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-700">
            {lang === 'vi' ? '1. Chọn báo cáo có phép so sánh sai:' : '1. Select the false comparison report:'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {reports.map((rep) => {
              const selected = ans.reportId === rep.id;
              return (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => {
                    audioManager.play('click');
                    onChangeAnswer({ ...ans, reportId: rep.id });
                  }}
                  className={`p-3.5 rounded-xl border-2 font-math tabular-nums text-sm sm:text-base font-extrabold transition-all cursor-pointer ${
                    selected
                      ? 'border-rose-500 bg-rose-50 text-rose-900'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-rose-300'
                  }`}
                >
                  {rep.text}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-700">
            {lang === 'vi' ? '2. Chọn kết quả so sánh đúng:' : '2. Choose the corrected comparison:'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {fixes.map((fx) => {
              const selected = ans.fixId === fx.id;
              return (
                <button
                  key={fx.id}
                  type="button"
                  onClick={() => {
                    audioManager.play('click');
                    onChangeAnswer({ ...ans, fixId: fx.id });
                  }}
                  className={`p-3.5 rounded-xl border-2 font-math tabular-nums text-sm sm:text-base font-extrabold transition-all cursor-pointer ${
                    selected
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-400'
                  }`}
                >
                  {fx.text}
                </button>
              );
            })}
          </div>
        </div>

        {renderSubmitBar()}
      </div>
    );
  }

  // ==================== 15. SCHEDULE FILL (SYS-6 TASK 1) ====================
  if (task.type === 'schedule_fill') {
    const lines = (task.config?.lines || []) as Array<{
      id: string;
      titleVi: string;
      titleEn: string;
      items: string[];
    }>;
    const values = (ans.values || {}) as Record<string, string>;

    return (
      <div className="space-y-4">
        {lines.map((ln) => (
          <div key={ln.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2.5">
            <div className="text-xs font-bold text-sky-800">
              {lang === 'vi' ? ln.titleVi : ln.titleEn}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {ln.items.map((cell, idx) =>
                cell === '__INPUT__' ? (
                  <input
                    key={idx}
                    type="text"
                    inputMode="numeric"
                    value={values[ln.id] ?? ''}
                    onChange={(e) =>
                      onChangeAnswer({
                        values: { ...values, [ln.id]: e.target.value },
                      })
                    }
                    placeholder="?"
                    className="w-36 px-3 py-2 rounded-xl border-2 border-sky-500 bg-white font-math tabular-nums text-base font-extrabold text-center text-slate-900 focus:outline-none"
                  />
                ) : (
                  <span
                    key={idx}
                    className="px-3 py-2 rounded-xl bg-white border border-slate-200 font-math tabular-nums text-sm sm:text-base font-bold text-slate-800"
                  >
                    {cell}
                  </span>
                )
              )}
            </div>
          </div>
        ))}

        {renderSubmitBar()}
      </div>
    );
  }

  // ==================== 16. TRACK MARKER (SYS-6 TASK 2) ====================
  if (task.type === 'track_marker') {
    const ticks = (task.config?.ticks || []) as Array<{
      pos: number;
      label: string;
      choiceId?: string;
    }>;
    const minPos = Number(task.config?.minPos ?? 4000000);
    const maxPos = Number(task.config?.maxPos ?? 5000000);
    const xStart = 55;
    const xEnd = 535;

    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-cyan-200 bg-cyan-50/40 p-3 sm:p-4">
          <svg viewBox="0 0 600 142" className="w-full h-auto bg-white rounded-xl border border-cyan-100">
            <line x1={xStart - 16} y1="78" x2={xEnd + 28} y2="78" stroke="#64748B" strokeWidth="3.5" strokeLinecap="round" />
            <polygon points={`${xEnd + 28},70 ${xEnd + 44},78 ${xEnd + 28},86`} fill="#0284C7" />
            {ticks.map((tk, i) => {
              const ratio = (tk.pos - minPos) / Math.max(1, maxPos - minPos);
              const x = xStart + ratio * (xEnd - xStart);
              const isChoice = Boolean(tk.choiceId);
              const selected = isChoice && ans.choiceId === tk.choiceId;
              return (
                <g
                  key={i}
                  onClick={() => {
                    if (!tk.choiceId) return;
                    audioManager.play('click');
                    onChangeAnswer({ choiceId: tk.choiceId });
                  }}
                  className={isChoice ? 'cursor-pointer' : undefined}
                >
                  <line x1={x} y1="66" x2={x} y2="90" stroke="#334155" strokeWidth="2.5" />
                  {isChoice ? (
                    <>
                      <circle
                        cx={x}
                        cy="78"
                        r={selected ? 11 : 8}
                        fill={selected ? '#059669' : '#F97316'}
                        stroke="#FFFFFF"
                        strokeWidth="3"
                      />
                      <rect
                        x={x - 17}
                        y="24"
                        width="34"
                        height="28"
                        rx="8"
                        fill={selected ? '#059669' : '#FFF7ED'}
                        stroke={selected ? '#047857' : '#F97316'}
                        strokeWidth="2"
                      />
                      <text
                        x={x}
                        y="43"
                        textAnchor="middle"
                        fill={selected ? '#FFFFFF' : '#C2410C'}
                        fontSize="14"
                        fontWeight="800"
                        fontFamily="Outfit, sans-serif"
                      >
                        {tk.choiceId!.toUpperCase()}
                      </text>
                    </>
                  ) : (
                    <circle cx={x} cy="78" r="5" fill="#0284C7" />
                  )}
                  <text
                    x={x}
                    y="116"
                    textAnchor="middle"
                    fill="#0F172A"
                    fontSize="12"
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

        <div className="flex flex-wrap gap-2">
          {ticks
            .filter((tk) => tk.choiceId)
            .map((tk) => {
              const selected = ans.choiceId === tk.choiceId;
              return (
                <button
                  key={tk.choiceId}
                  type="button"
                  onClick={() => {
                    audioManager.play('click');
                    onChangeAnswer({ choiceId: tk.choiceId });
                  }}
                  className={`px-4 py-2.5 rounded-xl border-2 font-display font-bold text-sm cursor-pointer ${
                    selected
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-sky-400'
                  }`}
                >
                  {lang === 'vi' ? 'Điểm' : 'Point'} {tk.choiceId!.toUpperCase()}
                </button>
              );
            })}
        </div>

        {renderSubmitBar()}
      </div>
    );
  }

  // ==================== 17. SCHEDULE ANOMALY (SYS-6 TASK 3) ====================
  if (task.type === 'schedule_anomaly') {
    const cars = (task.config?.cars || []) as Array<{ id: string; number: string }>;
    const fixes = (task.config?.fixes || []) as Array<{ id: string; label: string }>;

    return (
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-700">
            {lang === 'vi' ? '1. Chạm vào toa tàu mang số sai quy luật (+500):' : '1. Tap the car breaking the +500 rule:'}
          </div>
          <div className="flex flex-wrap gap-2.5">
            {cars.map((car, idx) => {
              const selected = ans.carId === car.id;
              return (
                <button
                  key={car.id}
                  type="button"
                  onClick={() => {
                    audioManager.play('click');
                    onChangeAnswer({ ...ans, carId: car.id });
                  }}
                  className={`px-3.5 py-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-rose-500 bg-rose-50 text-rose-900 shadow-xs'
                      : 'border-slate-200 bg-white text-slate-900 hover:border-sky-400'
                  }`}
                >
                  <div className="text-[10px] font-bold text-slate-500">
                    {lang === 'vi' ? `Toa ${idx + 1}` : `Car ${idx + 1}`}
                  </div>
                  <div className="font-math tabular-nums text-base font-extrabold mt-0.5 flex items-center gap-1.5">
                    {selected && <AlertTriangle className="w-4 h-4 text-rose-600" />}
                    <span>{car.number}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-700">
            {lang === 'vi' ? '2. Chọn mã số đúng thay thế cho toa bị lỗi:' : '2. Choose the right number for that car:'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {fixes.map((fx) => {
              const selected = ans.fixId === fx.id;
              return (
                <button
                  key={fx.id}
                  type="button"
                  onClick={() => {
                    audioManager.play('click');
                    onChangeAnswer({ ...ans, fixId: fx.id });
                  }}
                  className={`p-3.5 rounded-xl border-2 font-math tabular-nums text-base font-extrabold cursor-pointer ${
                    selected
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-400'
                  }`}
                >
                  {fx.label}
                </button>
              );
            })}
          </div>
        </div>

        {renderSubmitBar()}
      </div>
    );
  }

  // ==================== 18. GRAND CHALLENGE LINKED STEPS 1 & 3 ====================
  if (task.type === 'grand_linked_step') {
    const bulletin = (task.config?.bulletin || []) as Array<any>;
    const seqDisplay = (task.config?.sequenceDisplay || []) as string[];
    const inputs = (task.config?.inputs || []) as Array<{ id: string; labelVi: string; labelEn: string }>;
    const inputVals = (ans.inputs || {}) as Record<string, string>;

    return (
      <div className="space-y-4">
        {bulletin.length > 0 && (
          <div className="rounded-2xl bg-slate-900 text-white p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-2">
            {bulletin.map((b) => (
              <div key={b.id} className="rounded-xl bg-slate-800 p-2.5">
                <div className="text-[11px] font-bold text-sky-300">
                  {lang === 'vi' ? b.nameVi : b.nameEn}
                </div>
                <div className="font-math tabular-nums text-xs sm:text-sm font-extrabold text-amber-300 mt-0.5">
                  {b.valDisplay || (lang === 'vi' ? b.valDisplayVi : b.valDisplayEn)}
                </div>
              </div>
            ))}
          </div>
        )}

        {seqDisplay.length > 0 && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 flex flex-wrap items-center gap-2">
            <Sparkles className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="text-xs font-bold text-rose-900 mr-2">
              {lang === 'vi' ? 'Chuỗi tín hiệu sân ga:' : 'Arrival Signal Sequence:'}
            </span>
            {seqDisplay.map((item, idx) => (
              <span key={idx} className="px-3 py-1 rounded-lg bg-white border border-rose-200 font-math tabular-nums text-sm font-extrabold text-slate-900">
                {item}
              </span>
            ))}
          </div>
        )}

        <div className="space-y-3">
          {inputs.map((inp) => (
            <div key={inp.id} className="space-y-1.5">
              <label className="block text-xs sm:text-sm font-bold text-slate-800">
                {lang === 'vi' ? inp.labelVi : inp.labelEn}
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={inputVals[inp.id] ?? ''}
                onChange={(e) =>
                  onChangeAnswer({
                    inputs: { ...inputVals, [inp.id]: e.target.value },
                  })
                }
                placeholder={lang === 'vi' ? 'Nhập số tự nhiên...' : 'Enter whole number...'}
                className="w-full sm:w-80 px-4 py-3 rounded-xl border-2 border-rose-300 bg-white font-math tabular-nums text-lg font-extrabold text-slate-900 focus:outline-none focus:border-rose-600"
              />
            </div>
          ))}
        </div>

        {renderSubmitBar()}
      </div>
    );
  }

  return (
    <div className="p-4 text-sm text-slate-500">
      <Cpu className="w-5 h-5 inline mr-2" />
      {lang === 'vi' ? 'Không nhận dạng được bảng điều khiển.' : 'Console type unavailable.'}
    </div>
  );
}
