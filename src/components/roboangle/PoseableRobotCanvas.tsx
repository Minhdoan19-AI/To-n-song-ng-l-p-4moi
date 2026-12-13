import { useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { audioManager } from '../../services/audioManager.ts';
import type { AngleCategory, Language, RoboAngleCustomization } from '../../types.ts';

export interface RobotPoseState {
  leftShoulderDeg: number;
  leftElbowDeg: number;
  rightShoulderDeg: number;
  rightElbowDeg: number;
  leftHipDeg: number;
  rightHipDeg: number;
}

export type TargetLimbKey = 'leftElbow' | 'rightElbow' | 'leftHip' | 'rightHip';

interface PoseableRobotCanvasProps {
  lang: Language;
  customization: RoboAngleCustomization;
  unlockedParts: string[];
  pose: RobotPoseState;
  onChangePose?: (next: RobotPoseState) => void;
  interactive?: boolean;
  targetLimb?: TargetLimbKey;
  targetCategory?: AngleCategory;
  minValidDeg?: number;
  maxValidDeg?: number;
  initialPose?: RobotPoseState;
  onConfirmPose?: (measuredDeg: number) => void;
  submitting?: boolean;
  isDancing?: boolean;
  darkStage?: boolean;
}

function computeVectorAngleDeg(
  p1: { x: number; y: number },
  vertex: { x: number; y: number },
  p2: { x: number; y: number }
): number {
  const ux = p1.x - vertex.x;
  const uy = p1.y - vertex.y;
  const vx = p2.x - vertex.x;
  const vy = p2.y - vertex.y;
  const magU = Math.hypot(ux, uy);
  const magV = Math.hypot(vx, vy);
  if (magU < 0.001 || magV < 0.001) return 0;
  const cos = Math.max(-1, Math.min(1, (ux * vx + uy * vy) / (magU * magV)));
  return Math.round((Math.acos(cos) * 180) / Math.PI);
}

function classifyAngle(deg: number): { cat: AngleCategory; vi: string; en: string } {
  if (deg >= 176) return { cat: 'straight', vi: 'Góc bẹt', en: 'Straight' };
  if (deg >= 87 && deg <= 93) return { cat: 'right', vi: 'Góc vuông', en: 'Right' };
  if (deg < 90) return { cat: 'acute', vi: 'Góc nhọn', en: 'Acute' };
  return { cat: 'obtuse', vi: 'Góc tù', en: 'Obtuse' };
}

const BODY_PALETTES: Record<
  string,
  { main: string; dark: string; accent: string; glow: string }
> = {
  color_sky: { main: '#38bdf8', dark: '#0284c7', accent: '#bae6fd', glow: '#7dd3fc' },
  color_orange: { main: '#fb923c', dark: '#ea580c', accent: '#fed7aa', glow: '#fdba74' },
  color_mint: { main: '#34d399', dark: '#059669', accent: '#a7f3d0', glow: '#6ee7b7' },
  color_gold: { main: '#facc15', dark: '#ca8a04', accent: '#fef08a', glow: '#fde047' },
};

export function PoseableRobotCanvas({
  lang,
  customization,
  unlockedParts,
  pose,
  onChangePose,
  interactive = false,
  targetLimb,
  targetCategory,
  minValidDeg,
  maxValidDeg,
  initialPose,
  onConfirmPose,
  submitting = false,
  isDancing = false,
  darkStage = false,
}: PoseableRobotCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingLimb, setDraggingLimb] = useState<TargetLimbKey | null>(null);

  const palette = BODY_PALETTES[customization.bodyColor] || BODY_PALETTES.color_sky;
  const hasSensor = unlockedParts.includes('angle_sensor');
  const hasFrame = unlockedParts.includes('robot_frame');
  const hasBadge = unlockedParts.includes('golden_badge');

  // Anchor coordinates in viewBox 420x360
  const lShoulder = { x: 158, y: 146 };
  const rShoulder = { x: 262, y: 146 };
  const lHip = { x: 186, y: 236 };
  const rHip = { x: 234, y: 236 };

  const upperArmLen = 54;
  const foreArmLen = 52;
  const legLen = 84;

  // Left Upper Arm -> Elbow
  const lsRad = (pose.leftShoulderDeg * Math.PI) / 180;
  const lElbow = {
    x: lShoulder.x - upperArmLen * Math.sin(lsRad),
    y: lShoulder.y + upperArmLen * Math.cos(lsRad),
  };
  const lUpperAngle = Math.atan2(lShoulder.y - lElbow.y, lShoulder.x - lElbow.x);
  const lForeAngle = lUpperAngle - (pose.leftElbowDeg * Math.PI) / 180;
  const lWrist = {
    x: lElbow.x + foreArmLen * Math.cos(lForeAngle),
    y: lElbow.y + foreArmLen * Math.sin(lForeAngle),
  };

  // Right Upper Arm -> Elbow
  const rsRad = (pose.rightShoulderDeg * Math.PI) / 180;
  const rElbow = {
    x: rShoulder.x + upperArmLen * Math.sin(rsRad),
    y: rShoulder.y + upperArmLen * Math.cos(rsRad),
  };
  const rUpperAngle = Math.atan2(rShoulder.y - rElbow.y, rShoulder.x - rElbow.x);
  const rForeAngle = rUpperAngle + (pose.rightElbowDeg * Math.PI) / 180;
  const rWrist = {
    x: rElbow.x + foreArmLen * Math.cos(rForeAngle),
    y: rElbow.y + foreArmLen * Math.sin(rForeAngle),
  };

  // Left & Right Legs + downward vertical axis reference points
  const lhRad = (pose.leftHipDeg * Math.PI) / 180;
  const lFoot = {
    x: lHip.x - legLen * Math.sin(lhRad),
    y: lHip.y + legLen * Math.cos(lhRad),
  };
  const lHipRefBottom = { x: lHip.x, y: lHip.y + 72 };

  const rhRad = (pose.rightHipDeg * Math.PI) / 180;
  const rFoot = {
    x: rHip.x + legLen * Math.sin(rhRad),
    y: rHip.y + legLen * Math.cos(rhRad),
  };
  const rHipRefBottom = { x: rHip.x, y: rHip.y + 72 };

  // Compute exact geometric angles from rendered segment coordinates
  const measuredAngles: Record<TargetLimbKey, number> = {
    leftElbow: computeVectorAngleDeg(lShoulder, lElbow, lWrist),
    rightElbow: computeVectorAngleDeg(rShoulder, rElbow, rWrist),
    leftHip: computeVectorAngleDeg(lHipRefBottom, lHip, lFoot),
    rightHip: computeVectorAngleDeg(rHipRefBottom, rHip, rFoot),
  };

  const activeDeg = targetLimb ? measuredAngles[targetLimb] : measuredAngles.rightElbow;
  const activeClass = classifyAngle(activeDeg);
  const isPoseValid =
    targetLimb && minValidDeg !== undefined && maxValidDeg !== undefined
      ? activeDeg >= minValidDeg && activeDeg <= maxValidDeg
      : false;

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!interactive || !draggingLimb || !onChangePose) return;
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 420;
    const py = ((e.clientY - rect.top) / rect.height) * 360;

    if (draggingLimb === 'rightElbow') {
      const pointerAngle = Math.atan2(py - rElbow.y, px - rElbow.x);
      let deltaDeg = ((pointerAngle - rUpperAngle) * 180) / Math.PI;
      deltaDeg = ((deltaDeg % 360) + 360) % 360;
      if (deltaDeg > 180) deltaDeg = 360 - deltaDeg;
      const clamped = Math.round(Math.max(25, Math.min(180, deltaDeg)));
      onChangePose({ ...pose, rightElbowDeg: clamped });
    } else if (draggingLimb === 'leftElbow') {
      const pointerAngle = Math.atan2(py - lElbow.y, px - lElbow.x);
      let deltaDeg = ((lUpperAngle - pointerAngle) * 180) / Math.PI;
      deltaDeg = ((deltaDeg % 360) + 360) % 360;
      if (deltaDeg > 180) deltaDeg = 360 - deltaDeg;
      const clamped = Math.round(Math.max(25, Math.min(180, deltaDeg)));
      onChangePose({ ...pose, leftElbowDeg: clamped });
    } else if (draggingLimb === 'leftHip') {
      const dx = lHip.x - px;
      const dy = py - lHip.y;
      let deg = (Math.atan2(Math.max(0, dx), dy) * 180) / Math.PI;
      if (dx < 0) deg = 12;
      const clamped = Math.round(Math.max(12, Math.min(168, deg)));
      onChangePose({ ...pose, leftHipDeg: clamped });
    } else if (draggingLimb === 'rightHip') {
      const dx = px - rHip.x;
      const dy = py - rHip.y;
      let deg = (Math.atan2(Math.max(0, dx), dy) * 180) / Math.PI;
      if (dx < 0) deg = 12;
      const clamped = Math.round(Math.max(12, Math.min(168, deg)));
      onChangePose({ ...pose, rightHipDeg: clamped });
    }
  };

  const adjustTargetAngle = (delta: number) => {
    if (!onChangePose || !targetLimb) return;
    audioManager.play('click');
    if (targetLimb === 'rightElbow') {
      onChangePose({
        ...pose,
        rightElbowDeg: Math.max(25, Math.min(180, pose.rightElbowDeg + delta)),
      });
    } else if (targetLimb === 'leftElbow') {
      onChangePose({
        ...pose,
        leftElbowDeg: Math.max(25, Math.min(180, pose.leftElbowDeg + delta)),
      });
    } else if (targetLimb === 'leftHip') {
      onChangePose({
        ...pose,
        leftHipDeg: Math.max(12, Math.min(168, pose.leftHipDeg + delta)),
      });
    } else if (targetLimb === 'rightHip') {
      onChangePose({
        ...pose,
        rightHipDeg: Math.max(12, Math.min(168, pose.rightHipDeg + delta)),
      });
    }
  };

  // Highlight Arc Helper
  const renderTargetArc = () => {
    if (!targetLimb) return null;
    if (targetLimb === 'rightElbow') {
      const r = 24;
      const ax1 = rElbow.x + r * Math.cos(rUpperAngle);
      const ay1 = rElbow.y + r * Math.sin(rUpperAngle);
      const ax2 = rElbow.x + r * Math.cos(rForeAngle);
      const ay2 = rElbow.y + r * Math.sin(rForeAngle);
      return (
        <g>
          <circle cx={rElbow.x} cy={rElbow.y} r="28" fill="rgba(249, 115, 22, 0.16)" stroke="#fb923c" strokeWidth="2" strokeDasharray="4 3" />
          <path d={`M ${ax1} ${ay1} A ${r} ${r} 0 0 1 ${ax2} ${ay2}`} fill="none" stroke="#facc15" strokeWidth="3.5" />
        </g>
      );
    }
    if (targetLimb === 'leftElbow') {
      const r = 24;
      const ax1 = lElbow.x + r * Math.cos(lUpperAngle);
      const ay1 = lElbow.y + r * Math.sin(lUpperAngle);
      const ax2 = lElbow.x + r * Math.cos(lForeAngle);
      const ay2 = lElbow.y + r * Math.sin(lForeAngle);
      return (
        <g>
          <circle cx={lElbow.x} cy={lElbow.y} r="28" fill="rgba(249, 115, 22, 0.16)" stroke="#fb923c" strokeWidth="2" strokeDasharray="4 3" />
          <path d={`M ${ax1} ${ay1} A ${r} ${r} 0 0 0 ${ax2} ${ay2}`} fill="none" stroke="#facc15" strokeWidth="3.5" />
        </g>
      );
    }
    if (targetLimb === 'leftHip') {
      const r = 34;
      const ax1 = lHip.x;
      const ay1 = lHip.y + r;
      const ax2 = lHip.x - r * Math.sin(lhRad);
      const ay2 = lHip.y + r * Math.cos(lhRad);
      return (
        <g>
          <line x1={lHip.x} y1={lHip.y} x2={lHipRefBottom.x} y2={lHipRefBottom.y} stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="5 4" />
          <circle cx={lHip.x} cy={lHip.y} r="36" fill="rgba(249, 115, 22, 0.14)" stroke="#fb923c" strokeWidth="2" strokeDasharray="4 3" />
          <path d={`M ${ax1} ${ay1} A ${r} ${r} 0 0 1 ${ax2} ${ay2}`} fill="none" stroke="#facc15" strokeWidth="3.5" />
        </g>
      );
    }
    return null;
  };

  return (
    <div className="space-y-3">
      {interactive && targetLimb && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-3 py-1 rounded-xl border text-xs font-extrabold font-math tabular-nums ${
                isPoseValid
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-sky-50 border-sky-200 text-sky-900'
              }`}
            >
              {lang === 'vi' ? 'Góc khớp' : 'Joint Angle'}: {activeDeg}° ·{' '}
              {lang === 'vi' ? activeClass.vi : activeClass.en}
            </span>
            {targetCategory && minValidDeg !== undefined && maxValidDeg !== undefined && (
              <span className="text-xs font-bold text-slate-600">
                ({lang === 'vi' ? 'Cần' : 'Need'}: {minValidDeg}°–{maxValidDeg}°)
              </span>
            )}
          </div>

          {initialPose && onChangePose && (
            <button
              type="button"
              onClick={() => {
                audioManager.play('click');
                onChangePose(initialPose);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'vi' ? 'Đặt lại tư thế' : 'Reset Pose'}</span>
            </button>
          )}
        </div>
      )}

      <div
        className={`relative rounded-2xl border overflow-hidden select-none ${
          darkStage
            ? 'bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-950 border-cyan-500/40'
            : 'bg-gradient-to-b from-slate-900 to-slate-800 border-slate-300'
        }`}
      >
        <svg
          ref={svgRef}
          viewBox="0 0 420 360"
          className={`w-full h-auto max-h-[360px] touch-none ${
            isDancing ? 'motion-safe:animate-bounce' : ''
          }`}
          onPointerMove={handlePointerMove}
          onPointerUp={() => {
            if (draggingLimb) {
              setDraggingLimb(null);
              audioManager.play('assembly');
            }
          }}
          onPointerCancel={() => setDraggingLimb(null)}
        >
          {/* Stage Pedestal Glow */}
          <ellipse cx="210" cy="332" rx="135" ry="16" fill="rgba(56, 189, 248, 0.2)" />
          <ellipse cx="210" cy="332" rx="95" ry="9" fill="rgba(56, 189, 248, 0.35)" />

          {/* Target Arc Layer behind limbs */}
          {renderTargetArc()}

          {/* Left Leg */}
          <line
            x1={lHip.x}
            y1={lHip.y}
            x2={lFoot.x}
            y2={lFoot.y}
            stroke={palette.dark}
            strokeWidth="16"
            strokeLinecap="round"
          />
          <circle cx={lFoot.x} cy={lFoot.y} r="10" fill="#475569" stroke="#e2e8f0" strokeWidth="2.5" />

          {/* Right Leg */}
          <line
            x1={rHip.x}
            y1={rHip.y}
            x2={rFoot.x}
            y2={rFoot.y}
            stroke={palette.dark}
            strokeWidth="16"
            strokeLinecap="round"
          />
          <circle cx={rFoot.x} cy={rFoot.y} r="10" fill="#475569" stroke="#e2e8f0" strokeWidth="2.5" />

          {/* Left Arm */}
          <line
            x1={lShoulder.x}
            y1={lShoulder.y}
            x2={lElbow.x}
            y2={lElbow.y}
            stroke={palette.dark}
            strokeWidth="13"
            strokeLinecap="round"
          />
          <line
            x1={lElbow.x}
            y1={lElbow.y}
            x2={lWrist.x}
            y2={lWrist.y}
            stroke={palette.main}
            strokeWidth="11"
            strokeLinecap="round"
          />
          <circle cx={lElbow.x} cy={lElbow.y} r="8" fill="#f97316" stroke="#fff" strokeWidth="2" />
          <circle cx={lWrist.x} cy={lWrist.y} r="8.5" fill="#e2e8f0" stroke={palette.dark} strokeWidth="2.5" />

          {/* Right Arm */}
          <line
            x1={rShoulder.x}
            y1={rShoulder.y}
            x2={rElbow.x}
            y2={rElbow.y}
            stroke={palette.dark}
            strokeWidth="13"
            strokeLinecap="round"
          />
          <line
            x1={rElbow.x}
            y1={rElbow.y}
            x2={rWrist.x}
            y2={rWrist.y}
            stroke={palette.main}
            strokeWidth="11"
            strokeLinecap="round"
          />
          <circle cx={rElbow.x} cy={rElbow.y} r="8" fill="#f97316" stroke="#fff" strokeWidth="2" />
          <circle cx={rWrist.x} cy={rWrist.y} r="8.5" fill="#e2e8f0" stroke={palette.dark} strokeWidth="2.5" />

          {/* Armored Shoulder Plates (unlocked with Robot Frame) */}
          {hasFrame && (
            <>
              <circle cx={lShoulder.x} cy={lShoulder.y} r="13" fill={palette.accent} stroke={palette.dark} strokeWidth="3" />
              <circle cx={rShoulder.x} cy={rShoulder.y} r="13" fill={palette.accent} stroke={palette.dark} strokeWidth="3" />
            </>
          )}
          <circle cx={lHip.x} cy={lHip.y} r="9" fill="#f97316" stroke="#ffffff" strokeWidth="2" />
          <circle cx={rHip.x} cy={rHip.y} r="9" fill="#f97316" stroke="#ffffff" strokeWidth="2" />

          {/* Torso */}
          <rect
            x="162"
            y="132"
            width="96"
            height="108"
            rx="22"
            fill={palette.main}
            stroke={palette.dark}
            strokeWidth="4"
          />
          {/* Chest Core Window */}
          <rect x="178" y="150" width="64" height="58" rx="14" fill="#0f172a" stroke={palette.accent} strokeWidth="2.5" />

          {/* Chest Badge / Angle Sensor */}
          {customization.badgeStyle === 'badge_rocket' ? (
            <path d="M 210 160 L 222 184 L 210 179 L 198 184 Z" fill="#f97316" stroke="#fde047" strokeWidth="1.5" />
          ) : customization.badgeStyle === 'badge_protractor' || hasSensor ? (
            <g>
              <path d="M 192 188 A 18 18 0 0 1 228 188 Z" fill="rgba(56, 189, 248, 0.35)" stroke="#38bdf8" strokeWidth="2" />
              <circle cx="210" cy="188" r="3" fill="#facc15" />
            </g>
          ) : (
            <circle cx="210" cy="179" r="13" fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="5 3" />
          )}

          {hasBadge && (
            <circle cx="238" cy="146" r="9" fill="#facc15" stroke="#ffffff" strokeWidth="2" />
          )}

          {/* Neck */}
          <rect x="198" y="116" width="24" height="18" rx="5" fill="#64748b" />

          {/* Antenna */}
          {customization.antennaStyle === 'antenna_dual' ? (
            <g>
              <line x1="190" y1="62" x2="180" y2="34" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
              <circle cx="180" cy="31" r="6" fill="#38bdf8" />
              <line x1="230" y1="62" x2="240" y2="34" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
              <circle cx="240" cy="31" r="6" fill="#f97316" />
            </g>
          ) : customization.antennaStyle === 'antenna_bolt' ? (
            <path
              d="M 210 62 L 202 44 L 214 44 L 206 24"
              fill="none"
              stroke="#facc15"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <g>
              <line x1="210" y1="62" x2="210" y2="36" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
              <circle cx="210" cy="32" r="7" fill="#38bdf8" stroke="#ffffff" strokeWidth="2" />
            </g>
          )}

          {/* Head */}
          <rect
            x="166"
            y="58"
            width="88"
            height="62"
            rx="18"
            fill={palette.main}
            stroke={palette.dark}
            strokeWidth="4"
          />
          <rect x="176" y="68" width="68" height="40" rx="12" fill="#0f172a" />

          {/* Eyes */}
          {customization.eyeStyle === 'eyes_visor' ? (
            <rect x="183" y="80" width="54" height="14" rx="7" fill="#22d3ee" />
          ) : customization.eyeStyle === 'eyes_star' ? (
            <g fill="#facc15" fontSize="16" fontWeight="900" textAnchor="middle">
              <text x="195" y="93">★</text>
              <text x="225" y="93">★</text>
            </g>
          ) : (
            <g>
              <circle cx="195" cy="87" r="7" fill="#38bdf8" />
              <circle cx="225" cy="87" r="7" fill="#38bdf8" />
              <circle cx="197" cy="85" r="2.2" fill="#ffffff" />
              <circle cx="227" cy="85" r="2.2" fill="#ffffff" />
            </g>
          )}

          {/* Hats */}
          {customization.hatStyle === 'hat_engineer' && (
            <g>
              <path d="M 164 62 A 46 28 0 0 1 256 62 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="3" />
              <rect x="156" y="59" width="108" height="8" rx="4" fill="#eab308" />
            </g>
          )}
          {customization.hatStyle === 'hat_crown' && (
            <path
              d="M 176 60 L 184 36 L 200 50 L 210 30 L 220 50 L 236 36 L 244 60 Z"
              fill="#facc15"
              stroke="#b45309"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          )}

          {/* Interactive Drag Handle on Active Limb */}
          {interactive && targetLimb && (
            <g
              className="cursor-grab active:cursor-grabbing"
              onPointerDown={(e) => {
                e.stopPropagation();
                (e.currentTarget as Element).setPointerCapture(e.pointerId);
                setDraggingLimb(targetLimb);
                audioManager.play('click');
              }}
            >
              {(() => {
                const pt =
                  targetLimb === 'rightElbow'
                    ? rWrist
                    : targetLimb === 'leftElbow'
                    ? lWrist
                    : targetLimb === 'leftHip'
                    ? lFoot
                    : rFoot;
                return (
                  <>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="20"
                      fill={isPoseValid ? 'rgba(16, 185, 129, 0.32)' : 'rgba(249, 115, 22, 0.32)'}
                      stroke={isPoseValid ? '#34d399' : '#fb923c'}
                      strokeWidth="3"
                    />
                    <circle cx={pt.x} cy={pt.y} r="7" fill="#ffffff" />
                  </>
                );
              })()}
            </g>
          )}

          {/* Live Telemetry Badge inside SVG */}
          {targetLimb && (
            <g>
              <rect x="14" y="14" width="128" height="44" rx="12" fill="rgba(15, 23, 42, 0.85)" stroke="#38bdf8" />
              <text x="78" y="34" textAnchor="middle" fill="#f8fafc" fontSize="17" fontWeight="900">
                {activeDeg}°
              </text>
              <text x="78" y="50" textAnchor="middle" fill="#7dd3fc" fontSize="10.5" fontWeight="700">
                {lang === 'vi' ? activeClass.vi : activeClass.en}
              </text>
            </g>
          )}
        </svg>
      </div>

      {interactive && targetLimb && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-600 mr-1">
              {lang === 'vi' ? 'Chỉnh nhanh:' : 'Adjust:'}
            </span>
            {[-15, -5, 5, 15].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => adjustTargetAngle(d)}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-sky-50 text-xs font-bold text-slate-800 font-math tabular-nums cursor-pointer"
              >
                {d > 0 ? `+${d}°` : `${d}°`}
              </button>
            ))}
          </div>

          {onConfirmPose && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                audioManager.play('assembly');
                onConfirmPose(activeDeg);
              }}
              className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
            >
              {submitting
                ? lang === 'vi'
                  ? 'Đang kiểm tra...'
                  : 'Checking...'
                : lang === 'vi'
                ? 'Xác nhận tư thế Robot'
                : 'Confirm Robot Pose'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
