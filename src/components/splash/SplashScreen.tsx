import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface SplashScreenProps { onComplete: () => void; }

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [phase, setPhase] = useState<"logo"|"text"|"bayan"|"out">("logo");

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("text"),  800);
    const t2 = setTimeout(() => setPhase("bayan"), 1800);
    const t3 = setTimeout(() => setPhase("out"),   3000);
    const t4 = setTimeout(() => onComplete(),       3600);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4); };
  }, [onComplete]);

  return (
    <AnimatePresence>
      {phase !== "out" && (
        <motion.div
          key="splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.5 }}
          style={{
            position: "fixed", inset: 0, zIndex: 9999,
            background: "radial-gradient(ellipse at center, #0C1810 0%, #060D09 70%)",
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
          }}
        >
          {/* Background pattern */}
          <div style={{
            position: "absolute", inset: 0, opacity: 0.03,
            backgroundImage: "radial-gradient(circle, #10B981 1px, transparent 1px)",
            backgroundSize: "30px 30px",
          }}/>

          {/* Glow */}
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.7 }}
            style={{
              position: "absolute", width: 240, height: 240, borderRadius: "50%",
              background: "radial-gradient(circle, rgba(16,185,129,0.12) 0%, transparent 70%)",
            }}
          />

          {/* Main Huroofi Logo */}
          <motion.div
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.7, ease: [0.34, 1.56, 0.64, 1] }}
            style={{ position: "relative", zIndex: 1 }}
          >
            <img
              src="/huroofi-logo.svg"
              alt="Huroofi"
              width={120}
              height={120}
              style={{ filter: "drop-shadow(0 0 28px rgba(16,185,129,0.6))", display: "block" }}
            />
          </motion.div>

          {/* Huroofi title */}
          <AnimatePresence>
            {(phase === "text" || phase === "bayan") && (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                style={{ textAlign: "center", marginTop: 20, position: "relative", zIndex: 1 }}
              >
                <p style={{
                  fontFamily: '"Noto Naskh Arabic", serif',
                  fontSize: 44, fontWeight: 700, color: "#F0FDF4",
                  letterSpacing: "0.03em", lineHeight: 1.1, marginBottom: 4,
                }}>
                  حروفي
                </p>
                <p style={{
                  fontFamily: '"Inter", sans-serif',
                  fontSize: 12, fontWeight: 500, color: "#10B981",
                  letterSpacing: "0.28em", textTransform: "uppercase",
                }}>
                  HUROOFI
                </p>
                <p style={{
                  fontFamily: '"Noto Serif SC", serif',
                  fontSize: 12, color: "#4B5563", marginTop: 6,
                }}>
                  تعلم العربية بطريقة ممتعة
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bayan Center branding */}
          <AnimatePresence>
            {phase === "bayan" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                style={{
                  position: "absolute", bottom: 48, zIndex: 1,
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 10,
                }}
              >
                {/* Divider */}
                <div style={{
                  width: 1, height: 20,
                  background: "linear-gradient(to bottom, transparent, rgba(16,185,129,0.3), transparent)",
                }}/>
                <p style={{ fontSize: 10, color: "#4B5563", letterSpacing: "0.15em", textTransform: "uppercase" }}>
                  Powered by
                </p>
                <div style={{
                  display: "flex", alignItems: "center", gap: 10,
                  background: "rgba(16,185,129,0.06)",
                  border: "1px solid rgba(16,185,129,0.15)",
                  borderRadius: 14, padding: "10px 18px",
                }}>
                  <img
                    src="/bayan-emblem.png"
                    alt="Bayan Center"
                    width={34}
                    height={34}
                    style={{ objectFit: "contain", filter: "brightness(1.1)" }}
                  />
                  <div>
                    <p style={{
                      fontFamily: '"Noto Naskh Arabic", serif',
                      fontSize: 15, fontWeight: 700, color: "#F0FDF4", lineHeight: 1.2,
                    }}>
                      مركز بيان
                    </p>
                    <p style={{ fontSize: 10, color: "#10B981", letterSpacing: "0.1em" }}>Bayan Center</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Loading dots */}
          {(phase === "text" || phase === "bayan") && (
            <div style={{ position: "absolute", bottom: 20, display: "flex", gap: 5 }}>
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  animate={{ opacity: [0.2, 1, 0.2], scale: [0.8, 1, 0.8] }}
                  transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                  style={{ width: 6, height: 6, borderRadius: "50%", background: "#10B981" }}
                />
              ))}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}