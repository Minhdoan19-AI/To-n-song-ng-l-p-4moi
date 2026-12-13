import { useState } from 'react';
import { Volume2, VolumeX, LogOut, LogIn, Menu, X } from 'lucide-react';
import { audioManager } from '../services/audioManager.ts';
import type { Language, UserProfile } from '../types.ts';

export type AppRoute =
  | 'home'
  | 'about'
  | 'topics'
  | 'games'
  | 'game-play'
  | 'lessons'
  | 'quiz'
  | 'result'
  | 'account'
  | 'admin';

interface NavbarProps {
  user: UserProfile | null;
  lang: Language;
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onToggleLang: () => void;
  onOpenAuthModal: () => void;
  onOpenAudioSettings: () => void;
  onLogout: () => void;
}

export function Navbar({
  user,
  lang,
  currentRoute,
  onNavigate,
  onToggleLang,
  onOpenAuthModal,
  onOpenAudioSettings,
  onLogout,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ id: AppRoute; labelVi: string; labelEn: string }> = [
    { id: 'home', labelVi: 'Trang chủ', labelEn: 'Home' },
    { id: 'topics', labelVi: 'Chủ đề', labelEn: 'Topics' },
    { id: 'games', labelVi: 'Trò chơi', labelEn: 'Games' },
    { id: 'about', labelVi: 'Giới thiệu', labelEn: 'About' },
    { id: 'account', labelVi: 'Tài khoản của tôi', labelEn: 'My Account' },
  ];

  if (user?.role === 'admin') {
    navItems.push({ id: 'admin', labelVi: 'Quản trị', labelEn: 'Admin' });
  }

  const handleNav = (id: AppRoute) => {
    audioManager.play('click');
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand Title */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-sky-700 whitespace-nowrap shrink-0 cursor-pointer"
        >
          MATHS WORLD
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-slate-600">
          {navItems.map((item) => {
            const active =
              currentRoute === item.id ||
              (item.id === 'topics' && (currentRoute === 'lessons' || currentRoute === 'quiz')) ||
              (item.id === 'games' && currentRoute === 'game-play');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer ${
                  active
                    ? 'text-sky-700 border-sky-600'
                    : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {lang === 'vi' ? item.labelVi : item.labelEn}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Compact Auth / User Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              audioManager.play('click');
              onToggleLang();
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={lang === 'vi' ? 'Chuyển ngôn ngữ Việt - Anh' : 'Switch language'}
          >
            {lang === 'vi' ? 'VI / EN' : 'EN / VI'}
          </button>

          {user ? (
            <>
              <button
                type="button"
                onClick={() => {
                  audioManager.play('click');
                  onOpenAudioSettings();
                }}
                aria-label={lang === 'vi' ? 'Cài đặt âm thanh' : 'Audio Settings'}
                title={lang === 'vi' ? 'Cài đặt âm thanh' : 'Audio Settings'}
                className={`p-2 rounded-lg border transition-colors shrink-0 cursor-pointer ${
                  user.soundEffects || user.bgMusic
                    ? 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100'
                    : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
                }`}
              >
                {user.soundEffects || user.bgMusic ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNav('account')}
                className="hidden sm:flex items-center text-sm font-semibold text-slate-800 hover:text-sky-700 transition-colors max-w-[140px] truncate cursor-pointer"
              >
                <span className="truncate">{user.fullName}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioManager.play('click');
                  onLogout();
                }}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{lang === 'vi' ? 'Đăng xuất' : 'Logout'}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                audioManager.play('click');
                onOpenAuthModal();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{lang === 'vi' ? 'Đăng nhập / Đăng ký' : 'Login / Register'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Menu"
            className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
          {user && (
            <div className="pb-2 border-b border-slate-100 text-sm font-semibold text-slate-700">
              {user.fullName} · {user.className}
            </div>
          )}
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold cursor-pointer ${
                currentRoute === item.id
                  ? 'bg-sky-50 text-sky-700'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {lang === 'vi' ? item.labelVi : item.labelEn}
            </button>
          ))}
          {user ? (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onLogout();
              }}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{lang === 'vi' ? 'Đăng xuất (Logout)' : 'Logout'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAuthModal();
              }}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{lang === 'vi' ? 'Đăng nhập / Đăng ký' : 'Login / Register'}</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
}
