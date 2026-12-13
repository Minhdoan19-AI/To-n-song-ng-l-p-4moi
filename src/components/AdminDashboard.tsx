import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Users,
  Image as ImageIcon,
  BookOpen,
  BarChart3,
  Search,
  Lock,
  Unlock,
  Upload,
  Trash2,
  Save,
  Plus,
  CheckCircle2,
  Eye,
  KeyRound,
  X,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { audioManager } from '../services/audioManager.ts';
import type {
  Language,
  LearningResultRecord,
  LessonSummary,
  QuestionFull,
  SiteSettings,
  TopicSummary,
  UserProfile,
} from '../types.ts';
import { CartoonImage } from './CartoonIllustrations.tsx';

interface AdminDashboardProps {
  lang: Language;
  siteSettings: SiteSettings;
  initialTab?: AdminTab;
  onSiteSettingsUpdated: (next: SiteSettings) => void;
}

export type AdminTab = 'analytics' | 'students' | 'banner' | 'content';

export function AdminDashboard({
  lang,
  siteSettings,
  initialTab = 'analytics',
  onSiteSettingsUpdated,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Analytics state
  const [overview, setOverview] = useState<any>(null);

  // Students state
  const [searchQuery, setSearchQuery] = useState('');
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<{
    student: UserProfile;
    history: LearningResultRecord[];
  } | null>(null);
  const [passwordHelpStudent, setPasswordHelpStudent] = useState<any | null>(null);

  // Banner state
  const [heroTitle, setHeroTitle] = useState(siteSettings.heroTitle);
  const [heroSubtitle, setHeroSubtitle] = useState(siteSettings.heroSubtitle);
  const [heroDescription, setHeroDescription] = useState(siteSettings.heroDescription);
  const [bannerBusy, setBannerBusy] = useState(false);

  // Content state
  const [topics, setTopics] = useState<TopicSummary[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState('topic-1');
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [selectedLessonId, setSelectedLessonId] = useState('lesson-1');
  const [questions, setQuestions] = useState<QuestionFull[]>([]);
  const [editingQuestion, setEditingQuestion] = useState<QuestionFull | null>(null);

  // Add Topic / Lesson modals
  const [newTopicVi, setNewTopicVi] = useState('');
  const [newTopicEn, setNewTopicEn] = useState('');
  const [newLessonVi, setNewLessonVi] = useState('');
  const [newLessonEn, setNewLessonEn] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setHeroTitle(siteSettings.heroTitle);
    setHeroSubtitle(siteSettings.heroSubtitle);
    setHeroDescription(siteSettings.heroDescription);
  }, [siteSettings]);

  const loadAnalytics = () => {
    api.getAdminOverview().then(setOverview).catch(() => {});
  };

  const loadStudents = (q = searchQuery) => {
    api
      .getAdminStudents(q)
      .then((res) => setStudents(res.students))
      .catch(() => {});
  };

  const loadContent = async (topicId = selectedTopicId, lessonId = selectedLessonId) => {
    try {
      const tRes = await api.getTopics();
      setTopics(tRes.topics);
      const lRes = await api.getTopicLessons(topicId);
      setLessons(lRes.lessons);
      if (lessonId) {
        const qRes = await api.getAdminLessonQuestions(lessonId);
        setQuestions(qRes.questions);
      }
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    if (tab === 'analytics') loadAnalytics();
    if (tab === 'students') loadStudents('');
    if (tab === 'content') loadContent(selectedTopicId, selectedLessonId);
  }, [tab]);

  const handleToggleStudentStatus = async (id: string, current: 'active' | 'locked') => {
    const next = current === 'active' ? 'locked' : 'active';
    try {
      await api.setStudentStatus(id, next);
      audioManager.play('click');
      loadStudents(searchQuery);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleViewStudent = async (id: string) => {
    try {
      const data = await api.getAdminStudentDetail(id);
      setSelectedStudent(data);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleBannerFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setStatusMsg('');

    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      setBannerBusy(true);
      try {
        const res = await api.uploadBanner(reader.result);
        audioManager.play('correct');
        onSiteSettingsUpdated({
          ...siteSettings,
          heroImageUrl: res.heroImageUrl,
          updatedAt: res.updatedAt,
        });
        setStatusMsg(
          lang === 'vi'
            ? 'Đã tải lên và đồng bộ ảnh bìa mới cho tất cả người dùng!'
            : 'Uploaded and synced new cover image for all users!'
        );
      } catch (err: any) {
        audioManager.play('incorrect');
        setErrorMsg(err.message || 'Tải ảnh thất bại');
      } finally {
        setBannerBusy(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveBannerText = async (e: FormEvent) => {
    e.preventDefault();
    setBannerBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const updated = await api.updateSiteSettings({
        heroTitle,
        heroSubtitle,
        heroDescription,
      });
      audioManager.play('correct');
      onSiteSettingsUpdated(updated);
      setStatusMsg(
        lang === 'vi' ? 'Đã lưu tiêu đề và nội dung banner!' : 'Banner text updated!'
      );
    } catch (err: any) {
      audioManager.play('incorrect');
      setErrorMsg(err.message);
    } finally {
      setBannerBusy(false);
    }
  };

  const handleDeleteBanner = async () => {
    setBannerBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await api.deleteBannerImage();
      audioManager.play('click');
      onSiteSettingsUpdated({
        ...siteSettings,
        heroImageUrl: res.heroImageUrl,
        updatedAt: res.updatedAt,
      });
      setStatusMsg(
        lang === 'vi' ? 'Đã xóa ảnh bìa hiện tại.' : 'Current cover image removed.'
      );
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setBannerBusy(false);
    }
  };

  const handleRestoreDefaultBanner = async () => {
    setBannerBusy(true);
    try {
      const updated = await api.updateSiteSettings({
        heroImageUrl: '/src/assets/images/hero_math_world_1796710837870.jpg',
      });
      audioManager.play('correct');
      onSiteSettingsUpdated(updated);
      setStatusMsg(lang === 'vi' ? 'Đã khôi phục ảnh bìa 2D mặc định.' : 'Default cover restored.');
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setBannerBusy(false);
    }
  };

  const handleCreateTopic = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTopicVi.trim() || !newTopicEn.trim()) return;
    try {
      await api.createTopic({
        titleVi: newTopicVi.trim(),
        titleEn: newTopicEn.trim(),
        descriptionVi: 'Chủ đề Toán lớp 4 bổ sung',
        descriptionEn: 'Additional Grade 4 Math Topic',
      });
      setNewTopicVi('');
      setNewTopicEn('');
      audioManager.play('correct');
      loadContent(selectedTopicId, selectedLessonId);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleCreateLesson = async (e: FormEvent) => {
    e.preventDefault();
    if (!newLessonVi.trim() || !newLessonEn.trim()) return;
    try {
      await api.createLesson({
        topicId: selectedTopicId,
        titleVi: newLessonVi.trim(),
        titleEn: newLessonEn.trim(),
        descriptionVi: 'Bài học bổ sung',
        descriptionEn: 'Additional lesson',
      });
      setNewLessonVi('');
      setNewLessonEn('');
      audioManager.play('correct');
      loadContent(selectedTopicId, selectedLessonId);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleSaveQuestion = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingQuestion) return;
    try {
      await api.updateAdminQuestion(editingQuestion.id, {
        lessonId: editingQuestion.lessonId || selectedLessonId,
        promptEn: editingQuestion.promptEn,
        promptVi: editingQuestion.promptVi,
        hintEn: editingQuestion.hintEn,
        hintVi: editingQuestion.hintVi,
        explanationEn: editingQuestion.explanationEn,
        explanationVi: editingQuestion.explanationVi,
      });
      audioManager.play('correct');
      setEditingQuestion(null);
      loadContent(selectedTopicId, selectedLessonId);
      setStatusMsg(lang === 'vi' ? 'Đã cập nhật câu hỏi!' : 'Question updated!');
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">
            {lang === 'vi' ? 'Khu vực Quản trị viên (Admin Dashboard)' : 'Admin Dashboard'}
          </h1>
          <p className="text-slate-600 text-sm mt-1">
            {lang === 'vi'
              ? 'Quản lý học sinh, ảnh bìa trang chủ, chủ đề bài học và thống kê kết quả.'
              : 'Manage student accounts, hero banner, learning content, and analytics.'}
          </p>
        </div>

        {/* Admin Sub-Nav Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1.5 bg-slate-100 rounded-xl">
          {[
            { id: 'analytics' as AdminTab, icon: BarChart3, labelVi: 'Thống kê', labelEn: 'Analytics' },
            { id: 'students' as AdminTab, icon: Users, labelVi: 'Học sinh', labelEn: 'Students' },
            { id: 'banner' as AdminTab, icon: ImageIcon, labelVi: 'Ảnh bìa', labelEn: 'Banner' },
            { id: 'content' as AdminTab, icon: BookOpen, labelVi: 'Nội dung', labelEn: 'Content' },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  audioManager.play('click');
                  setStatusMsg('');
                  setErrorMsg('');
                  setTab(t.id);
                }}
                className={`px-4 py-2 rounded-lg text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  tab === t.id
                    ? 'bg-white text-sky-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{lang === 'vi' ? t.labelVi : t.labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {errorMsg}
        </div>
      )}

      {/* TAB 1: ANALYTICS */}
      {tab === 'analytics' && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-semibold text-slate-500">
                {lang === 'vi' ? 'Tổng tài khoản học sinh' : 'Total Students'}
              </div>
              <div className="font-math text-3xl font-extrabold text-slate-900 mt-1">
                {overview.totalStudents}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-semibold text-slate-500">
                {lang === 'vi' ? 'Học sinh đã tham gia làm bài' : 'Active Learners'}
              </div>
              <div className="font-math text-3xl font-extrabold text-sky-700 mt-1">
                {overview.activeLearners}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-semibold text-slate-500">
                {lang === 'vi' ? 'Tổng số lượt nộp bài' : 'Total Submissions'}
              </div>
              <div className="font-math text-3xl font-extrabold text-emerald-700 mt-1">
                {overview.totalAttempts}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              {lang === 'vi' ? 'Điểm trung bình theo từng bài học' : 'Average Score by Lesson'}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="py-2.5 px-3">{lang === 'vi' ? 'Bài học' : 'Lesson'}</th>
                    <th className="py-2.5 px-3 text-right">{lang === 'vi' ? 'Số HS' : 'Students'}</th>
                    <th className="py-2.5 px-3 text-right">{lang === 'vi' ? 'Lượt làm' : 'Attempts'}</th>
                    <th className="py-2.5 px-3 text-right">{lang === 'vi' ? 'Điểm TB' : 'Avg Score'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {overview.lessonStats.map((ls: any) => (
                    <tr key={ls.lessonId}>
                      <td className="py-3 px-3 font-semibold text-slate-800">
                        {lang === 'vi' ? ls.titleVi : ls.titleEn}
                      </td>
                      <td className="py-3 px-3 text-right font-math">{ls.uniqueStudents}</td>
                      <td className="py-3 px-3 text-right font-math">{ls.attempts}</td>
                      <td className="py-3 px-3 text-right font-math font-bold text-sky-700">
                        {ls.avgScore} / 100
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {overview.questionAccuracy.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {lang === 'vi' ? 'Tỷ lệ trả lời đúng từng câu hỏi' : 'Per-Question Correct Rate'}
              </h2>
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                    <tr>
                      <th className="py-2.5 px-3">ID</th>
                      <th className="py-2.5 px-3">{lang === 'vi' ? 'Nội dung câu' : 'Question'}</th>
                      <th className="py-2.5 px-3 text-right">{lang === 'vi' ? 'Lượt' : 'Total'}</th>
                      <th className="py-2.5 px-3 text-right">{lang === 'vi' ? 'Tỷ lệ đúng' : 'Rate'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {overview.questionAccuracy.map((qa: any) => (
                      <tr key={qa.questionId}>
                        <td className="py-2.5 px-3 font-math text-xs text-slate-500">
                          {qa.questionId}
                        </td>
                        <td className="py-2.5 px-3 text-slate-800 max-w-md truncate">
                          {qa.promptVi}
                        </td>
                        <td className="py-2.5 px-3 text-right font-math">{qa.total}</td>
                        <td className="py-2.5 px-3 text-right font-math font-bold text-emerald-700">
                          {qa.correctRate}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: STUDENTS */}
      {tab === 'students' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-slate-900">
              {lang === 'vi' ? 'Danh sách tài khoản học sinh' : 'Student Accounts'}
            </h2>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    loadStudents(e.target.value);
                  }}
                  placeholder={
                    lang === 'vi' ? 'Tìm @username, họ tên, lớp...' : 'Search @username, name, class...'
                  }
                  className="pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="py-3 px-3">{lang === 'vi' ? 'Họ tên' : 'Full Name'}</th>
                  <th className="py-3 px-3">Username</th>
                  <th className="py-3 px-3">{lang === 'vi' ? 'Lớp' : 'Class'}</th>
                  <th className="py-3 px-3 text-right">{lang === 'vi' ? 'Bài xong' : 'Done'}</th>
                  <th className="py-3 px-3 text-right">{lang === 'vi' ? 'Điểm TB' : 'Avg'}</th>
                  <th className="py-3 px-3">{lang === 'vi' ? 'Trạng thái' : 'Status'}</th>
                  <th className="py-3 px-3 text-right">{lang === 'vi' ? 'Thao tác' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      {lang === 'vi' ? 'Chưa có học sinh nào.' : 'No students found.'}
                    </td>
                  </tr>
                ) : (
                  students.map((st) => (
                    <tr key={st.id} className="hover:bg-slate-50">
                      <td className="py-3 px-3 font-semibold text-slate-900">{st.fullName}</td>
                      <td className="py-3 px-3 font-math text-xs text-slate-600">@{st.username}</td>
                      <td className="py-3 px-3">{st.className}</td>
                      <td className="py-3 px-3 text-right font-math">{st.completedLessons}/5</td>
                      <td className="py-3 px-3 text-right font-math font-bold text-sky-700">
                        {st.avgScore}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`text-xs font-bold ${
                            st.status === 'active' ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {st.status === 'active'
                            ? lang === 'vi'
                              ? 'Hoạt động'
                              : 'Active'
                            : lang === 'vi'
                            ? 'Đã khóa'
                            : 'Locked'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => handleViewStudent(st.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 text-sky-700 text-xs font-semibold hover:bg-sky-100 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{lang === 'vi' ? 'Kết quả' : 'Results'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPasswordHelpStudent(st)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100 cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>{lang === 'vi' ? 'Hỗ trợ MK' : 'Password'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStudentStatus(st.id, st.status)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                            st.status === 'active'
                              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {st.status === 'active' ? (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              <span>{lang === 'vi' ? 'Khóa' : 'Lock'}</span>
                            </>
                          ) : (
                            <>
                              <Unlock className="w-3.5 h-3.5" />
                              <span>{lang === 'vi' ? 'Mở khóa' : 'Unlock'}</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: HERO BANNER MANAGEMENT */}
      {tab === 'banner' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              {lang === 'vi' ? 'Ảnh bìa trang chủ hiện tại' : 'Current Hero Banner'}
            </h2>
            <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              {siteSettings.heroImageUrl ? (
                <CartoonImage
                  src={siteSettings.heroImageUrl}
                  alt={siteSettings.heroTitle}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-500 text-sm">
                  {lang === 'vi' ? 'Chưa có ảnh bìa (đang dùng nền gradient)' : 'No cover image'}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{lang === 'vi' ? 'Tải ảnh bìa mới' : 'Upload New Cover'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleBannerFileUpload}
                  disabled={bannerBusy}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                disabled={bannerBusy}
                onClick={handleRestoreDefaultBanner}
                className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold cursor-pointer"
              >
                {lang === 'vi' ? 'Ảnh 2D mặc định' : 'Default 2D Art'}
              </button>

              <button
                type="button"
                disabled={bannerBusy || !siteSettings.heroImageUrl}
                onClick={handleDeleteBanner}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-semibold disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>{lang === 'vi' ? 'Xóa ảnh bìa' : 'Remove Image'}</span>
              </button>
            </div>
          </div>

          <form
            onSubmit={handleSaveBannerText}
            className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-slate-900">
              {lang === 'vi' ? 'Chỉnh sửa tiêu đề & giới thiệu Banner' : 'Edit Banner Text'}
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {lang === 'vi' ? 'Tiêu đề chính' : 'Main Title'}
              </label>
              <input
                type="text"
                required
                value={heroTitle}
                onChange={(e) => setHeroTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {lang === 'vi' ? 'Dòng phụ (Subtitle)' : 'Subtitle'}
              </label>
              <input
                type="text"
                value={heroSubtitle}
                onChange={(e) => setHeroSubtitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {lang === 'vi' ? 'Nội dung mô tả' : 'Description'}
              </label>
              <textarea
                rows={3}
                value={heroDescription}
                onChange={(e) => setHeroDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={bannerBusy}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{lang === 'vi' ? 'Lưu & Đồng bộ' : 'Save & Sync'}</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: CONTENT MANAGEMENT */}
      {tab === 'content' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Add Topic */}
            <form
              onSubmit={handleCreateTopic}
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
            >
              <h3 className="font-display font-bold text-slate-900">
                {lang === 'vi' ? 'Thêm Chủ đề mới' : 'Add New Topic'}
              </h3>
              <input
                type="text"
                placeholder="Tên chủ đề (Tiếng Việt)"
                value={newTopicVi}
                onChange={(e) => setNewTopicVi(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="text"
                placeholder="Topic Title (English)"
                value={newTopicEn}
                onChange={(e) => setNewTopicEn(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{lang === 'vi' ? 'Thêm Chủ đề' : 'Add Topic'}</span>
              </button>
            </form>

            {/* Add Lesson */}
            <form
              onSubmit={handleCreateLesson}
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
            >
              <h3 className="font-display font-bold text-slate-900">
                {lang === 'vi' ? 'Thêm Bài học vào chủ đề đang chọn' : 'Add Lesson to Selected Topic'}
              </h3>
              <input
                type="text"
                placeholder="Tên bài học (Tiếng Việt)"
                value={newLessonVi}
                onChange={(e) => setNewLessonVi(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="text"
                placeholder="Lesson Title (English)"
                value={newLessonEn}
                onChange={(e) => setNewLessonEn(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{lang === 'vi' ? 'Thêm Bài học' : 'Add Lesson'}</span>
              </button>
            </form>
          </div>

          {/* Select Topic & Lesson to Edit Questions */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  {lang === 'vi' ? 'Chủ đề' : 'Topic'}
                </label>
                <select
                  value={selectedTopicId}
                  onChange={(e) => {
                    setSelectedTopicId(e.target.value);
                    loadContent(e.target.value, selectedLessonId);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
                >
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.titleVi}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  {lang === 'vi' ? 'Bài học' : 'Lesson'}
                </label>
                <select
                  value={selectedLessonId}
                  onChange={(e) => {
                    setSelectedLessonId(e.target.value);
                    loadContent(selectedTopicId, e.target.value);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
                >
                  {lessons.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.titleVi}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-3">
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-bold text-sky-700">
                      Câu {q.orderNum} · {q.type}
                    </div>
                    <div className="font-semibold text-slate-900 text-sm">{q.promptEn}</div>
                    <div className="text-xs text-slate-600">{q.promptVi}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingQuestion(q)}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold shrink-0 cursor-pointer"
                  >
                    {lang === 'vi' ? 'Chỉnh sửa câu hỏi' : 'Edit Question'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Student Detail History */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-3xl border border-slate-200 p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {selectedStudent.student.fullName} (@{selectedStudent.student.username})
                </h3>
                <p className="text-xs text-slate-500">
                  {lang === 'vi' ? 'Lớp:' : 'Class:'} {selectedStudent.student.className}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="p-2 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {selectedStudent.history.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                {lang === 'vi' ? 'Chưa có lượt làm bài nào.' : 'No attempts yet.'}
              </p>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="py-2">{lang === 'vi' ? 'Bài học' : 'Lesson'}</th>
                    <th className="py-2 text-right">{lang === 'vi' ? 'Điểm' : 'Score'}</th>
                    <th className="py-2 text-right">{lang === 'vi' ? 'Thời gian' : 'Time'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedStudent.history.map((h) => (
                    <tr key={h.id}>
                      <td className="py-2.5 font-medium">{h.lessonTitleVi}</td>
                      <td className="py-2.5 text-right font-math font-bold text-sky-700">
                        {h.score}/100
                      </td>
                      <td className="py-2.5 text-right font-math text-xs text-slate-500">
                        {new Date(h.completedAt).toLocaleString('vi-VN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Modal: Student Password Support Info */}
      {passwordHelpStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-amber-600" />
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {lang === 'vi' ? 'Hỗ trợ mật khẩu học sinh' : 'Student Password Support'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPasswordHelpStudent(null)}
                className="p-2 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div>
                <span className="text-slate-500">{lang === 'vi' ? 'Học sinh:' : 'Student:'}</span>{' '}
                <span className="font-bold text-slate-900">{passwordHelpStudent.fullName}</span> (
                {passwordHelpStudent.className})
              </div>
              <div>
                <span className="text-slate-500">Username:</span>{' '}
                <span className="font-math font-bold text-sky-700">@{passwordHelpStudent.username}</span>
              </div>
              <div>
                <span className="text-slate-500">UID:</span>{' '}
                <span className="font-math text-slate-700">{passwordHelpStudent.id}</span>
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs leading-relaxed space-y-1.5">
              <p className="font-bold">
                {lang === 'vi'
                  ? 'Lưu ý gói miễn phí (Starter Tier):'
                  : 'Free Starter Tier Note:'}
              </p>
              <p>
                {lang === 'vi'
                  ? 'Mật khẩu của học sinh được mã hóa trực tiếp bởi Firebase Authentication và hệ thống không lưu mật khẩu gốc. Khi học sinh còn nhớ mật khẩu cũ, các em có thể tự đổi trong mục "Tài khoản của tôi". Nếu học sinh quên mật khẩu hoàn toàn trên gói miễn phí, Admin có thể khóa tài khoản cũ này và hướng dẫn học sinh tạo tài khoản mới (hoặc nâng cấp gói Firebase + IAM nếu muốn đặt lại mật khẩu trực tiếp trên web).'
                  : 'Passwords are hashed by Firebase Authentication. Logged-in students can update their own password in My Account. Direct admin password override requires upgrading Firebase IAM.'}
              </p>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPasswordHelpStudent(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-bold cursor-pointer"
              >
                {lang === 'vi' ? 'Đã hiểu' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Edit Question */}
      {editingQuestion && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveQuestion}
            className="w-full max-w-2xl bg-white rounded-3xl border border-slate-200 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {lang === 'vi'
                  ? `Chỉnh sửa Câu ${editingQuestion.orderNum}`
                  : `Edit Question ${editingQuestion.orderNum}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingQuestion(null)}
                className="p-2 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Prompt (EN)</label>
              <textarea
                rows={2}
                value={editingQuestion.promptEn}
                onChange={(e) =>
                  setEditingQuestion({ ...editingQuestion, promptEn: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Đề bài (VI)</label>
              <textarea
                rows={2}
                value={editingQuestion.promptVi}
                onChange={(e) =>
                  setEditingQuestion({ ...editingQuestion, promptVi: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Explanation (EN)
              </label>
              <textarea
                rows={2}
                value={editingQuestion.explanationEn}
                onChange={(e) =>
                  setEditingQuestion({ ...editingQuestion, explanationEn: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Lời giải (VI)
              </label>
              <textarea
                rows={2}
                value={editingQuestion.explanationVi}
                onChange={(e) =>
                  setEditingQuestion({ ...editingQuestion, explanationVi: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingQuestion(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold cursor-pointer"
              >
                {lang === 'vi' ? 'Hủy' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-sky-600 text-white text-sm font-bold cursor-pointer"
              >
                {lang === 'vi' ? 'Lưu câu hỏi' : 'Save Question'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
