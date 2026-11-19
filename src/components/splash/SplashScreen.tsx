import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface SplashScreenProps { onComplete: () => void; }

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [phase, setPhase] = useState<"logo"|"text"|"out">("logo");

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("text"), 800);
    const t2 = setTimeout(() => setPhase("out"),  2200);
    const t3 = setTimeout(() => onComplete(),      2800);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [onComplete]);

  return (
    <AnimatePresence>
      {phase !== "out" && (
        <motion.div
          key="splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.5, ease: "easeIn" }}
          style={{
            position: "fixed", inset: 0, zIndex: 9999,
            background: "radial-gradient(ellipse at center, #0C1810 0%, #060D09 70%)",
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
          }}
        >
          {/* Background geometric pattern */}
          <div style={{
            position: "absolute", inset: 0, opacity: 0.04,
            backgroundImage: "repeating-linear-gradient(45deg, #10B981 0, #10B981 1px, transparent 0, transparent 50%)",
            backgroundSize: "24px 24px",
          }}/>

          {/* Outer glow ring */}
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            style={{
              position: "absolute",
              width: 220, height: 220,
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(16,185,129,0.15) 0%, transparent 70%)",
            }}
          />

          {/* Logo */}
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.7, ease: [0.34, 1.56, 0.64, 1] }}
            style={{ position: "relative", zIndex: 1 }}
          >
            <img
              src="/huroofi-logo.svg"
              alt="Huroofi"
              width={130}
              height={130}
              style={{ filter: "drop-shadow(0 0 24px rgba(16,185,129,0.5))" }}
            />
          </motion.div>

          {/* Text */}
          <AnimatePresence>
            {phase === "text" && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                style={{ textAlign: "center", marginTop: 24, position: "relative", zIndex: 1 }}
              >
                <p style={{
                  fontFamily: '"Noto Naskh Arabic", serif',
                  fontSize: 42,
                  fontWeight: 700,
                  color: "#F0FDF4",
                  letterSpacing: "0.04em",
                  lineHeight: 1.1,
                  marginBottom: 6,
                }}>
                  حروفي
                </p>
                <p style={{
                  fontFamily: '"Inter", sans-serif',
                  fontSize: 13,
                  fontWeight: 500,
                  color: "#10B981",
                  letterSpacing: "0.25em",
                  textTransform: "uppercase",
                }}>
                  HUROOFI
                </p>
                <p style={{
                  fontFamily: '"Noto Serif SC", serif',
                  fontSize: 13,
                  color: "#6B7280",
                  marginTop: 10,
                }}>
                  学习阿拉伯语的最佳方式
                </p>

                {/* Loading dots */}
                <div style={{ display: "flex", gap: 6, justifyContent: "center", marginTop: 32 }}>
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1, 0.8] }}
                      transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                      style={{ width: 7, height: 7, borderRadius: "50%", background: "#10B981" }}
                    />
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}