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

export default function LoginPage() {
  const { signIn } = useAuth();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [showPw, setShowPw] = useState(false);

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
      if (msg.includes("Invalid login")) {
        toast.error(isAr ? "البريد الإلكتروني أو كلمة المرور غير صحيحة" : "邮箱或密码错误");
      } else if (msg.includes("Email not confirmed")) {
        toast.error(isAr ? "يرجى تأكيد بريدك الإلكتروني" : "请先验证您的邮箱");
      } else {
        toast.error(isAr ? "فشل تسجيل الدخول، حاول مجدداً" : "登录失败，请重试");
      }
    }
  }

  function switchLang(code: "ar" | "zh") {
    localStorage.setItem("aq-language", code);
    i18n.changeLanguage(code);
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
        {/* Language switch toggle (Arabic / Chinese only) */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 24 }}>
          <div style={{
            display: "inline-flex", padding: 3, borderRadius: 12,
            background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)",
            gap: 4,
          }}>
            <button
              type="button"
              onClick={() => switchLang("ar")}
              style={{
                padding: "6px 16px", borderRadius: 9, border: "none", cursor: "pointer",
                fontSize: 13, fontWeight: isAr ? 700 : 500,
                fontFamily: '"Noto Naskh Arabic", serif',
                background: isAr ? "#10B981" : "transparent",
                color: isAr ? "#060D09" : "#9CA3AF",
                transition: "all 0.2s",
              }}
            >
              العربية
            </button>
            <button
              type="button"
              onClick={() => switchLang("zh")}
              style={{
                padding: "6px 16px", borderRadius: 9, border: "none", cursor: "pointer",
                fontSize: 13, fontWeight: !isAr ? 700 : 500,
                fontFamily: '"Noto Serif SC", serif',
                background: !isAr ? "#10B981" : "transparent",
                color: !isAr ? "#060D09" : "#9CA3AF",
                transition: "all 0.2s",
              }}
            >
              中文
            </button>
          </div>
        </div>

        {/* Logo */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 28 }}>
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
              fontFamily: isAr ? '"Noto Naskh Arabic",serif' : '"Noto Serif SC",sans-serif',
              marginBottom: 4,
            }}>
              {isAr ? "مرحباً بعودتك" : "欢迎回来"}
            </h1>
            <p style={{ fontSize: 13, color: "#6B7280" }}>
              {isAr ? "سجّل دخولك إلى منصة حروفي" : "登录到 حروفي 探索之旅"}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {/* Email */}
            <div>
              <label style={{ display: "block", fontSize: 12, color: "#9CA3AF", marginBottom: 6, fontWeight: 500 }}>
                {isAr ? "البريد الإلكتروني" : "电子邮箱"}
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
                {isAr ? "كلمة المرور" : "密码"}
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
            <div style={{ textAlign: isAr ? "left" : "right" }}>
              <Link to="/forgot-password" style={{ fontSize: 12, color: "#10B981", textDecoration: "none" }}>
                {isAr ? "نسيت كلمة المرور؟" : "忘记密码？"}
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
              {isSubmitting ? "..." : (isAr ? "تسجيل الدخول" : "登 录")}
            </motion.button>
          </form>

          {/* Register link */}
          <p style={{ textAlign: "center", marginTop: 20, fontSize: 13, color: "#6B7280" }}>
            {isAr ? "ليس لديك حساب؟" : "还没有账号？"}{" "}
            <Link to="/register" style={{ color: "#10B981", fontWeight: 600, textDecoration: "none" }}>
              {isAr ? "إنشاء حساب" : "立即注册"}
            </Link>
          </p>
        </div>

        {/* Bayan Center branding */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.5 }}
          style={{
            marginTop: 20,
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
            style={{ width: 34, height: 34, objectFit: "contain", opacity: 0.9 }}
          />
          <div style={{ textAlign: isAr ? "right" : "left" }}>
            <p style={{ color: "#6B7280", fontSize: 10, marginBottom: 2 }}>
              {isAr ? "بدعم ورعاية" : "技术与学术支持"}
            </p>
            <p style={{
              color: "#9CA3AF", fontSize: 13, fontWeight: 700,
              fontFamily: isAr ? '"Noto Naskh Arabic", serif' : '"Noto Serif SC", serif',
            }}>
              {isAr ? "مركز بيان للغات" : "百言教育中心 (Bayan)"}
            </p>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
