import { useState, type ChangeEvent } from 'react';
import {
  BookOpen,
  ArrowRight,
  Layers,
  CheckCircle2,
  Volume2,
  Palette,
  Upload,
  Trash2,
  RotateCcw,
  LogIn,
  X,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { audioManager } from '../services/audioManager.ts';
import type { Language, SiteSettings, UserProfile } from '../types.ts';
import { CartoonImage } from './CartoonIllustrations.tsx';

export type BgThemeKey = 'clean' | 'sky' | 'mint' | 'warm';

export const BG_THEMES: Array<{
  key: BgThemeKey;
  labelVi: string;
  labelEn: string;
  pageClass: string;
  swatchClass: string;
}> = [
  {
    key: 'clean',
    labelVi: 'Sáng tinh tế',
    labelEn: 'Soft White',
    pageClass: 'bg-slate-50',
    swatchClass: 'bg-slate-100 border-slate-300',
  },
  {
    key: 'sky',
    labelVi: 'Xanh trời dịu',
    labelEn: 'Sky Mist',
    pageClass: 'bg-sky-50',
    swatchClass: 'bg-sky-200 border-sky-400',
  },
  {
    key: 'mint',
    labelVi: 'Xanh lá mát',
    labelEn: 'Mint Fresh',
    pageClass: 'bg-emerald-50',
    swatchClass: 'bg-emerald-200 border-emerald-400',
  },
  {
    key: 'warm',
    labelVi: 'Kem nắng ấm',
    labelEn: 'Warm Cream',
    pageClass: 'bg-amber-50',
    swatchClass: 'bg-amber-200 border-amber-400',
  },
];

interface HomePageProps {
  user: UserProfile | null;
  lang: Language;
  siteSettings: SiteSettings;
  bgTheme: BgThemeKey;
  showAboutSection?: boolean;
  onChangeBgTheme: (theme: BgThemeKey) => void;
  onSiteSettingsUpdated: (next: SiteSettings) => void;
  onJoinClick: () => void;
  onOpenAuth: (tab?: 'login' | 'register' | 'admin') => void;
}

export function HomePage({
  user,
  lang,
  siteSettings,
  bgTheme,
  showAboutSection = false,
  onChangeBgTheme,
  onSiteSettingsUpdated,
  onJoinClick,
  onOpenAuth,
}: HomePageProps) {
  const [bgPopoverOpen, setBgPopoverOpen] = useState(false);
  const [bannerBusy, setBannerBusy] = useState(false);
  const [bannerError, setBannerError] = useState('');

  const handleBannerUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBannerError('');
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
      } catch (err: any) {
        audioManager.play('incorrect');
        setBannerError(err.message || 'Không thể tải ảnh lên');
      } finally {
        setBannerBusy(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRestoreDefault = async () => {
    setBannerBusy(true);
    setBannerError('');
    try {
      const updated = await api.updateSiteSettings({
        heroImageUrl: '/src/assets/images/hero_math_world_1796710837870.jpg',
      });
      audioManager.play('correct');
      onSiteSettingsUpdated(updated);
    } catch (err: any) {
      setBannerError(err.message || 'Lỗi khôi phục ảnh');
    } finally {
      setBannerBusy(false);
    }
  };

  const handleDeleteBanner = async () => {
    setBannerBusy(true);
    setBannerError('');
    try {
      const res = await api.deleteBannerImage();
      audioManager.play('click');
      onSiteSettingsUpdated({
        ...siteSettings,
        heroImageUrl: res.heroImageUrl,
        updatedAt: res.updatedAt,
      });
    } catch (err: any) {
      setBannerError(err.message || 'Lỗi xóa ảnh');
    } finally {
      setBannerBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-10">
      {/* HERO BANNER WITH COMPACT INTEGRATED CONTROLS */}
      <section className="relative rounded-3xl overflow-hidden border border-slate-200 bg-sky-900 shadow-sm">
        <div className="relative w-full aspect-[16/9] max-h-[460px]">
          {siteSettings.heroImageUrl ? (
            <CartoonImage
              src={siteSettings.heroImageUrl}
              alt={siteSettings.heroTitle}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-sky-600 via-sky-500 to-emerald-500" />
          )}

          {/* Scrim for legible typography */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/40 to-slate-950/20" />

          {/* Compact Integrated Top-Right Action Bar on Home Banner */}
          <div className="absolute top-3.5 right-3.5 z-20 flex flex-wrap items-center justify-end gap-2">
            {!user && (
              <button
                type="button"
                onClick={() => {
                  audioManager.play('click');
                  onOpenAuth('login');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600/95 hover:bg-sky-700 text-white text-xs font-bold shadow-md backdrop-blur-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{lang === 'vi' ? 'Đăng nhập / Đăng ký' : 'Login / Register'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                audioManager.play('click');
                setBgPopoverOpen((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/95 hover:bg-white text-slate-900 text-xs font-bold shadow-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Palette className="w-3.5 h-3.5 text-sky-600" />
              <span>{lang === 'vi' ? 'Đổi background' : 'Background'}</span>
            </button>
          </div>

          {/* Compact Inline Background Switcher Popover */}
          {bgPopoverOpen && (
            <div className="absolute top-14 right-3.5 z-30 w-72 sm:w-80 bg-white rounded-2xl border border-slate-200 shadow-xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-bold text-slate-900">
                  {lang === 'vi' ? 'Tùy chỉnh Background' : 'Customize Background'}
                </span>
                <button
                  type="button"
                  onClick={() => setBgPopoverOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Page Background Theme Swatches (available to everyone) */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-600">
                  {lang === 'vi' ? 'Màu nền trang chủ' : 'Page Background Color'}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {BG_THEMES.map((t) => {
                    const active = bgTheme === t.key;
                    return (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => {
                          audioManager.play('click');
                          onChangeBgTheme(t.key);
                        }}
                        className={`px-2.5 py-2 rounded-xl border text-left text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                          active
                            ? 'border-sky-600 bg-sky-50 text-sky-800'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <span className={`w-4 h-4 rounded-md border shrink-0 ${t.swatchClass}`} />
                        <span className="truncate">{lang === 'vi' ? t.labelVi : t.labelEn}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hero Cover Image Management (strictly Admin-protected) */}
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <p className="text-xs font-semibold text-slate-600">
                  {lang === 'vi' ? 'Ảnh bìa trang chủ (Banner)' : 'Hero Cover Image'}
                </p>

                {user?.role === 'admin' ? (
                  <div className="space-y-2">
                    <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {bannerBusy
                          ? lang === 'vi'
                            ? 'Đang tải...'
                            : 'Uploading...'
                          : lang === 'vi'
                          ? 'Tải ảnh bìa mới'
                          : 'Upload New Image'}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={handleBannerUpload}
                        disabled={bannerBusy}
                        className="hidden"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={bannerBusy}
                        onClick={handleRestoreDefault}
                        className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>{lang === 'vi' ? 'Ảnh mặc định' : 'Default'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={bannerBusy || !siteSettings.heroImageUrl}
                        onClick={handleDeleteBanner}
                        className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{lang === 'vi' ? 'Xóa ảnh bìa' : 'Remove'}</span>
                      </button>
                    </div>
                    {bannerError && (
                      <p className="text-xs text-rose-600 font-medium">{bannerError}</p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs text-slate-500">
                      {lang === 'vi'
                        ? 'Chỉ tài khoản Quản trị viên mới có quyền đổi ảnh bìa chung.'
                        : 'Only Administrator accounts can change the shared cover image.'}
                    </p>
                    {!user && (
                      <button
                        type="button"
                        onClick={() => {
                          setBgPopoverOpen(false);
                          onOpenAuth('admin');
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-bold cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>{lang === 'vi' ? 'Đăng nhập Quản trị' : 'Admin Sign In'}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 text-white">
            <p className="text-xs sm:text-sm font-bold text-amber-300 tracking-wide mb-2 drop-shadow-xs">
              {siteSettings.heroSubtitle}
            </p>
            <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.18] max-w-4xl [text-wrap:balance] drop-shadow-sm">
              {siteSettings.heroTitle}
            </h1>
            {siteSettings.heroDescription && (
              <p className="mt-2.5 text-sm sm:text-base font-medium text-slate-100 max-w-2xl leading-relaxed drop-shadow-xs">
                {siteSettings.heroDescription}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* CENTRAL DOMINANT CTA: THAM GIA – JOIN NOW */}
      <section className="flex flex-col items-center justify-center py-2 text-center">
        <button
          type="button"
          onClick={() => {
            audioManager.play('click');
            onJoinClick();
          }}
          className="group relative inline-flex items-center gap-4 px-10 sm:px-14 py-5 sm:py-6 rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-orange-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-lg shadow-orange-500/25 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 cursor-pointer"
        >
          <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
            <BookOpen className="w-7 h-7 text-white" />
          </div>
          <div className="text-left">
            <div className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide leading-none">
              THAM GIA
            </div>
            <div className="text-xs sm:text-sm font-bold text-amber-100 tracking-widest mt-1">
              JOIN NOW
            </div>
          </div>
          <ArrowRight className="w-6 h-6 ml-2 group-hover:translate-x-1 transition-transform duration-150" />
        </button>

        <p className="mt-3 text-sm text-slate-600">
          {user
            ? lang === 'vi'
              ? 'Nhấn THAM GIA để mở danh mục Chủ đề học tập Toán lớp 4.'
              : 'Click JOIN NOW to explore Grade 4 Math learning topics.'
            : lang === 'vi'
            ? 'Nhấn THAM GIA (hoặc Đăng nhập / Đăng ký) để bắt đầu học và lưu kết quả riêng.'
            : 'Click JOIN NOW (or Login / Register) to start learning and save your scores.'}
        </p>
      </section>

      {/* ABOUT / OVERVIEW SECTION */}
      <section
        id="about-section"
        className={`rounded-3xl border bg-white p-6 sm:p-8 transition-colors ${
          showAboutSection ? 'border-sky-300 ring-2 ring-sky-100' : 'border-slate-200'
        }`}
      >
        <div className="max-w-3xl mb-6">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            {lang === 'vi'
              ? 'Giới thiệu hệ thống học Toán song ngữ Lớp 4'
              : 'About Grade 4 Bilingual Maths World'}
          </h2>
          <p className="mt-2 text-slate-600 text-base leading-relaxed">
            {lang === 'vi'
              ? 'Website được xây dựng bám sát Chương trình Giáo dục phổ thông 2018, giúp học sinh lớp 4 ôn luyện kiến thức Toán học bằng cả tiếng Việt và tiếng Anh với phản hồi âm thanh tương tác sinh động.'
              : 'Built strictly around the 2018 Grade 4 Mathematics Curriculum, combining bilingual English–Vietnamese instruction with interactive questions and cheerful audio feedback.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-5 rounded-2xl bg-sky-50/70 border border-sky-100">
            <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center mb-3">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              {lang === 'vi' ? '5 Bài học trọng tâm' : '5 Focused Lessons'}
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              {lang === 'vi'
                ? 'Chủ đề 1 gồm 5 bài học từ số đến 100 000, phép tính, số chẵn lẻ, biểu thức chứa chữ đến toán ba bước tính.'
                : 'Topic 1 covers numbers to 100,000, operations, even/odd numbers, letter expressions, and 3-step word problems.'}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-100">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center mb-3">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              {lang === 'vi' ? '10 Dạng câu hỏi đa dạng' : '10 Interactive Question Types'}
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              {lang === 'vi'
                ? 'Kết hợp trắc nghiệm, đúng/sai, điền số, kéo thả, nối cột, sắp xếp, tìm lỗi sai, bảng số liệu và tự luận.'
                : 'Multiple choice, true/false, fill-in, drag-and-drop, matching, ordering, error spotting, charts, and written solutions.'}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-100">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center mb-3">
              <Volume2 className="w-5 h-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              {lang === 'vi' ? 'Âm thanh & Lưu điểm riêng' : 'Audio Feedback & Personal Progress'}
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              {lang === 'vi'
                ? 'Mỗi tài khoản học sinh lưu lịch sử làm bài, điểm số và tùy chọn âm thanh độc lập trên hệ thống.'
                : 'Every student account securely saves attempt history, scores, and individual sound settings.'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
