import { useEffect, useState, type FormEvent } from 'react';
import {
  ShieldCheck,
  LogIn,
  UserPlus,
  AlertCircle,
  X,
  GraduationCap,
  Eye,
  EyeOff,
  HelpCircle,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { DESIGNATED_ADMIN_EMAIL } from '../firebase.ts';
import { api, validateStudentUsername } from '../services/api.ts';
import { audioManager } from '../services/audioManager.ts';
import type { Language, UserProfile } from '../types.ts';

export type AuthModalTab = 'login' | 'register' | 'admin';

interface AuthModalProps {
  lang: Language;
  initialTab?: AuthModalTab;
  promptNotice?: string;
  initialError?: string;
  onClose: () => void;
  onAuthSuccess: (user: UserProfile) => void;
}

export function AuthModal({
  lang,
  initialTab = 'login',
  promptNotice = '',
  initialError = '',
  onClose,
  onAuthSuccess,
}: AuthModalProps) {
  const [tab, setTab] = useState<AuthModalTab>(initialTab);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(initialError);
  const [showForgotHelp, setShowForgotHelp] = useState(false);

  // Student Login form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Student Register form state
  const [regFullName, setRegFullName] = useState('');
  const [regClassName, setRegClassName] = useState('4A');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);

  useEffect(() => {
    setTab(initialTab);
    setErrorMsg(initialError || '');
    setShowForgotHelp(false);
  }, [initialTab, initialError]);

  const switchTab = (next: AuthModalTab) => {
    audioManager.play('click');
    setTab(next);
    setErrorMsg('');
    setShowForgotHelp(false);
  };

  const handleStudentLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const profile = await api.loginStudentWithUsername({
        username: loginUsername,
        password: loginPassword,
      });
      audioManager.play('correct');
      onAuthSuccess(profile);
    } catch (err: any) {
      audioManager.play('incorrect');
      setErrorMsg(
        err?.message ||
          (lang === 'vi'
            ? 'Tên đăng nhập hoặc mật khẩu không đúng. Vui lòng kiểm tra lại nhé!'
            : 'Invalid username or password.')
      );
    } finally {
      setLoading(false);
    }
  };

  const handleStudentRegister = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    try {
      validateStudentUsername(regUsername);
    } catch (validationErr: any) {
      audioManager.play('incorrect');
      setErrorMsg(validationErr.message);
      return;
    }

    if (regPassword.length < 8) {
      audioManager.play('incorrect');
      setErrorMsg(
        lang === 'vi'
          ? 'Mật khẩu phải có ít nhất 8 ký tự.'
          : 'Password must be at least 8 characters.'
      );
      return;
    }

    if (regPassword !== regConfirmPassword) {
      audioManager.play('incorrect');
      setErrorMsg(
        lang === 'vi'
          ? 'Mật khẩu xác nhận không khớp. Vui lòng nhập lại cho giống nhau nhé!'
          : 'Password confirmation does not match.'
      );
      return;
    }

    setLoading(true);
    try {
      const profile = await api.registerStudentWithUsername({
        fullName: regFullName,
        className: regClassName,
        username: regUsername,
        password: regPassword,
        confirmPassword: regConfirmPassword,
      });
      audioManager.play('correct');
      onAuthSuccess(profile);
    } catch (err: any) {
      audioManager.play('incorrect');
      setErrorMsg(
        err?.message ||
          (lang === 'vi' ? 'Không thể tạo tài khoản học sinh.' : 'Failed to create account.')
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAdminGoogleSignIn = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      const profile = await api.signInAdminWithGoogle();
      audioManager.play('correct');
      onAuthSuccess(profile);
    } catch (err: any) {
      audioManager.play('incorrect');
      setErrorMsg(
        err?.message ||
          (lang === 'vi' ? 'Đăng nhập Google thất bại' : 'Google sign-in failed')
      );
    } finally {
      setLoading(false);
    }
  };

  const regUsernameTrimmed = regUsername.trim();
  const isRegUsernameValid = /^[a-zA-Z0-9_]{5,20}$/.test(regUsernameTrimmed);
  const isPasswordMatch = regPassword.length >= 8 && regPassword === regConfirmPassword;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-md bg-white rounded-3xl border-2 border-sky-200 shadow-2xl p-6 sm:p-7 my-auto space-y-5">
        {/* Friendly Grade 4 Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-cyan-500 text-white flex items-center justify-center shrink-0 shadow-sm">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 leading-tight">
                {lang === 'vi' ? 'Chào mừng đến với MathsWorld!' : 'Welcome to MathsWorld!'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {lang === 'vi'
                  ? 'Học Toán lớp 4 song ngữ · Lưu điểm & trò chơi'
                  : 'Grade 4 Bilingual Math · Save your progress'}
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
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {promptNotice && (
          <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs font-semibold flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
            <span>{promptNotice}</span>
          </div>
        )}

        {/* 3 Clear Role / Action Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => switchTab('login')}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
              tab === 'login'
                ? 'bg-white text-sky-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LogIn className="w-3.5 h-3.5 shrink-0" />
            <span>{lang === 'vi' ? 'Đăng nhập' : 'Login'}</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab('register')}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
              tab === 'register'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5 shrink-0" />
            <span>{lang === 'vi' ? 'Đăng ký' : 'Register'}</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab('admin')}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
              tab === 'admin'
                ? 'bg-white text-amber-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>{lang === 'vi' ? 'Quản trị' : 'Admin'}</span>
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* TAB 1: STUDENT LOGIN (USERNAME + PASSWORD) */}
        {tab === 'login' && (
          <form onSubmit={handleStudentLogin} className="space-y-4">
            <div>
              <label
                htmlFor="mw-login-username"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                {lang === 'vi' ? 'Tên đăng nhập (Username)' : 'Username'}
              </label>
              <input
                id="mw-login-username"
                type="text"
                required
                autoComplete="username"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                placeholder={lang === 'vi' ? 'Ví dụ: MinhThu04' : 'e.g. MinhThu04'}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="mw-login-password"
                  className="block text-xs font-bold text-slate-700"
                >
                  {lang === 'vi' ? 'Mật khẩu' : 'Password'}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    audioManager.play('click');
                    setShowForgotHelp((v) => !v);
                  }}
                  className="text-xs font-semibold text-sky-700 hover:text-sky-800 inline-flex items-center gap-1 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{lang === 'vi' ? 'Quên mật khẩu?' : 'Forgot password?'}</span>
                </button>
              </div>
              <div className="relative">
                <input
                  id="mw-login-password"
                  type={showLoginPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword((v) => !v)}
                  aria-label={
                    showLoginPassword
                      ? lang === 'vi'
                        ? 'Ẩn mật khẩu'
                        : 'Hide password'
                      : lang === 'vi'
                      ? 'Hiện mật khẩu'
                      : 'Show password'
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {showForgotHelp && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs leading-relaxed">
                {lang === 'vi'
                  ? 'Nếu bạn quên mật khẩu, hãy liên hệ giáo viên hoặc quản trị viên để được hỗ trợ đặt lại mật khẩu.'
                  : 'If you forgot your password, please contact your teacher or administrator for password reset support.'}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] py-3 px-5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-display font-bold text-sm transition-colors disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2 shadow-sm"
            >
              <LogIn className="w-4 h-4" />
              <span>
                {loading
                  ? lang === 'vi'
                    ? 'Đang đăng nhập...'
                    : 'Signing in...'
                  : lang === 'vi'
                  ? 'Đăng nhập ngay'
                  : 'Sign In'}
              </span>
            </button>

            <div className="pt-1 text-center text-xs text-slate-600">
              {lang === 'vi' ? 'Chưa có tài khoản học sinh? ' : "Don't have a student account? "}
              <button
                type="button"
                onClick={() => switchTab('register')}
                className="font-bold text-emerald-700 hover:underline cursor-pointer"
              >
                {lang === 'vi' ? 'Đăng ký miễn phí (không cần email)' : 'Register free (no email needed)'}
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: STUDENT REGISTER (NO EMAIL, USERNAME + PASSWORD) */}
        {tab === 'register' && (
          <form onSubmit={handleStudentRegister} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="mw-reg-fullname"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  {lang === 'vi' ? 'Họ và tên học sinh' : 'Student Full Name'}
                </label>
                <input
                  id="mw-reg-fullname"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={regFullName}
                  onChange={(e) => setRegFullName(e.target.value)}
                  placeholder={lang === 'vi' ? 'Nguyễn Minh Thư' : 'Nguyen Minh Thu'}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label
                  htmlFor="mw-reg-class"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  {lang === 'vi' ? 'Lớp' : 'Class'}
                </label>
                <input
                  id="mw-reg-class"
                  type="text"
                  required
                  minLength={1}
                  maxLength={24}
                  value={regClassName}
                  onChange={(e) => setRegClassName(e.target.value)}
                  placeholder="4A"
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="mw-reg-username"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                {lang === 'vi' ? 'Tên đăng nhập (không cần email)' : 'Username (no email needed)'}
              </label>
              <input
                id="mw-reg-username"
                type="text"
                required
                minLength={5}
                maxLength={20}
                autoComplete="username"
                value={regUsername}
                onChange={(e) => setRegUsername(e.target.value)}
                placeholder={lang === 'vi' ? 'Ví dụ: MinhThu04' : 'e.g. MinhThu04'}
                className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 ${
                  regUsernameTrimmed.length > 0 && !isRegUsernameValid
                    ? 'border-rose-400 focus:ring-rose-400'
                    : 'border-slate-300 focus:ring-emerald-500'
                }`}
              />
              <p
                className={`text-[11px] mt-1 ${
                  regUsernameTrimmed.length === 0
                    ? 'text-slate-500'
                    : isRegUsernameValid
                    ? 'text-emerald-700 font-semibold'
                    : 'text-rose-600 font-semibold'
                }`}
              >
                {lang === 'vi'
                  ? '5–20 ký tự, chỉ gồm chữ không dấu (a–z, A–Z), số (0–9) hoặc dấu gạch dưới (_), không khoảng trắng.'
                  : '5–20 characters, letters (a–z), digits (0–9) or underscore (_) only, no spaces.'}
              </p>
            </div>

            <div>
              <label
                htmlFor="mw-reg-password"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                {lang === 'vi' ? 'Mật khẩu (tối thiểu 8 ký tự)' : 'Password (min 8 chars)'}
              </label>
              <div className="relative">
                <input
                  id="mw-reg-password"
                  type={showRegPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[42px] pl-3 pr-11 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowRegPassword((v) => !v)}
                  aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="mw-reg-confirm-password"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                {lang === 'vi' ? 'Xác nhận mật khẩu' : 'Confirm Password'}
              </label>
              <div className="relative">
                <input
                  id="mw-reg-confirm-password"
                  type={showRegConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[42px] pl-3 pr-11 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowRegConfirmPassword((v) => !v)}
                  aria-label={showRegConfirmPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  {showRegConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {regConfirmPassword.length > 0 && (
                <p
                  className={`text-[11px] mt-1 font-semibold flex items-center gap-1 ${
                    isPasswordMatch ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {isPasswordMatch ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{lang === 'vi' ? 'Mật khẩu khớp!' : 'Passwords match!'}</span>
                    </>
                  ) : (
                    <span>
                      {lang === 'vi'
                        ? 'Mật khẩu xác nhận chưa khớp (hoặc chưa đủ 8 ký tự).'
                        : 'Passwords do not match yet (or under 8 characters).'}
                    </span>
                  )}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm transition-colors disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2 shadow-sm"
            >
              <UserPlus className="w-4 h-4" />
              <span>
                {loading
                  ? lang === 'vi'
                    ? 'Đang tạo tài khoản...'
                    : 'Creating account...'
                  : lang === 'vi'
                  ? 'Tạo tài khoản & Bắt đầu học'
                  : 'Create Account & Start Learning'}
              </span>
            </button>
          </form>
        )}

        {/* TAB 3: ADMIN GOOGLE SIGN-IN */}
        {tab === 'admin' && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  {lang === 'vi'
                    ? 'Đăng nhập dành cho Admin'
                    : 'Administrator Sign-In'}
                </span>
              </div>
              <p className="text-amber-800 leading-relaxed">
                {lang === 'vi'
                  ? `Quản trị viên vui lòng dùng tài khoản Google ${DESIGNATED_ADMIN_EMAIL} để vào trang Quản trị. Học sinh hãy chuyển sang tab Đăng nhập hoặc Đăng ký.`
                  : `Administrators must sign in with the designated Google account ${DESIGNATED_ADMIN_EMAIL}.`}
              </p>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={handleAdminGoogleSignIn}
              className="w-full min-h-[48px] py-3 px-5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-display font-bold text-sm transition-colors disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2.5 shadow-sm"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {loading
                  ? lang === 'vi'
                    ? 'Đang xác thực Google...'
                    : 'Authenticating...'
                  : lang === 'vi'
                  ? 'Đăng nhập Google dành cho Admin'
                  : 'Admin Google Sign-In'}
              </span>
            </button>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              {lang === 'vi'
                ? 'Mẹo: Nếu đăng nhập trên máy khác bị trình duyệt chặn cửa sổ bật lên, hệ thống sẽ tự chuyển hướng (ở tab độc lập) hoặc bạn hãy bật Cho phép Pop-up cho trang web.'
                : 'Tip: If your browser blocks pop-ups on another device, allow pop-ups for this site or open the app in a standalone tab.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
