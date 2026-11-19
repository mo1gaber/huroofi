import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Zap, Flame, BookOpen, Trophy, ChevronRight, Star, Gamepad2, Globe } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { StudentShell } from "../../components/layout/StudentShell";
import { useAuthStore } from "../../store/authStore";
import { supabase } from "../../lib/supabase";

function StatCard({ icon: Icon, value, label, color, delay = 0 }: {
  icon: React.ComponentType<any>; value: string | number; label: string; color: string; delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
      style={{
        background: "#111E14", border: "1px solid rgba(16,185,129,0.12)",
        borderRadius: "1rem", padding: "0.875rem", textAlign: "center",
      }}
    >
      <div style={{
        width: 36, height: 36, borderRadius: "0.75rem", margin: "0 auto 8px",
        background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <Icon size={18} color={color} />
      </div>
      <p style={{ fontSize: 20, fontWeight: 700, color: "#F0FDF4", lineHeight: 1 }}>{value}</p>
      <p style={{ fontSize: 11, color: "#6B7280", marginTop: 3, fontFamily: '"Noto Serif SC",serif' }}>{label}</p>
    </motion.div>
  );
}

export default function StudentDashboard() {
  const { user } = useAuthStore();
  const { i18n } = useTranslation();
  const isAr = i18n.language === "ar";

  function toggleLanguage() {
    const next = isAr ? "zh" : "ar";
    localStorage.setItem("aq-language", next);
    i18n.changeLanguage(next);
  }

  const { data: profile } = useQuery({
    queryKey: ["aq-dash-profile", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase.from("profiles").select("xp_total,current_streak,full_name").eq("id", user.id).single();
      return data;
    },
    enabled: !!user?.id,
  });

  const { data: courses } = useQuery({
    queryKey: ["aq-featured-courses"],
    queryFn: async () => {
      const { data } = await supabase.from("aq_courses").select("id,title_ar,title_zh,level,thumbnail_url").eq("is_published", true).limit(3);
      return data ?? [];
    },
  });

  const { data: lessonsCount } = useQuery({
    queryKey: ["aq-lessons-count", user?.id],
    queryFn: async () => {
      if (!user?.id) return 0;
      const { count } = await supabase.from("lesson_progress").select("*", { count: "exact", head: true }).eq("student_id", user.id).eq("is_completed", true);
      return count ?? 0;
    },
    enabled: !!user?.id,
  });

  const xp = profile?.xp_total ?? 0;
  const streak = profile?.current_streak ?? 0;
  const name = user?.full_name ?? profile?.full_name ?? "";
  const greeting = isAr ? `مرحباً، ${name}` : `你好，${name}`;

  return (
    <StudentShell>
      <div style={{ padding: "1.25rem 1rem 1rem", maxWidth: 480, margin: "0 auto" }}>

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <p style={{ fontSize: 13, color: "#6B7280" }}>
                {isAr ? "استمر في التعلم!" : "继续学习！"}
              </p>
              <h1 style={{
                fontSize: 20, fontWeight: 700, color: "#F0FDF4",
                fontFamily: isAr ? '"Noto Naskh Arabic",serif' : '"Noto Serif SC",serif',
              }}>
                {greeting} 👋
              </h1>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button
                onClick={toggleLanguage}
                title={isAr ? "التبديل إلى الصينية" : "切换为阿拉伯语"}
                style={{
                  padding: "6px 12px", borderRadius: "0.75rem",
                  background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.25)",
                  color: "#10B981", cursor: "pointer", fontSize: 12, fontWeight: 700,
                  display: "flex", alignItems: "center", gap: 4,
                }}
              >
                <Globe size={13} />
                <span>{isAr ? "中文" : "العربية"}</span>
              </button>
              <div style={{
                width: 40, height: 40, borderRadius: "50%",
                background: "linear-gradient(135deg,#10B981,#059669)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontWeight: 700, fontSize: 17, color: "#fff",
                boxShadow: "0 4px 14px rgba(16,185,129,0.4)",
              }}>
                {name[0] ?? "?"}
              </div>
            </div>
          </div>
        </motion.div>

        {/* XP Hero Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}
          style={{
            background: "linear-gradient(135deg,#0D2E1A 0%,#122018 50%,#0E1A10 100%)",
            border: "1px solid rgba(16,185,129,0.2)",
            borderRadius: "1.25rem", padding: "1.25rem",
            marginBottom: 16, position: "relative", overflow: "hidden",
          }}
        >
          <div style={{
            position: "absolute", top: -20, right: -20,
            width: 120, height: 120, borderRadius: "50%",
            background: "radial-gradient(circle, rgba(16,185,129,0.12) 0%, transparent 70%)",
          }}/>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <p style={{ fontSize: 11, color: "#6B7280", marginBottom: 4 }}>
                {isAr ? "مجموع النقاط" : "总经验值"}
              </p>
              <p style={{ fontSize: 32, fontWeight: 800, color: "#F0FDF4", lineHeight: 1 }}>
                {xp.toLocaleString()}
                <span style={{ fontSize: 14, color: "#10B981", marginLeft: 6, fontWeight: 600 }}>XP</span>
              </p>
            </div>
            <div style={{
              width: 52, height: 52, borderRadius: "1rem",
              background: "rgba(16,185,129,0.15)", border: "1px solid rgba(16,185,129,0.25)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Zap size={24} color="#10B981" />
            </div>
          </div>
          <div style={{ marginTop: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontSize: 11, color: "#6B7280" }}>
                {isAr ? "نحو المستوى التالي" : "升级进度"}
              </span>
              <span style={{ fontSize: 11, color: "#10B981" }}>{Math.min(xp % 500, 500)} / 500</span>
            </div>
            <div className="progress-h">
              <div className="progress-h-fill" style={{ width: `${Math.min((xp % 500) / 5, 100)}%` }}/>
            </div>
          </div>
        </motion.div>

        {/* Stats grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 16 }}>
          <StatCard icon={Flame} value={streak} label={isAr ? "أيام متتالية" : "连续学习"} color="#F97316" delay={0.15} />
          <StatCard icon={BookOpen} value={lessonsCount ?? 0} label={isAr ? "دروس مكتملة" : "已完成课程"} color="#10B981" delay={0.2} />
          <StatCard icon={Star} value="—" label={isAr ? "أوسمة" : "获得勋章"} color="#F59E0B" delay={0.25} />
        </div>

        {/* Games Promo Banner */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 }} style={{ marginBottom: 16 }}>
          <Link to="/student/games" style={{ textDecoration: "none" }}>
            <div style={{
              background: "linear-gradient(135deg, rgba(16,185,129,0.15) 0%, rgba(245,158,11,0.1) 100%)",
              border: "1px solid rgba(16,185,129,0.25)",
              borderRadius: "1rem", padding: "1rem 1.25rem",
              display: "flex", alignItems: "center", justifyContent: "space-between",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: "0.75rem",
                  background: "linear-gradient(135deg, #10B981, #059669)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  boxShadow: "0 4px 12px rgba(16,185,129,0.3)",
                }}>
                  <Gamepad2 size={24} color="#fff" />
                </div>
                <div>
                  <h3 style={{ fontSize: 15, fontWeight: 700, color: "#F0FDF4", margin: 0 }}>
                    {isAr ? "ساحة الألعاب التعليمية" : "游戏学习专区"}
                  </h3>
                  <p style={{ fontSize: 12, color: "#10B981", margin: "2px 0 0" }}>
                    {isAr ? "6 ألعاب تفاعلية لتعلم العربية" : "6款互动趣味游戏"}
                  </p>
                </div>
              </div>
              <ChevronRight size={18} color="#10B981" />
            </div>
          </Link>
        </motion.div>

        {/* Streak banner */}
        {streak > 0 && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
            style={{
              display: "flex", alignItems: "center", gap: 10,
              background: "rgba(249,115,22,0.08)", border: "1px solid rgba(249,115,22,0.2)",
              borderRadius: "0.875rem", padding: "0.75rem 1rem", marginBottom: 20,
            }}
          >
            <Flame size={20} color="#F97316" />
            <p style={{ fontSize: 13, color: "#FB923C", fontWeight: 600 }}>
              {isAr ? `${streak} أيام متتالية! استمر في التعلم!` : `🔥 连续 ${streak} 天！继续加油！`}
            </p>
          </motion.div>
        )}

        {/* Courses */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: "#F0FDF4" }}>
              {isAr ? "الدورات المقترحة" : "推荐课程"}
            </h2>
            <Link to="/student/learn" style={{ fontSize: 12, color: "#10B981", textDecoration: "none", display: "flex", alignItems: "center", gap: 2 }}>
              {isAr ? "الكل" : "全部"} <ChevronRight size={14}/>
            </Link>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {(courses ?? []).slice(0, 3).map((c: any, i) => (
              <Link key={c.id} to={`/student/learn/${c.id}`} style={{ textDecoration: "none" }}>
                <motion.div
                  initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.08 }}
                  style={{
                    display: "flex", alignItems: "center", gap: 12,
                    background: "#111E14", border: "1px solid rgba(16,185,129,0.1)",
                    borderRadius: "0.875rem", padding: "0.875rem",
                    transition: "border-color 0.15s",
                  }}
                >
                  <div style={{
                    width: 44, height: 44, borderRadius: "0.75rem", flexShrink: 0,
                    background: "linear-gradient(135deg,rgba(16,185,129,0.2),rgba(5,150,105,0.1))",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    <BookOpen size={20} color="#10B981" />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 14, fontWeight: 600, color: "#F0FDF4", marginBottom: 2 }}>
                      {isAr ? c.title_ar : c.title_zh}
                    </p>
                    <span className="badge-green">{c.level}</span>
                  </div>
                  <ChevronRight size={16} color="#4B5563" />
                </motion.div>
              </Link>
            ))}
            {(!courses || courses.length === 0) && (
              <div style={{ textAlign: "center", padding: "2rem", color: "#4B5563", fontSize: 13 }}>
                {isAr ? "لا توجد دورات بعد" : "暂无课程"}
              </div>
            )}
          </div>
        </motion.div>

        {/* Quick actions */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} style={{ marginTop: 20 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Link to="/student/challenges" style={{ textDecoration: "none" }}>
              <div style={{
                background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)",
                borderRadius: "0.875rem", padding: "1rem", textAlign: "center",
              }}>
                <Trophy size={22} color="#F59E0B" style={{ margin: "0 auto 6px" }} />
                <p style={{ fontSize: 13, fontWeight: 600, color: "#FCD34D" }}>
                  {isAr ? "التحديات" : "每周挑战"}
                </p>
              </div>
            </Link>
            <Link to="/student/progress" style={{ textDecoration: "none" }}>
              <div style={{
                background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)",
                borderRadius: "0.875rem", padding: "1rem", textAlign: "center",
              }}>
                <Zap size={22} color="#10B981" style={{ margin: "0 auto 6px" }} />
                <p style={{ fontSize: 13, fontWeight: 600, color: "#34D399" }}>
                  {isAr ? "تقدمي" : "学习进度"}
                </p>
              </div>
            </Link>
          </div>
        </motion.div>

      </div>
    </StudentShell>
  );
}
