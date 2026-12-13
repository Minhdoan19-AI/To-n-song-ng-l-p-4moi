import { ArrowLeft, BookOpen, Play, RotateCcw, CheckCircle2, Clock } from 'lucide-react';
import { audioManager } from '../services/audioManager.ts';
import type { Language, LessonSummary, TopicSummary } from '../types.ts';
import { CartoonImage } from './CartoonIllustrations.tsx';

interface TopicsViewProps {
  lang: Language;
  topics: TopicSummary[];
  loading: boolean;
  onSelectTopic: (topicId: string) => void;
  onBackHome: () => void;
}

export function TopicsView({
  lang,
  topics,
  loading,
  onSelectTopic,
  onBackHome,
}: TopicsViewProps) {
  const safeTopics = Array.isArray(topics) ? topics : [];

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
          <h1 className="font-display text-3xl font-extrabold text-slate-900">
            {lang === 'vi' ? 'Danh mục chủ đề học tập' : 'Learning Contents – Topics'}
          </h1>
          <p className="text-slate-600 mt-1">
            {lang === 'vi'
              ? 'Chọn chủ đề bên dưới để xem danh sách bài học Toán lớp 4.'
              : 'Select a topic below to view Grade 4 Mathematics lessons.'}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
          {lang === 'vi' ? 'Đang tải danh mục chủ đề...' : 'Loading topics...'}
        </div>
      ) : safeTopics.length === 0 ? (
        <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
          {lang === 'vi' ? 'Chưa có chủ đề nào được tải.' : 'No topics available yet.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {safeTopics.map((topic) => {
            const pct =
              topic.lessonCount > 0
                ? Math.round((topic.completedLessonsCount / topic.lessonCount) * 100)
                : 0;
            return (
              <div
                key={topic.id}
                className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm flex flex-col"
              >
                <div className="aspect-[16/9] bg-sky-50 border-b border-slate-100 overflow-hidden">
                  <CartoonImage
                    src={topic.imageUrl}
                    alt={topic.titleVi}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 mb-1.5">
                      <span>
                        {lang === 'vi' ? `Chủ đề ${topic.orderNum}` : `Topic ${topic.orderNum}`}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {topic.lessonCount} {lang === 'vi' ? 'bài học' : 'lessons'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-math">{pct}%</span>
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                      {topic.titleVi}
                    </h2>
                    <p className="text-sm font-semibold text-sky-700 mt-0.5">{topic.titleEn}</p>
                    <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                      {lang === 'vi' ? topic.descriptionVi : topic.descriptionEn}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-1.5">
                        <span>
                          {lang === 'vi' ? 'Tiến độ hoàn thành' : 'Completion Progress'}
                        </span>
                        <span className="font-math">
                          {topic.completedLessonsCount}/{topic.lessonCount}{' '}
                          {lang === 'vi' ? 'bài' : 'lessons'}
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        audioManager.play('click');
                        onSelectTopic(topic.id);
                      }}
                      className="w-full py-3.5 px-5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-display font-bold text-base inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-5 h-5" />
                      <span>
                        {lang === 'vi'
                          ? 'Xem bài học (View Lessons)'
                          : 'View Lessons'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface LessonsViewProps {
  lang: Language;
  topic: TopicSummary | null;
  lessons: LessonSummary[];
  loading: boolean;
  onBackTopics: () => void;
  onStartLesson: (lessonId: string) => void;
}

export function LessonsView({
  lang,
  topic,
  lessons,
  loading,
  onBackTopics,
  onStartLesson,
}: LessonsViewProps) {
  const safeLessons = Array.isArray(lessons) ? lessons : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <button
          type="button"
          onClick={() => {
            audioManager.play('click');
            onBackTopics();
          }}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-800 mb-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'vi' ? 'Quay lại danh mục chủ đề' : 'Back to Topics'}</span>
        </button>

        {topic && (
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              {topic.titleVi}
            </h1>
            <p className="text-sm font-semibold text-sky-700 mt-0.5">{topic.titleEn}</p>
          </div>
        )}
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
          {lang === 'vi' ? 'Đang tải danh sách bài học...' : 'Loading lessons...'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {safeLessons.map((lesson) => {
            const isCompleted = lesson.status === 'completed';
            const isInProgress = lesson.status === 'in_progress';

            return (
              <div
                key={lesson.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col"
              >
                <div className="aspect-[4/3] bg-slate-100 border-b border-slate-100 overflow-hidden">
                  <CartoonImage
                    src={lesson.imageUrl}
                    alt={lesson.titleVi}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1.5">
                      <span>
                        {lesson.questionCount} {lang === 'vi' ? 'câu hỏi' : 'questions'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`inline-flex items-center gap-1 ${
                          isCompleted
                            ? 'text-emerald-700'
                            : isInProgress
                            ? 'text-amber-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : isInProgress ? (
                          <Clock className="w-3.5 h-3.5" />
                        ) : null}
                        {isCompleted
                          ? lang === 'vi'
                            ? 'Đã hoàn thành'
                            : 'Completed'
                          : isInProgress
                          ? lang === 'vi'
                            ? 'Đang học'
                            : 'In Progress'
                          : lang === 'vi'
                          ? 'Chưa học'
                          : 'Not Started'}
                      </span>
                    </div>

                    <h2 className="font-display text-lg font-bold text-slate-900 leading-snug">
                      {lesson.titleVi}
                    </h2>
                    <p className="text-xs font-semibold text-sky-700 mt-1">{lesson.titleEn}</p>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {lang === 'vi' ? lesson.descriptionVi : lesson.descriptionEn}
                    </p>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                      <span>{lang === 'vi' ? 'Điểm gần nhất:' : 'Latest score:'}</span>
                      <span className="font-math text-sm text-slate-900">
                        {lesson.latestScore !== null ? `${lesson.latestScore} / 100` : '—'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        audioManager.play('click');
                        onStartLesson(lesson.id);
                      }}
                      className={`w-full py-3 px-4 rounded-xl font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        isCompleted
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-orange-500 hover:bg-orange-600 text-white'
                      }`}
                    >
                      {isCompleted ? (
                        <>
                          <RotateCcw className="w-4 h-4" />
                          <span>
                            {lang === 'vi' ? 'ÔN TẬP LẠI (REVIEW AGAIN)' : 'REVIEW AGAIN'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4" />
                          <span>
                            {lang === 'vi' ? 'BẮT ĐẦU HỌC (START)' : 'START LEARNING'}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
