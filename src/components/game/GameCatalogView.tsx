import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Gamepad2,
  KeyRound,
  Lock,
  Sparkles,
  Trophy,
  Unlock,
} from 'lucide-react';
import { api } from '../../services/api.ts';
import { toFriendlyErrorMessage } from '../../firebase.ts';
import { audioManager } from '../../services/audioManager.ts';
import type { GameCatalogTopicItem, Language } from '../../types.ts';
import { CartoonImage } from '../CartoonIllustrations.tsx';

interface GameCatalogViewProps {
  lang: Language;
  onBackHome: () => void;
  onOpenGame: (gameId: string) => void;
  onGoToTopicLessons: (topicId: string) => void;
}

export function GameCatalogView({
  lang,
  onBackHome,
  onOpenGame,
  onGoToTopicLessons,
}: GameCatalogViewProps) {
  const [topics, setTopics] = useState<GameCatalogTopicItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCatalog = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getGameCatalog();
      setTopics(Array.isArray(res?.topics) ? res.topics : []);
    } catch (err: unknown) {
      setError(
        toFriendlyErrorMessage(
          err,
          lang === 'vi'
            ? 'Không thể tải danh mục trò chơi lúc này.'
            : 'Unable to load the game catalog right now.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCatalog();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => {
              audioManager.play('click');
              onBackHome();
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-800 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{lang === 'vi' ? 'Quay về trang chủ' : 'Back to Home'}</span>
          </button>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2.5">
            <Gamepad2 className="w-7 h-7 text-sky-600 shrink-0" />
            <span>
              {lang === 'vi'
                ? 'Danh mục Game theo chủ đề'
                : 'Topic-Based Math Game Catalog'}
            </span>
          </h1>
          <p className="text-slate-600 mt-1 text-sm sm:text-base max-w-3xl">
            {lang === 'vi'
              ? 'Mỗi chủ đề học tập đi kèm một trò chơi tổng hợp kiến thức. Hoàn thành toàn bộ bài học ôn tập của chủ đề để mở khóa trò chơi tương ứng!'
              : 'Each learning topic features an adventure revision game. Complete all revision lessons in a topic to unlock its game!'}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
          {lang === 'vi' ? 'Đang tải danh mục game...' : 'Loading topic games...'}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-rose-800">{error}</p>
          <button
            type="button"
            onClick={loadCatalog}
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold cursor-pointer"
          >
            {lang === 'vi' ? 'Thử lại' : 'Retry'}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {topics.map((item) => {
            const lessonPct =
              item.lessonCount > 0
                ? Math.round((item.completedLessonsCount / item.lessonCount) * 100)
                : 0;
            const game = item.game;

            return (
              <section
                key={item.topicId}
                className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-xs"
              >
                {/* TOPIC HEADER STRIP */}
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-sky-700">
                      <span>
                        {lang === 'vi'
                          ? `Chủ đề ${item.orderNum}`
                          : `Topic ${item.orderNum}`}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-math tabular-nums">
                        {item.completedLessonsCount}/{item.lessonCount}{' '}
                        {lang === 'vi' ? 'bài ôn tập đã xong' : 'lessons completed'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-math tabular-nums">{lessonPct}%</span>
                    </div>
                    <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5">
                      {lang === 'vi' ? item.topicTitleVi : item.topicTitleEn}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-bold">
                    {item.topicCompleted ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {lang === 'vi'
                            ? 'Đã hoàn thành Chủ đề'
                            : 'Topic Completed'}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-amber-700">
                        <Lock className="w-4 h-4" />
                        <span>
                          {lang === 'vi'
                            ? `Còn ${item.lessonCount - item.completedLessonsCount} bài ôn tập`
                            : `${item.lessonCount - item.completedLessonsCount} lessons remaining`}
                        </span>
                      </span>
                    )}
                  </div>
                </div>

                {game ? (
                  <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                    {/* NEW 2D CARTOON TOPIC 1 GAME BACKGROUND */}
                    <div className="lg:col-span-6 relative aspect-[16/9] lg:aspect-auto min-h-[260px] bg-sky-100 overflow-hidden">
                      <CartoonImage
                        src={game.backgroundImageUrl}
                        alt={lang === 'vi' ? game.titleVi : game.titleEn}
                        className={`w-full h-full object-cover object-left-top transition-all duration-200 ${
                          game.unlocked ? '' : 'saturate-75 brightness-90'
                        }`}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />

                      {/* Corner Status Marker */}
                      <div
                        className={`absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold shadow-md ${
                          game.unlocked
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-900/90 text-amber-200 border border-amber-300/40'
                        }`}
                      >
                        {game.unlocked ? (
                          <>
                            <Unlock className="w-3.5 h-3.5" />
                            <span>
                              {lang === 'vi' ? 'Đã mở khóa' : 'Unlocked'}
                            </span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>
                              {lang === 'vi' ? 'Chưa mở khóa' : 'Locked'}
                            </span>
                          </>
                        )}
                      </div>

                      {/* Bottom Cover Overlay cleanly framing the artwork */}
                      <div className="absolute inset-x-0 bottom-0 p-5 text-white flex flex-wrap items-end justify-between gap-3">
                        <div className="space-y-1">
                          <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>
                              {lang === 'vi'
                                ? 'Game Ôn tập Tổng hợp'
                                : 'Topic Adventure Game'}
                            </span>
                          </div>
                          <h3 className="font-display text-xl sm:text-2xl font-extrabold leading-tight">
                            {lang === 'vi' ? game.titleVi : game.titleEn}
                          </h3>
                        </div>

                        <div className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-white/20 text-xs font-bold font-math tabular-nums">
                          {game.totalZones}{' '}
                          {lang === 'vi'
                            ? game.unitLabelVi || 'khu vực'
                            : game.unitLabelEn || 'zones'}{' '}
                          · {game.totalQuestions}{' '}
                          {lang === 'vi'
                            ? game.itemLabelVi || 'thử thách'
                            : game.itemLabelEn || 'puzzles'}
                        </div>
                      </div>
                    </div>

                    {/* RIGHT DETAILS & LOCK/PLAY ACTIONS */}
                    <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-6">
                      <div className="space-y-4">
                        <div>
                          <p className="text-xs font-bold text-sky-700">
                            {lang === 'vi' ? game.subtitleVi : game.subtitleEn}
                          </p>
                          <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
                            {lang === 'vi'
                              ? game.descriptionVi
                              : game.descriptionEn}
                          </p>
                        </div>

                        {/* Topic Lesson Completion Progress */}
                        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                          <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                            <span>
                              {lang === 'vi'
                                ? `Điều kiện mở khóa: Hoàn thành bài học Chủ đề ${item.orderNum}`
                                : `Unlock requirement: Complete Topic ${item.orderNum} lessons`}
                            </span>
                            <span className="font-math tabular-nums text-sky-700">
                              {item.completedLessonsCount} / {item.lessonCount}
                            </span>
                          </div>
                          <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                item.topicCompleted
                                  ? 'bg-emerald-500'
                                  : 'bg-amber-500'
                              }`}
                              style={{ width: `${lessonPct}%` }}
                            />
                          </div>
                          {!game.unlocked && (
                            <p className="text-xs text-slate-600 pt-0.5">
                              {lang === 'vi'
                                ? game.unlockRequirementVi
                                : game.unlockRequirementEn}
                            </p>
                          )}
                        </div>

                        {/* Player Game Stats when unlocked */}
                        {game.unlocked && (
                          <div className="grid grid-cols-3 gap-3">
                            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-center">
                              <div className="text-[11px] font-bold text-amber-800">
                                {lang === 'vi' ? 'Điểm Game' : 'Game Score'}
                              </div>
                              <div className="font-math tabular-nums text-base sm:text-lg font-extrabold text-amber-950 mt-0.5">
                                {game.progress.score}/{game.maxScore}
                              </div>
                            </div>
                            <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-center">
                              <div className="text-[11px] font-bold text-sky-800">
                                {lang === 'vi'
                                  ? game.stat2LabelVi || 'Khu vực'
                                  : game.stat2LabelEn || 'Zones'}
                              </div>
                              <div className="font-math tabular-nums text-base sm:text-lg font-extrabold text-sky-950 mt-0.5">
                                {game.stat2Value || `${game.progress.completedZonesCount}/5`}
                              </div>
                            </div>
                            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                              <div className="text-[11px] font-bold text-emerald-800">
                                {lang === 'vi'
                                  ? game.stat3LabelVi || 'Mảnh mã'
                                  : game.stat3LabelEn || 'Shards'}
                              </div>
                              <div className="font-math tabular-nums text-base sm:text-lg font-extrabold text-emerald-950 mt-0.5">
                                {game.stat3Value || `${game.progress.earnedShardsCount}/5`}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* CTA FOOTER */}
                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        {game.unlocked ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                audioManager.play('click');
                                onOpenGame(game.id);
                              }}
                              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-display font-bold text-sm sm:text-base shadow-sm transition-colors cursor-pointer"
                            >
                              {game.progress.gateUnlocked ? (
                                <Trophy className="w-5 h-5 text-amber-300" />
                              ) : (
                                <Gamepad2 className="w-5 h-5" />
                              )}
                              <span>
                                {game.progress.gateUnlocked
                                  ? lang === 'vi'
                                    ? game.revisitLabelVi || 'Vào lại Thành phố những con số'
                                    : game.revisitLabelEn || 'Revisit City of Numbers'
                                  : game.progress.score > 0
                                  ? lang === 'vi'
                                    ? 'Tiếp tục hành trình'
                                    : 'Continue Adventure'
                                  : lang === 'vi'
                                  ? 'Vào chơi ngay'
                                  : 'Play Game Now'}
                              </span>
                              <ArrowRight className="w-4 h-4" />
                            </button>

                            {game.progress.gateUnlocked && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                                <KeyRound className="w-4 h-4 text-amber-500" />
                                <span>{game.progress.titleEarned}</span>
                              </span>
                            )}
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled
                              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-200 text-slate-500 text-sm font-bold cursor-not-allowed"
                            >
                              <Lock className="w-4 h-4" />
                              <span>
                                {lang === 'vi' ? 'Game đang khóa' : 'Game Locked'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                audioManager.play('click');
                                onGoToTopicLessons(item.topicId);
                              }}
                              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
                            >
                              <BookOpen className="w-4 h-4" />
                              <span>
                                {lang === 'vi'
                                  ? `Ôn tập bài học Chủ đề ${item.orderNum}`
                                  : `Complete Topic ${item.orderNum} Lessons`}
                              </span>
                              <ArrowRight className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 text-sm text-slate-600 flex items-center justify-between gap-4">
                    <span>
                      {lang === 'vi'
                        ? 'Trò chơi ôn tập cho chủ đề này đang được chuẩn bị và sẽ mở sau khi bạn hoàn thành các bài học trong chủ đề.'
                        : 'The revision game for this topic is coming soon and unlocks once all lessons in this topic are completed.'}
                    </span>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
