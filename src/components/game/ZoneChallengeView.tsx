import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Award,
} from 'lucide-react';
import { api } from '../../services/api.ts';
import { audioManager } from '../../services/audioManager.ts';
import { prefetchQuestionAudioQueue } from '../../services/ttsService.ts';
import type {
  GameCodeShard,
  GameProgressRecord,
  GameQuestionClient,
  GameZoneClient,
  Language,
} from '../../types.ts';
import { CartoonImage } from '../CartoonIllustrations.tsx';
import { EnglishListenButton } from '../EnglishListenButton.tsx';

interface ZoneChallengeViewProps {
  gameId: string;
  zone: GameZoneClient;
  progress: GameProgressRecord;
  lang: Language;
  onBackToMap: () => void;
  onProgressUpdated: (next: GameProgressRecord) => void;
  onProceedNextZone: (nextZoneNumber: number) => void;
  onOpenGate: () => void;
}

interface FeedbackState {
  questionId: string;
  isCorrect: boolean;
  pointsEarned: number;
  bonusPoints: number;
  earnedShard: GameCodeShard | null;
  allShardsCollected: boolean;
  messageEn: string;
  messageVi: string;
  key: number;
}

function getGameNumericInputError(raw: unknown, lang: Language): string {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return '';
  if (!/^[0-9 ,.]+$/.test(trimmed)) {
    return lang === 'vi'
      ? 'Chỉ được nhập chữ số hợp lệ (không nhập chữ cái, ký tự lạ, dấu phép tính hay đơn vị).'
      : 'Enter valid digits only (no letters, symbols, operators, or units).';
  }
  if (/^0\d+$/.test(trimmed)) {
    return lang === 'vi'
      ? 'Không viết chữ số 0 thừa ở đầu số (ví dụ: viết 70 thay vì 070).'
      : 'Do not include leading zeros (for example, write 70 instead of 070).';
  }
  const ok =
    /^(0|[1-9]\d*)$/.test(trimmed) ||
    /^[1-9]\d{0,2}( \d{3})+$/.test(trimmed) ||
    /^[1-9]\d{0,2}(,\d{3})+$/.test(trimmed) ||
    /^[1-9]\d{0,2}(\.\d{3})+$/.test(trimmed);
  if (!ok) {
    return lang === 'vi'
      ? 'Cách tách nhóm hàng nghìn chưa đúng chuẩn (viết liền như 43526 hoặc tách đúng 3 chữ số như 43 526 / 43,526).'
      : 'Invalid thousands grouping (write digits together like 43526 or group by 3 digits like 43,526).';
  }
  return '';
}

export function ZoneChallengeView({
  gameId,
  zone,
  progress,
  lang,
  onBackToMap,
  onProgressUpdated,
  onProceedNextZone,
  onOpenGate,
}: ZoneChallengeViewProps) {
  const firstUnsolvedIdx = zone.questions.findIndex(
    (q) => !progress.solvedQuestionIds.includes(q.id)
  );
  const [questionIdx, setQuestionIdx] = useState(firstUnsolvedIdx >= 0 ? firstUnsolvedIdx : 0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Interactive temporary states
  const [activeDragTile, setActiveDragTile] = useState<string | null>(null);
  const [activeMatchLeft, setActiveMatchLeft] = useState<string | null>(null);

  useEffect(() => {
    const idx = zone.questions.findIndex((q) => !progress.solvedQuestionIds.includes(q.id));
    setQuestionIdx(idx >= 0 ? idx : 0);
    setFeedback(null);
    setErrorMsg('');
    setActiveDragTile(null);
    setActiveMatchLeft(null);
  }, [zone.zoneNumber]);

  useEffect(() => {
    const targetQ = zone.questions[questionIdx] || zone.questions[0];
    if (zone.questions.length > 0) {
      prefetchQuestionAudioQueue(
        zone.questions.map((q) => q.id),
        targetQ?.id
      );
    }
  }, [zone.zoneNumber, questionIdx]);

  const currentQ = zone.questions[questionIdx] || zone.questions[0];
  const isZoneCompleted = progress.completedZones.includes(zone.zoneNumber);
  const isCurrentSolved = progress.solvedQuestionIds.includes(currentQ.id);

  const setAnswer = (qId: string, val: any) => {
    setAnswers((prev) => ({ ...prev, [qId]: val }));
    if (feedback && feedback.questionId === qId && !feedback.isCorrect) {
      setFeedback(null);
    }
  };

  const handleCheckSubmit = async () => {
    audioManager.play('click');
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await api.submitGameAnswer(gameId, currentQ.id, answers[currentQ.id] ?? null);
      onProgressUpdated(res.progress);

      if (res.isCorrect) {
        if (res.earnedShard) {
          audioManager.play('lesson_complete');
        } else {
          audioManager.play('correct');
        }
        setFeedback({
          questionId: currentQ.id,
          isCorrect: true,
          pointsEarned: res.pointsEarned,
          bonusPoints: res.bonusPoints,
          earnedShard: res.earnedShard ? zone.rewardShard : null,
          allShardsCollected: res.allShardsCollected,
          messageEn: res.explanationEn,
          messageVi: res.explanationVi,
          key: Date.now(),
        });
      } else {
        audioManager.play('incorrect');
        setFeedback({
          questionId: currentQ.id,
          isCorrect: false,
          pointsEarned: 0,
          bonusPoints: 0,
          earnedShard: null,
          allShardsCollected: false,
          messageEn: res.hintEn,
          messageVi: res.hintVi,
          key: Date.now(),
        });
      }
    } catch (err: any) {
      audioManager.play('incorrect');
      setErrorMsg(err.message || 'Không thể kiểm tra câu trả lời');
    } finally {
      setSubmitting(false);
    }
  };

  const renderMechanism = (q: GameQuestionClient) => {
    const ans = answers[q.id] || {};

    switch (q.mechanism) {
      case 'fill_number': {
        const inputErr = getGameNumericInputError(ans.value, lang);
        return (
          <div className="space-y-1.5">
            <input
              type="text"
              inputMode="numeric"
              value={ans.value ?? ''}
              onChange={(e) => setAnswer(q.id, { value: e.target.value })}
              placeholder={
                lang === 'vi'
                  ? q.options?.placeholderVi || 'Nhập đáp án...'
                  : q.options?.placeholderEn || 'Enter answer...'
              }
              className={`w-full sm:w-80 min-h-[52px] px-4 py-3 rounded-xl border-2 focus:outline-none bg-white font-math text-xl font-bold text-slate-900 ${
                inputErr
                  ? 'border-rose-400 focus:border-rose-500'
                  : 'border-slate-300 focus:border-sky-600'
              }`}
            />
            {inputErr && <p className="text-xs font-semibold text-rose-600">{inputErr}</p>}
          </div>
        );
      }

      case 'multiple_choice': {
        const opts = (q.options || []) as Array<{ id: string; textEn: string; textVi: string }>;
        const letters = ['A', 'B', 'C', 'D'];
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {opts.map((opt, idx) => {
              const selected = ans.choiceId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    audioManager.play('click');
                    setAnswer(q.id, { choiceId: opt.id });
                  }}
                  className={`min-h-[56px] p-4 rounded-2xl border-2 text-left transition-all flex items-start gap-3 cursor-pointer ${
                    selected
                      ? 'border-sky-600 bg-sky-50 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-sky-300 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center font-display font-bold text-sm shrink-0 ${
                      selected ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {letters[idx] || idx + 1}
                  </span>
                  <div className="pt-0.5">
                    <div className="font-semibold text-slate-900 text-base">{opt.textEn}</div>
                    {opt.textVi !== opt.textEn && (
                      <div className="text-sm text-slate-600 mt-0.5">{opt.textVi}</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        );
      }

      case 'multi_select': {
        const choices = (q.options?.choices || []) as Array<{ id: string; label: string }>;
        const selectedIds = Array.isArray(ans.selectedIds) ? (ans.selectedIds as string[]) : [];

        const toggleChoice = (id: string) => {
          audioManager.play('click');
          const exists = selectedIds.includes(id);
          const next = exists
            ? selectedIds.filter((x) => x !== id)
            : [...selectedIds, id];
          setAnswer(q.id, { selectedIds: next });
        };

        return (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-600">
              {lang === 'vi'
                ? 'Chạm vào nhiều thẻ số đúng để chọn (hoặc chạm lại để bỏ chọn):'
                : 'Tap all matching number cards (tap again to unselect):'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {choices.map((c) => {
                const active = selectedIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleChoice(c.id)}
                    className={`min-h-[58px] px-4 py-3 rounded-2xl border-2 font-math text-xl font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      active
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs'
                        : 'border-slate-200 bg-white text-slate-900 hover:border-sky-300'
                    }`}
                  >
                    <span>{c.label}</span>
                    {active && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      case 'ordering': {
        const items = (q.options?.items || []) as Array<{ id: string; label: string }>;
        const orderedIds: string[] =
          Array.isArray(ans.orderedIds) && ans.orderedIds.length === items.length
            ? ans.orderedIds
            : items.map((it) => it.id);

        const moveItem = (idx: number, delta: number) => {
          const target = idx + delta;
          if (target < 0 || target >= orderedIds.length) return;
          audioManager.play('drag_drop');
          const next = [...orderedIds];
          const [removed] = next.splice(idx, 1);
          next.splice(target, 0, removed);
          setAnswer(q.id, { orderedIds: next });
        };

        const reorderByDrop = (fromId: string, toIndex: number) => {
          const fromIdx = orderedIds.indexOf(fromId);
          if (fromIdx === -1 || fromIdx === toIndex) return;
          audioManager.play('drag_drop');
          const next = [...orderedIds];
          const [removed] = next.splice(fromIdx, 1);
          next.splice(toIndex, 0, removed);
          setAnswer(q.id, { orderedIds: next });
        };

        return (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-sky-700">
              {lang === 'vi' ? q.options?.directionLabelVi : q.options?.directionLabelEn}
            </p>
            <div className="space-y-2.5">
              {orderedIds.map((id, idx) => {
                const item = items.find((it) => it.id === id);
                if (!item) return null;
                return (
                  <div
                    key={id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const draggedId = e.dataTransfer.getData('text/plain');
                      if (draggedId) reorderByDrop(draggedId, idx);
                    }}
                    className="p-3.5 rounded-xl bg-white border-2 border-slate-200 hover:border-sky-300 flex items-center justify-between gap-3 cursor-grab active:cursor-grabbing"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-lg bg-sky-100 text-sky-800 font-math font-bold text-sm flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-slate-900 text-sm sm:text-base">
                        {item.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveItem(idx, -1)}
                        aria-label="Move up"
                        className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === orderedIds.length - 1}
                        onClick={() => moveItem(idx, 1)}
                        aria-label="Move down"
                        className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      case 'matching': {
        const left = (q.options?.left || []) as Array<{
          id: string;
          textEn: string;
          textVi: string;
        }>;
        const right = (q.options?.right || []) as Array<{
          id: string;
          textEn: string;
          textVi: string;
        }>;
        const pairs = (ans.pairs || {}) as Record<string, string>;
        const pairColors = [
          'bg-sky-600 text-white border-sky-600',
          'bg-emerald-600 text-white border-emerald-600',
          'bg-orange-500 text-white border-orange-500',
          'bg-violet-600 text-white border-violet-600',
        ];

        const pairItems = (leftId: string, rightId: string) => {
          audioManager.play('matching');
          const next = { ...pairs };
          for (const k of Object.keys(next)) {
            if (next[k] === rightId) delete next[k];
          }
          next[leftId] = rightId;
          setAnswer(q.id, { pairs: next });
          setActiveMatchLeft(null);
        };

        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>
                {lang === 'vi'
                  ? 'Chọn (hoặc kéo) một thẻ bên trái rồi nối vào kết quả bên phải:'
                  : 'Select (or drag) an item on the left and match it on the right:'}
              </span>
              {Object.keys(pairs).length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    audioManager.play('click');
                    setAnswer(q.id, { pairs: {} });
                  }}
                  className="inline-flex items-center gap-1 text-sky-700 hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{lang === 'vi' ? 'Nối lại' : 'Reset'}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2.5">
                {left.map((item, idx) => {
                  const isSelected = activeMatchLeft === item.id;
                  const pairedRightId = pairs[item.id];
                  const pairIdx = pairedRightId ? idx : -1;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', item.id);
                        setActiveMatchLeft(item.id);
                      }}
                      onClick={() => {
                        audioManager.play('click');
                        setActiveMatchLeft((prev) => (prev === item.id ? null : item.id));
                      }}
                      className={`w-full min-h-[54px] p-3.5 rounded-xl border-2 text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        isSelected
                          ? 'border-orange-500 bg-orange-50'
                          : pairedRightId
                          ? 'border-emerald-400 bg-emerald-50/40'
                          : 'border-slate-200 bg-white hover:border-sky-300'
                      }`}
                    >
                      <div className="font-math font-bold text-slate-900">
                        {lang === 'vi' ? item.textVi : item.textEn}
                      </div>
                      <span
                        className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                          pairIdx >= 0
                            ? pairColors[pairIdx % pairColors.length]
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {idx + 1}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                {right.map((item) => {
                  const matchedLeftIndex = left.findIndex((l) => pairs[l.id] === item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const leftId = e.dataTransfer.getData('text/plain') || activeMatchLeft;
                        if (leftId) pairItems(leftId, item.id);
                      }}
                      onClick={() => {
                        if (activeMatchLeft) {
                          pairItems(activeMatchLeft, item.id);
                        } else if (matchedLeftIndex >= 0) {
                          audioManager.play('click');
                          const next = { ...pairs };
                          delete next[left[matchedLeftIndex].id];
                          setAnswer(q.id, { pairs: next });
                        }
                      }}
                      className={`w-full min-h-[54px] p-3.5 rounded-xl border-2 text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        activeMatchLeft
                          ? 'border-sky-300 bg-sky-50/40 hover:border-orange-500'
                          : matchedLeftIndex >= 0
                          ? 'border-emerald-400 bg-emerald-50/40'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                          matchedLeftIndex >= 0
                            ? pairColors[matchedLeftIndex % pairColors.length]
                            : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {matchedLeftIndex >= 0 ? matchedLeftIndex + 1 : '·'}
                      </span>
                      <div className="font-math font-bold text-slate-900">
                        {lang === 'vi' ? item.textVi : item.textEn}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      }

      case 'find_error': {
        const steps = (q.options?.steps || []) as Array<{
          id: string;
          textEn: string;
          textVi: string;
        }>;
        const corrections = (q.options?.correctionOptions || []) as Array<{
          id: string;
          textEn: string;
          textVi: string;
        }>;

        return (
          <div className="space-y-5">
            <div>
              <p className="text-xs font-bold text-slate-600 mb-2">
                {lang === 'vi' ? '1. Chọn bước bị lỗi:' : '1. Select the faulty step:'}
              </p>
              <div className="space-y-2">
                {steps.map((st) => {
                  const selected = ans.errorStepId === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        audioManager.play('click');
                        setAnswer(q.id, { ...ans, errorStepId: st.id });
                      }}
                      className={`w-full p-3.5 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-rose-500 bg-rose-50'
                          : 'border-slate-200 bg-white hover:border-rose-300'
                      }`}
                    >
                      <div className="font-semibold text-slate-900">{st.textEn}</div>
                      <div className="text-sm text-slate-600 mt-0.5">{st.textVi}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-slate-600 mb-2">
                {lang === 'vi' ? '2. Chọn cách sửa đúng:' : '2. Pick the correct fix:'}
              </p>
              <div className="space-y-2">
                {corrections.map((c) => {
                  const selected = ans.correctionId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        audioManager.play('click');
                        setAnswer(q.id, { ...ans, correctionId: c.id });
                      }}
                      className={`w-full p-3.5 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-emerald-600 bg-emerald-50'
                          : 'border-slate-200 bg-white hover:border-emerald-300'
                      }`}
                    >
                      <div className="font-semibold text-slate-900">{c.textEn}</div>
                      <div className="text-sm text-slate-600 mt-0.5">{c.textVi}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      }

      case 'drag_buckets': {
        const tiles = (q.options?.tiles || []) as string[];
        const buckets = (q.options?.buckets || []) as Array<{
          id: string;
          labelEn: string;
          labelVi: string;
        }>;
        const bucketItems = (ans.bucketItems || {}) as Record<string, string[]>;
        const placedTiles = new Set(Object.values(bucketItems).flat());
        const availableTiles = tiles.filter((t) => !placedTiles.has(t));

        const assignToBucket = (tile: string, bucketId: string) => {
          audioManager.play('drag_drop');
          const next: Record<string, string[]> = {};
          for (const b of buckets) {
            next[b.id] = (bucketItems[b.id] || []).filter((x) => x !== tile);
          }
          next[bucketId] = [...(next[bucketId] || []), tile];
          setAnswer(q.id, { bucketItems: next });
          setActiveDragTile(null);
        };

        const removeFromBucket = (tile: string, bucketId: string) => {
          audioManager.play('click');
          setAnswer(q.id, {
            bucketItems: {
              ...bucketItems,
              [bucketId]: (bucketItems[bucketId] || []).filter((x) => x !== tile),
            },
          });
        };

        return (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <p className="text-xs font-semibold text-slate-600 mb-2.5">
                {lang === 'vi'
                  ? 'Kéo thẻ số hoặc chạm vào thẻ rồi chạm vào khu vườn tương ứng:'
                  : 'Drag a number tile or tap a tile then tap a garden:'}
              </p>
              <div className="flex flex-wrap gap-2.5 min-h-[48px]">
                {availableTiles.length === 0 ? (
                  <span className="text-sm text-emerald-700 font-semibold">
                    {lang === 'vi' ? 'Đã xếp hết tất cả thẻ số!' : 'All number tiles placed!'}
                  </span>
                ) : (
                  availableTiles.map((tile) => (
                    <button
                      key={tile}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', tile);
                        setActiveDragTile(tile);
                      }}
                      onClick={() => {
                        audioManager.play('click');
                        setActiveDragTile((prev) => (prev === tile ? null : tile));
                      }}
                      className={`px-4 py-2.5 rounded-xl font-math font-bold text-base border-2 transition-all cursor-grab active:cursor-grabbing ${
                        activeDragTile === tile
                          ? 'border-orange-500 bg-orange-50 text-orange-800 scale-105'
                          : 'border-sky-300 bg-white text-slate-900 hover:border-sky-500'
                      }`}
                    >
                      {tile}
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {buckets.map((bucket) => {
                const items = bucketItems[bucket.id] || [];
                return (
                  <div
                    key={bucket.id}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const tile = e.dataTransfer.getData('text/plain') || activeDragTile;
                      if (tile) assignToBucket(tile, bucket.id);
                    }}
                    onClick={() => {
                      if (activeDragTile) assignToBucket(activeDragTile, bucket.id);
                    }}
                    className={`p-4 rounded-2xl border-2 border-dashed min-h-[140px] transition-colors ${
                      activeDragTile
                        ? 'border-orange-400 bg-orange-50/40 cursor-pointer'
                        : 'border-emerald-300 bg-emerald-50/40'
                    }`}
                  >
                    <div className="font-display font-bold text-base text-slate-900 mb-3">
                      {bucket.labelVi} · <span className="text-emerald-700">{bucket.labelEn}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {items.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeFromBucket(item, bucket.id);
                          }}
                          className="px-3.5 py-2 rounded-xl bg-white border border-emerald-300 font-math font-bold text-slate-900 hover:bg-rose-50 hover:border-rose-300 cursor-pointer"
                        >
                          {item} ×
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      case 'drag_slots': {
        const tiles = (q.options?.tiles || []) as string[];
        const slots = (q.options?.slots || []) as Array<{
          id: string;
          labelEn: string;
          labelVi: string;
        }>;
        const slotValues = (ans.slotValues || {}) as Record<string, string>;
        const usedTiles = new Set(Object.values(slotValues).filter(Boolean));
        const availableTiles = tiles.filter((t) => !usedTiles.has(t));

        const placeInSlot = (tile: string, slotId: string) => {
          audioManager.play('drag_drop');
          const next = { ...slotValues };
          for (const k of Object.keys(next)) {
            if (next[k] === tile) delete next[k];
          }
          next[slotId] = tile;
          setAnswer(q.id, { slotValues: next });
          setActiveDragTile(null);
        };

        const clearSlot = (slotId: string) => {
          audioManager.play('click');
          const next = { ...slotValues };
          delete next[slotId];
          setAnswer(q.id, { slotValues: next });
        };

        return (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <p className="text-xs font-semibold text-slate-600 mb-2.5">
                {lang === 'vi'
                  ? 'Kéo thả thẻ (hoặc chạm thẻ rồi chạm ô trống) để ghép công thức:'
                  : 'Drag tiles (or tap tile then slot) to complete the formula:'}
              </p>
              <div className="flex flex-wrap gap-2.5 min-h-[46px]">
                {availableTiles.map((tile) => (
                  <button
                    key={tile}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', tile);
                      setActiveDragTile(tile);
                    }}
                    onClick={() => {
                      audioManager.play('click');
                      setActiveDragTile((prev) => (prev === tile ? null : tile));
                    }}
                    className={`min-w-[52px] px-4 py-2.5 rounded-xl font-math font-bold text-lg border-2 transition-all cursor-grab active:cursor-grabbing ${
                      activeDragTile === tile
                        ? 'border-orange-500 bg-orange-50 text-orange-800 scale-105'
                        : 'border-violet-300 bg-white text-slate-900 hover:border-violet-500'
                    }`}
                  >
                    {tile}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {slots.map((slot) => {
                const placed = slotValues[slot.id];
                return (
                  <div
                    key={slot.id}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const tile = e.dataTransfer.getData('text/plain') || activeDragTile;
                      if (tile) placeInSlot(tile, slot.id);
                    }}
                    onClick={() => {
                      if (activeDragTile) {
                        placeInSlot(activeDragTile, slot.id);
                      } else if (placed) {
                        clearSlot(slot.id);
                      }
                    }}
                    className={`p-3.5 rounded-xl border-2 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      placed
                        ? 'border-emerald-400 bg-emerald-50/50'
                        : activeDragTile
                        ? 'border-dashed border-orange-400 bg-orange-50/50'
                        : 'border-dashed border-slate-300 bg-white'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-500">{slot.labelEn}</div>
                      <div className="text-sm font-bold text-slate-800">{slot.labelVi}</div>
                    </div>
                    <div className="min-w-[58px] h-11 px-3 rounded-lg bg-white border border-slate-200 flex items-center justify-center font-math font-bold text-lg text-slate-900">
                      {placed ? `${placed} ×` : '?'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Zone Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 p-4">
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

        <div className="text-center">
          <div className="text-xs font-semibold text-sky-700">
            {lang === 'vi' ? zone.lessonRefVi : zone.lessonRefEn}
          </div>
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
            {lang === 'vi'
              ? `Khu vực ${zone.zoneNumber}: ${zone.nameVi}`
              : `Zone ${zone.zoneNumber}: ${zone.nameEn}`}
          </h2>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          <KeyRound className="w-4 h-4 text-amber-500" />
          <span>{lang === 'vi' ? zone.rewardShard.nameVi : zone.rewardShard.nameEn}</span>
        </div>
      </div>

      {/* Zone Story Card + Guide Character */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 bg-white rounded-3xl border border-slate-200 p-5 items-stretch">
        <div className="md:col-span-5 aspect-[4/3] md:aspect-auto rounded-2xl overflow-hidden bg-sky-50">
          <CartoonImage
            src={zone.imageUrl}
            alt={zone.nameVi}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="md:col-span-7 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-bold text-orange-600">
              {lang === 'vi'
                ? `Hướng dẫn viên: ${zone.characterNameVi}`
                : `Guide: ${zone.characterNameEn}`}
            </div>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              {lang === 'vi' ? zone.storyVi : zone.storyEn}
            </p>
            <p className="text-xs sm:text-sm font-semibold text-sky-800 bg-sky-50 border border-sky-100 rounded-xl px-3.5 py-2.5">
              {lang === 'vi' ? zone.missionVi : zone.missionEn}
            </p>
          </div>

          {/* 3-Question Zone Stepper */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {zone.questions.map((q, idx) => {
              const solved = progress.solvedQuestionIds.includes(q.id);
              const active = idx === questionIdx;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    audioManager.play('click');
                    setQuestionIdx(idx);
                    setFeedback(null);
                    setActiveDragTile(null);
                    setActiveMatchLeft(null);
                  }}
                  className={`flex-1 min-w-[110px] py-2.5 px-3 rounded-xl font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 border-2 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-sky-600 bg-sky-600 text-white'
                      : solved
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-300'
                  }`}
                >
                  {solved && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                  <span>
                    {lang === 'vi' ? `Thử thách ${idx + 1}/3` : `Puzzle ${idx + 1}/3`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Puzzle Card */}
      <div
        key={feedback && !feedback.isCorrect ? `${currentQ.id}-${feedback.key}` : currentQ.id}
        className={`bg-white rounded-3xl border border-slate-200 p-5 sm:p-8 shadow-sm space-y-5 ${
          feedback && !feedback.isCorrect ? 'animate-gentle-shake' : ''
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-sky-700">
            {lang === 'vi'
              ? `Câu ${currentQ.orderInGame}/15 · ${currentQ.badgeVi} · +${currentQ.points} điểm`
              : `Puzzle ${currentQ.orderInGame}/15 · ${currentQ.badgeEn} · +${currentQ.points} pts`}
          </div>
          <div className="flex items-center gap-2">
            {isCurrentSolved && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                <span>{lang === 'vi' ? 'Đã giải mã' : 'Solved'}</span>
              </span>
            )}
            <EnglishListenButton
              questionId={currentQ.id}
              textEn={currentQ.promptEn}
              lang={lang}
              compact
            />
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug">
            {currentQ.promptEn}
          </h3>
          <p className="text-base text-slate-700 leading-relaxed bg-amber-50/60 border border-amber-100 rounded-xl px-4 py-2.5">
            {currentQ.promptVi}
          </p>
        </div>

        <div>{renderMechanism(currentQ)}</div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            disabled={submitting}
            onClick={handleCheckSubmit}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-display font-bold text-sm sm:text-base shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {submitting
                ? lang === 'vi'
                  ? 'Đang kiểm tra...'
                  : 'Checking...'
                : lang === 'vi'
                ? 'Kiểm tra & Giải mã'
                : 'Check & Unlock'}
            </span>
          </button>

          {questionIdx < zone.questions.length - 1 && (
            <button
              type="button"
              onClick={() => {
                audioManager.play('next');
                setQuestionIdx((i) => Math.min(zone.questions.length - 1, i + 1));
                setFeedback(null);
                setActiveDragTile(null);
                setActiveMatchLeft(null);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-bold text-slate-700 cursor-pointer"
            >
              <span>{lang === 'vi' ? 'Câu tiếp theo' : 'Next Puzzle'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {feedback && (
          <div
            role="status"
            className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${
              feedback.isCorrect
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-amber-50 border-amber-200 text-amber-950'
            }`}
          >
            {feedback.isCorrect ? (
              <>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-display font-bold text-base">
                      {lang === 'vi'
                        ? `Tuyệt vời! Chính xác! ${
                            feedback.pointsEarned > 0 ? `(+${feedback.pointsEarned} điểm)` : ''
                          }`
                        : `Awesome! Correct! ${
                            feedback.pointsEarned > 0 ? `(+${feedback.pointsEarned} pts)` : ''
                          }`}
                    </div>
                    <p className="text-sm text-emerald-900">
                      {lang === 'vi' ? feedback.messageVi : feedback.messageEn}
                    </p>
                  </div>
                </div>

                {feedback.earnedShard && (
                  <div className="p-4 rounded-xl bg-white border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-math font-extrabold text-sm shrink-0">
                        {feedback.earnedShard.codeSymbol}
                      </div>
                      <div>
                        <div className="font-display font-bold text-sm text-slate-900">
                          {lang === 'vi'
                            ? `Hoàn thành Khu vực ${zone.zoneNumber}! Nhận: ${feedback.earnedShard.nameVi}`
                            : `Zone ${zone.zoneNumber} Cleared! Earned: ${feedback.earnedShard.nameEn}`}
                        </div>
                        <div className="text-xs font-semibold text-emerald-700">
                          {lang === 'vi'
                            ? `+${feedback.bonusPoints} điểm thưởng`
                            : `+${feedback.bonusPoints} bonus points`}
                        </div>
                      </div>
                    </div>

                    {zone.zoneNumber < 5 ? (
                      <button
                        type="button"
                        onClick={() => {
                          audioManager.play('next');
                          onProceedNextZone(zone.zoneNumber + 1);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-display font-bold text-sm cursor-pointer"
                      >
                        <span>
                          {lang === 'vi'
                            ? `Đến Khu vực ${zone.zoneNumber + 1}`
                            : `Go to Zone ${zone.zoneNumber + 1}`}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          audioManager.play('next');
                          onOpenGate();
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-display font-bold text-sm cursor-pointer"
                      >
                        <KeyRound className="w-4 h-4" />
                        <span>
                          {lang === 'vi'
                            ? 'Mở Cánh cổng Toán học!'
                            : 'Unlock The Math Gate!'}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="flex items-start gap-3">
                <AlertCircle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-display font-bold text-base">
                    {lang === 'vi'
                      ? 'Chưa chính xác (không bị trừ điểm), thử suy nghĩ thêm chút nhé!'
                      : 'Not quite yet (no points lost) — think carefully and try again!'}
                  </div>
                  <div className="text-sm flex items-start gap-1.5 text-amber-900">
                    <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="whitespace-pre-line">
                      {lang === 'vi' ? feedback.messageVi : feedback.messageEn}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Persistent Banner if Zone was already completed earlier */}
        {isZoneCompleted && !feedback?.earnedShard && (
          <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-sky-900">
              <Award className="w-5 h-5 text-sky-600 shrink-0" />
              <span>
                {lang === 'vi'
                  ? `Em đã thu thập ${zone.rewardShard.nameVi} tại khu vực này.`
                  : `You already collected ${zone.rewardShard.nameEn} from this zone.`}
              </span>
            </div>
            {zone.zoneNumber < 5 ? (
              <button
                type="button"
                onClick={() => onProceedNextZone(zone.zoneNumber + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
              >
                <span>
                  {lang === 'vi'
                    ? `Sang Khu vực ${zone.zoneNumber + 1}`
                    : `Next: Zone ${zone.zoneNumber + 1}`}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : progress.earnedCodes.length === 5 ? (
              <button
                type="button"
                onClick={onOpenGate}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>
                  {lang === 'vi' ? 'Đến Cánh cổng Toán học' : 'Go to Math Gate'}
                </span>
              </button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
