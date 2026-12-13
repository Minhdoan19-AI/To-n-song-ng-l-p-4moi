import { useEffect, useState, type FormEvent } from 'react';
import {
  ShieldCheck,
  LogIn,
  CheckCircle2,
  AlertCircle,
  X,
  GraduationCap,
  Cloud,
  UserCheck,
} from 'lucide-react';
import { DESIGNATED_ADMIN_EMAIL } from '../firebase.ts';
import { api } from '../services/api.ts';
import { audioManager } from '../services/audioManager.ts';
import type { Language, UserProfile } from '../types.ts';

export type AuthModalTab = 'login' | 'register' | 'admin';

interface AuthModalProps {
  lang: Language;
  initialTab?: AuthModalTab;
  initialOnboarding?: {
    email: string;
    displayName: string;
  } | null;
  promptNotice?: string;
  onClose: () => void;
  onAuthSuccess: (user: UserProfile) => void;
}

export function AuthModal({
  lang,
  initialTab = 'login',
  initialOnboarding = null,
  promptNotice = '',
  onClose,
  onAuthSuccess,
}: AuthModalProps) {
  const [tab, setTab] = useState<AuthModalTab>(initialTab);
  const [onboardingMode, setOnboardingMode] = useState(Boolean(initialOnboarding));
  const [googleEmail, setGoogleEmail] = useState(initialOnboarding?.email || '');
  const [fullName, setFullName] = useState(initialOnboarding?.displayName || '');
  const [className, setClassName] = useState('4A');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialOnboarding) {
      setOnboardingMode(true);
      setGoogleEmail(initialOnboarding.email);
      setFullName(initialOnboarding.displayName || '');
    }
  }, [initialOnboarding]);

  const switchTab = (next: AuthModalTab) => {
    audioManager.play('click');
    setTab(next);
    setErrorMsg('');
  };

  const handleGoogleSignIn = async (requireAdmin = false) => {
    setErrorMsg('');
    setLoading(true);
    try {
      const res = await api.signInWithGooglePopup();
      const email = (res.firebaseUser.email || '').trim().toLowerCase();

      if (requireAdmin && email !== DESIGNATED_ADMIN_EMAIL) {
        await api.logout();
        audioManager.play('incorrect');
        setErrorMsg(
          lang === 'vi'
            ? `Chỉ tài khoản Google ${DESIGNATED_ADMIN_EMAIL} được phép đăng nhập Quản trị viên.`
            : `Only ${DESIGNATED_ADMIN_EMAIL} is authorized for Administrator access.`
        );
        return;
      }

      if (res.profile) {
        audioManager.play('correct');
        onAuthSuccess(res.profile);
        return;
      }

      audioManager.play('click');
      setGoogleEmail(email);
      setFullName((res.firebaseUser.displayName || '').trim());
      setOnboardingMode(true);
    } catch (err: any) {
      audioManager.play('incorrect');
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg(
          lang === 'vi'
            ? 'Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.'
            : 'Google sign-in popup was closed before completing.'
        );
      } else {
        setErrorMsg(err?.message || 'Đăng nhập Google thất bại');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteProfile = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const profile = await api.completeStudentProfile({
        fullName: fullName.trim(),
        className: className.trim(),
      });
      audioManager.play('correct');
      onAuthSuccess(profile);
    } catch (err: any) {
      audioManager.play('incorrect');
      setErrorMsg(err?.message || 'Không thể lưu hồ sơ học sinh');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 sm:p-7 my-auto space-y-5">
        {/* Compact Modal Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-slate-900 leading-tight">
                MATHS WORLD
              </h2>
              <p className="text-xs text-slate-500">
                {lang === 'vi'
                  ? 'Tài khoản học sinh lớp 4 · Cloud Sync'
                  : 'Grade 4 Student Account · Cloud Sync'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              audioManager.play('click');
              onClose();
            }}
            aria-label="Close"
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {promptNotice && !onboardingMode && (
          <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs font-semibold">
            {promptNotice}
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {onboardingMode ? (
          <form onSubmit={handleCompleteProfile} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {lang === 'vi'
                    ? 'Đăng nhập Google thành công! Hoàn tất thông tin lớp học:'
                    : 'Google Sign-In successful! Complete your student profile:'}
                </span>
              </div>
              {googleEmail && <p className="text-emerald-700 font-medium">{googleEmail}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {lang === 'vi' ? 'Họ và tên học sinh' : 'Student Full Name'}
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={lang === 'vi' ? 'Ví dụ: Nguyễn Minh Anh' : 'e.g. Nguyen Minh Anh'}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {lang === 'vi' ? 'Lớp học' : 'Class'}
              </label>
              <input
                type="text"
                required
                minLength={1}
                maxLength={24}
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="4A"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] py-2.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm transition-colors disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {loading
                  ? lang === 'vi'
                    ? 'Đang lưu hồ sơ...'
                    : 'Saving profile...'
                  : lang === 'vi'
                  ? 'Hoàn tất & Bắt đầu học'
                  : 'Complete & Start Learning'}
              </span>
            </button>
          </form>
        ) : (
          <>
            {/* Compact Tab Switch */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => switchTab('login')}
                className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  tab !== 'admin'
                    ? 'bg-white text-sky-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'vi' ? 'Học sinh' : 'Student'}</span>
              </button>
              <button
                type="button"
                onClick={() => switchTab('admin')}
                className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  tab === 'admin'
                    ? 'bg-white text-amber-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'vi' ? 'Quản trị' : 'Admin'}</span>
              </button>
            </div>

            {tab !== 'admin' ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-2 text-xs sm:text-sm text-slate-700">
                  <div className="font-bold text-sky-900 flex items-center gap-1.5">
                    <Cloud className="w-4 h-4 text-sky-600 shrink-0" />
                    <span>
                      {lang === 'vi'
                        ? 'Bảo toàn dữ liệu vĩnh viễn trên Cloud Firestore'
                        : 'Permanent Cloud Firestore Progress Sync'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {lang === 'vi'
                      ? 'Đăng nhập bằng tài khoản Google để lưu toàn bộ điểm số, lịch sử làm bài, bài đang làm dở và tiến trình trò chơi không bao giờ bị mất.'
                      : 'Sign in with Google to permanently save all scores, learning history, quiz drafts, and game progress across sessions.'}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleGoogleSignIn(false)}
                  className="w-full min-h-[48px] py-3 px-5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-display font-bold text-sm transition-colors disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2.5 shadow-sm"
                >
                  <LogIn className="w-4 h-4" />
                  <span>
                    {loading
                      ? lang === 'vi'
                        ? 'Đang kết nối Google...'
                        : 'Connecting to Google...'
                      : lang === 'vi'
                      ? 'Đăng nhập / Đăng ký bằng Google'
                      : 'Sign in / Register with Google'}
                  </span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      {lang === 'vi'
                        ? 'Đăng nhập Quản trị viên (Admin)'
                        : 'Administrator Sign-In'}
                    </span>
                  </div>
                  <p className="text-amber-800">
                    {lang === 'vi'
                      ? `Vui lòng dùng tài khoản Google ${DESIGNATED_ADMIN_EMAIL} để vào trang Quản trị.`
                      : `Sign in with the designated Google account ${DESIGNATED_ADMIN_EMAIL}.`}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleGoogleSignIn(true)}
                  className="w-full min-h-[48px] py-3 px-5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-display font-bold text-sm transition-colors disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2.5 shadow-sm"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {loading
                      ? lang === 'vi'
                        ? 'Đang xác thực...'
                        : 'Authenticating...'
                      : lang === 'vi'
                      ? 'Đăng nhập Google Quản trị'
                      : 'Admin Google Sign-In'}
                  </span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
