import { useState } from 'react';
import { Volume2, Music, Sparkles, X, Play } from 'lucide-react';
import { api } from '../services/api.ts';
import { audioManager } from '../services/audioManager.ts';
import type { Language, UserProfile } from '../types.ts';

interface SoundSettingsModalProps {
  user: UserProfile;
  lang: Language;
  onClose: () => void;
  onUserUpdated: (updated: UserProfile) => void;
}

export function SoundSettingsModal({
  user,
  lang,
  onClose,
  onUserUpdated,
}: SoundSettingsModalProps) {
  const [soundEffects, setSoundEffects] = useState(user.soundEffects);
  const [bgMusic, setBgMusic] = useState(user.bgMusic);
  const [volume, setVolume] = useState(user.volume);
  const [saving, setSaving] = useState(false);

  const persist = async (next: {
    soundEffects: boolean;
    bgMusic: boolean;
    volume: number;
  }) => {
    audioManager.applyUserSettings(next);
    setSaving(true);
    try {
      const { user: updated } = await api.updateAudioPreferences(next);
      onUserUpdated(updated);
    } catch {
      // Non-blocking fallback
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSfx = () => {
    const next = { soundEffects: !soundEffects, bgMusic, volume };
    setSoundEffects(next.soundEffects);
    persist(next);
    if (next.soundEffects) {
      audioManager.play('click', { forceTest: true });
    }
  };

  const handleToggleMusic = () => {
    const next = { soundEffects, bgMusic: !bgMusic, volume };
    setBgMusic(next.bgMusic);
    persist(next);
    audioManager.play('click');
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    audioManager.applyUserSettings({ soundEffects, bgMusic, volume: val });
  };

  const handleVolumeCommit = () => {
    persist({ soundEffects, bgMusic, volume });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
              <Volume2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                {lang === 'vi' ? 'Cài đặt âm thanh' : 'Sound Settings'}
              </h2>
              <p className="text-xs text-slate-500">
                {lang === 'vi'
                  ? `Lưu riêng cho tài khoản ${user.username}`
                  : `Saved for account ${user.username}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              audioManager.play('click');
              onClose();
            }}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          {/* Toggle Sound Effects */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-amber-500 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {lang === 'vi' ? 'Âm thanh tương tác' : 'Sound Effects'}
                </p>
                <p className="text-xs text-slate-500">
                  {lang === 'vi' ? 'Đúng, sai, kéo thả, chúc mừng' : 'Correct, wrong, drag & celebration'}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={soundEffects}
              onClick={handleToggleSfx}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                soundEffects
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-300 text-slate-700'
              }`}
            >
              {soundEffects ? (lang === 'vi' ? 'BẬT' : 'ON') : lang === 'vi' ? 'TẮT' : 'OFF'}
            </button>
          </div>

          {/* Toggle Background Music */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-3">
              <Music className="w-5 h-5 text-sky-600 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {lang === 'vi' ? 'Nhạc nền học tập' : 'Background Music'}
                </p>
                <p className="text-xs text-slate-500">
                  {lang === 'vi' ? 'Giai điệu nhẹ nhàng khi ôn bài' : 'Gentle loop while studying'}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={bgMusic}
              onClick={handleToggleMusic}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                bgMusic ? 'bg-sky-600 text-white' : 'bg-slate-300 text-slate-700'
              }`}
            >
              {bgMusic ? (lang === 'vi' ? 'BẬT' : 'ON') : lang === 'vi' ? 'TẮT' : 'OFF'}
            </button>
          </div>

          {/* Volume Slider */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
              <span>{lang === 'vi' ? 'Âm lượng (Volume)' : 'Volume'}</span>
              <span className="font-math text-sky-700">{volume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              onMouseUp={handleVolumeCommit}
              onTouchEnd={handleVolumeCommit}
              onKeyUp={handleVolumeCommit}
              className="w-full accent-sky-600 cursor-pointer"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => audioManager.play('correct', { forceTest: true })}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{lang === 'vi' ? 'Thử âm Đúng' : 'Test Correct'}</span>
          </button>
          <button
            type="button"
            onClick={() => audioManager.play('incorrect', { forceTest: true })}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{lang === 'vi' ? 'Thử âm Sai' : 'Test Wrong'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {saving
              ? lang === 'vi'
                ? 'Đang lưu...'
                : 'Saving...'
              : lang === 'vi'
              ? 'Đóng'
              : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
}
