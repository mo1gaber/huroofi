import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Users, BookOpen, Trophy, Zap, TrendingUp, Gamepad2, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AppShell } from "../../components/layout/AppShell";
import { supabase } from "../../lib/supabase";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

function Stat({ icon: Icon, label, value, sub, color, delay = 0 }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
      style={{
        background: "#111E14", border: "1px solid rgba(16,185,129,0.12)",
        borderRadius: "1rem", padding: "1.1rem",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div>
          <p style={{ fontSize: 12, color: "#6B7280", marginBottom: 6 }}>{label}</p>
          <p style={{ fontSize: 28, fontWeight: 800, color: "#F0FDF4", lineHeight: 1 }}>{value}</p>
          {sub && <p style={{ fontSize: 11, color: "#4B5563", marginTop: 4 }}>{sub}</p>}
        </div>
        <div style={{
          width: 40, height: 40, borderRadius: "0.75rem",
          background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Icon size={20} color={color} />
        </div>
      </div>
    </motion.div>
  );
}

export default function AQAdminDashboard() {
  const { i18n } = useTranslation();
  const isAr = i18n.language === "ar";

  const { data: stats } = useQuery({
    queryKey: ["aq-admin-stats"],
    queryFn: async () => {
      const [students, courses, challenges, sessions] = await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "student"),
        supabase.from("aq_courses").select("*", { count: "exact", head: true }).eq("is_published", true),
        supabase.from("aq_challenges").select("*", { count: "exact", head: true }).eq("is_active", true),
        supabase.from("aq_game_sessions").select("*", { count: "exact", head: true }),
      ]);
      return {
        students: students.count ?? 0,
        courses: courses.count ?? 0,
        challenges: challenges.count ?? 0,
        sessions: sessions.count ?? 0,
      };
    },
  });

  const { data: topStudents } = useQuery({
    queryKey: ["aq-top-students"],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("full_name,xp_total").eq("role","student").order("xp_total", { ascending: false }).limit(6);
      return (data ?? []).map((s: any) => ({ name: s.full_name?.split(" ")[0] ?? "—", xp: s.xp_total ?? 0 }));
    },
  });

  return (
    <AppShell>
      <div style={{ padding: "1.5rem", maxWidth: 900, margin: "0 auto" }}>

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 48, height: 48, borderRadius: "1rem",
              background: "linear-gradient(135deg,#10B981,#059669)",
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 4px 16px rgba(16,185,129,0.4)",
            }}>
              <TrendingUp size={24} color="#fff" />
            </div>
            <div>
              <h1 style={{
                fontSize: 22, fontWeight: 700, color: "#F0FDF4",
                fontFamily: isAr ? '"Noto Naskh Arabic", serif' : '"Noto Serif SC", serif',
              }}>
                {isAr ? "لوحة تحكم حروفي" : "حروفي 控制台"}
              </h1>
              <p style={{ fontSize: 13, color: "#6B7280" }}>
                {isAr ? "المنصة التفاعلية لتعليم اللغة العربية" : "面向中文母语者的互动阿拉伯语学习平台"}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12, marginBottom: 24 }}>
          <Stat
            icon={Users}
            label={isAr ? "إجمالي الطلاب" : "注册学生总数"}
            value={stats?.students ?? "—"}
            color="#10B981"
            delay={0.05}
          />
          <Stat
            icon={BookOpen}
            label={isAr ? "الدورات المنشورة" : "已发布课程"}
            value={stats?.courses ?? "—"}
            color="#F59E0B"
            delay={0.1}
          />
          <Stat
            icon={Trophy}
            label={isAr ? "التحديات النشطة" : "进行中的挑战"}
            value={stats?.challenges ?? "—"}
            color="#FB923C"
            delay={0.15}
          />
          <Stat
            icon={Zap}
            label={isAr ? "جلسات الألعاب" : "完成游戏次数"}
            value={stats?.sessions ?? "—"}
            color="#34D399"
            delay={0.2}
          />
        </div>

        {/* Chart */}
        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
          style={{
            background: "#111E14", border: "1px solid rgba(16,185,129,0.12)",
            borderRadius: "1rem", padding: "1.25rem", marginBottom: 24,
          }}
        >
          <h2 style={{
            fontSize: 15, fontWeight: 600, color: "#F0FDF4", marginBottom: 16,
            fontFamily: isAr ? '"Noto Naskh Arabic", serif' : '"Noto Serif SC", serif',
          }}>
            {isAr ? "المتصدرون حسب النقاط (XP)" : "经验值排行榜 (XP)"}
          </h2>
          <div style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topStudents ?? []} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <XAxis dataKey="name" stroke="#4B5563" fontSize={11} tickLine={false} />
                <YAxis stroke="#4B5563" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: "#0C1810", border: "1px solid rgba(16,185,129,0.3)", borderRadius: 8, color: "#F0FDF4" }}
                  formatter={(val: any) => [`${val} XP`, isAr ? "النقاط" : "经验值"]}
                />
                <Bar dataKey="xp" radius={[6, 6, 0, 0]}>
                  {(topStudents ?? []).map((_, i) => (
                    <Cell key={i} fill={i === 0 ? "#F59E0B" : "#10B981"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Quick Actions */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <h2 style={{
            fontSize: 15, fontWeight: 600, color: "#F0FDF4", marginBottom: 12,
            fontFamily: isAr ? '"Noto Naskh Arabic", serif' : '"Noto Serif SC", serif',
          }}>
            {isAr ? "إجراءات سريعة" : "快捷操作"}
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10 }}>
            <Link to="/admin/aq-games" style={{ textDecoration: "none" }}>
              <div style={{
                background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)",
                borderRadius: "0.875rem", padding: "1rem", display: "flex", alignItems: "center", gap: 10,
              }}>
                <Gamepad2 size={20} color="#10B981" />
                <span style={{ fontSize: 13, fontWeight: 600, color: "#34D399" }}>
                  {isAr ? "إدارة الألعاب الستة" : "管理6款互动游戏"}
                </span>
              </div>
            </Link>
            <Link to="/admin/aq-courses" style={{ textDecoration: "none" }}>
              <div style={{
                background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)",
                borderRadius: "0.875rem", padding: "1rem", display: "flex", alignItems: "center", gap: 10,
              }}>
                <BookOpen size={20} color="#F59E0B" />
                <span style={{ fontSize: 13, fontWeight: 600, color: "#FCD34D" }}>
                  {isAr ? "إدارة الدورات" : "管理课程内容"}
                </span>
              </div>
            </Link>
            <Link to="/admin/aq-students" style={{ textDecoration: "none" }}>
              <div style={{
                background: "rgba(16,185,129,0.06)", border: "1px solid rgba(16,185,129,0.15)",
                borderRadius: "0.875rem", padding: "1rem", display: "flex", alignItems: "center", gap: 10,
              }}>
                <Users size={20} color="#10B981" />
                <span style={{ fontSize: 13, fontWeight: 600, color: "#9CA3AF" }}>
                  {isAr ? "عرض قائمة الطلاب" : "查看学生档案"}
                </span>
              </div>
            </Link>
          </div>
        </motion.div>

      </div>
    </AppShell>
  );
}
