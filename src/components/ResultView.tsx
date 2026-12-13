import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, XCircle, RotateCcw, BookOpen } from 'lucide-react';
import { api } from '../services/api.ts';
import { audioManager } from '../services/audioManager.ts';
import type { Language, LearningResultRecord } from '../types.ts';
import { EnglishListenButton } from './EnglishListenButton.tsx';

interface ResultViewProps {
  resultId: string;
  initialResult?: LearningResultRecord | null;
  lang: Language;
  onPracticeAgain: (lessonId: string) => void;
  onBackToLessons: (topicId: string) => void;
}

function formatAnswerDisplay(ans: any, correct: any): string {
  if (!ans) return '—';
  if (typeof ans.choiceId === 'string') return ans.choiceId.toUpperCase();
  if (typeof ans.value === 'string') return ans.value || '—';
  if (typeof ans.text === 'string') return ans.text || '—';
  if (ans.answers) {
    return Object.entries(ans.answers)
      .map(([k, v]) => `${k}: ${v ? 'Đúng/True' : 'Sai/False'}`)
      .join(', ');
  }
  if (ans.slotValues) {
    return Object.entries(ans.slotValues)
      .map(([k, v]) => `${k}=${v}`)
      .join(', ');
  }
  if (ans.bucketItems) {
    return Object.entries(ans.bucketItems)
      .map(([k, v]) => `${k}: [${(v as string[]).join(', ')}]`)
      .join(' | ');
  }
  if (ans.pairs) {
    return Object.entries(ans.pairs)
      .map(([k, v]) => `${k}→${v}`)
      .join(', ');
  }
  if (Array.isArray(ans.orderedIds)) {
    return ans.orderedIds.join(' → ');
  }
  if (ans.errorStepId || ans.correctionId) {
    return `Step: ${ans.errorStepId || '?'}, Fix: ${ans.correctionId || '?'}`;
  }
  if (ans.stepValues) {
    return Object.entries(ans.stepValues)
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');
  }
  return JSON.stringify(correct ? ans : '');
}

function formatCorrectDisplay(correct: any): string {
  if (!correct) return '—';
  if (typeof correct.choiceId === 'string') return correct.choiceId.toUpperCase();
  if (Array.isArray(correct.acceptedNumbers)) return correct.acceptedNumbers.join(' / ');
  if (typeof correct.value === 'string') return correct.value;
  if (correct.sampleAnswerVi) return correct.sampleAnswerVi;
  if (correct.answers) {
    return Object.entries(correct.answers)
      .map(([k, v]) => `${k}: ${v ? 'Đúng/True' : 'Sai/False'}`)
      .join(', ');
  }
  if (correct.slotValues) {
    return Object.entries(correct.slotValues)
      .map(([k, v]) => `${k}=${v}`)
      .join(', ');
  }
  if (correct.bucketItems) {
    return Object.entries(correct.bucketItems)
      .map(([k, v]) => `${k}: [${(v as string[]).join(', ')}]`)
      .join(' | ');
  }
  if (correct.pairs) {
    return Object.entries(correct.pairs)
      .map(([k, v]) => `${k}→${v}`)
      .join(', ');
  }
  if (Array.isArray(correct.orderedIds)) {
    return correct.orderedIds.join(' → ');
  }
  if (correct.errorStepId) {
    return `Step: ${correct.errorStepId}, Fix: ${correct.correctionId}`;
  }
  if (correct.stepValues) {
    return Object.entries(correct.stepValues)
      .map(([k, v]) => `${k}: ${(v as string[]).join('/')}`)
      .join(', ');
  }
  return JSON.stringify(correct);
}

export function ResultView({
  resultId,
  initialResult = null,
  lang,
  onPracticeAgain,
  onBackToLessons,
}: ResultViewProps) {
  const [result, setResult] = useState<LearningResultRecord | null>(initialResult);
  const [loading, setLoading] = useState(!initialResult);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getResultDetail(resultId)
      .then((res) => {
        if (active) setResult(res.result);
      })
      .catch((err: any) => {
        if (active) setError(err.message || 'Không thể tải kết quả');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [resultId]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center text-slate-600">
        {lang === 'vi' ? 'Đang tải kết quả chi tiết...' : 'Loading detailed results...'}
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <p className="text-rose-700 font-semibold">{error || 'Không tìm thấy kết quả'}</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header Summary */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => {
                audioManager.play('click');
                onBackToLessons(result.topicId || 'topic-1');
              }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:underline mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>
                {lang === 'vi' ? 'Quay về danh sách bài học' : 'Back to Lessons'}
              </span>
            </button>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              {lang === 'vi' ? result.lessonTitleVi : result.lessonTitleEn}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {lang === 'vi' ? 'Hoàn thành lúc:' : 'Completed at:'}{' '}
              {new Date(result.completedAt).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US')}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                audioManager.play('click');
                onPracticeAgain(result.lessonId);
              }}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-display font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{lang === 'vi' ? 'Ôn tập lại' : 'Practice Again'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioManager.play('click');
                onBackToLessons(result.topicId || 'topic-1');
              }}
              className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-display font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>{lang === 'vi' ? 'Danh sách bài học' : 'Lessons'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200">
            <div className="text-xs font-semibold text-sky-700">
              {lang === 'vi' ? 'Tổng điểm đạt được' : 'Total Score'}
            </div>
            <div className="font-math text-3xl font-extrabold text-sky-800 mt-1">
              {result.score} / 100
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
            <div className="text-xs font-semibold text-emerald-700">
              {lang === 'vi' ? 'Số câu đúng' : 'Correct Answers'}
            </div>
            <div className="font-math text-3xl font-extrabold text-emerald-700 mt-1">
              {result.correctCount} / 10
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200">
            <div className="text-xs font-semibold text-rose-700">
              {lang === 'vi' ? 'Số câu sai' : 'Incorrect Answers'}
            </div>
            <div className="font-math text-3xl font-extrabold text-rose-700 mt-1">
              {result.incorrectCount} / 10
            </div>
          </div>
        </div>

        {result.reviewTopics && result.reviewTopics.length > 0 && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200">
            <h2 className="font-display text-sm font-bold text-amber-900 mb-1.5">
              {lang === 'vi'
                ? 'Kiến thức cần ôn tập thêm:'
                : 'Topics Recommended for Further Review:'}
            </h2>
            <ul className="text-sm text-amber-900 space-y-1">
              {result.reviewTopics.map((rt, idx) => (
                <li key={idx}>• {lang === 'vi' ? rt.vi : rt.en}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Question-by-question breakdown */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900">
          {lang === 'vi' ? 'Chi tiết đáp án và lời giải từng câu' : 'Detailed Answer Breakdown'}
        </h2>

        {(result.details || []).map((d) => (
          <div
            key={d.questionId}
            className={`bg-white rounded-2xl border p-5 sm:p-6 space-y-3 ${
              d.isCorrect ? 'border-emerald-200' : 'border-rose-200'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span className="text-slate-600">
                      {lang === 'vi' ? `Câu ${d.orderNum}` : `Question ${d.orderNum}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={d.isCorrect ? 'text-emerald-700' : 'text-rose-700'}>
                      {d.earnedPoints}/{d.maxPoints} {lang === 'vi' ? 'điểm' : 'pts'}
                    </span>
                  </div>
                  <EnglishListenButton
                    questionId={d.questionId}
                    textEn={d.promptEn}
                    lang={lang}
                    compact
                  />
                </div>
                <p className="font-display font-bold text-slate-900">{d.promptEn}</p>
                <p className="text-sm text-slate-700">{d.promptVi}</p>
              </div>
              <div className="shrink-0">
                {d.isCorrect ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="w-5 h-5" />
                    {lang === 'vi' ? 'Đúng' : 'Correct'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700">
                    <XCircle className="w-5 h-5" />
                    {lang === 'vi' ? 'Sai' : 'Incorrect'}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-2 border-t border-slate-100">
              <div className="p-3 rounded-xl bg-slate-50">
                <div className="text-xs font-semibold text-slate-500 mb-0.5">
                  {lang === 'vi' ? 'Câu trả lời của bạn:' : 'Your Answer:'}
                </div>
                <div className="font-math font-semibold text-slate-900 break-words">
                  {formatAnswerDisplay(d.studentAnswer, d.correctAnswer)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50/60">
                <div className="text-xs font-semibold text-emerald-700 mb-0.5">
                  {lang === 'vi' ? 'Đáp án đúng / Mẫu:' : 'Correct / Sample Answer:'}
                </div>
                <div className="font-math font-semibold text-emerald-900 whitespace-pre-line break-words">
                  {formatCorrectDisplay(d.correctAnswer)}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-100 text-sm text-slate-800 space-y-1">
              <div className="font-bold text-sky-800 text-xs">
                {lang === 'vi' ? 'Lời giải chi tiết:' : 'Detailed Explanation:'}
              </div>
              <p>{d.explanationVi}</p>
              <p className="text-slate-600 text-xs">{d.explanationEn}</p>
            </div>

            {d.rubric && d.rubric.length > 0 && (
              <div className="text-xs text-slate-600 space-y-1 pt-1">
                <div className="font-bold text-slate-700">
                  {lang === 'vi' ? 'Tiêu chí đánh giá tự luận:' : 'Rubric Criteria:'}
                </div>
                {d.rubric.map((r) => (
                  <div key={r.id}>• {lang === 'vi' ? r.criterionVi : r.criterionEn}</div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
