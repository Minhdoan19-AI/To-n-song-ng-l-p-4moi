import { HelpCircle, Sparkles, Volume2 } from 'lucide-react';
import { audioManager } from '../../services/audioManager.ts';
import type { Language } from '../../types.ts';

export type NumiMood = 'greeting' | 'guiding' | 'happy' | 'encouraging' | 'celebrating';

interface NumiAssistantProps {
  lang: Language;
  avatarUrl: string;
  mood: NumiMood;
  messageVi: string;
  messageEn: string;
  hintVi?: string;
  hintEn?: string;
  showHint: boolean;
  onToggleHint: () => void;
}

const MOOD_STYLES: Record<
  NumiMood,
  { ring: string; bg: string; labelVi: string; labelEn: string; animClass: string }
> = {
  greeting: {
    ring: 'border-sky-300',
    bg: 'bg-sky-50/90',
    labelVi: 'Numi · Chào mừng Trưởng ban!',
    labelEn: 'Numi · Welcome Chief Operator!',
    animClass: 'animate-bounce [animation-duration:2.6s]',
  },
  guiding: {
    ring: 'border-indigo-200',
    bg: 'bg-white',
    labelVi: 'Numi · Trợ lý điều hành',
    labelEn: 'Numi · Express AI Guide',
    animClass: '',
  },
  happy: {
    ring: 'border-emerald-300',
    bg: 'bg-emerald-50/90',
    labelVi: 'Numi · Tuyệt vời!',
    labelEn: 'Numi · Great job!',
    animClass: 'animate-bounce [animation-duration:1.4s]',
  },
  encouraging: {
    ring: 'border-amber-300',
    bg: 'bg-amber-50/90',
    labelVi: 'Numi · Cố lên nào!',
    labelEn: 'Numi · Keep trying!',
    animClass: '',
  },
  celebrating: {
    ring: 'border-rose-300',
    bg: 'bg-rose-50/90',
    labelVi: 'Numi · Tăng tốc vinh quang!',
    labelEn: 'Numi · Full Speed Glory!',
    animClass: 'animate-bounce [animation-duration:1.2s]',
  },
};

export function NumiAssistant({
  lang,
  avatarUrl,
  mood,
  messageVi,
  messageEn,
  hintVi,
  hintEn,
  showHint,
  onToggleHint,
}: NumiAssistantProps) {
  const st = MOOD_STYLES[mood];
  const activeMessage = lang === 'vi' ? messageVi : messageEn;
  const activeHint = lang === 'vi' ? hintVi : hintEn;

  return (
    <div
      className={`rounded-2xl border-2 ${st.ring} ${st.bg} p-3.5 sm:p-4 transition-colors duration-200`}
    >
      <div className="flex items-start gap-3.5">
        {/* Consistent Numi Mascot Portrait */}
        <div className={`relative shrink-0 ${st.animClass}`}>
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden border-2 border-white shadow-sm bg-sky-100">
            <img
              src={avatarUrl}
              alt="Numi AI Railway Guide"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          {(mood === 'happy' || mood === 'celebrating') && (
            <span
              aria-hidden="true"
              className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-amber-400 text-white flex items-center justify-center shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
            </span>
          )}
        </div>

        {/* Speech Bubble Content */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-sky-800 tracking-tight">
              {lang === 'vi' ? st.labelVi : st.labelEn}
            </span>

            {activeHint && (
              <button
                type="button"
                onClick={() => {
                  audioManager.play('click');
                  onToggleHint();
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  showHint
                    ? 'bg-amber-500 text-white'
                    : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>
                  {showHint
                    ? lang === 'vi'
                      ? 'Ẩn gợi ý'
                      : 'Hide Hint'
                    : lang === 'vi'
                    ? 'Hỏi gợi ý Numi'
                    : 'Ask Numi Hint'}
                </span>
              </button>
            )}
          </div>

          <p className="mt-1 text-sm sm:text-base font-medium text-slate-800 leading-relaxed">
            {activeMessage}
          </p>

          {showHint && activeHint && (
            <div className="mt-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-950 font-medium flex items-start gap-2">
              <Volume2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{activeHint}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
