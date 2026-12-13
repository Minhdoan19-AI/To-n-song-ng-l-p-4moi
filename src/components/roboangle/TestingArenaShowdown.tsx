import { useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, History, Lock, Palette, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { audioManager } from '../../services/audioManager.ts';
import type {
  Language,
  RoboAngleCustomization,
  RoboAngleCustomizationOption,
  RoboAngleProgressRecord,
  RoboAngleRunRecord,
  RoboAngleTaskClient,
} from '../../types.ts';
import { InteractiveProtractorLab } from './InteractiveProtractorLab.tsx';
import { PoseableRobotCanvas, type RobotPoseState } from './PoseableRobotCanvas.tsx';

interface TestingArenaShowdownProps {
  lang: Language;
  studentName: string;
  studentClass: string;
  tasks: RoboAngleTaskClient[];
  progress: RoboAngleProgressRecord;
  customizationCatalog: RoboAngleCustomizationOption[];
  runs: RoboAngleRunRecord[];
  activeTaskIndex: number;
  onSelectTaskIndex: (idx: number) => void;
  submitting: boolean;
  justCompletedNow: boolean;
  onVerifyTask: (taskId: string, answer: any) => void;
  onSaveCustomization: (next: RoboAngleCustomization) => void;
  onPlayAgain: () => void;
}

const DEFAULT_STAGE_POSE: RobotPoseState = {
  leftShoulderDeg: 55,
  leftElbowDeg: 135,
  rightShoulderDeg: 65,
  rightElbowDeg: 130,
  leftHipDeg: 25,
  rightHipDeg: 25,
};

export function TestingArenaShowdown({
  lang,
  studentName,
  studentClass,
  tasks,
  progress,
  customizationCatalog,
  runs,
  activeTaskIndex,
  onSelectTaskIndex,
  submitting,
  justCompletedNow,
  onVerifyTask,
  onSaveCustomization,
  onPlayAgain,
}: TestingArenaShowdownProps) {
  const activeTask = tasks[activeTaskIndex] || tasks[0];
  const [classifyChoice, setClassifyChoice] = useState<string>('');
  const [arenaPose, setArenaPose] = useState<RobotPoseState>(
    activeTask?.config?.initialPose || DEFAULT_STAGE_POSE
  );
  const [draftCustom, setDraftCustom] = useState<RoboAngleCustomization>(progress.customization);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setDraftCustom(progress.customization);
  }, [progress.customization]);

  useEffect(() => {
    if (activeTask?.type === 'robot_pose' && activeTask.config?.initialPose) {
      setArenaPose(activeTask.config.initialPose);
    }
    setClassifyChoice('');
  }, [activeTask?.id]);

  // Fireworks burst ONLY when justCompletedNow === true (fresh completion, never on reload)
  useEffect(() => {
    if (!justCompletedNow) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      color: string;
      alpha: number;
      radius: number;
    }

    const colors = ['#38bdf8', '#fb923c', '#facc15', '#34d399', '#c084fc'];
    const particles: Particle[] = [];

    const spawnBurst = (cx: number, cy: number) => {
      for (let i = 0; i < 28; i++) {
        const angle = (Math.PI * 2 * i) / 28;
        const speed = 1.8 + Math.random() * 3.8;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: colors[i % colors.length],
          alpha: 1,
          radius: 2.2 + Math.random() * 2,
        });
      }
    };

    spawnBurst(canvas.width * 0.28, canvas.height * 0.35);
    spawnBurst(canvas.width * 0.72, canvas.height * 0.32);

    let frame = 0;
    let rafId = 0;
    const tick = () => {
      frame += 1;
      if (frame === 35) spawnBurst(canvas.width * 0.5, canvas.height * 0.25);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.05;
        p.alpha -= 0.015;
        if (p.alpha > 0) {
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      if (frame < 130) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [justCompletedNow]);

  if (progress.completedFinal) {
    const categories: Array<{
      key: keyof RoboAngleCustomization;
      labelVi: string;
      labelEn: string;
    }> = [
      { key: 'bodyColor', labelVi: 'Màu thân Robot', labelEn: 'Body Color' },
      { key: 'eyeStyle', labelVi: 'Kiểu mắt LED', labelEn: 'LED Eyes' },
      { key: 'antennaStyle', labelVi: 'Ăng-ten', labelEn: 'Antenna' },
      { key: 'hatStyle', labelVi: 'Mũ kỹ sư', labelEn: 'Headgear' },
      { key: 'badgeStyle', labelVi: 'Huy hiệu ngực', labelEn: 'Chest Core' },
    ];

    const handleSelectOption = (cat: keyof RoboAngleCustomization, optId: string) => {
      audioManager.play('assembly');
      const next = { ...draftCustom, [cat]: optId };
      setDraftCustom(next);
      onSaveCustomization(next);
    };

    return (
      <div className="space-y-6">
        {/* Victory Stage Banner */}
        <div className="relative rounded-3xl border border-amber-300/60 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 sm:p-8 text-white overflow-hidden shadow-lg">
          {justCompletedNow && (
            <canvas
              ref={canvasRef}
              className="pointer-events-none absolute inset-0 w-full h-full z-10"
            />
          )}

          <div className="relative z-20 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5">
              <PoseableRobotCanvas
                lang={lang}
                customization={draftCustom}
                unlockedParts={progress.unlockedParts}
                pose={{
                  leftShoulderDeg: 115,
                  leftElbowDeg: 145,
                  rightShoulderDeg: 115,
                  rightElbowDeg: 145,
                  leftHipDeg: 22,
                  rightHipDeg: 22,
                }}
                isDancing={justCompletedNow}
                darkStage
              />
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-400/20 border border-amber-300/50 text-amber-200 text-xs font-extrabold">
                <Trophy className="w-4 h-4 text-amber-300" />
                <span>{progress.titleEarned || 'Junior Robot Engineer – Kỹ sư Robot Nhí'}</span>
              </div>

              <h3 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
                {lang === 'vi'
                  ? `Chúc mừng kỹ sư ${studentName} (${studentClass})!`
                  : `Congratulations Engineer ${studentName} (${studentClass})!`}
              </h3>

              <p className="text-sm sm:text-base text-cyan-100 leading-relaxed">
                {lang === 'vi'
                  ? 'Robot của em đã vượt qua toàn bộ bài kiểm định góc và đạt chuẩn hoạt động tối ưu! Hãy tùy biến ngoại hình Robot hoặc chơi lại để lập kỷ lục mới nhé.'
                  : 'Your Robot passed every angle inspection and reached peak performance! Customize your Robot’s appearance below or play again to beat your record.'}
              </p>

              <div className="grid grid-cols-3 gap-3 pt-1">
                <div className="rounded-2xl bg-white/10 border border-white/15 p-3 text-center">
                  <div className="text-[11px] font-bold text-cyan-200">
                    {lang === 'vi' ? 'Điểm lượt này' : 'Run Score'}
                  </div>
                  <div className="font-math tabular-nums text-xl font-extrabold text-amber-300 mt-0.5">
                    {progress.score}
                  </div>
                </div>
                <div className="rounded-2xl bg-white/10 border border-white/15 p-3 text-center">
                  <div className="text-[11px] font-bold text-cyan-200">
                    {lang === 'vi' ? 'Điểm cao nhất' : 'Best Score'}
                  </div>
                  <div className="font-math tabular-nums text-xl font-extrabold text-emerald-300 mt-0.5">
                    {progress.bestScore}
                  </div>
                </div>
                <div className="rounded-2xl bg-white/10 border border-white/15 p-3 text-center">
                  <div className="text-[11px] font-bold text-cyan-200">
                    {lang === 'vi' ? 'Số lần chế tạo' : 'Builds'}
                  </div>
                  <div className="font-math tabular-nums text-xl font-extrabold text-white mt-0.5">
                    #{progress.attemptsCount}
                  </div>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    audioManager.play('click');
                    onPlayAgain();
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-sm shadow-sm transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{lang === 'vi' ? 'Chơi lại từ đầu (Giữ đồ đã mở)' : 'Play Again (Keep Unlocks)'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Robot Customization Studio */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Palette className="w-5 h-5 text-sky-600" />
                <span>
                  {lang === 'vi'
                    ? 'Xưởng Tùy Biến Robot (Phần thưởng đã mở khóa)'
                    : 'Robot Customization Studio'}
                </span>
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                {lang === 'vi'
                  ? 'Các trang bị đã mở khóa được lưu vĩnh viễn ngay cả khi em chơi lại!'
                  : 'Unlocked visual upgrades stay saved permanently even when you replay!'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {lang === 'vi' ? 'Tự động lưu' : 'Auto-saved'}
              </span>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat) => {
              const opts = customizationCatalog.filter((o) => o.category === cat.key);
              return (
                <div key={cat.key} className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                  <div className="text-xs font-extrabold text-slate-800">
                    {lang === 'vi' ? cat.labelVi : cat.labelEn}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {opts.map((opt) => {
                      const unlocked =
                        opt.defaultUnlocked || progress.unlockedAccessories.includes(opt.id);
                      const selected = draftCustom[cat.key] === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={!unlocked}
                          title={lang === 'vi' ? opt.unlockHintVi : opt.unlockHintEn}
                          onClick={() => unlocked && handleSelectOption(cat.key, opt.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
                            !unlocked
                              ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                              : selected
                              ? 'bg-sky-600 text-white border-sky-700 cursor-pointer'
                              : 'bg-white text-slate-800 border-slate-300 hover:bg-sky-50 cursor-pointer'
                          }`}
                        >
                          {opt.swatch && (
                            <span
                              className="w-3 h-3 rounded-full border border-white/60 shrink-0"
                              style={{ backgroundColor: opt.swatch }}
                            />
                          )}
                          {!unlocked && <Lock className="w-3 h-3" />}
                          <span>{lang === 'vi' ? opt.labelVi : opt.labelEn}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Play Run History */}
        {runs.length > 0 && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3 shadow-xs">
            <h4 className="font-display text-base font-extrabold text-slate-900 flex items-center gap-2">
              <History className="w-4 h-4 text-violet-600" />
              <span>
                {lang === 'vi'
                  ? 'Lịch sử hoàn thành Xưởng ROBOANGLE'
                  : 'ROBOANGLE Completed Run History'}
              </span>
            </h4>
            <div className="divide-y divide-slate-100">
              {runs.map((r) => (
                <div
                  key={r.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm"
                >
                  <div className="flex items-center gap-2 font-bold text-slate-800">
                    <Award className="w-4 h-4 text-amber-500" />
                    <span>
                      {lang === 'vi' ? `Lần #${r.attemptNumber}` : `Run #${r.attemptNumber}`}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-600 font-medium">
                      {new Date(r.completedAt).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US')}
                    </span>
                  </div>
                  <div className="font-math tabular-nums font-extrabold text-emerald-700">
                    {r.score} {lang === 'vi' ? 'điểm' : 'pts'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Round Selector */}
      <div className="flex flex-wrap gap-2">
        {tasks.map((t, idx) => {
          const solved = progress.completedTaskIds.includes(t.id);
          const active = idx === activeTaskIndex;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                audioManager.play('click');
                onSelectTaskIndex(idx);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                active
                  ? 'bg-violet-600 text-white border-violet-700 shadow-xs'
                  : solved
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {solved && <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>{lang === 'vi' ? t.badgeVi : t.badgeEn}</span>
            </button>
          );
        })}
      </div>

      {/* Active Arena Challenge Card */}
      {activeTask && (
        <div className="rounded-3xl border border-violet-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
          <div>
            <div className="text-xs font-extrabold text-violet-700">
              {lang === 'vi' ? activeTask.badgeVi : activeTask.badgeEn}
            </div>
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5">
              {lang === 'vi' ? activeTask.titleVi : activeTask.titleEn}
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              {lang === 'vi' ? activeTask.promptVi : activeTask.promptEn}
            </p>
          </div>

          {activeTask.type === 'protractor_measure' && (
            <InteractiveProtractorLab
              lang={lang}
              taskId={activeTask.id}
              config={activeTask.config}
              alreadySolved={progress.completedTaskIds.includes(activeTask.id)}
              submitting={submitting}
              darkStage
              onSubmitAnswer={(ans) => onVerifyTask(activeTask.id, ans)}
            />
          )}

          {activeTask.type === 'arena_classify' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                <div className="lg:col-span-7">
                  <PoseableRobotCanvas
                    lang={lang}
                    customization={progress.customization}
                    unlockedParts={progress.unlockedParts}
                    pose={activeTask.config.pose}
                    targetLimb={activeTask.config.highlightJoint}
                    darkStage
                  />
                </div>
                <div className="lg:col-span-5 space-y-3">
                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
                    <div className="text-xs font-extrabold text-slate-700">
                      {lang === 'vi'
                        ? `Khớp phát sáng đang đo ${activeTask.config.displayDeg}°. Đây là góc gì?`
                        : `The glowing joint measures ${activeTask.config.displayDeg}°. What angle is it?`}
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      {(activeTask.config.options as Array<{ id: string; labelVi: string; labelEn: string }>).map(
                        (opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              audioManager.play('click');
                              setClassifyChoice(opt.id);
                            }}
                            className={`px-4 py-3 rounded-xl border text-left text-sm font-bold transition-colors cursor-pointer ${
                              classifyChoice === opt.id
                                ? 'bg-violet-600 text-white border-violet-700'
                                : 'bg-white text-slate-800 border-slate-300 hover:bg-violet-50'
                            }`}
                          >
                            {lang === 'vi' ? opt.labelVi : opt.labelEn}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={submitting || !classifyChoice}
                    onClick={() => onVerifyTask(activeTask.id, { choice: classifyChoice })}
                    className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
                  >
                    {submitting
                      ? lang === 'vi'
                        ? 'Đang kiểm tra...'
                        : 'Checking...'
                      : lang === 'vi'
                      ? 'Xác nhận nhận diện góc'
                      : 'Submit Classification'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTask.type === 'robot_pose' && (
            <PoseableRobotCanvas
              lang={lang}
              customization={progress.customization}
              unlockedParts={progress.unlockedParts}
              pose={arenaPose}
              onChangePose={setArenaPose}
              interactive
              targetLimb={activeTask.config.targetLimb}
              targetCategory={activeTask.config.targetCategory}
              minValidDeg={activeTask.config.minValidDeg}
              maxValidDeg={activeTask.config.maxValidDeg}
              initialPose={activeTask.config.initialPose}
              submitting={submitting}
              darkStage
              onConfirmPose={(deg) => onVerifyTask(activeTask.id, { angleDeg: deg })}
            />
          )}
        </div>
      )}
    </div>
  );
}
