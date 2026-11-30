import { motion } from 'motion/react';
import { fadeUp, stagger } from '../animations/variants';

/** Scroll-triggered staggered section wrapper: a bold title, an optional one-line intro, then the content. */
export function Section({ id, title, sub, action, children, dark = false, className = '' }) {
  return (
    <section id={id} className={`px-4 py-20 sm:px-6 sm:py-24 ${dark ? 'on-dark bg-ink text-white' : ''} ${className}`}>
      <motion.div className="mx-auto max-w-7xl" variants={stagger(0.09)} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <motion.h2 variants={fadeUp} className="font-display text-3xl font-extrabold leading-tight sm:text-5xl">{title}</motion.h2>
            {sub && <motion.p variants={fadeUp} className={`mt-3 text-base sm:text-lg ${dark ? 'text-white/60' : 'text-ink/60'}`}>{sub}</motion.p>}
          </div>
          {action && <motion.div variants={fadeUp}>{action}</motion.div>}
        </div>
        {children}
      </motion.div>
    </section>
  );
}

export const Item = motion.div;
export { fadeUp };
