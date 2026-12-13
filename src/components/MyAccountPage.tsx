import { useEffect, useState, type FormEvent } from 'react';
import {
  User,
  Award,
  History,
  Save,
  Eye,
  EyeOff,
  CheckCircle2,
  KeyRound,
  AlertCircle,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { audioManager } from '../services/audioManager.ts';
import type {
  Language,
  LearningResultRecord,
  TopicCompletionSummary,
  UserProfile,
} from '../types.ts';

interface MyAccountPageProps {
  user: UserProfile;
  lang: Language;
  onUserUpdated: (user: UserProfile) => void;
  onViewResult: (resultId: string) => void;
}

export function MyAccountPage({
  user,
  lang,
  onUserUpdated,
  onViewResult,
}: MyAccountPageProps) {
  const [history, setHistory] = useState<LearningResultRecord[]>([]);
  const [topicSummary, setTopicSummary] = useState<TopicCompletionSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const [fullName, setFullName] = useState(user.fullName);
  const [className, setClassName] = useState(user.className);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');

  // Password change state (student only)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    setFullName(user.fullName);
    setClassName(user.className);
  }, [user]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getMyResults()
      .then((res) => {
        if (!active) return;
        setHistory(Array.isArray(res?.history) ? res.history : []);
        setTopicSummary(res?.topicSummary ?? null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.id]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMsg('');
    try {
      const { user: updated } = await api.updateProfile({
        fullName: fullName.trim(),
        className: className.trim(),
      });
      audioManager.play('correct');
      onUserUpdated(updated);
      setSaveMsg(
        lang === 'vi' ? 'Đã cập nhật hồ sơ cá nhân!' : 'Profile updated successfully!'
      );
    } catch {
      audioManager.play('incorrect');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwMsg('');
    setPwError('');
    setPwSaving(true);
    try {
      await api.changeStudentPassword({
        currentPassword,
        newPassword,
        confirmPassword: confirmNewPassword,
      });
      audioManager.play('correct');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPwMsg(lang === 'vi' ? 'Đã đổi mật khẩu thành công!' : 'Password changed successfully!');
    } catch (err: any) {
      audioManager.play('incorrect');
      setPwError(err?.message || (lang === 'vi' ? 'Không thể đổi mật khẩu.' : 'Password change failed.'));
    } finally {
      setPwSaving(false);
    }
  };

  const completedLessonsCount =
    topicSummary?.lessons.filter((l) => l.attempts > 0).length ?? 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-slate-900">
          {lang === 'vi' ? 'Hồ sơ học sinh (My Account)' : 'Student Profile (My Account)'}
        </h1>
        <p className="text-slate-600 mt-1">
          {lang === 'vi'
            ? 'Thông tin tài khoản, biểu đồ điểm số và lịch sử làm bài riêng của bạn.'
            : 'Your personal account information, score chart, and learning history.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Profile Info + Edit Form */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
              <User className="w-7 h-7" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">{user.fullName}</h2>
              <p className="text-xs font-medium text-slate-500">
                @{user.username} · {lang === 'vi' ? 'Lớp' : 'Class'} {user.className}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div>
              <div className="text-xs text-slate-500">User ID</div>
              <div className="font-math text-xs font-semibold text-slate-800 truncate">
                {user.id}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">
                {lang === 'vi' ? 'Ngày tham gia' : 'Joined'}
              </div>
              <div className="font-math text-xs font-semibold text-slate-800">
                {new Date(user.createdAt).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US')}
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3 pt-2 border-t border-slate-100">
            <h3 className="font-display text-sm font-bold text-slate-800">
              {lang === 'vi' ? 'Cập nhật thông tin cá nhân' : 'Edit Personal Info'}
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {lang === 'vi' ? 'Họ và tên' : 'Full Name'}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {lang === 'vi' ? 'Lớp' : 'Class'}
              </label>
              <input
                type="text"
                required
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            {saveMsg && (
              <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{saveMsg}</span>
              </div>
            )}
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{lang === 'vi' ? 'Lưu thay đổi' : 'Save Changes'}</span>
            </button>
          </form>

          {user.role === 'student' && (
            <form
              onSubmit={handleChangePassword}
              className="space-y-3 pt-4 border-t border-slate-100"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-sky-600" />
                  <span>{lang === 'vi' ? 'Đổi mật khẩu' : 'Change Password'}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowPasswords((v) => !v)}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
                >
                  {showPasswords ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>{lang === 'vi' ? 'Ẩn' : 'Hide'}</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>{lang === 'vi' ? 'Hiện' : 'Show'}</span>
                    </>
                  )}
                </button>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang === 'vi' ? 'Mật khẩu hiện tại' : 'Current Password'}
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang === 'vi' ? 'Mật khẩu mới (tối thiểu 8 ký tự)' : 'New Password (min 8 chars)'}
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  required
                  minLength={8}
                  maxLength={128}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang === 'vi' ? 'Xác nhận mật khẩu mới' : 'Confirm New Password'}
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  required
                  minLength={8}
                  maxLength={128}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              {pwError && (
                <div className="text-xs font-semibold text-rose-700 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{pwError}</span>
                </div>
              )}
              {pwMsg && (
                <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{pwMsg}</span>
                </div>
              )}
              <button
                type="submit"
                disabled={pwSaving}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <KeyRound className="w-4 h-4" />
                <span>{lang === 'vi' ? 'Cập nhật mật khẩu' : 'Update Password'}</span>
              </button>
            </form>
          )}
        </div>

        {/* Right Progress + SVG Bar Chart */}
        <div className="lg:col-span-7 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-semibold text-slate-500">
                {lang === 'vi' ? 'Bài đã hoàn thành' : 'Completed Lessons'}
              </div>
              <div className="font-math text-3xl font-extrabold text-emerald-700 mt-1">
                {completedLessonsCount} / {topicSummary?.lessons.length ?? 5}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-semibold text-slate-500">
                {lang === 'vi' ? 'Tổng số lượt làm bài' : 'Total Attempts'}
              </div>
              <div className="font-math text-3xl font-extrabold text-sky-700 mt-1">
                {topicSummary?.totalAttempts ?? 0}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-semibold text-slate-500">
                {lang === 'vi' ? 'Tiến độ Chủ đề 1' : 'Topic 1 Progress'}
              </div>
              <div className="font-math text-3xl font-extrabold text-amber-600 mt-1">
                {topicSummary?.completionPercent ?? 0}%
              </div>
            </div>
          </div>

          {/* SVG Bar Chart of Lesson Scores */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-sky-600" />
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {lang === 'vi'
                    ? 'Biểu đồ điểm cao nhất theo từng bài'
                    : 'Best Score by Lesson Chart'}
                </h2>
              </div>
            </div>

            {loading ? (
              <div className="py-8 text-center text-sm text-slate-500">Loading chart...</div>
            ) : (
              <div className="space-y-3">
                {(topicSummary?.lessons || []).map((l) => (
                  <div key={l.lessonId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <span className="font-semibold text-slate-800 truncate pr-3">
                        {lang === 'vi' ? l.titleVi : l.titleEn}
                      </span>
                      <span className="font-math font-bold text-sky-700 shrink-0">
                        {l.attempts > 0 ? `${l.bestScore}/100` : '—'}
                      </span>
                    </div>
                    <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 rounded-full transition-all duration-500"
                        style={{ width: `${l.attempts > 0 ? l.bestScore : 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Learning History Table */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-sky-600" />
          <h2 className="font-display text-xl font-bold text-slate-900">
            {lang === 'vi' ? 'Lịch sử làm bài chi tiết' : 'Learning Attempt History'}
          </h2>
        </div>

        {history.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            {lang === 'vi'
              ? 'Bạn chưa hoàn thành lượt làm bài nào. Hãy vào mục Chủ đề để bắt đầu!'
              : 'You have not completed any attempts yet. Visit Topics to start learning!'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3 px-3">{lang === 'vi' ? 'Bài học' : 'Lesson'}</th>
                  <th className="py-3 px-3">{lang === 'vi' ? 'Thời gian nộp' : 'Completed'}</th>
                  <th className="py-3 px-3 text-right">{lang === 'vi' ? 'Đúng/Sai' : 'C / W'}</th>
                  <th className="py-3 px-3 text-right">{lang === 'vi' ? 'Điểm số' : 'Score'}</th>
                  <th className="py-3 px-3 text-right">{lang === 'vi' ? 'Chi tiết' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-3 font-semibold text-slate-900">
                      {lang === 'vi' ? h.lessonTitleVi : h.lessonTitleEn}
                    </td>
                    <td className="py-3.5 px-3 text-slate-600 font-math text-xs">
                      {new Date(h.completedAt).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US')}
                    </td>
                    <td className="py-3.5 px-3 text-right font-math">
                      <span className="text-emerald-700 font-bold">{h.correctCount}</span>
                      {' / '}
                      <span className="text-rose-600 font-bold">{h.incorrectCount}</span>
                    </td>
                    <td className="py-3.5 px-3 text-right font-math font-bold text-sky-700">
                      {h.score} / 100
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          audioManager.play('click');
                          onViewResult(h.id);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 font-semibold text-xs cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{lang === 'vi' ? 'Xem lại' : 'View'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
