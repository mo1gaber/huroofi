import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, Navigate, Link } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, Globe } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../providers/AuthProvider";
import { useAuthStore } from "../../store/authStore";
import toast from "react-hot-toast";
import { HuroofiLogo } from "../../components/brand/HuroofiLogo";
import type { UserRole } from "../../types";

const schema = z.object({ email: z.string().email(), password: z.string().min(6) });
type FormValues = z.infer<typeof schema>;

const dashboardMap: Record<UserRole, string> = {
  admin: "/admin", teacher: "/teacher", student: "/student",
};

const LANGUAGES = [
  { code: "zh", label: "中文", flag: "CN" },
  { code: "en", label: "English", flag: "EN" },
  { code: "ar", label: "العربية", flag: "AR" },
] as const;

export default function LoginPage() {
  const { signIn } = useAuth();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [showPw, setShowPw] = useState(false);
  const [showLang, setShowLang] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  if (user) return <Navigate to={dashboardMap[user.role]} replace />;

  async function onSubmit(values: FormValues) {
    try {
      await signIn(values.email.trim().toLowerCase(), values.password);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("Invalid login")) toast.error(t("auth.invalid_credentials", "Email or password incorrect"));
      else if (msg.includes("Email not confirmed")) toast.error(t("auth.email_not_confirmed", "Please verify your email"));
      else toast.error(t("auth.login_error", "Login failed, please try again"));
    }
  }

  function switchLang(code: string) {
    localStorage.setItem("aq-language", code);
    i18n.changeLanguage(code);
    setShowLang(false);
  }

  const isAr = i18n.language === "ar";

  return (
    <div style={{
      minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "radial-gradient(ellipse at 30% 20%, rgba(16,185,129,0.08) 0%, #060D09 60%)",
      padding: "1.5rem",
    }}>
      {/* Background pattern */}
      <div style={{
        position: "fixed", inset: 0, opacity: 0.03, zIndex: 0,
        backgroundImage: "radial-gradient(circle, #10B981 1px, transparent 1px)",
        backgroundSize: "32px 32px",
      }}/>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        style={{ width: "100%", maxWidth: 400, position: "relative", zIndex: 1 }}
      >
        {/* Logo */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 36 }}>
          <HuroofiLogo size={72} />
        </div>

        {/* Card */}
        <div style={{
          background: "#0C1810",
          border: "1px solid rgba(16,185,129,0.15)",
          borderRadius: "1.5rem",
          padding: "2rem",
          boxShadow: "0 24px 64px rgba(0,0,0,0.5), 0 0 0 1px rgba(16,185,129,0.05)",
        }}>
          {/* Title */}
          <div style={{ marginBottom: 24, textAlign: isAr ? "right" : "center" }}>
            <h1 style={{
              fontSize: 22, fontWeight: 700, color: "#F0FDF4",
              fontFamily: isAr ? '"Noto Naskh Arabic",serif' : '"Inter",sans-serif',
              marginBottom: 4,
            }}>
              {isAr ? "مرحباً بعودتك" : i18n.language === "zh" ? "欢迎回来" : "Welcome back"}
            </h1>
            <p style={{ fontSize: 13, color: "#6B7280" }}>
              {isAr ? "سجّل دخولك إلى حروفي" : i18n.language === "zh" ? "登录到 حروفي" : "Sign in to Huroofi"}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {/* Email */}
            <div>
              <label style={{ display: "block", fontSize: 12, color: "#9CA3AF", marginBottom: 6, fontWeight: 500 }}>
                {t("auth.email", "Email")}
              </label>
              <div style={{ position: "relative" }}>
                <Mail size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#4B5563" }}/>
                <input
                  {...register("email")}
                  type="email"
                  placeholder="you@example.com"
                  className="input-h"
                  style={{ paddingLeft: 42 }}
                  autoComplete="email"
                />
              </div>
              {errors.email && <p style={{ color: "#F87171", fontSize: 11, marginTop: 4 }}>{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div>
              <label style={{ display: "block", fontSize: 12, color: "#9CA3AF", marginBottom: 6, fontWeight: 500 }}>
                {t("auth.password", "Password")}
              </label>
              <div style={{ position: "relative" }}>
                <Lock size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#4B5563" }}/>
                <input
                  {...register("password")}
                  type={showPw ? "text" : "password"}
                  placeholder="••••••••"
                  className="input-h"
                  style={{ paddingLeft: 42, paddingRight: 42 }}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", color: "#4B5563", background: "none", border: "none", cursor: "pointer", display: "flex" }}
                >
                  {showPw ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </div>
              {errors.password && <p style={{ color: "#F87171", fontSize: 11, marginTop: 4 }}>{errors.password.message}</p>}
            </div>

            {/* Forgot */}
            <div style={{ textAlign: "right" }}>
              <Link to="/forgot-password" style={{ fontSize: 12, color: "#10B981", textDecoration: "none" }}>
                {t("auth.forgot_password", "Forgot password?")}
              </Link>
            </div>

            {/* Submit */}
            <motion.button
              type="submit"
              whileTap={{ scale: 0.98 }}
              disabled={isSubmitting}
              className="btn-primary-h"
              style={{ width: "100%", opacity: isSubmitting ? 0.7 : 1, marginTop: 4 }}
            >
              {isSubmitting ? "..." : t("auth.sign_in", "Sign In")}
            </motion.button>
          </form>

          {/* Register link */}
          <p style={{ textAlign: "center", marginTop: 20, fontSize: 13, color: "#6B7280" }}>
            {t("auth.no_account", "No account?")}{" "}
            <Link to="/register" style={{ color: "#10B981", fontWeight: 600, textDecoration: "none" }}>
              {t("auth.sign_up", "Register")}
            </Link>
          </p>
        </div>

        {/* Language switcher */}
        <div style={{ marginTop: 20, display: "flex", justifyContent: "center", position: "relative" }}>
          <button
            onClick={() => setShowLang(!showLang)}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              background: "rgba(16,185,129,0.06)", border: "1px solid rgba(16,185,129,0.15)",
              borderRadius: 10, padding: "6px 14px", color: "#6B7280", cursor: "pointer", fontSize: 12,
            }}
          >
            <Globe size={13} style={{ color: "#10B981" }}/>
            {LANGUAGES.find(l => l.code === i18n.language)?.label ?? "中文"}
          </button>
          {showLang && (
            <div style={{
              position: "absolute", bottom: 40, left: "50%", transform: "translateX(-50%)",
              background: "#0C1810", border: "1px solid rgba(16,185,129,0.2)", borderRadius: 12,
              overflow: "hidden", minWidth: 140, boxShadow: "0 8px 24px rgba(0,0,0,0.5)", zIndex: 10,
            }}>
              {LANGUAGES.map(l => (
                <button
                  key={l.code}
                  onClick={() => switchLang(l.code)}
                  style={{
                    width: "100%", padding: "10px 16px", display: "flex", alignItems: "center", justifyContent: "space-between",
                    background: i18n.language === l.code ? "rgba(16,185,129,0.1)" : "transparent",
                    color: i18n.language === l.code ? "#10B981" : "#9CA3AF",
                    border: "none", cursor: "pointer", fontSize: 13,
                    borderBottom: "1px solid rgba(16,185,129,0.06)",
                  }}
                >
                  <span>{l.label}</span>
                  {i18n.language === l.code && <span style={{ color: "#10B981" }}>✓</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Bayan Center branding */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          style={{
            marginTop: 24,
            padding: "0.875rem 1.25rem",
            borderRadius: "1rem",
            background: "rgba(16,185,129,0.04)",
            border: "1px solid rgba(16,185,129,0.1)",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 12,
          }}
        >
          <img
            src="/bayan-emblem.png"
            alt="Bayan Center"
            style={{ width: 36, height: 36, objectFit: "contain", opacity: 0.9 }}
          />
          <div style={{ textAlign: isAr ? "right" : "left" }}>
            <p style={{ color: "#6B7280", fontSize: 10, marginBottom: 2 }}>Powered by / بدعم من</p>
            <p style={{
              color: "#9CA3AF", fontSize: 13, fontWeight: 700,
              fontFamily: '"Noto Naskh Arabic", serif',
            }}>مركز بيان / Bayan Center</p>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
