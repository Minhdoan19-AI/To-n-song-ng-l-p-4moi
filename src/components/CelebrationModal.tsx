import { useEffect, useRef, useState } from 'react';
import { Trophy, Star, RotateCcw, BookOpen, Eye, Home, Award } from 'lucide-react';
import { audioManager } from '../services/audioManager.ts';
import type { Language, LearningResultRecord, TopicCompletionSummary } from '../types.ts';

interface CelebrationModalProps {
  mode: 'lesson' | 'topic';
  lang: Language;
  result: LearningResultRecord;
  topicSummary: TopicCompletionSummary | null;
  onReviewAnswers: () => void;
  onPracticeAgain: () => void;
  onBackToLessons: () => void;
  onBackToHome: () => void;
}

export function CelebrationModal({
  mode,
  lang,
  result,
  topicSummary,
  onReviewAnswers,
  onPracticeAgain,
  onBackToLessons,
  onBackToHome,
}: CelebrationModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [displayScore, setDisplayScore] = useState(0);

  // Play the appropriate celebration audio once on mount
  useEffect(() => {
    audioManager.play(mode === 'topic' ? 'topic_complete' : 'lesson_complete');
  }, [mode]);

  // Animate score count-up
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const duration = 900;
    const target = result.score;
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      setDisplayScore(Math.round(target * progress));
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [result.score]);

  // Canvas confetti & fireworks (for topic mode)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const colors = ['#0284C7', '#10B981', '#F59E0B', '#F97316', '#EC4899', '#8B5CF6'];
    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      color: string;
      rot: number;
      vrot: number;
      alpha: number;
      decay: number;
    }> = [];

    // Initial confetti burst
    const count = mode === 'topic' ? 160 : 95;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height * 0.45 - 60,
        vx: (Math.random() - 0.5) * 4.5,
        vy: Math.random() * 3.5 + 1.8,
        size: Math.random() * 7 + 5,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.16,
        alpha: 1,
        decay: 0.0025,
      });
    }

    const spawnFirework = () => {
      const cx = width * (0.18 + Math.random() * 0.64);
      const cy = height * (0.15 + Math.random() * 0.35);
      const col = colors[Math.floor(Math.random() * colors.length)];
      for (let i = 0; i < 36; i++) {
        const angle = (Math.PI * 2 * i) / 36;
        const speed = 1.8 + Math.random() * 4.2;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 5,
          color: col,
          rot: 0,
          vrot: 0.1,
          alpha: 1,
          decay: 0.014,
        });
      }
    };

    let fwTimer: number | null = null;
    if (mode === 'topic') {
      spawnFirework();
      fwTimer = window.setInterval(spawnFirework, 1100);
    }

    let raf = 0;
    const render = () => {
      ctx.clearRect(0, 0, width, height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.045;
        p.rot += p.vrot;
        p.alpha -= p.decay;

        if (p.alpha <= 0 || p.y > height + 40) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      if (fwTimer !== null) clearInterval(fwTimer);
      window.removeEventListener('resize', onResize);
    };
  }, [mode]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none z-0"
      />

      <div className="relative z-10 w-full max-w-2xl bg-white rounded-3xl border border-amber-200 shadow-2xl p-6 sm:p-8 my-auto text-center space-y-6">
        {/* Trophy & Stars Visual */}
        <div className="flex items-center justify-center gap-3">
          <Star className="w-7 h-7 text-amber-400 fill-amber-400 animate-bounce" />
          <div
            className={`w-20 h-20 rounded-2xl flex items-center justify-center shadow-md ${
              mode === 'topic'
                ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white'
                : 'bg-gradient-to-br from-sky-500 to-emerald-500 text-white'
            }`}
          >
            {mode === 'topic' ? (
              <Trophy className="w-11 h-11" />
            ) : (
              <Award className="w-11 h-11" />
            )}
          </div>
          <Star className="w-7 h-7 text-amber-400 fill-amber-400 animate-bounce" />
        </div>

        {mode === 'topic' ? (
          <>
            <div className="space-y-1.5">
              <div className="font-display text-sm sm:text-base font-extrabold tracking-widest text-orange-600">
                AMAZING! YOU DID IT!
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                CHÚC MỪNG BẠN ĐÃ HOÀN THÀNH CHỦ ĐỀ 1!
              </h2>
              <p className="font-display text-base font-bold text-sky-700">
                ÔN TẬP VÀ BỔ SUNG – REVIEW AND EXTENSION
              </p>
            </div>

            {topicSummary && (
              <div className="text-left space-y-4">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
                    <div className="text-xs font-semibold text-emerald-700">
                      {lang === 'vi' ? 'Tiến độ' : 'Progress'}
                    </div>
                    <div className="font-math text-xl font-extrabold text-emerald-800 mt-0.5">
                      {topicSummary.completionPercent}%
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200">
                    <div className="text-xs font-semibold text-sky-700">
                      {lang === 'vi' ? 'Tổng lượt làm' : 'Total Attempts'}
                    </div>
                    <div className="font-math text-xl font-extrabold text-sky-800 mt-0.5">
                      {topicSummary.totalAttempts}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200">
                    <div className="text-xs font-semibold text-amber-700">
                      {lang === 'vi' ? 'Tổng câu đúng' : 'Total Correct'}
                    </div>
                    <div className="font-math text-xl font-extrabold text-amber-800 mt-0.5">
                      {topicSummary.totalCorrectAnswers}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="py-2.5 px-3 text-left font-semibold">
                          {lang === 'vi' ? 'Bài học đã hoàn thành' : 'Completed Lesson'}
                        </th>
                        <th className="py-2.5 px-3 text-right font-semibold">
                          {lang === 'vi' ? 'Điểm cao nhất' : 'Best Score'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {topicSummary.lessons.map((l) => (
                        <tr key={l.lessonId}>
                          <td className="py-2.5 px-3 font-medium text-slate-800">
                            {lang === 'vi' ? l.titleVi : l.titleEn}
                          </td>
                          <td className="py-2.5 px-3 text-right font-math font-bold text-emerald-700">
                            {l.bestScore}/100
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  audioManager.play('click');
                  onReviewAnswers();
                }}
                className="px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-display font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>Xem lại kết quả</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  audioManager.play('click');
                  onBackToHome();
                }}
                className="px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-display font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Quay về trang chủ</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="space-y-1.5">
              <div className="font-display text-sm sm:text-base font-extrabold tracking-widest text-emerald-600">
                CONGRATULATIONS!
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                CHÚC MỪNG BẠN ĐÃ HOÀN THÀNH BÀI HỌC!
              </h2>
              <p className="text-sm font-semibold text-sky-700">
                You have completed this lesson!
              </p>
              <p className="text-sm text-slate-600 pt-1">
                {lang === 'vi' ? result.lessonTitleVi : result.lessonTitleEn}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200">
                <div className="text-xs font-semibold text-sky-700">
                  {lang === 'vi' ? 'Tổng điểm' : 'Total Score'}
                </div>
                <div className="font-math text-2xl sm:text-3xl font-extrabold text-sky-800 mt-1">
                  {displayScore}/100
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                <div className="text-xs font-semibold text-emerald-700">
                  {lang === 'vi' ? 'Số câu đúng' : 'Correct'}
                </div>
                <div className="font-math text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-1">
                  {result.correctCount}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200">
                <div className="text-xs font-semibold text-rose-700">
                  {lang === 'vi' ? 'Số câu sai' : 'Incorrect'}
                </div>
                <div className="font-math text-2xl sm:text-3xl font-extrabold text-rose-700 mt-1">
                  {result.incorrectCount}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  audioManager.play('click');
                  onReviewAnswers();
                }}
                className="px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-display font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>Xem lại đáp án</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  audioManager.play('click');
                  onPracticeAgain();
                }}
                className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-display font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Ôn tập lại</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  audioManager.play('click');
                  onBackToLessons();
                }}
                className="px-5 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-display font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Quay về danh sách bài học</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
