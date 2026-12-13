import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Flag,
  CheckCircle2,
  AlertCircle,
  Send,
  Sparkles,
  Lightbulb,
  RotateCcw,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { toFriendlyErrorMessage } from '../firebase.ts';
import { audioManager } from '../services/audioManager.ts';
import { prefetchQuestionAudioQueue } from '../services/ttsService.ts';
import type {
  Language,
  LearningResultRecord,
  LessonSummary,
  QuestionClient,
  TopicCompletionSummary,
} from '../types.ts';
import { QuestionVisual } from './QuestionVisual.tsx';
import { EnglishListenButton } from './EnglishListenButton.tsx';

interface QuizWorkspaceProps {
  lessonId: string;
  lang: Language;
  onExit: () => void;
  onSubmitted: (payload: {
    result: LearningResultRecord;
    justCompletedTopic: boolean;
    topicSummary: TopicCompletionSummary | null;
  }) => void;
}

interface InstantCheckState {
  status: 'correct' | 'incorrect';
  hintEn: string;
  hintVi: string;
  key: number;
}

function getNumericInputError(raw: unknown, lang: Language): string {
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

export function QuizWorkspace({
  lessonId,
  lang,
  onExit,
  onSubmitted,
}: QuizWorkspaceProps) {
  const [lesson, setLesson] = useState<LessonSummary | null>(null);
  const [questions, setQuestions] = useState<QuestionClient[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [flagged, setFlagged] = useState<string[]>([]);
  const [startedAt, setStartedAt] = useState<string>(() => new Date().toISOString());

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Instant question check feedback
  const [checkFeedback, setCheckFeedback] = useState<Record<string, InstantCheckState>>({});
  const [checking, setChecking] = useState(false);

  // Matching interaction temporary selected left ID
  const [activeMatchLeft, setActiveMatchLeft] = useState<string | null>(null);
  // Drag-drop click-to-assign temporary selected tile
  const [activeDragTile, setActiveDragTile] = useState<string | null>(null);

  const draftTimerRef = useRef<number | null>(null);
  const loadedDraftRef = useRef(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg('');
    setCheckFeedback({});
    setActiveMatchLeft(null);
    setActiveDragTile(null);

    Promise.all([api.getLessonQuiz(lessonId), api.getDraft(lessonId)])
      .then(([quizData, draftData]) => {
        if (!active) return;
        setLesson(quizData.lesson);
        setQuestions(quizData.questions);

        if (draftData.draft) {
          const restoredIdx = Math.max(
            0,
            Math.min(quizData.questions.length - 1, draftData.draft.currentIndex)
          );
          setCurrentIndex(restoredIdx);
          setAnswers(draftData.draft.answers || {});
          setFlagged(draftData.draft.flagged || []);
          setStartedAt(draftData.draft.startedAt || new Date().toISOString());
          prefetchQuestionAudioQueue(
            quizData.questions.map((q) => q.id),
            quizData.questions[restoredIdx]?.id
          );
        } else {
          setCurrentIndex(0);
          setAnswers({});
          setFlagged([]);
          setStartedAt(new Date().toISOString());
          prefetchQuestionAudioQueue(
            quizData.questions.map((q) => q.id),
            quizData.questions[0]?.id
          );
        }
        loadedDraftRef.current = true;
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMsg(
          toFriendlyErrorMessage(
            err,
            lang === 'vi'
              ? 'Không thể tải dữ liệu bài học lúc này. Vui lòng thử lại nhé!'
              : 'Unable to load this lesson right now. Please try again!'
          )
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (draftTimerRef.current !== null) {
        window.clearTimeout(draftTimerRef.current);
      }
    };
  }, [lessonId]);

  // Debounced server-side draft persistence
  useEffect(() => {
    if (!loadedDraftRef.current || loading || questions.length === 0) return;
    if (draftTimerRef.current !== null) {
      window.clearTimeout(draftTimerRef.current);
    }
    draftTimerRef.current = window.setTimeout(() => {
      api
        .saveDraft(lessonId, {
          currentIndex,
          answers,
          flagged,
          startedAt,
        })
        .catch(() => {});
    }, 1200);
  }, [lessonId, currentIndex, answers, flagged, startedAt, loading, questions.length]);

  const currentQuestion = questions[currentIndex] || null;

  const setQuestionAnswer = (qId: string, value: any) => {
    setAnswers((prev) => ({ ...prev, [qId]: value }));
    setCheckFeedback((prev) => {
      if (!prev[qId]) return prev;
      const copy = { ...prev };
      delete copy[qId];
      return copy;
    });
  };

  const toggleFlag = (qId: string) => {
    audioManager.play('click');
    setFlagged((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]
    );
  };

  const goToIndex = (idx: number) => {
    if (idx < 0 || idx >= questions.length) return;
    audioManager.play('next');
    setActiveMatchLeft(null);
    setActiveDragTile(null);
    setCurrentIndex(idx);
    prefetchQuestionAudioQueue(
      questions.map((q) => q.id),
      questions[idx]?.id
    );
  };

  const handleCheckCurrent = async () => {
    if (!currentQuestion) return;
    audioManager.play('click');
    setChecking(true);
    try {
      const res = await api.checkQuestion(
        lessonId,
        currentQuestion.id,
        answers[currentQuestion.id] ?? null
      );
      if (res.isCorrect) {
        audioManager.play('correct');
      } else {
        audioManager.play('incorrect');
      }
      setCheckFeedback((prev) => ({
        ...prev,
        [currentQuestion.id]: {
          status: res.isCorrect ? 'correct' : 'incorrect',
          hintEn: res.hintEn,
          hintVi: res.hintVi,
          key: Date.now(),
        },
      }));
    } catch {
      // Non-blocking
    } finally {
      setChecking(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setErrorMsg('');
    audioManager.play('submit');
    try {
      const payload = await api.submitLesson(lessonId, { answers, startedAt });
      onSubmitted(payload);
    } catch (err: unknown) {
      audioManager.play('incorrect');
      setErrorMsg(
        toFriendlyErrorMessage(
          err,
          lang === 'vi'
            ? 'Chưa thể nộp bài lúc này. Vui lòng kiểm tra kết nối và thử lại nhé!'
            : 'Unable to submit your answers right now. Please check your connection and try again!'
        )
      );
    } finally {
      setSubmitting(false);
      setShowSubmitConfirm(false);
    }
  };

  const isQuestionAnswered = (q: QuestionClient): boolean => {
    const a = answers[q.id];
    if (!a) return false;
    switch (q.type) {
      case 'multiple_choice':
        return Boolean(a.choiceId);
      case 'true_false':
        return Boolean(
          a.answers &&
            q.options?.statements?.every((st: any) => typeof a.answers[st.id] === 'boolean')
        );
      case 'fill_number':
        return String(a.value ?? '').trim().length > 0;
      case 'drag_drop':
        if (q.options?.mode === 'buckets') {
          const totalPlaced = Object.values(a.bucketItems || {}).reduce(
            (acc: number, arr: any) => acc + (Array.isArray(arr) ? arr.length : 0),
            0
          );
          return totalPlaced === (q.options?.tiles?.length || 0);
        }
        return Boolean(
          a.slotValues &&
            q.options?.slots?.every((sl: any) => Boolean(a.slotValues[sl.id]))
        );
      case 'matching':
        return Boolean(
          a.pairs && q.options?.left?.every((l: any) => Boolean(a.pairs[l.id]))
        );
      case 'ordering':
        return Array.isArray(a.orderedIds) && a.orderedIds.length > 0;
      case 'find_error':
        return Boolean(a.errorStepId && a.correctionId);
      case 'visual_table':
        return String(a.value ?? '').trim().length > 0 || Boolean(a.choiceId);
      case 'essay':
        return String(a.text ?? '').trim().length > 0;
      case 'word_problem':
        return Boolean(
          a.stepValues &&
            q.options?.steps?.every(
              (st: any) => String(a.stepValues[st.id] ?? '').trim().length > 0
            )
        );
      default:
        return false;
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center text-slate-600">
        {lang === 'vi' ? 'Đang chuẩn bị 10 câu hỏi bài học...' : 'Loading 10 lesson questions...'}
      </div>
    );
  }

  if (errorMsg && !lesson) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border border-rose-200 p-6 text-center space-y-4">
          <p className="text-rose-700 font-semibold">{errorMsg}</p>
          <button
            type="button"
            onClick={onExit}
            className="px-5 py-2.5 rounded-xl bg-sky-600 text-white font-semibold cursor-pointer"
          >
            {lang === 'vi' ? 'Quay lại' : 'Go Back'}
          </button>
        </div>
      </div>
    );
  }

  if (!lesson || !currentQuestion) return null;

  const answeredCount = questions.filter(isQuestionAnswered).length;
  const feedback = checkFeedback[currentQuestion.id];
  const isFlagged = flagged.includes(currentQuestion.id);

  // Renderers for each of the 10 question types
  const renderInteractiveArea = (q: QuestionClient) => {
    const ans = answers[q.id] || {};

    switch (q.type) {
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
                    setQuestionAnswer(q.id, { choiceId: opt.id });
                  }}
                  className={`p-4 rounded-2xl border-2 text-left transition-all flex items-start gap-3 cursor-pointer ${
                    selected
                      ? 'border-sky-600 bg-sky-50 shadow-sm'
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

      case 'true_false': {
        const statements = (q.options?.statements || []) as Array<{
          id: string;
          textEn: string;
          textVi: string;
        }>;
        const currentMap = (ans.answers || {}) as Record<string, boolean>;
        return (
          <div className="space-y-3">
            {statements.map((st, idx) => {
              const val = currentMap[st.id];
              return (
                <div
                  key={st.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-500 mb-1">
                      {lang === 'vi' ? `Nhận định ${idx + 1}` : `Statement ${idx + 1}`}
                    </div>
                    <div className="font-semibold text-slate-900 text-base">{st.textEn}</div>
                    <div className="text-sm text-slate-600 mt-0.5">{st.textVi}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        audioManager.play('click');
                        setQuestionAnswer(q.id, {
                          answers: { ...currentMap, [st.id]: true },
                        });
                      }}
                      className={`px-4 py-2.5 rounded-xl font-bold text-sm border-2 transition-colors cursor-pointer whitespace-nowrap ${
                        val === true
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-400'
                      }`}
                    >
                      {lang === 'vi' ? 'Đúng (True)' : 'True (Đúng)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        audioManager.play('click');
                        setQuestionAnswer(q.id, {
                          answers: { ...currentMap, [st.id]: false },
                        });
                      }}
                      className={`px-4 py-2.5 rounded-xl font-bold text-sm border-2 transition-colors cursor-pointer whitespace-nowrap ${
                        val === false
                          ? 'bg-rose-600 border-rose-600 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-rose-400'
                      }`}
                    >
                      {lang === 'vi' ? 'Sai (False)' : 'False (Sai)'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        );
      }

      case 'fill_number':
      case 'visual_table': {
        if (q.type === 'visual_table' && q.options?.mode === 'select_digit_cell') {
          const cells = (q.options?.cells || []) as Array<{
            id: string;
            period: 'millions' | 'thousands' | 'ones';
            placeVi: string;
            placeEn: string;
            digit: string;
            disabled?: boolean;
          }>;
          const hidePeriodHeaders = Boolean(q.options?.hidePeriodHeaders);
          const hidePlaceHeaders = Boolean(q.options?.hidePlaceHeaders);
          const periodMeta = {
            millions: {
              header: 'bg-violet-600 text-white border-violet-500',
              sub: 'bg-violet-50 text-violet-900 border-violet-200',
              selected: 'bg-violet-600 text-white border-violet-700 shadow-sm',
              labelVi: 'Lớp triệu',
              labelEn: 'Millions period',
            },
            thousands: {
              header: 'bg-sky-600 text-white border-sky-500',
              sub: 'bg-sky-50 text-sky-900 border-sky-200',
              selected: 'bg-sky-600 text-white border-sky-700 shadow-sm',
              labelVi: 'Lớp nghìn',
              labelEn: 'Thousands period',
            },
            ones: {
              header: 'bg-emerald-600 text-white border-emerald-500',
              sub: 'bg-emerald-50 text-emerald-900 border-emerald-200',
              selected: 'bg-emerald-600 text-white border-emerald-700 shadow-sm',
              labelVi: 'Lớp đơn vị',
              labelEn: 'Ones period',
            },
          } as const;

          const groups: Array<{ period: 'millions' | 'thousands' | 'ones'; count: number }> = [];
          for (const c of cells) {
            const last = groups[groups.length - 1];
            if (last && last.period === c.period) last.count += 1;
            else groups.push({ period: c.period, count: 1 });
          }

          return (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-sky-700">
                {lang === 'vi'
                  ? 'Chạm trực tiếp vào chữ số/vị trí đúng trên bảng hàng và lớp:'
                  : 'Tap directly on the matching digit/position in the place-value table:'}
              </p>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse bg-white rounded-2xl overflow-hidden border-2 border-slate-200">
                  <thead>
                    {!hidePeriodHeaders && (
                      <tr>
                        {groups.map((g, idx) => (
                          <th
                            key={`${g.period}-${idx}`}
                            colSpan={g.count}
                            className={`py-2 px-2 text-center text-xs sm:text-sm font-extrabold border-r last:border-r-0 ${periodMeta[g.period].header}`}
                          >
                            <div>{periodMeta[g.period].labelVi}</div>
                            <div className="text-[11px] font-medium opacity-90">{periodMeta[g.period].labelEn}</div>
                          </th>
                        ))}
                      </tr>
                    )}
                    <tr>
                      {cells.map((c) => {
                        const selected = ans.choiceId === c.id;
                        return (
                          <th
                            key={c.id}
                            className={`py-2 px-1.5 text-center text-[11px] sm:text-xs font-bold border-b border-r last:border-r-0 ${
                              selected ? periodMeta[c.period].selected : periodMeta[c.period].sub
                            }`}
                          >
                            {hidePlaceHeaders ? (
                              <span className="font-math opacity-60">{c.id.toUpperCase()}</span>
                            ) : (
                              <>
                                <div>{c.placeVi}</div>
                                <div className="text-[10px] font-medium opacity-80">{c.placeEn}</div>
                              </>
                            )}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      {cells.map((c) => {
                        const selected = ans.choiceId === c.id;
                        return (
                          <td key={c.id} className="p-1.5 border-r last:border-r-0 border-slate-200 text-center">
                            <button
                              type="button"
                              disabled={c.disabled}
                              onClick={() => {
                                audioManager.play('click');
                                setQuestionAnswer(q.id, { choiceId: c.id });
                              }}
                              className={`w-full py-3 px-2 rounded-xl font-math text-xl sm:text-2xl font-extrabold border-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                selected
                                  ? `${periodMeta[c.period].selected} scale-[1.03]`
                                  : 'border-transparent bg-slate-50 text-slate-900 hover:border-sky-400 hover:bg-sky-50'
                              }`}
                            >
                              <div>{c.digit || '·'}</div>
                              <div className={`text-[10px] font-sans font-bold mt-0.5 ${selected ? 'text-white/90' : 'text-slate-400'}`}>
                                {c.id.toUpperCase()}
                              </div>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          );
        }

        if (q.type === 'visual_table' && q.options?.mode === 'select_number_line_point') {
          const ticks = (q.options?.ticks || []) as Array<{
            pos: number;
            label: string;
            choiceId?: string;
          }>;
          const minPos = Number(q.options?.minPos ?? 0);
          const maxPos = Number(q.options?.maxPos ?? 100);
          const xStart = 50;
          const xEnd = 540;

          return (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-sky-700">
                {lang === 'vi'
                  ? 'Chạm vào chữ cái hoặc điểm đánh dấu (A, B, C, D) đúng trên trục số:'
                  : 'Tap the correct marked position (A, B, C, D) on the number line:'}
              </p>
              <div className="rounded-2xl border border-sky-200 bg-sky-50/40 p-3 sm:p-4">
                <svg viewBox="0 0 600 140" className="w-full h-auto bg-white rounded-xl border border-sky-100">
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
                          setQuestionAnswer(q.id, { choiceId: tk.choiceId });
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
                          y="114"
                          textAnchor="middle"
                          fill="#0F172A"
                          fontSize="12.5"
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
                          setQuestionAnswer(q.id, { choiceId: tk.choiceId });
                        }}
                        className={`px-4 py-2 rounded-xl border-2 font-display font-bold text-sm transition-colors cursor-pointer ${
                          selected
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-white border-slate-200 text-slate-800 hover:border-sky-400'
                        }`}
                      >
                        {lang === 'vi'
                          ? `Điểm ${tk.choiceId!.toUpperCase()}`
                          : `Point ${tk.choiceId!.toUpperCase()}`}
                      </button>
                    );
                  })}
              </div>
            </div>
          );
        }

        const unit = lang === 'vi' ? q.options?.unitVi : q.options?.unitEn;
        const placeholder =
          lang === 'vi'
            ? q.options?.placeholderVi || 'Nhập kết quả...'
            : q.options?.placeholderEn || 'Enter number...';
        const inputErr = getNumericInputError(ans.value, lang);
        return (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                inputMode="numeric"
                value={ans.value ?? ''}
                onChange={(e) => setQuestionAnswer(q.id, { value: e.target.value })}
                placeholder={placeholder}
                className={`w-full sm:w-80 min-h-[52px] px-4 py-3 rounded-xl border-2 focus:outline-none font-math text-xl font-bold text-slate-900 bg-white ${
                  inputErr
                    ? 'border-rose-400 focus:border-rose-500'
                    : 'border-slate-300 focus:border-sky-600'
                }`}
              />
              {unit && <span className="text-base font-semibold text-slate-700">{unit}</span>}
            </div>
            {inputErr && <p className="text-xs font-semibold text-rose-600">{inputErr}</p>}
          </div>
        );
      }

      case 'drag_drop': {
        const tiles = (q.options?.tiles || []) as string[];
        if (q.options?.mode === 'buckets') {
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
            setQuestionAnswer(q.id, { bucketItems: next });
            setActiveDragTile(null);
          };

          const removeFromBucket = (tile: string, bucketId: string) => {
            audioManager.play('click');
            const next = {
              ...bucketItems,
              [bucketId]: (bucketItems[bucketId] || []).filter((x) => x !== tile),
            };
            setQuestionAnswer(q.id, { bucketItems: next });
          };

          return (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <p className="text-xs font-semibold text-slate-600 mb-2.5">
                  {lang === 'vi'
                    ? 'Kéo thẻ số hoặc chạm vào thẻ rồi chạm vào giỏ tương ứng:'
                    : 'Drag a number card or tap a card then tap a basket:'}
                </p>
                <div className="flex flex-wrap gap-2.5 min-h-[48px]">
                  {availableTiles.length === 0 ? (
                    <span className="text-sm text-emerald-700 font-medium">
                      {lang === 'vi' ? 'Đã xếp hết tất cả thẻ số!' : 'All cards placed!'}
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
                        className={`px-4 py-2.5 rounded-xl font-math font-bold text-base border-2 shadow-xs transition-all cursor-grab active:cursor-grabbing ${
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

              <div
                className={`grid grid-cols-1 gap-4 ${
                  buckets.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                }`}
              >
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
                          : 'border-sky-300 bg-sky-50/40'
                      }`}
                    >
                      <div className="font-display font-bold text-base text-slate-900 mb-3">
                        {bucket.labelVi} · <span className="text-sky-700">{bucket.labelEn}</span>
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
                            title={lang === 'vi' ? 'Nhấn để lấy lại thẻ' : 'Tap to remove'}
                            className="px-3.5 py-2 rounded-xl bg-white border border-sky-300 font-math font-bold text-slate-900 hover:bg-rose-50 hover:border-rose-300 cursor-pointer"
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

        // Mode: slots (supports standard grid, place_table, sequence, and compare_cards layouts)
        const slots = (q.options?.slots || []) as Array<{
          id: string;
          labelEn: string;
          labelVi: string;
          period?: 'millions' | 'thousands' | 'ones';
          leftText?: string;
          rightText?: string;
          fixedBefore?: string[];
          fixedAfter?: string[];
        }>;
        const reusableTiles = Boolean(q.options?.reusableTiles);
        const layout = (q.options?.layout || 'grid') as
          | 'grid'
          | 'place_table'
          | 'sequence'
          | 'compare_cards';
        const slotValues = (ans.slotValues || {}) as Record<string, string>;
        const usedTiles = new Set(Object.values(slotValues).filter(Boolean));
        const availableTiles = reusableTiles
          ? tiles
          : tiles.filter((t) => !usedTiles.has(t));

        const placeInSlot = (tile: string, slotId: string) => {
          audioManager.play('drag_drop');
          const next = { ...slotValues };
          if (!reusableTiles) {
            for (const key of Object.keys(next)) {
              if (next[key] === tile) delete next[key];
            }
          }
          next[slotId] = tile;
          setQuestionAnswer(q.id, { slotValues: next });
          setActiveDragTile(null);
        };

        const clearSlot = (slotId: string) => {
          audioManager.play('click');
          const next = { ...slotValues };
          delete next[slotId];
          setQuestionAnswer(q.id, { slotValues: next });
        };

        const renderTileTray = (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <p className="text-xs font-semibold text-slate-600 mb-2.5">
              {lang === 'vi'
                ? 'Kéo thả thẻ (hoặc chạm thẻ rồi chạm ô trống) để điền:'
                : 'Drag tiles (or tap a tile then tap a slot) to fill:'}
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
                  className={`px-4 py-2 rounded-xl font-math font-bold text-base border-2 transition-all cursor-grab active:cursor-grabbing ${
                    activeDragTile === tile
                      ? 'border-orange-500 bg-orange-50 text-orange-800 scale-105'
                      : 'border-sky-300 bg-white text-slate-900 hover:border-sky-500'
                  }`}
                >
                  {tile}
                </button>
              ))}
            </div>
          </div>
        );

        if (layout === 'place_table') {
          const periodColors = {
            millions: { hdr: 'bg-violet-600 text-white border-violet-500', sub: 'bg-violet-50 text-violet-900', vi: 'Lớp triệu', en: 'Millions period' },
            thousands: { hdr: 'bg-sky-600 text-white border-sky-500', sub: 'bg-sky-50 text-sky-900', vi: 'Lớp nghìn', en: 'Thousands period' },
            ones: { hdr: 'bg-emerald-600 text-white border-emerald-500', sub: 'bg-emerald-50 text-emerald-900', vi: 'Lớp đơn vị', en: 'Ones period' },
          } as const;
          const pGroups: Array<{ period: 'millions' | 'thousands' | 'ones'; count: number }> = [];
          for (const sl of slots) {
            const p = sl.period || 'ones';
            const last = pGroups[pGroups.length - 1];
            if (last && last.period === p) last.count += 1;
            else pGroups.push({ period: p, count: 1 });
          }
          return (
            <div className="space-y-4">
              {renderTileTray}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] border-collapse bg-white rounded-2xl overflow-hidden border-2 border-slate-200">
                  <thead>
                    <tr>
                      {pGroups.map((g, idx) => (
                        <th
                          key={`${g.period}-${idx}`}
                          colSpan={g.count}
                          className={`py-2 px-2 text-center text-xs sm:text-sm font-extrabold border-r last:border-r-0 ${periodColors[g.period].hdr}`}
                        >
                          <div>{periodColors[g.period].vi}</div>
                          <div className="text-[11px] font-medium opacity-90">{periodColors[g.period].en}</div>
                        </th>
                      ))}
                    </tr>
                    <tr>
                      {slots.map((sl) => {
                        const p = sl.period || 'ones';
                        return (
                          <th
                            key={sl.id}
                            className={`py-2 px-1.5 text-center text-[11px] sm:text-xs font-bold border-b border-r last:border-r-0 border-slate-200 ${periodColors[p].sub}`}
                          >
                            <div>{sl.labelVi}</div>
                            <div className="text-[10px] font-medium opacity-80">{sl.labelEn}</div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      {slots.map((sl) => {
                        const placed = slotValues[sl.id];
                        return (
                          <td
                            key={sl.id}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                              e.preventDefault();
                              const tile = e.dataTransfer.getData('text/plain') || activeDragTile;
                              if (tile) placeInSlot(tile, sl.id);
                            }}
                            onClick={() => {
                              if (activeDragTile) placeInSlot(activeDragTile, sl.id);
                              else if (placed) clearSlot(sl.id);
                            }}
                            className="p-2 border-r last:border-r-0 border-slate-200 text-center cursor-pointer"
                          >
                            <div
                              className={`h-14 rounded-xl border-2 flex items-center justify-center font-math text-xl font-extrabold transition-colors ${
                                placed
                                  ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                                  : activeDragTile
                                  ? 'border-dashed border-orange-400 bg-orange-50/60 text-orange-700'
                                  : 'border-dashed border-slate-300 bg-slate-50 text-slate-400'
                              }`}
                            >
                              {placed ? `${placed} ×` : '?'}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          );
        }

        if (layout === 'sequence') {
          const seqItems = (q.options?.sequenceItems || []) as Array<{
            kind: 'fixed' | 'slot';
            label?: string;
            slotId?: string;
          }>;
          return (
            <div className="space-y-4">
              {renderTileTray}
              <div className="p-4 rounded-2xl bg-sky-50/50 border border-sky-200 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                {seqItems.map((item, idx) => {
                  if (item.kind === 'fixed') {
                    return (
                      <div key={idx} className="flex items-center gap-2">
                        <div className="px-3.5 py-2.5 rounded-xl bg-white border-2 border-slate-200 font-math font-extrabold text-base sm:text-lg text-slate-900">
                          {item.label}
                        </div>
                        {idx < seqItems.length - 1 && (
                          <span className="text-sky-500 font-bold">→</span>
                        )}
                      </div>
                    );
                  }
                  const sid = item.slotId!;
                  const placed = slotValues[sid];
                  return (
                    <div key={idx} className="flex items-center gap-2">
                      <button
                        type="button"
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const tile = e.dataTransfer.getData('text/plain') || activeDragTile;
                          if (tile) placeInSlot(tile, sid);
                        }}
                        onClick={() => {
                          if (activeDragTile) placeInSlot(activeDragTile, sid);
                          else if (placed) clearSlot(sid);
                        }}
                        className={`min-w-[92px] h-12 px-3 rounded-xl border-2 font-math font-extrabold text-base sm:text-lg transition-colors cursor-pointer ${
                          placed
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                            : activeDragTile
                            ? 'border-dashed border-orange-400 bg-orange-50 text-orange-700'
                            : 'border-dashed border-sky-400 bg-white text-slate-400'
                        }`}
                      >
                        {placed ? `${placed} ×` : '?'}
                      </button>
                      {idx < seqItems.length - 1 && (
                        <span className="text-sky-500 font-bold">→</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        }

        if (layout === 'compare_cards') {
          return (
            <div className="space-y-4">
              {renderTileTray}
              <div className="space-y-3">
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
                        if (activeDragTile) placeInSlot(activeDragTile, slot.id);
                        else if (placed) clearSlot(slot.id);
                      }}
                      className={`p-3.5 rounded-xl border-2 flex flex-wrap items-center justify-center gap-3 sm:gap-4 transition-colors cursor-pointer ${
                        placed
                          ? 'border-emerald-400 bg-emerald-50/40'
                          : activeDragTile
                          ? 'border-dashed border-orange-400 bg-orange-50/40'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <span className="font-math font-extrabold text-base sm:text-lg text-slate-900">
                        {slot.leftText || slot.labelVi}
                      </span>
                      <span className="w-14 h-11 rounded-xl border-2 border-dashed border-sky-400 bg-white flex items-center justify-center font-math font-extrabold text-xl text-sky-700">
                        {placed ? `${placed} ×` : '?'}
                      </span>
                      <span className="font-math font-extrabold text-base sm:text-lg text-slate-900">
                        {slot.rightText || slot.labelEn}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        }

        return (
          <div className="space-y-4">
            {renderTileTray}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                    className={`p-3.5 rounded-xl border-2 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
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
                    <div className="min-w-[90px] h-11 px-3 rounded-lg bg-white border border-slate-200 flex items-center justify-center font-math font-bold text-lg text-slate-900">
                      {placed ? `${placed} ×` : '?'}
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

        const handleLeftClick = (leftId: string) => {
          audioManager.play('click');
          setActiveMatchLeft((prev) => (prev === leftId ? null : leftId));
        };

        const handleRightClick = (rightId: string) => {
          if (!activeMatchLeft) {
            // Unpair if already paired
            const existingLeft = Object.keys(pairs).find((k) => pairs[k] === rightId);
            if (existingLeft) {
              audioManager.play('click');
              const next = { ...pairs };
              delete next[existingLeft];
              setQuestionAnswer(q.id, { pairs: next });
            }
            return;
          }

          audioManager.play('matching');
          const next = { ...pairs };
          // Remove any previous pairing to this rightId
          for (const k of Object.keys(next)) {
            if (next[k] === rightId) delete next[k];
          }
          next[activeMatchLeft] = rightId;
          setQuestionAnswer(q.id, { pairs: next });
          setActiveMatchLeft(null);
        };

        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>
                {lang === 'vi'
                  ? 'Chọn 1 mục ở cột trái, sau đó chọn mục tương ứng ở cột phải để nối.'
                  : 'Select an item on the left, then select its match on the right.'}
              </span>
              {Object.keys(pairs).length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    audioManager.play('click');
                    setQuestionAnswer(q.id, { pairs: {} });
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
                      onClick={() => handleLeftClick(item.id)}
                      className={`w-full p-3.5 rounded-xl border-2 text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        isSelected
                          ? 'border-orange-500 bg-orange-50'
                          : pairedRightId
                          ? 'border-emerald-400 bg-emerald-50/40'
                          : 'border-slate-200 bg-white hover:border-sky-300'
                      }`}
                    >
                      <div>
                        <div className="font-semibold text-slate-900">{item.textEn}</div>
                        {item.textVi !== item.textEn && (
                          <div className="text-xs text-slate-600 mt-0.5">{item.textVi}</div>
                        )}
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
                      onClick={() => handleRightClick(item.id)}
                      className={`w-full p-3.5 rounded-xl border-2 text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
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
                      <div className="flex-1 text-right">
                        <div className="font-math font-bold text-slate-900">{item.textEn}</div>
                        {item.textVi !== item.textEn && (
                          <div className="text-xs text-slate-600 mt-0.5">{item.textVi}</div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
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
          const targetIdx = idx + delta;
          if (targetIdx < 0 || targetIdx >= orderedIds.length) return;
          audioManager.play('drag_drop');
          const next = [...orderedIds];
          const [removed] = next.splice(idx, 1);
          next.splice(targetIdx, 0, removed);
          setQuestionAnswer(q.id, { orderedIds: next });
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
                    className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-lg bg-sky-100 text-sky-800 font-math font-bold text-sm flex items-center justify-center shrink-0">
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
                {lang === 'vi'
                  ? '1. Chọn bước có lỗi sai:'
                  : '1. Select the step containing the mistake:'}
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
                        setQuestionAnswer(q.id, { ...ans, errorStepId: st.id });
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
                {lang === 'vi'
                  ? '2. Chọn cách sửa lại cho đúng:'
                  : '2. Choose the correct fix:'}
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
                        setQuestionAnswer(q.id, { ...ans, correctionId: c.id });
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

      case 'word_problem': {
        const steps = (q.options?.steps || []) as Array<{
          id: string;
          labelEn: string;
          labelVi: string;
          unitEn?: string;
          unitVi?: string;
        }>;
        const stepValues = (ans.stepValues || {}) as Record<string, string>;
        return (
          <div className="space-y-3.5">
            {steps.map((st, idx) => {
              const stepErr = getNumericInputError(stepValues[st.id], lang);
              return (
                <div
                  key={st.id}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-sky-700">
                        {lang === 'vi' ? `Phần ${idx + 1}` : `Part ${idx + 1}`}
                      </div>
                      <div className="font-semibold text-slate-900 text-sm sm:text-base">
                        {lang === 'vi' ? st.labelVi : st.labelEn}
                      </div>
                      <div className="text-xs text-slate-500">
                        {lang === 'vi' ? st.labelEn : st.labelVi}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={stepValues[st.id] ?? ''}
                        onChange={(e) =>
                          setQuestionAnswer(q.id, {
                            stepValues: { ...stepValues, [st.id]: e.target.value },
                          })
                        }
                        placeholder="..."
                        className={`w-36 min-h-[46px] px-3.5 py-2 rounded-xl border-2 focus:outline-none bg-white font-math text-lg font-bold text-slate-900 ${
                          stepErr
                            ? 'border-rose-400 focus:border-rose-500'
                            : 'border-slate-300 focus:border-sky-600'
                        }`}
                      />
                      {(st.unitVi || st.unitEn) && (
                        <span className="text-sm font-semibold text-slate-600 min-w-[44px]">
                          {lang === 'vi' ? st.unitVi : st.unitEn}
                        </span>
                      )}
                    </div>
                  </div>
                  {stepErr && (
                    <p className="text-xs font-semibold text-rose-600 sm:text-right">{stepErr}</p>
                  )}
                </div>
              );
            })}
          </div>
        );
      }

      case 'essay': {
        const hintLine =
          lang === 'vi' ? q.options?.promptHintVi : q.options?.promptHintEn;
        return (
          <div className="space-y-3">
            {hintLine && (
              <p className="text-xs font-semibold text-slate-600">{hintLine}</p>
            )}
            <textarea
              rows={4}
              value={ans.text ?? ''}
              onChange={(e) => setQuestionAnswer(q.id, { text: e.target.value })}
              placeholder={
                lang === 'vi'
                  ? 'Viết câu trả lời và lời giải của em tại đây...'
                  : 'Write your explanation and answer here...'
              }
              className="w-full p-4 rounded-2xl border-2 border-slate-300 focus:border-sky-600 focus:outline-none bg-white text-base text-slate-900 leading-relaxed"
            />
            {q.rubric && q.rubric.length > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 space-y-1">
                <div className="font-bold">
                  {lang === 'vi' ? 'Tiêu chí chấm điểm:' : 'Grading Rubric:'}
                </div>
                {q.rubric.map((r) => (
                  <div key={r.id}>
                    • {lang === 'vi' ? r.criterionVi : r.criterionEn}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Lesson Progress Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={() => {
                audioManager.play('click');
                onExit();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{lang === 'vi' ? 'Danh sách bài học' : 'Back to Lessons'}</span>
            </button>
            <h1 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
              {lang === 'vi' ? lesson.titleVi : lesson.titleEn}
            </h1>
          </div>

          <div className="text-right">
            <div className="font-math text-sm font-bold text-sky-700">
              {lang === 'vi'
                ? `Câu ${currentIndex + 1} / ${questions.length}`
                : `Question ${currentIndex + 1} / ${questions.length}`}
            </div>
            <div className="text-xs text-slate-500 font-math">
              {answeredCount}/{questions.length}{' '}
              {lang === 'vi' ? 'câu đã trả lời' : 'answered'}
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-sky-600 rounded-full transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
          />
        </div>

        {/* Question Number Pills */}
        <div className="flex flex-wrap gap-1.5">
          {questions.map((q, idx) => {
            const isCurrent = idx === currentIndex;
            const isDone = isQuestionAnswered(q);
            const isQFlagged = flagged.includes(q.id);
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => goToIndex(idx)}
                className={`relative w-9 h-9 rounded-lg font-math text-sm font-bold transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-sky-600 text-white shadow-xs'
                    : isDone
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {idx + 1}
                {isQFlagged && (
                  <span
                    className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-amber-500 border-2 border-white"
                    title="Flagged"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Question Card */}
      <div
        key={feedback?.status === 'incorrect' ? `${currentQuestion.id}-${feedback.key}` : currentQuestion.id}
        className={`bg-white rounded-3xl border border-slate-200 p-5 sm:p-8 shadow-sm space-y-6 ${
          feedback?.status === 'incorrect' ? 'animate-gentle-shake' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2.5 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-sky-700">
                {lang === 'vi'
                  ? `Câu hỏi ${currentQuestion.orderNum} · ${currentQuestion.points} điểm`
                  : `Question ${currentQuestion.orderNum} · ${currentQuestion.points} points`}
              </div>
              <EnglishListenButton
                questionId={currentQuestion.id}
                textEn={currentQuestion.promptEn}
                lang={lang}
              />
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug">
              {currentQuestion.promptEn}
            </h2>
            <p className="text-base text-slate-700 leading-relaxed bg-sky-50/60 border border-sky-100 rounded-xl px-4 py-2.5">
              {currentQuestion.promptVi}
            </p>
          </div>
        </div>

        {/* Optional Visual Table / Diagram */}
        <QuestionVisual visualData={currentQuestion.visualData} lang={lang} />

        {/* Interactive Question Input */}
        <div>{renderInteractiveArea(currentQuestion)}</div>

        {/* Instant Check Button & Feedback Banner */}
        <div className="pt-2 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={checking}
              onClick={handleCheckCurrent}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {checking
                  ? lang === 'vi'
                    ? 'Đang kiểm tra...'
                    : 'Checking...'
                  : lang === 'vi'
                  ? 'Kiểm tra đáp án'
                  : 'Check Answer'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => toggleFlag(currentQuestion.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                isFlagged
                  ? 'border-amber-400 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Flag className="w-4 h-4" />
              <span>
                {isFlagged
                  ? lang === 'vi'
                    ? 'Đã đánh dấu câu hỏi'
                    : 'Flagged'
                  : lang === 'vi'
                  ? 'ĐÁNH DẤU CÂU HỎI'
                  : 'FLAG QUESTION'}
              </span>
            </button>
          </div>

          {feedback && (
            <div
              role="status"
              className={`relative p-4 rounded-2xl border flex items-start gap-3 ${
                feedback.status === 'correct'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              {feedback.status === 'correct' ? (
                <>
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-display font-bold text-base">
                      Chính xác! – Correct! Rất tốt! – Well done!
                    </div>
                  </div>
                  <div className="ml-auto flex items-center gap-1 text-amber-500 animate-float-star">
                    <Sparkles className="w-5 h-5" />
                  </div>
                </>
              ) : (
                <>
                  <AlertCircle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-display font-bold text-base">
                      Chưa chính xác, hãy thử lại nhé! – Not quite, try again!
                    </div>
                    {(feedback.hintVi || feedback.hintEn) && (
                      <div className="text-sm flex items-start gap-1.5 text-amber-800">
                        <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />
                        <span className="whitespace-pre-line">
                          {lang === 'vi' ? feedback.hintVi : feedback.hintEn}
                        </span>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {errorMsg}
        </div>
      )}

      {/* Bottom Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 p-4">
        <button
          type="button"
          disabled={currentIndex === 0}
          onClick={() => goToIndex(currentIndex - 1)}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-200 font-display font-bold text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'vi' ? 'CÂU TRƯỚC (PREVIOUS)' : 'PREVIOUS'}</span>
        </button>

        <div className="flex items-center gap-3 ml-auto">
          {currentIndex < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => goToIndex(currentIndex + 1)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-display font-bold text-sm transition-colors cursor-pointer"
            >
              <span>{lang === 'vi' ? 'CÂU TIẾP THEO (NEXT)' : 'NEXT'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : null}

          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              audioManager.play('click');
              if (answeredCount < questions.length) {
                setShowSubmitConfirm(true);
              } else {
                handleSubmit();
              }
            }}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>
              {submitting
                ? lang === 'vi'
                  ? 'Đang nộp bài...'
                  : 'Submitting...'
                : lang === 'vi'
                ? 'NỘP BÀI (SUBMIT)'
                : 'SUBMIT'}
            </span>
          </button>
        </div>
      </div>

      {/* Confirmation Modal if not all 10 questions answered */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-lg font-bold text-slate-900">
              {lang === 'vi' ? 'Xác nhận nộp bài?' : 'Confirm Submission?'}
            </h3>
            <p className="text-sm text-slate-600">
              {lang === 'vi'
                ? `Bạn đã trả lời ${answeredCount}/${questions.length} câu hỏi. Bạn vẫn muốn nộp bài ngay bây giờ chứ?`
                : `You have answered ${answeredCount} out of ${questions.length} questions. Do you want to submit now?`}
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {lang === 'vi' ? 'Làm tiếp' : 'Keep Working'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
              >
                {lang === 'vi' ? 'Nộp bài ngay' : 'Submit Now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
