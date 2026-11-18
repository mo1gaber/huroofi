import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface SplashScreenProps {
  onComplete: () => void;
}

/**
 * Cinematic brand intro for Arabic Quest — 百言教育
 * Displays ONLY the golden emblem with gold glow + sweep,
 * followed by the white Chinese brand name 百言教育.
 * Total duration: ~2.5 s | Reduced-motion: 0.8 s
 */
export function SplashScreen({ onComplete }: SplashScreenProps) {
  const doneRef = useRef(false);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delay = reduced ? 800 : 2600;
    const t = setTimeout(() => {
      if (!doneRef.current) {
        doneRef.current = true;
        onComplete();
      }
    }, delay);
    return () => clearTimeout(t);
  }, [onComplete]);

  return (
    <AnimatePresence>
      <motion.div
        key="splash"
        className="fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden"
        style={{ backgroundColor: '#111315' }}
        exit={{ opacity: 0, transition: { duration: 0.5, ease: 'easeInOut' } }}
      >
        {/* ── Ambient golden glow in background ── */}
        <motion.div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 0.22, scale: 2.4 }}
          transition={{ duration: 2.4, ease: 'easeOut' }}
          style={{
            background: 'radial-gradient(ellipse at 50% 45%, #D8B66C 0%, transparent 60%)',
          }}
        />

        {/* ── Main emblem group ── */}
        <motion.div
          className="relative flex flex-col items-center select-none"
          initial={{ opacity: 0, scale: 0.6, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Golden emblem with light reveal */}
          <motion.div
            initial={{ filter: 'brightness(0.2) drop-shadow(0 0 0 rgba(216,182,108,0))' }}
            animate={{
              filter: [
                'brightness(0.3) drop-shadow(0 0 10px rgba(216,182,108,0.2))',
                'brightness(1.25) drop-shadow(0 0 35px rgba(216,182,108,0.7))',
                'brightness(1.0) drop-shadow(0 0 20px rgba(216,182,108,0.45))',
              ],
            }}
            transition={{ duration: 1.4, delay: 0.4, ease: 'easeOut' }}
            className="relative"
          >
            {/* Pure golden emblem — no box, no checkerboard */}
            <img
              src="/bayan-emblem.png"
              alt="百言教育"
              draggable={false}
              style={{
                width: 140,
                height: 'auto',
                display: 'block',
              }}
            />
          </motion.div>

          {/* Brand name — pure white underneath */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 1.05, ease: 'easeOut' }}
            className="mt-6 flex flex-col items-center gap-2"
          >
            <span
              style={{
                color: '#FFFFFF',
                fontFamily: '"Noto Serif SC", serif',
                fontWeight: 700,
                fontSize: 32,
                letterSpacing: '0.12em',
                textShadow: '0 2px 20px rgba(216,182,108,0.3)',
              }}
            >
              百言教育
            </span>

            {/* Subtle golden accent line */}
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.5, delay: 1.35, ease: 'easeOut' }}
              style={{
                width: 48,
                height: 1.5,
                backgroundColor: '#D8B66C',
                borderRadius: 2,
                transformOrigin: 'center',
                opacity: 0.65,
              }}
            />
          </motion.div>
        </motion.div>

        {/* ── Minimal loading indicator ── */}
        <motion.div
          className="absolute bottom-16 flex gap-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5, duration: 0.3 }}
        >
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: '#D8B66C' }}
              animate={{ opacity: [0.25, 1, 0.25], scale: [0.8, 1.25, 0.8] }}
              transition={{ duration: 1.0, repeat: Infinity, delay: i * 0.2, ease: 'easeInOut' }}
            />
          ))}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
