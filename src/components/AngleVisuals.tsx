import type { Language } from '../types.ts';

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function polarToSvg(cx: number, cy: number, r: number, mathDeg: number): [number, number] {
  const rad = toRad(mathDeg);
  return [cx + r * Math.cos(rad), cy - r * Math.sin(rad)];
}

/**
 * Draws an SVG counter-clockwise arc from startDeg to startDeg + spanDeg (0 < spanDeg <= 180).
 */
function buildArcPath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  spanDeg: number,
  closeSector = false
): string {
  const clamped = Math.max(0.5, Math.min(180, spanDeg));
  const [x1, y1] = polarToSvg(cx, cy, r, startDeg);
  const [x2, y2] = polarToSvg(cx, cy, r, startDeg + clamped);
  const largeArc = clamped > 180 ? 1 : 0;
  // Because SVG Y points downward, increasing mathDeg goes counter-clockwise (sweep-flag = 0)
  const arcCmd = `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  if (!closeSector) return arcCmd;
  return `M ${cx.toFixed(2)} ${cy.toFixed(2)} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
}

/**
 * Draws a crisp right-angle corner square marker inside a 90° corner.
 */
function buildRightAngleBox(
  cx: number,
  cy: number,
  size: number,
  ray1Deg: number,
  ray2Deg: number
): string {
  const [p1x, p1y] = polarToSvg(cx, cy, size, ray1Deg);
  const [p2x, p2y] = polarToSvg(cx, cy, size, ray2Deg);
  const px = p1x + (p2x - cx);
  const py = p1y + (p2y - cy);
  return `M ${p1x.toFixed(2)} ${p1y.toFixed(2)} L ${px.toFixed(2)} ${py.toFixed(2)} L ${p2x.toFixed(2)} ${p2y.toFixed(2)}`;
}

function renderRay(
  cx: number,
  cy: number,
  deg: number,
  length: number,
  color = '#0284C7',
  strokeWidth = 3.2,
  label?: string,
  labelOffset = 18
) {
  const [ex, ey] = polarToSvg(cx, cy, length, deg);
  const [lx, ly] = polarToSvg(cx, cy, length + labelOffset, deg);
  const angleRad = toRad(deg);
  const backX = ex - 10 * Math.cos(angleRad);
  const backY = ey + 10 * Math.sin(angleRad);
  const perpX = 5 * Math.sin(angleRad);
  const perpY = 5 * Math.cos(angleRad);

  return (
    <g>
      <line
        x1={cx}
        y1={cy}
        x2={ex}
        y2={ey}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <polygon
        points={`${ex.toFixed(2)},${ey.toFixed(2)} ${(backX + perpX).toFixed(2)},${(backY + perpY).toFixed(2)} ${(backX - perpX).toFixed(2)},${(backY - perpY).toFixed(2)}`}
        fill={color}
      />
      {label && (
        <text
          x={lx}
          y={ly + 5}
          textAnchor="middle"
          fill="#0F172A"
          fontSize="15"
          fontWeight="800"
          fontFamily="Outfit, sans-serif"
        >
          {label}
        </text>
      )}
    </g>
  );
}

function getShortestSpan(deg1: number, deg2: number): { startDeg: number; spanDeg: number } {
  const a1 = ((deg1 % 360) + 360) % 360;
  const a2 = ((deg2 % 360) + 360) % 360;
  const ccw = (a2 - a1 + 360) % 360;
  if (ccw <= 180) {
    return { startDeg: a1, spanDeg: ccw };
  }
  return { startDeg: a2, spanDeg: 360 - ccw };
}

// ==================== 1. SINGLE ANGLE DIAGRAM ====================

function AngleSingleView({ data, lang }: { data: any; lang: Language }) {
  const ray1Deg = Number(data?.ray1Deg ?? 0);
  const ray2Deg = Number(data?.ray2Deg ?? 55);
  const cx = Number(data?.cx ?? 140);
  const cy = Number(data?.cy ?? 175);
  const rayLength = Number(data?.rayLength ?? 155);
  const arcRadius = Number(data?.arcRadius ?? 42);
  const color = data?.color || '#0284C7';
  const arcColor = data?.arcColor || '#F97316';
  const { startDeg, spanDeg } = getShortestSpan(ray1Deg, ray2Deg);
  const midDeg = startDeg + spanDeg / 2;
  const [mx, my] = polarToSvg(cx, cy, arcRadius + 24, midDeg);
  const isRight = Boolean(data?.isRightAngle) || Math.abs(spanDeg - 90) < 0.5;

  const vertexLabelOffsetDeg = startDeg + spanDeg / 2 + 180;
  const [vx, vy] = polarToSvg(cx, cy, 22, vertexLabelOffsetDeg);

  return (
    <svg viewBox="0 0 380 225" className="w-full max-w-[400px] mx-auto block" role="img" aria-label={data?.ariaLabel || 'Angle diagram'}>
      <rect width="380" height="225" rx="16" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
      {/* Subtle coordinate grid */}
      <defs>
        <pattern id="angleGridSingle" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#F1F5F9" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x="4" y="4" width="372" height="217" rx="12" fill="url(#angleGridSingle)" />

      {/* Sector & Arc */}
      <path d={buildArcPath(cx, cy, arcRadius, startDeg, spanDeg, true)} fill={arcColor} fillOpacity="0.16" />
      {isRight && data?.showRightSquare ? (
        <path
          d={buildRightAngleBox(cx, cy, 22, startDeg, startDeg + 90)}
          fill="none"
          stroke={arcColor}
          strokeWidth="2.5"
        />
      ) : (
        <path
          d={buildArcPath(cx, cy, arcRadius, startDeg, spanDeg, false)}
          fill="none"
          stroke={arcColor}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      )}

      {/* Rays */}
      {renderRay(cx, cy, ray1Deg, rayLength, color, 3.4, data?.ray1Label)}
      {renderRay(cx, cy, ray2Deg, rayLength, color, 3.4, data?.ray2Label)}

      {/* Vertex */}
      <circle cx={cx} cy={cy} r="5.5" fill="#EF4444" stroke="#FFFFFF" strokeWidth="2" />
      {data?.vertexLabel && (
        <text
          x={vx}
          y={vy + 5}
          textAnchor="middle"
          fill="#DC2626"
          fontSize="16"
          fontWeight="800"
          fontFamily="Outfit, sans-serif"
        >
          {data.vertexLabel}
        </text>
      )}

      {/* Optional degree label */}
      {data?.measureLabel && (
        <text
          x={mx}
          y={my + 5}
          textAnchor="middle"
          fill="#C2410C"
          fontSize="15"
          fontWeight="800"
          fontFamily="IBM Plex Mono, monospace"
        >
          {data.measureLabel}
        </text>
      )}

      {/* Optional legend pill at top-right */}
      {(data?.badgeVi || data?.badgeEn) && (
        <g>
          <rect x="210" y="14" width="154" height="28" rx="8" fill="#EFF6FF" stroke="#BFDBFE" />
          <text
            x="287"
            y="32"
            textAnchor="middle"
            fill="#1D4ED8"
            fontSize="12"
            fontWeight="700"
            fontFamily="Outfit, sans-serif"
          >
            {lang === 'vi' ? data.badgeVi : data.badgeEn}
          </text>
        </g>
      )}
    </svg>
  );
}

// ==================== 2. PROTRACTOR SVG ====================

function ProtractorRenderer({
  cx = 230,
  cy = 220,
  R = 152,
  protractorRotDeg = 0,
  scaleMode = 'dual',
  highlightZeroSide = 'right',
  showCenterMarker = true,
  opacity = 0.92,
}: {
  cx?: number;
  cy?: number;
  R?: number;
  protractorRotDeg?: number;
  scaleMode?: 'dual' | 'right_zero' | 'left_zero';
  highlightZeroSide?: 'right' | 'left' | 'none';
  showCenterMarker?: boolean;
  opacity?: number;
}) {
  const [lx, ly] = polarToSvg(cx, cy, R + 12, protractorRotDeg + 180);
  const [rx, ry] = polarToSvg(cx, cy, R + 12, protractorRotDeg);
  const arcRim = buildArcPath(cx, cy, R + 10, protractorRotDeg, 180, true);
  const innerCutout = buildArcPath(cx, cy, R * 0.48, protractorRotDeg, 180, true);

  const ticks = [];
  for (let d = 0; d <= 180; d += 1) {
    const mathDeg = protractorRotDeg + d;
    const isMajor = d % 10 === 0;
    const isMid = d % 5 === 0 && !isMajor;
    const tickLen = isMajor ? 15 : isMid ? 10 : 5.5;
    const [xOuter, yOuter] = polarToSvg(cx, cy, R + 10, mathDeg);
    const [xInner, yInner] = polarToSvg(cx, cy, R + 10 - tickLen, mathDeg);
    ticks.push(
      <line
        key={`t-${d}`}
        x1={xOuter}
        y1={yOuter}
        x2={xInner}
        y2={yInner}
        stroke={isMajor ? '#0F172A' : '#475569'}
        strokeWidth={isMajor ? 1.6 : isMid ? 1.1 : 0.65}
      />
    );
  }

  const labels = [];
  for (let d = 0; d <= 180; d += 10) {
    const mathDeg = protractorRotDeg + d;
    const innerVal = d; // 0 on right -> 180 on left
    const outerVal = 180 - d; // 0 on left -> 180 on right

    if (scaleMode === 'right_zero') {
      const [tx, ty] = polarToSvg(cx, cy, R - 18, mathDeg);
      const isZero = d === 0 && highlightZeroSide === 'right';
      labels.push(
        <text
          key={`lbl-s-${d}`}
          x={tx}
          y={ty + 3.5}
          textAnchor="middle"
          fill={isZero ? '#EA580C' : '#0F172A'}
          fontSize={isZero ? '11' : '10'}
          fontWeight="800"
          fontFamily="IBM Plex Mono, monospace"
        >
          {innerVal}
        </text>
      );
    } else if (scaleMode === 'left_zero') {
      const [tx, ty] = polarToSvg(cx, cy, R - 18, mathDeg);
      const isZero = d === 180 && highlightZeroSide === 'left';
      labels.push(
        <text
          key={`lbl-l-${d}`}
          x={tx}
          y={ty + 3.5}
          textAnchor="middle"
          fill={isZero ? '#EA580C' : '#0F172A'}
          fontSize={isZero ? '11' : '10'}
          fontWeight="800"
          fontFamily="IBM Plex Mono, monospace"
        >
          {outerVal}
        </text>
      );
    } else {
      // Dual scale: Outer = 0 (left) -> 180 (right), Inner = 0 (right) -> 180 (left)
      const [ox, oy] = polarToSvg(cx, cy, R - 17, mathDeg);
      const [ix, iy] = polarToSvg(cx, cy, R - 38, mathDeg);
      const isRightZero = d === 0 && highlightZeroSide === 'right';
      const isLeftZero = d === 180 && highlightZeroSide === 'left';
      labels.push(
        <g key={`lbl-d-${d}`}>
          <text
            x={ox}
            y={oy + 3.5}
            textAnchor="middle"
            fill={isLeftZero ? '#EA580C' : '#334155'}
            fontSize="9.5"
            fontWeight={isLeftZero ? '800' : '700'}
            fontFamily="IBM Plex Mono, monospace"
          >
            {outerVal}
          </text>
          {d !== 90 && (
            <text
              x={ix}
              y={iy + 3}
              textAnchor="middle"
              fill={isRightZero ? '#EA580C' : '#0369A1'}
              fontSize="8.8"
              fontWeight="800"
              fontFamily="IBM Plex Mono, monospace"
            >
              {innerVal}
            </text>
          )}
        </g>
      );
    }
  }

  return (
    <g opacity={opacity}>
      {/* Protractor body */}
      <path d={arcRim} fill="#E0F2FE" fillOpacity="0.65" stroke="#0284C7" strokeWidth="2.2" />
      <path d={innerCutout} fill="#FFFFFF" fillOpacity="0.72" stroke="#7DD3FC" strokeWidth="1.4" />
      {/* Base horizontal 0-180 rule */}
      <line x1={lx} y1={ly} x2={rx} y2={ry} stroke="#0369A1" strokeWidth="1.8" />
      {ticks}
      {labels}
      {showCenterMarker && (
        <g>
          <circle cx={cx} cy={cy} r="7" fill="none" stroke="#EF4444" strokeWidth="1.6" />
          <line x1={cx - 11} y1={cy} x2={cx + 11} y2={cy} stroke="#EF4444" strokeWidth="1.4" />
          <line x1={cx} y1={cy - 11} x2={cx} y2={cy + 11} stroke="#EF4444" strokeWidth="1.4" />
        </g>
      )}
    </g>
  );
}

function ProtractorMeasureView({ data, lang }: { data: any; lang: Language }) {
  const cx = Number(data?.cx ?? 230);
  const cy = Number(data?.cy ?? 222);
  const R = Number(data?.R ?? 150);
  const ray1Deg = Number(data?.ray1Deg ?? 0);
  const ray2Deg = Number(data?.ray2Deg ?? 60);
  const protractorOffsetX = Number(data?.protractorOffsetX ?? 0);
  const protractorOffsetY = Number(data?.protractorOffsetY ?? 0);
  const protractorRotDeg = Number(data?.protractorRotDeg ?? 0);
  const scaleMode = (data?.scaleMode || 'dual') as 'dual' | 'right_zero' | 'left_zero';
  const highlightZeroSide = (data?.highlightZeroSide || 'right') as 'right' | 'left' | 'none';

  const { startDeg, spanDeg } = getShortestSpan(ray1Deg, ray2Deg);

  return (
    <svg
      viewBox="0 0 460 280"
      className="w-full max-w-[520px] mx-auto block"
      role="img"
      aria-label={data?.ariaLabel || 'Protractor measurement diagram'}
    >
      <rect width="460" height="280" rx="16" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />

      {/* Angle sector highlight */}
      <path d={buildArcPath(cx, cy, 56, startDeg, spanDeg, true)} fill="#F97316" fillOpacity="0.18" />
      <path
        d={buildArcPath(cx, cy, 56, startDeg, spanDeg, false)}
        fill="none"
        stroke="#EA580C"
        strokeWidth="2.5"
      />

      {/* Semicircular Protractor */}
      <ProtractorRenderer
        cx={cx + protractorOffsetX}
        cy={cy + protractorOffsetY}
        R={R}
        protractorRotDeg={protractorRotDeg}
        scaleMode={scaleMode}
        highlightZeroSide={highlightZeroSide}
      />

      {/* Measured angle rays drawn cleanly over protractor */}
      {renderRay(cx, cy, ray1Deg, R + 38, '#EA580C', 3.2, data?.ray1Label, 14)}
      {renderRay(cx, cy, ray2Deg, R + 38, '#EA580C', 3.2, data?.ray2Label, 14)}

      {/* Vertex point */}
      <circle cx={cx} cy={cy} r="5.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2" />
      {data?.vertexLabel && (
        <text
          x={cx}
          y={cy + 24}
          textAnchor="middle"
          fill="#DC2626"
          fontSize="16"
          fontWeight="800"
          fontFamily="Outfit, sans-serif"
        >
          {data.vertexLabel}
        </text>
      )}

      {/* Optional callout note (e.g., student's misread claim) */}
      {(data?.calloutVi || data?.calloutEn) && (
        <g>
          <rect x="14" y="14" width="178" height="32" rx="10" fill="#FEF2F2" stroke="#FECACA" strokeWidth="1.5" />
          <text
            x="103"
            y="34"
            textAnchor="middle"
            fill="#B91C1C"
            fontSize="12"
            fontWeight="800"
            fontFamily="Outfit, sans-serif"
          >
            {lang === 'vi' ? data.calloutVi : data.calloutEn}
          </text>
        </g>
      )}
    </svg>
  );
}

// ==================== 3. MULTI-PANEL GRID (SHAPES / PLACEMENTS / CLOCKS) ====================

function renderMiniPanelSvg(item: any, lang: Language) {
  const kind = item.panelType || 'angle';

  if (kind === 'curved_or_open') {
    const shape = item.shape;
    return (
      <svg viewBox="0 0 180 128" className="w-full h-32 mx-auto block">
        <rect width="180" height="128" rx="10" fill="#F8FAFC" />
        {shape === 'curve' && (
          <g>
            <path d="M 38 96 Q 60 32 142 36" fill="none" stroke="#0284C7" strokeWidth="4" strokeLinecap="round" />
            <path d="M 38 96 Q 92 108 148 76" fill="none" stroke="#0284C7" strokeWidth="4" strokeLinecap="round" />
            <circle cx="38" cy="96" r="4.5" fill="#64748B" />
          </g>
        )}
        {shape === 'circle' && (
          <circle cx="90" cy="64" r="40" fill="#E0F2FE" stroke="#0284C7" strokeWidth="4" />
        )}
        {shape === 'disjoint' && (
          <g>
            <line x1="30" y1="92" x2="128" y2="92" stroke="#0284C7" strokeWidth="4" strokeLinecap="round" />
            <line x1="88" y1="68" x2="144" y2="24" stroke="#0284C7" strokeWidth="4" strokeLinecap="round" />
          </g>
        )}
        {shape === 'angle' && (
          <g>
            <path d={buildArcPath(46, 94, 28, 0, 52, true)} fill="#F97316" fillOpacity="0.22" />
            <path d={buildArcPath(46, 94, 28, 0, 52, false)} fill="none" stroke="#EA580C" strokeWidth="2.5" />
            {renderRay(46, 94, 0, 102, '#0284C7', 3.6)}
            {renderRay(46, 94, 52, 96, '#0284C7', 3.6)}
            <circle cx="46" cy="94" r="5" fill="#EF4444" stroke="#FFFFFF" strokeWidth="1.5" />
          </g>
        )}
      </svg>
    );
  }

  if (kind === 'protractor') {
    const cx = 92;
    const cy = 94;
    const R = 54;
    const offX = Number(item.offsetX ?? 0);
    const offY = Number(item.offsetY ?? 0);
    const rot = Number(item.protractorRotDeg ?? 0);
    const ray1Deg = Number(item.ray1Deg ?? 0);
    const ray2Deg = Number(item.ray2Deg ?? 65);
    const { startDeg, spanDeg } = getShortestSpan(ray1Deg, ray2Deg);

    // Compact mini protractor
    const px = cx + offX;
    const py = cy + offY;
    const [blx, bly] = polarToSvg(px, py, R, rot + 180);
    const [brx, bry] = polarToSvg(px, py, R, rot);

    return (
      <svg viewBox="0 0 184 128" className="w-full h-32 mx-auto block">
        <rect width="184" height="128" rx="10" fill="#F8FAFC" />
        {/* Protractor semi-disc */}
        <g opacity="0.88">
          <path d={buildArcPath(px, py, R, rot, 180, true)} fill="#BAE6FD" fillOpacity="0.58" stroke="#0284C7" strokeWidth="1.8" />
          <path d={buildArcPath(px, py, R * 0.45, rot, 180, true)} fill="#FFFFFF" fillOpacity="0.7" stroke="#7DD3FC" strokeWidth="1" />
          <line x1={blx} y1={bly} x2={brx} y2={bry} stroke="#0369A1" strokeWidth="1.8" />
          {[0, 30, 60, 90, 120, 150, 180].map((d) => {
            const [t1x, t1y] = polarToSvg(px, py, R, rot + d);
            const [t2x, t2y] = polarToSvg(px, py, R - 7, rot + d);
            return <line key={d} x1={t1x} y1={t1y} x2={t2x} y2={t2y} stroke="#0F172A" strokeWidth="1.2" />;
          })}
          {/* Zero dot at right end of protractor baseline */}
          <circle cx={brx} cy={bry} r="3" fill="#0369A1" />
          {/* Protractor center crosshair */}
          <circle cx={px} cy={py} r="4.5" fill="none" stroke="#0369A1" strokeWidth="1.4" />
          <line x1={px - 6} y1={py} x2={px + 6} y2={py} stroke="#0369A1" strokeWidth="1.2" />
        </g>

        {/* Angle itself */}
        <path d={buildArcPath(cx, cy, 20, startDeg, spanDeg, false)} fill="none" stroke="#EA580C" strokeWidth="2" />
        {renderRay(cx, cy, ray1Deg, 68, '#EA580C', 2.8)}
        {renderRay(cx, cy, ray2Deg, 68, '#EA580C', 2.8)}
        <circle cx={cx} cy={cy} r="4" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.2" />
        <text x={cx - 10} y={cy + 14} fill="#DC2626" fontSize="11" fontWeight="800" fontFamily="Outfit, sans-serif">
          O
        </text>
      </svg>
    );
  }

  if (kind === 'real_life') {
    const obj = item.objectType;
    if (obj === 'clock') {
      const hour = Number(item.hour ?? 3);
      const minute = Number(item.minute ?? 0);
      const minDeg = 90 - minute * 6;
      const hourDeg = 90 - ((hour % 12) + minute / 60) * 30;
      const [hx, hy] = polarToSvg(92, 66, 28, hourDeg);
      const [mx, my] = polarToSvg(92, 66, 39, minDeg);
      const { startDeg, spanDeg } = getShortestSpan(hourDeg, minDeg);

      return (
        <svg viewBox="0 0 184 132" className="w-full h-32 mx-auto block">
          <rect width="184" height="132" rx="10" fill="#F8FAFC" />
          <circle cx="92" cy="66" r="52" fill="#FFFFFF" stroke="#0284C7" strokeWidth="3.5" />
          {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n) => {
            const deg = 90 - n * 30;
            const [nx, ny] = polarToSvg(92, 66, 41, deg);
            return (
              <text
                key={n}
                x={nx}
                y={ny + 3.2}
                textAnchor="middle"
                fill="#334155"
                fontSize="8.5"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {n}
              </text>
            );
          })}
          {/* Highlighted angle between hands */}
          <path d={buildArcPath(92, 66, 18, startDeg, spanDeg, true)} fill="#F97316" fillOpacity="0.22" />
          {Math.abs(spanDeg - 90) < 0.5 ? (
            <path d={buildRightAngleBox(92, 66, 11, startDeg, startDeg + 90)} fill="none" stroke="#EA580C" strokeWidth="2" />
          ) : (
            <path d={buildArcPath(92, 66, 18, startDeg, spanDeg, false)} fill="none" stroke="#EA580C" strokeWidth="2.2" />
          )}
          <line x1="92" y1="66" x2={mx} y2={my} stroke="#0F172A" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="92" y1="66" x2={hx} y2={hy} stroke="#EA580C" strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="92" cy="66" r="4" fill="#DC2626" />
        </svg>
      );
    }

    if (obj === 'fan') {
      // Folding paper fan opened to exact spanDeg (e.g. 130°)
      const span = Number(item.spanDeg ?? 130);
      const start = 90 - span / 2;
      const end = 90 + span / 2;
      const cx = 92;
      const cy = 104;
      const R = 74;
      const [x1, y1] = polarToSvg(cx, cy, R, start);
      const [x2, y2] = polarToSvg(cx, cy, R, end);

      return (
        <svg viewBox="0 0 184 132" className="w-full h-32 mx-auto block">
          <rect width="184" height="132" rx="10" fill="#F8FAFC" />
          {/* Paper fan pleats */}
          <path d={buildArcPath(cx, cy, R, start, span, true)} fill="#FDE68A" stroke="#F59E0B" strokeWidth="2" />
          {[0.2, 0.4, 0.6, 0.8].map((t, i) => {
            const [rx, ry] = polarToSvg(cx, cy, R, start + span * t);
            return <line key={i} x1={cx} y1={cy} x2={rx} y2={ry} stroke="#F59E0B" strokeWidth="1" strokeDasharray="3 2" />;
          })}
          {/* Outer wooden guards showing exact obtuse angle */}
          <line x1={cx} y1={cy} x2={x1} y2={y1} stroke="#B45309" strokeWidth="4" strokeLinecap="round" />
          <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#B45309" strokeWidth="4" strokeLinecap="round" />
          <path d={buildArcPath(cx, cy, 22, start, span, false)} fill="none" stroke="#DC2626" strokeWidth="2.4" />
          <circle cx={cx} cy={cy} r="4.5" fill="#DC2626" />
        </svg>
      );
    }
  }

  // Default: 'angle'
  const cx = Number(item.cx ?? 90);
  const cy = Number(item.cy ?? 92);
  const ray1Deg = Number(item.ray1Deg ?? 0);
  const ray2Deg = Number(item.ray2Deg ?? 50);
  const rayLen = Number(item.rayLength ?? 66);
  const arcR = Number(item.arcRadius ?? 22);
  const color = item.color || '#0284C7';
  const arcColor = item.arcColor || '#F97316';
  const { startDeg, spanDeg } = getShortestSpan(ray1Deg, ray2Deg);
  const isRight = Boolean(item.isRightAngle) || Math.abs(spanDeg - 90) < 0.5;
  const showRefGhost = Boolean(item.showRefRightGhost);
  const ghostRayDeg = ray1Deg + 90;
  const [gx, gy] = polarToSvg(cx, cy, rayLen, ghostRayDeg);

  return (
    <svg viewBox="0 0 184 128" className="w-full h-32 mx-auto block">
      <rect width="184" height="128" rx="10" fill="#F8FAFC" />
      {showRefGhost && (
        <g>
          <line x1={cx} y1={cy} x2={gx} y2={gy} stroke="#94A3B8" strokeWidth="2" strokeDasharray="4 3" />
          <path d={buildRightAngleBox(cx, cy, 14, ray1Deg, ghostRayDeg)} fill="none" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="3 2" />
        </g>
      )}
      <path d={buildArcPath(cx, cy, arcR, startDeg, spanDeg, true)} fill={arcColor} fillOpacity="0.18" />
      {isRight && item.showRightSquare ? (
        <path d={buildRightAngleBox(cx, cy, 16, startDeg, startDeg + 90)} fill="none" stroke={arcColor} strokeWidth="2.4" />
      ) : (
        <path d={buildArcPath(cx, cy, arcR, startDeg, spanDeg, false)} fill="none" stroke={arcColor} strokeWidth="2.4" />
      )}
      {renderRay(cx, cy, ray1Deg, rayLen, color, 3)}
      {renderRay(cx, cy, ray2Deg, rayLen, color, 3)}
      <circle cx={cx} cy={cy} r="4.2" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.5" />
      {item.vertexLabel && (
        <text
          x={cx}
          y={cy + 16}
          textAnchor="middle"
          fill="#DC2626"
          fontSize="13"
          fontWeight="800"
          fontFamily="Outfit, sans-serif"
        >
          {item.vertexLabel}
        </text>
      )}
      {item.measureLabel && (
        <text
          x={cx + (item.measureOffsetX ?? 34)}
          y={cy + (item.measureOffsetY ?? -22)}
          textAnchor="middle"
          fill="#0F172A"
          fontSize="13"
          fontWeight="800"
          fontFamily="IBM Plex Mono, monospace"
        >
          {item.measureLabel}
        </text>
      )}
    </svg>
  );
}

function AngleMultiGridView({ data, lang }: { data: any; lang: Language }) {
  const items = (data?.items || []) as any[];
  const cols = Number(data?.cols ?? 2);

  return (
    <div
      className={`grid gap-3 ${
        cols === 4
          ? 'grid-cols-2 lg:grid-cols-4'
          : cols === 3
          ? 'grid-cols-1 sm:grid-cols-3'
          : 'grid-cols-1 sm:grid-cols-2'
      }`}
    >
      {items.map((item, idx) => (
        <div
          key={item.id || idx}
          className="rounded-xl bg-white border border-slate-200 p-3 flex flex-col items-center gap-2"
        >
          {item.badge && (
            <div className="w-full flex items-center justify-between text-xs font-extrabold text-sky-800 px-1">
              <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-800">{item.badge}</span>
              {(item.subVi || item.subEn) && (
                <span className="text-slate-600 font-semibold">
                  {lang === 'vi' ? item.subVi : item.subEn}
                </span>
              )}
            </div>
          )}
          {renderMiniPanelSvg(item, lang)}
          {(item.captionVi || item.captionEn) && (
            <p className="text-xs font-semibold text-slate-700 text-center">
              {lang === 'vi' ? item.captionVi : item.captionEn}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

// ==================== 4. COMPOSITE GEOMETRIC FIGURE ====================

function CompositeFigureView({ data, lang }: { data: any; lang: Language }) {
  const vertices = (data?.vertices || {}) as Record<string, [number, number]>;
  const edges = (data?.edges || []) as Array<[string, string]>;
  const rays = (data?.rays || []) as Array<{ from: string; deg: number; len: number; label?: string; color?: string }>;
  const angles = (data?.angles || []) as Array<{
    vertex: string;
    p1: string | number; // vertex name or absolute math angle deg
    p2: string | number;
    label?: string;
    color?: string;
    arcRadius?: number;
    isRightSquare?: boolean;
    labelDistance?: number;
  }>;
  const polygonIds = (data?.polygon || []) as string[];
  const viewBox = data?.viewBox || '0 0 430 245';

  const getDeg = (vName: string, target: string | number): number => {
    if (typeof target === 'number') return target;
    const v = vertices[vName];
    const t = vertices[target];
    return (Math.atan2(-(t[1] - v[1]), t[0] - v[0]) * 180) / Math.PI;
  };

  return (
    <svg viewBox={viewBox} className="w-full max-w-[480px] mx-auto block" role="img" aria-label={data?.ariaLabel || 'Geometric figure'}>
      <rect width="100%" height="100%" rx="16" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
      <defs>
        <pattern id="compGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#F1F5F9" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x="4" y="4" width="98%" height="96%" rx="12" fill="url(#compGrid)" />

      {/* Optional filled polygon */}
      {polygonIds.length >= 3 && (
        <polygon
          points={polygonIds.map((id) => `${vertices[id][0]},${vertices[id][1]}`).join(' ')}
          fill="#E0F2FE"
          fillOpacity="0.35"
        />
      )}

      {/* Angle sectors / right markers */}
      {angles.map((ang, i) => {
        const [vx, vy] = vertices[ang.vertex];
        const d1 = getDeg(ang.vertex, ang.p1);
        const d2 = getDeg(ang.vertex, ang.p2);
        const { startDeg, spanDeg } = getShortestSpan(d1, d2);
        const r = ang.arcRadius ?? 30;
        const c = ang.color || '#F97316';
        const mid = startDeg + spanDeg / 2;
        const [lx, ly] = polarToSvg(vx, vy, ang.labelDistance ?? r + 18, mid);

        return (
          <g key={`ang-${i}`}>
            <path d={buildArcPath(vx, vy, r, startDeg, spanDeg, true)} fill={c} fillOpacity="0.2" />
            {ang.isRightSquare ? (
              <path d={buildRightAngleBox(vx, vy, 18, startDeg, startDeg + 90)} fill="none" stroke={c} strokeWidth="2.4" />
            ) : (
              <path d={buildArcPath(vx, vy, r, startDeg, spanDeg, false)} fill="none" stroke={c} strokeWidth="2.5" />
            )}
            {ang.label && (
              <text
                x={lx}
                y={ly + 4.5}
                textAnchor="middle"
                fill={c}
                fontSize="13"
                fontWeight="800"
                fontFamily="IBM Plex Mono, monospace"
              >
                {ang.label}
              </text>
            )}
          </g>
        );
      })}

      {/* Polygon edges */}
      {edges.map(([a, b], i) => {
        const [ax, ay] = vertices[a];
        const [bx, by] = vertices[b];
        return <line key={`edge-${i}`} x1={ax} y1={ay} x2={bx} y2={by} stroke="#0284C7" strokeWidth="3.2" strokeLinecap="round" />;
      })}

      {/* Rays */}
      {rays.map((ray, i) => {
        const [vx, vy] = vertices[ray.from];
        return (
          <g key={`ray-${i}`}>
            {renderRay(vx, vy, ray.deg, ray.len, ray.color || '#0284C7', 3.2, ray.label, 14)}
          </g>
        );
      })}

      {/* Vertex dots & labels */}
      {Object.entries(vertices).map(([name, [vx, vy]]) => {
        const off = data?.vertexLabelOffsets?.[name] || [0, -12];
        return (
          <g key={`v-${name}`}>
            <circle cx={vx} cy={vy} r="4.8" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.6" />
            <text
              x={vx + off[0]}
              y={vy + off[1]}
              textAnchor="middle"
              fill="#0F172A"
              fontSize="15"
              fontWeight="800"
              fontFamily="Outfit, sans-serif"
            >
              {name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ==================== PUBLIC DISPATCHER ====================

export function AngleQuestionVisual({ visualData, lang }: { visualData: any; lang: Language }) {
  if (!visualData) return null;

  const noteText =
    lang === 'vi' ? visualData.data?.noteVi : visualData.data?.noteEn;

  return (
    <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-4 sm:p-5 space-y-3">
      {(visualData.titleVi || visualData.titleEn) && (
        <p className="text-xs font-bold text-sky-800">
          {lang === 'vi' ? visualData.titleVi : visualData.titleEn}
        </p>
      )}

      {visualData.kind === 'angle_single' && <AngleSingleView data={visualData.data} lang={lang} />}
      {visualData.kind === 'protractor_measure' && <ProtractorMeasureView data={visualData.data} lang={lang} />}
      {visualData.kind === 'angle_multi_grid' && <AngleMultiGridView data={visualData.data} lang={lang} />}
      {visualData.kind === 'composite_figure' && <CompositeFigureView data={visualData.data} lang={lang} />}

      {noteText && (
        <p className="text-xs font-semibold text-slate-600 text-center">
          {noteText}
        </p>
      )}
    </div>
  );
}
