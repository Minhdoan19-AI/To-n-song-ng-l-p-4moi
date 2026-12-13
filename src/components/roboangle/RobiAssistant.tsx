import { HelpCircle, Sparkles } from 'lucide-react';
import { audioManager } from '../../services/audioManager.ts';
import type { Language } from '../../types.ts';
import { CartoonImage } from '../CartoonIllustrations.tsx';

export type RobiMood = 'idle' | 'happy' | 'thinking' | 'sad' | 'celebrating';

interface RobiAssistantProps {
  lang: Language;
  mood: RobiMood;
  messageVi: string;
  messageEn: string;
  hintVi?: string;
  hintEn?: string;
  showHint: boolean;
  onToggleHint?: () => void;
  avatarUrl: string;
}

export function RobiAssistant({
  lang,
  mood,
  messageVi,
  messageEn,
  hintVi,
  hintEn,
  showHint,
  onToggleHint,
  avatarUrl,
}: RobiAssistantProps) {
  const moodConfig: Record<
    RobiMood,
    { labelVi: string; labelEn: string; ringClass: string; badgeClass: string; animClass: string }
  > = {
    idle: {
      labelVi: 'ROBI sẵn sàng',
      labelEn: 'ROBI Ready',
      ringClass: 'border-cyan-300',
      badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
      animClass: '',
    },
    happy: {
      labelVi: 'Tuyệt vời!',
      labelEn: 'Awesome!',
      ringClass: 'border-emerald-400',
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      animClass: 'motion-safe:animate-bounce',
    },
    thinking: {
      labelVi: 'Đang phân tích...',
      labelEn: 'Analyzing...',
      ringClass: 'border-sky-400',
      badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
      animClass: '',
    },
    sad: {
      labelVi: 'Thử lại nhé!',
      labelEn: 'Try again!',
      ringClass: 'border-amber-400',
      badgeClass: 'bg-amber-50 text-amber-900 border-amber-200',
      animClass: '',
    },
    celebrating: {
      labelVi: 'Thành công rực rỡ!',
      labelEn: 'Mission Clear!',
      ringClass: 'border-amber-400',
      badgeClass: 'bg-amber-100 text-amber-950 border-amber-300',
      animClass: 'motion-safe:animate-bounce',
    },
  };

  const cfg = moodConfig[mood];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col sm:flex-row items-start gap-4">
      <div className="flex items-center gap-3 shrink-0">
        <div
          className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 ${cfg.ringClass} bg-sky-50 shrink-0 ${cfg.animClass}`}
        >
          <CartoonImage
            src={avatarUrl}
            alt="ROBI Robot Guide"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="sm:hidden">
          <div className="text-xs font-extrabold text-slate-900">ROBI</div>
          <span
            className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-lg border text-[11px] font-bold ${cfg.badgeClass}`}
          >
            <Sparkles className="w-3 h-3" />
            <span>{lang === 'vi' ? cfg.labelVi : cfg.labelEn}</span>
          </span>
        </div>
      </div>

      <div className="flex-1 min-w-0 space-y-2">
        <div className="hidden sm:flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-display font-extrabold text-sm text-slate-900">ROBI</span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-bold ${cfg.badgeClass}`}
            >
              <Sparkles className="w-3 h-3" />
              <span>{lang === 'vi' ? cfg.labelVi : cfg.labelEn}</span>
            </span>
          </div>
          {onToggleHint && (hintVi || hintEn) && (
            <button
              type="button"
              onClick={() => {
                audioManager.play('click');
                onToggleHint();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-bold transition-colors cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{showHint ? (lang === 'vi' ? 'Ẩn gợi ý' : 'Hide Hint') : (lang === 'vi' ? 'Gợi ý của ROBI' : 'ROBI Hint')}</span>
            </button>
          )}
        </div>

        <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed font-medium">
          {lang === 'vi' ? messageVi : messageEn}
        </p>

        {onToggleHint && (hintVi || hintEn) && (
          <div className="sm:hidden">
            <button
              type="button"
              onClick={() => {
                audioManager.play('click');
                onToggleHint();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-bold transition-colors cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{showHint ? (lang === 'vi' ? 'Ẩn gợi ý' : 'Hide Hint') : (lang === 'vi' ? 'Gợi ý của ROBI' : 'ROBI Hint')}</span>
            </button>
          </div>
        )}

        {showHint && (hintVi || hintEn) && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs sm:text-sm text-amber-950 font-medium">
            {lang === 'vi' ? hintVi : hintEn}
          </div>
        )}
      </div>
    </div>
  );
}
