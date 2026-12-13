import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface CartoonImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function OperationsCartoonSvg() {
  return (
    <svg viewBox="0 0 400 300" className="w-full h-full object-cover bg-sky-50" aria-label="Operations Cartoon Illustration">
      <rect width="400" height="300" fill="#E0F2FE" />
      <circle cx="340" cy="52" r="28" fill="#FDE047" />
      <rect x="28" y="42" width="344" height="216" rx="20" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="3" />
      <rect x="52" y="66" width="128" height="74" rx="14" fill="#38BDF8" />
      <text x="116" y="114" textAnchor="middle" fill="#FFFFFF" fontSize="34" fontWeight="800" fontFamily="Outfit, sans-serif">+</text>
      <rect x="220" y="66" width="128" height="74" rx="14" fill="#FB923C" />
      <text x="284" y="114" textAnchor="middle" fill="#FFFFFF" fontSize="34" fontWeight="800" fontFamily="Outfit, sans-serif">−</text>
      <rect x="52" y="160" width="128" height="74" rx="14" fill="#34D399" />
      <text x="116" y="208" textAnchor="middle" fill="#FFFFFF" fontSize="34" fontWeight="800" fontFamily="Outfit, sans-serif">×</text>
      <rect x="220" y="160" width="128" height="74" rx="14" fill="#A78BFA" />
      <text x="284" y="208" textAnchor="middle" fill="#FFFFFF" fontSize="34" fontWeight="800" fontFamily="Outfit, sans-serif">÷</text>
      <circle cx="200" cy="150" r="24" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="4" />
      <text x="200" y="159" textAnchor="middle" fill="#FFFFFF" fontSize="24" fontWeight="800" fontFamily="Outfit, sans-serif">=</text>
    </svg>
  );
}

export function ExpressionsCartoonSvg() {
  return (
    <svg viewBox="0 0 400 300" className="w-full h-full object-cover bg-violet-50" aria-label="Expressions Cartoon Illustration">
      <rect width="400" height="300" fill="#F3E8FF" />
      <rect x="34" y="44" width="332" height="212" rx="22" fill="#FFFFFF" stroke="#DDD6FE" strokeWidth="3" />
      <rect x="64" y="88" width="76" height="76" rx="16" fill="#F472B6" />
      <text x="102" y="140" textAnchor="middle" fill="#FFFFFF" fontSize="38" fontWeight="800" fontFamily="Outfit, sans-serif">a</text>
      <text x="162" y="138" textAnchor="middle" fill="#0F172A" fontSize="32" fontWeight="800">+</text>
      <rect x="184" y="88" width="76" height="76" rx="16" fill="#38BDF8" />
      <text x="222" y="140" textAnchor="middle" fill="#FFFFFF" fontSize="38" fontWeight="800" fontFamily="Outfit, sans-serif">b</text>
      <text x="278" y="138" textAnchor="middle" fill="#0F172A" fontSize="32" fontWeight="800">×</text>
      <rect x="296" y="88" width="44" height="76" rx="14" fill="#FBBF24" />
      <text x="318" y="138" textAnchor="middle" fill="#FFFFFF" fontSize="30" fontWeight="800" fontFamily="Outfit, sans-serif">2</text>
      <rect x="86" y="188" width="228" height="36" rx="10" fill="#ECFDF5" stroke="#6EE7B7" strokeWidth="2" />
      <text x="200" y="212" textAnchor="middle" fill="#047857" fontSize="16" fontWeight="700" fontFamily="IBM Plex Mono, monospace">a = 10, b = 5 → 20</text>
    </svg>
  );
}

function Topic3MultiDigitSvg() {
  return (
    <svg viewBox="0 0 640 360" className="w-full h-full object-cover" aria-label="Topic 3 Multi-Digit Numbers">
      <defs>
        <linearGradient id="t3Bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EEF2FF" />
          <stop offset="50%" stopColor="#E0F2FE" />
          <stop offset="100%" stopColor="#ECFDF5" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#t3Bg)" />
      <circle cx="570" cy="58" r="36" fill="#FDE68A" opacity="0.9" />
      <circle cx="72" cy="306" r="44" fill="#C7D2FE" opacity="0.55" />
      <rect x="44" y="46" width="552" height="268" rx="24" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="3" />
      {/* Period Headers */}
      <rect x="68" y="72" width="160" height="36" rx="10" fill="#7C3AED" />
      <text x="148" y="95" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="800" fontFamily="Outfit, sans-serif">LỚP TRIỆU</text>
      <rect x="240" y="72" width="160" height="36" rx="10" fill="#0284C7" />
      <text x="320" y="95" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="800" fontFamily="Outfit, sans-serif">LỚP NGHÌN</text>
      <rect x="412" y="72" width="160" height="36" rx="10" fill="#059669" />
      <text x="492" y="95" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="800" fontFamily="Outfit, sans-serif">LỚP ĐƠN VỊ</text>
      {/* Digit Cards */}
      {['0', '1', '2', '3', '4', '5', '6', '7', '8'].map((d, i) => {
        const periodOffset = i < 3 ? 68 : i < 6 ? 240 : 412;
        const localIdx = i % 3;
        const x = periodOffset + localIdx * 54;
        const strokeCol = i < 3 ? '#DDD6FE' : i < 6 ? '#BAE6FD' : '#A7F3D0';
        const fillCol = i < 3 ? '#F5F3FF' : i < 6 ? '#F0F9FF' : '#ECFDF5';
        return (
          <g key={i}>
            <rect x={x} y="122" width="48" height="68" rx="12" fill={fillCol} stroke={strokeCol} strokeWidth="2.5" />
            <text x={x + 24} y="168" textAnchor="middle" fill="#0F172A" fontSize="30" fontWeight="800" fontFamily="IBM Plex Mono, monospace">
              {d === '0' ? '·' : d}
            </text>
          </g>
        );
      })}
      {/* Number line strip at bottom */}
      <line x1="88" y1="248" x2="552" y2="248" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
      <polygon points="552,240 568,248 552,256" fill="#0284C7" />
      {[120, 220, 320, 420, 510].map((tx, idx) => (
        <g key={tx}>
          <line x1={tx} y1="238" x2={tx} y2="258" stroke="#334155" strokeWidth="3" />
          <circle cx={tx} cy="248" r="6" fill={idx === 2 ? '#F97316' : '#0284C7'} />
          <text x={tx} y="282" textAnchor="middle" fill="#334155" fontSize="13" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {['0', '100 000', '500 000', '1 000 000', '...'][idx]}
          </text>
        </g>
      ))}
    </svg>
  );
}

function LessonT3SixDigitsSvg() {
  return (
    <svg viewBox="0 0 400 300" className="w-full h-full object-cover" aria-label="Six-Digit Numbers and 1,000,000">
      <rect width="400" height="300" fill="#EFF6FF" />
      <rect x="24" y="34" width="352" height="232" rx="20" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="3" />
      <text x="200" y="72" textAnchor="middle" fill="#1D4ED8" fontSize="15" fontWeight="800" fontFamily="Outfit, sans-serif">SỐ CÓ 6 CHỮ SỐ · 1 000 000</text>
      {['3', '4', '5', '6', '7', '2'].map((d, idx) => (
        <g key={idx}>
          <rect x={44 + idx * 53} y="92" width="46" height="58" rx="10" fill={idx < 3 ? '#E0F2FE' : '#DCFCE7'} stroke={idx < 3 ? '#38BDF8' : '#34D399'} strokeWidth="2.5" />
          <text x={67 + idx * 53} y="131" textAnchor="middle" fill="#0F172A" fontSize="26" fontWeight="800" fontFamily="IBM Plex Mono, monospace">{d}</text>
        </g>
      ))}
      <rect x="74" y="176" width="252" height="58" rx="14" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2.5" />
      <text x="200" y="213" textAnchor="middle" fill="#B45309" fontSize="24" fontWeight="800" fontFamily="IBM Plex Mono, monospace">1 000 000</text>
    </svg>
  );
}

function LessonT3PlacesPeriodsSvg() {
  return (
    <svg viewBox="0 0 400 300" className="w-full h-full object-cover" aria-label="Places and Periods">
      <rect width="400" height="300" fill="#F5F3FF" />
      <rect x="24" y="36" width="352" height="228" rx="20" fill="#FFFFFF" stroke="#DDD6FE" strokeWidth="3" />
      <rect x="42" y="60" width="98" height="34" rx="8" fill="#7C3AED" />
      <text x="91" y="82" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="800" fontFamily="Outfit, sans-serif">Lớp triệu</text>
      <rect x="151" y="60" width="98" height="34" rx="8" fill="#0284C7" />
      <text x="200" y="82" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="800" fontFamily="Outfit, sans-serif">Lớp nghìn</text>
      <rect x="260" y="60" width="98" height="34" rx="8" fill="#059669" />
      <text x="309" y="82" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="800" fontFamily="Outfit, sans-serif">Lớp đơn vị</text>
      {[0, 1, 2].map((p) => (
        <g key={p}>
          <rect x={42 + p * 109} y="106" width="98" height="128" rx="12" fill={p === 0 ? '#FAF5FF' : p === 1 ? '#F0F9FF' : '#ECFDF5'} stroke="#E2E8F0" strokeWidth="2" />
          {[0, 1, 2].map((c) => (
            <rect key={c} x={48 + p * 109 + c * 30} y="122" width="24" height="96" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          ))}
        </g>
      ))}
    </svg>
  );
}

function LessonT3MillionsSvg() {
  return (
    <svg viewBox="0 0 400 300" className="w-full h-full object-cover" aria-label="Numbers in the Millions Period">
      <rect width="400" height="300" fill="#FAF5FF" />
      <rect x="24" y="38" width="352" height="224" rx="20" fill="#FFFFFF" stroke="#E9D5FF" strokeWidth="3" />
      <text x="200" y="76" textAnchor="middle" fill="#6D28D9" fontSize="15" fontWeight="800" fontFamily="Outfit, sans-serif">LỚP TRIỆU (MILLIONS PERIOD)</text>
      <rect x="44" y="100" width="92" height="64" rx="12" fill="#EDE9FE" stroke="#8B5CF6" strokeWidth="2.5" />
      <text x="90" y="142" textAnchor="middle" fill="#5B21B6" fontSize="28" fontWeight="800" fontFamily="IBM Plex Mono, monospace">12</text>
      <rect x="154" y="100" width="92" height="64" rx="12" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
      <text x="200" y="142" textAnchor="middle" fill="#0369A1" fontSize="28" fontWeight="800" fontFamily="IBM Plex Mono, monospace">345</text>
      <rect x="264" y="100" width="92" height="64" rx="12" fill="#D1FAE5" stroke="#059669" strokeWidth="2.5" />
      <text x="310" y="142" textAnchor="middle" fill="#047857" fontSize="28" fontWeight="800" fontFamily="IBM Plex Mono, monospace">678</text>
      <text x="90" y="192" textAnchor="middle" fill="#6D28D9" fontSize="12" fontWeight="700">triệu</text>
      <text x="200" y="192" textAnchor="middle" fill="#0369A1" fontSize="12" fontWeight="700">nghìn</text>
      <text x="310" y="192" textAnchor="middle" fill="#047857" fontSize="12" fontWeight="700">đơn vị</text>
      <rect x="76" y="210" width="248" height="32" rx="9" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
      <text x="200" y="231" textAnchor="middle" fill="#0F172A" fontSize="14" fontWeight="700" fontFamily="IBM Plex Mono, monospace">12 345 678</text>
    </svg>
  );
}

function LessonT3RoundingSvg() {
  return (
    <svg viewBox="0 0 400 300" className="w-full h-full object-cover" aria-label="Rounding to Hundred Thousands">
      <rect width="400" height="300" fill="#FFF7ED" />
      <rect x="24" y="38" width="352" height="224" rx="20" fill="#FFFFFF" stroke="#FED7AA" strokeWidth="3" />
      <text x="200" y="76" textAnchor="middle" fill="#C2410C" fontSize="14" fontWeight="800" fontFamily="Outfit, sans-serif">LÀM TRÒN ĐẾN HÀNG TRĂM NGHÌN</text>
      <line x1="56" y1="168" x2="344" y2="168" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
      <line x1="72" y1="154" x2="72" y2="182" stroke="#0284C7" strokeWidth="4" />
      <line x1="200" y1="158" x2="200" y2="178" stroke="#94A3B8" strokeWidth="2.5" strokeDasharray="4 3" />
      <line x1="328" y1="154" x2="328" y2="182" stroke="#059669" strokeWidth="4" />
      <circle cx="268" cy="168" r="9" fill="#F97316" stroke="#FFFFFF" strokeWidth="2.5" />
      <path d="M 268 150 Q 298 118 324 146" fill="none" stroke="#059669" strokeWidth="3" strokeLinecap="round" />
      <polygon points="328,149 318,147 325,138" fill="#059669" />
      <text x="72" y="206" textAnchor="middle" fill="#0369A1" fontSize="13" fontWeight="800" fontFamily="IBM Plex Mono, monospace">400 000</text>
      <text x="200" y="206" textAnchor="middle" fill="#64748B" fontSize="12" fontWeight="700" fontFamily="IBM Plex Mono, monospace">450 000</text>
      <text x="328" y="206" textAnchor="middle" fill="#047857" fontSize="13" fontWeight="800" fontFamily="IBM Plex Mono, monospace">500 000</text>
      <text x="268" y="114" textAnchor="middle" fill="#EA580C" fontSize="14" fontWeight="800" fontFamily="IBM Plex Mono, monospace">476 200 → 500 000</text>
    </svg>
  );
}

function LessonT3ComparingSvg() {
  return (
    <svg viewBox="0 0 400 300" className="w-full h-full object-cover" aria-label="Comparing Multi-Digit Numbers">
      <rect width="400" height="300" fill="#ECFDF5" />
      <rect x="24" y="38" width="352" height="224" rx="20" fill="#FFFFFF" stroke="#A7F3D0" strokeWidth="3" />
      <text x="200" y="76" textAnchor="middle" fill="#047857" fontSize="15" fontWeight="800" fontFamily="Outfit, sans-serif">SO SÁNH CÁC SỐ NHIỀU CHỮ SỐ</text>
      <rect x="46" y="106" width="120" height="58" rx="12" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="2.5" />
      <text x="106" y="142" textAnchor="middle" fill="#0F172A" fontSize="18" fontWeight="800" fontFamily="IBM Plex Mono, monospace">845 200</text>
      <circle cx="200" cy="135" r="24" fill="#F97316" />
      <text x="200" y="145" textAnchor="middle" fill="#FFFFFF" fontSize="28" fontWeight="800">&gt;</text>
      <rect x="234" y="106" width="120" height="58" rx="12" fill="#FEF3C7" stroke="#FBBF24" strokeWidth="2.5" />
      <text x="294" y="142" textAnchor="middle" fill="#0F172A" fontSize="18" fontWeight="800" fontFamily="IBM Plex Mono, monospace">839 900</text>
      <rect x="92" y="190" width="216" height="36" rx="10" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="2" />
      <text x="200" y="213" textAnchor="middle" fill="#334155" fontSize="14" fontWeight="700" fontFamily="IBM Plex Mono, monospace">&lt;   =   &gt;</text>
    </svg>
  );
}

function LessonT3SequenceSvg() {
  const stones = [
    { n: '0', x: 52, y: 176, fill: '#FDE047', stroke: '#CA8A04', cheek: '#FB7185' },
    { n: '1', x: 118, y: 158, fill: '#7DD3FC', stroke: '#0284C7', cheek: '#F472B6' },
    { n: '2', x: 184, y: 144, fill: '#A7F3D0', stroke: '#059669', cheek: '#FB7185' },
    { n: '3', x: 250, y: 158, fill: '#FDBA74', stroke: '#EA580C', cheek: '#F43F5E' },
    { n: '...', x: 316, y: 176, fill: '#DDD6FE', stroke: '#7C3AED', cheek: '#F472B6' },
  ];

  return (
    <svg viewBox="0 0 400 300" className="w-full h-full object-cover" aria-label="Sequence of Natural Numbers">
      <defs>
        <linearGradient id="t3SeqSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="65%" stopColor="#E0F2FE" />
          <stop offset="100%" stopColor="#FEF9C3" />
        </linearGradient>
        <linearGradient id="t3SeqHill1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#86EFAC" />
          <stop offset="100%" stopColor="#4ADE80" />
        </linearGradient>
        <linearGradient id="t3SeqHill2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#A7F3D0" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
      </defs>

      {/* Sky */}
      <rect width="400" height="300" fill="url(#t3SeqSky)" />

      {/* Smiling Cartoon Sun */}
      <g transform="translate(56, 54)">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <line
            key={deg}
            x1="0"
            y1="-28"
            x2="0"
            y2="-35"
            stroke="#F59E0B"
            strokeWidth="3.5"
            strokeLinecap="round"
            transform={`rotate(${deg})`}
          />
        ))}
        <circle r="22" fill="#FDE047" stroke="#92400E" strokeWidth="2.5" />
        <circle cx="-7" cy="-3" r="2.3" fill="#451A03" />
        <circle cx="7" cy="-3" r="2.3" fill="#451A03" />
        <circle cx="-11" cy="2" r="3" fill="#FB7185" opacity="0.6" />
        <circle cx="11" cy="2" r="3" fill="#FB7185" opacity="0.6" />
        <path d="M -5 4 Q 0 9 5 4" fill="none" stroke="#451A03" strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* Fluffy Clouds */}
      <g fill="#FFFFFF" stroke="#93C5FD" strokeWidth="2">
        <path d="M 122 54 Q 122 40 136 40 Q 144 28 160 32 Q 174 28 182 42 Q 194 44 192 56 Q 192 64 180 64 L 130 64 Q 120 64 122 54 Z" />
        <path d="M 274 62 Q 274 48 288 48 Q 298 36 314 40 Q 328 38 334 50 Q 348 52 346 64 Q 346 72 332 72 L 282 72 Q 272 72 274 62 Z" />
      </g>

      {/* Floating Sparkles & Stars */}
      <polygon points="228,36 232,46 242,46 234,52 237,62 228,56 219,62 222,52 214,46 224,46" fill="#FDE047" stroke="#B45309" strokeWidth="1.5" />
      <polygon points="364,102 367,109 374,109 368,113 370,120 364,116 358,120 360,113 354,109 361,109" fill="#F9A8D4" stroke="#BE185D" strokeWidth="1.2" />
      <circle cx="106" cy="96" r="4" fill="#FFFFFF" opacity="0.85" />
      <circle cx="260" cy="88" r="3.5" fill="#FDE047" />

      {/* Rolling Hills */}
      <path d="M 0 198 Q 105 154 215 190 Q 315 220 400 176 L 400 300 L 0 300 Z" fill="url(#t3SeqHill2)" stroke="#059669" strokeWidth="2.5" />
      <path d="M 0 226 Q 130 196 250 226 Q 340 246 400 218 L 400 300 L 0 300 Z" fill="url(#t3SeqHill1)" stroke="#047857" strokeWidth="2.5" />

      {/* Curved Number Line Track */}
      <path d="M 28 242 Q 200 196 364 242" fill="none" stroke="#FFFBEB" strokeWidth="18" strokeLinecap="round" />
      <path d="M 28 242 Q 200 196 364 242" fill="none" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" strokeDasharray="8 6" />
      <polygon points="356,232 378,244 352,251" fill="#EA580C" stroke="#7C2D12" strokeWidth="2" />

      {/* +1 Hopping Rainbow Arcs */}
      {[85, 151, 217, 283].map((hx, idx) => (
        <g key={hx}>
          <path
            d={`M ${hx - 14} 138 Q ${hx + 16} 104 ${hx + 44} 138`}
            fill="none"
            stroke={idx % 2 === 0 ? '#F97316' : '#0284C7'}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="4 4"
          />
          <rect x={hx + 2} y="103" width="28" height="18" rx="9" fill="#FFFFFF" stroke={idx % 2 === 0 ? '#EA580C' : '#0284C7'} strokeWidth="2" />
          <text x={hx + 16} y="116" textAnchor="middle" fill="#0F172A" fontSize="11" fontWeight="800" fontFamily="Outfit, sans-serif">+1</text>
        </g>
      ))}

      {/* Cute Kawaii Smiling Number Blocks */}
      {stones.map((s) => (
        <g key={s.n} transform={`translate(${s.x}, ${s.y})`}>
          {/* Drop shadow */}
          <ellipse cx="24" cy="60" rx="22" ry="5" fill="#065F46" opacity="0.22" />
          {/* Block body */}
          <rect x="0" y="0" width="48" height="54" rx="14" fill={s.fill} stroke="#3B2314" strokeWidth="3" />
          <rect x="4" y="4" width="40" height="10" rx="6" fill="#FFFFFF" opacity="0.38" />
          {/* Cute eyes & blush */}
          <circle cx="15" cy="14" r="2.5" fill="#3B2314" />
          <circle cx="33" cy="14" r="2.5" fill="#3B2314" />
          <circle cx="10" cy="18" r="3" fill={s.cheek} opacity="0.7" />
          <circle cx="38" cy="18" r="3" fill={s.cheek} opacity="0.7" />
          <path d="M 20 16 Q 24 20 28 16" fill="none" stroke="#3B2314" strokeWidth="2" strokeLinecap="round" />
          {/* Number */}
          <text
            x="24"
            y="43"
            textAnchor="middle"
            fill="#1E293B"
            fontSize="21"
            fontWeight="900"
            fontFamily="Outfit, sans-serif"
          >
            {s.n}
          </text>
        </g>
      ))}

      {/* Foreground Flowers */}
      {[
        { fx: 34, fy: 274, c: '#F472B6' },
        { fx: 138, fy: 278, c: '#FDE047' },
        { fx: 272, fy: 276, c: '#FB7185' },
        { fx: 356, fy: 272, c: '#C084FC' },
      ].map((fl) => (
        <g key={fl.fx} transform={`translate(${fl.fx}, ${fl.fy})`}>
          <circle cx="-5" cy="0" r="4" fill={fl.c} />
          <circle cx="5" cy="0" r="4" fill={fl.c} />
          <circle cx="0" cy="-5" r="4" fill={fl.c} />
          <circle cx="0" cy="5" r="4" fill={fl.c} />
          <circle cx="0" cy="0" r="3" fill="#FEF08A" />
        </g>
      ))}
    </svg>
  );
}

export function CartoonImage({ src, alt, className = '' }: CartoonImageProps) {
  const [failed, setFailed] = useState(false);

  if (src === 'svg:operations') {
    return (
      <div className={`overflow-hidden ${className}`}>
        <OperationsCartoonSvg />
      </div>
    );
  }
  if (src === 'svg:expressions') {
    return (
      <div className={`overflow-hidden ${className}`}>
        <ExpressionsCartoonSvg />
      </div>
    );
  }
  if (src === 'svg:topic3') {
    return (
      <img
        src="/src/assets/images/topic3_multidigit_cover_1797095134060.jpg"
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }
  if (src === 'svg:t3_l1') {
    return (
      <img
        src="/src/assets/images/lesson_t3_six_digits_1797095134675.jpg"
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }
  if (src === 'svg:t3_l2') {
    return (
      <img
        src="/src/assets/images/lesson_t3_places_periods_1797095135344.jpg"
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }
  if (src === 'svg:t3_l3') {
    return (
      <img
        src="/src/assets/images/lesson_t3_millions_1797095136541.jpg"
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }
  if (src === 'svg:t3_l4') {
    return (
      <img
        src="/src/assets/images/lesson_t3_rounding_1797095136522.jpg"
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }
  if (src === 'svg:t3_l5') {
    return (
      <img
        src="/src/assets/images/lesson_t3_comparing_1797095135820.jpg"
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }
  if (src === 'svg:t3_l6') {
    return (
      <div className={`overflow-hidden ${className}`}>
        <LessonT3SequenceSvg />
      </div>
    );
  }

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-sky-100 via-amber-50 to-emerald-100 text-sky-700 p-4 ${className}`}
      >
        <BookOpen className="w-10 h-10 mb-2 opacity-80" />
        <span className="text-xs font-semibold text-center line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
