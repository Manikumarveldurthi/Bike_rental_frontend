import { motion } from 'motion/react';
import { BadgeCheck, MapPin } from 'lucide-react';

/** Decorative hero art: a scooter riding along the seafront at sunset. Pure SVG + CSS, no images to load. */
const Wheel = ({ cx, cy }) => (
  <g transform={`translate(${cx} ${cy})`}>
    <circle r="44" fill="#121214" stroke="#5a5a62" strokeWidth="2" />
    <circle r="38" fill="none" stroke="#2a2a2f" strokeWidth="7" />
    <circle r="24" fill="#d9d9d3" />
    <g className="wheel-spin" stroke="#76767c" strokeWidth="3.5" strokeLinecap="round">
      <line x1="-21" y1="0" x2="21" y2="0" />
      <line x1="-10.5" y1="-18.2" x2="10.5" y2="18.2" />
      <line x1="-10.5" y1="18.2" x2="10.5" y2="-18.2" />
    </g>
    <circle r="6" fill="#121214" />
  </g>
);

const Chip = ({ className, icon: Icon, title, sub, delay, duration }) => (
  <motion.div
    aria-hidden="true"
    initial={{ opacity: 0, scale: 0.85 }}
    animate={{ opacity: 1, scale: 1, y: [0, -9, 0] }}
    transition={{
      opacity: { delay: 0.9 + delay, duration: 0.5 }, scale: { delay: 0.9 + delay, type: 'spring', stiffness: 220, damping: 16 },
      y: { delay: 1.4 + delay, duration, repeat: Infinity, ease: 'easeInOut' },
    }}
    className={`absolute flex items-center gap-3 rounded-2xl bg-white px-3.5 py-2.5 text-ink shadow-2xl shadow-black/40 ${className}`}
  >
    <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand"><Icon size={18} /></span>
    <span className="leading-tight">
      <span className="block text-sm font-bold">{title}</span>
      <span className="block text-xs text-ink/55">{sub}</span>
    </span>
  </motion.div>
);

export default function HeroScene() {
  return (
    <div className="relative mx-auto w-full max-w-[340px] sm:max-w-[560px]" aria-hidden="true">
      <svg viewBox="0 0 560 420" className="block h-auto w-full" role="presentation" focusable="false">
        <defs>
          <clipPath id="sky-clip"><rect x="0" y="0" width="560" height="288" /></clipPath>
          <linearGradient id="fadeX" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.14" stopColor="#fff" stopOpacity="1" />
            <stop offset="0.86" stopColor="#fff" stopOpacity="1" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id="ground-mask"><rect x="0" y="0" width="560" height="420" fill="url(#fadeX)" /></mask>
          <linearGradient id="beam" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="sun" cx="0.5" cy="0.4" r="0.7">
            <stop offset="0" stopColor="#ffe45c" />
            <stop offset="1" stopColor="#ffd100" />
          </radialGradient>
        </defs>

        {/* sun setting into the sea */}
        <g clipPath="url(#sky-clip)">
          <circle cx="300" cy="196" r="136" fill="url(#sun)" />
          <circle cx="300" cy="196" r="164" fill="none" stroke="#ffd100" strokeOpacity="0.18" strokeWidth="2" />
          <circle cx="300" cy="196" r="194" fill="none" stroke="#ffd100" strokeOpacity="0.09" strokeWidth="2" />
        </g>

        {/* clouds */}
        <g fill="#fff" fillOpacity="0.08">
          <g className="cloud-drift" style={{ animationDelay: '-8s' }}><rect x="-60" y="58" width="92" height="16" rx="8" /><rect x="-40" y="48" width="52" height="16" rx="8" /></g>
          <g className="cloud-drift" style={{ animationDelay: '-24s' }}><rect x="-60" y="112" width="70" height="13" rx="6.5" /><rect x="-46" y="104" width="38" height="13" rx="6.5" /></g>
        </g>

        {/* sea + promenade (edges fade out so it never looks like a slab) */}
        <g mask="url(#ground-mask)">
          <rect x="0" y="286" width="560" height="46" fill="#17171a" />
          <g stroke="#fff" strokeOpacity="0.14" strokeWidth="2" strokeLinecap="round">
            <line x1="50" y1="298" x2="104" y2="298" /><line x1="150" y1="306" x2="200" y2="306" />
            <line x1="430" y1="300" x2="500" y2="300" /><line x1="330" y1="310" x2="380" y2="310" />
          </g>
          <rect x="0" y="332" width="560" height="88" fill="#101012" />
          <line x1="0" y1="333" x2="560" y2="333" stroke="#2b2b30" strokeWidth="2" />
          <line x1="0" y1="378" x2="560" y2="378" stroke="#ffd100" strokeWidth="4" strokeLinecap="round" className="road-dash" />
        </g>

        {/* speed lines */}
        <g stroke="#fff" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round">
          <line className="speed-line" x1="40" y1="236" x2="96" y2="236" />
          <line className="speed-line" style={{ animationDelay: '-0.4s' }} x1="14" y1="268" x2="90" y2="268" />
          <line className="speed-line" style={{ animationDelay: '-0.8s' }} x1="52" y1="302" x2="92" y2="302" />
        </g>

        {/* shadow under the scooter */}
        <ellipse cx="290" cy="340" rx="190" ry="8" fill="#000" fillOpacity="0.55" />

        <g className="scooter-bob">
          <Wheel cx={170} cy={288} />
          <Wheel cx={410} cy={288} />

          {/* front fork + fender */}
          <line x1="414" y1="190" x2="410" y2="288" stroke="#d6d6d0" strokeWidth="10" strokeLinecap="round" />
          <path d="M364 284 C366 232 454 232 456 284" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" />

          {/* rear cowl, tucked over the rear wheel */}
          <path d="M122 272 C114 224 148 192 206 190 L298 190 C314 190 324 200 324 216 L324 258 L262 262 C246 258 230 252 216 254 C184 258 148 268 122 272 Z" fill="#fff" />
          <path d="M148 232 C176 216 240 212 312 214" fill="none" stroke="#ffd100" strokeWidth="7" strokeLinecap="round" />
          {/* floorboard */}
          <path d="M316 250 L388 250 L398 272 L322 272 Z" fill="#e4e4de" />
          <rect x="316" y="266" width="82" height="9" rx="4.5" fill="#bdbdb6" />
          {/* seat */}
          <rect x="158" y="170" width="150" height="30" rx="15" fill="#1d1d21" stroke="#3b3b41" strokeWidth="2" />
          {/* leg shield */}
          <path d="M380 272 C370 226 374 184 392 142 L430 150 C422 192 426 236 446 272 Z" fill="#fff" />
          <path d="M404 206 C408 228 412 246 420 262" fill="none" stroke="#ffd100" strokeWidth="6" strokeLinecap="round" />
          {/* handlebar + headlight */}
          <line x1="414" y1="146" x2="420" y2="98" stroke="#fff" strokeWidth="10" strokeLinecap="round" />
          <line x1="392" y1="92" x2="444" y2="86" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
          <line x1="442" y1="86" x2="456" y2="84" stroke="#ffd100" strokeWidth="11" strokeLinecap="round" />
          <polygon className="beam-pulse" points="450,114 560,64 560,176" fill="url(#beam)" />
          <ellipse cx="440" cy="114" rx="13" ry="17" fill="#fff" />
          <ellipse cx="444" cy="114" rx="6.5" ry="10" fill="#ffd100" />
          {/* tail light */}
          <rect x="116" y="220" width="9" height="20" rx="4.5" fill="#ff4d4d" />
        </g>
      </svg>

      <Chip className="left-0 top-3 sm:-left-6" icon={MapPin} title="Delivered to your hotel" sub="Drop a pin, we bring the bike" delay={0} duration={4.4} />
      <Chip className="-bottom-4 right-0 sm:bottom-0 sm:-right-4" icon={BadgeCheck} title="Booking confirmed" sub="Details sent to WhatsApp" delay={0.25} duration={5.2} />
    </div>
  );
}
