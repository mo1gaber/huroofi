import { Link, useLocation } from "react-router-dom";
import { Home, BookOpen, Trophy, TrendingUp, User } from "lucide-react";
import { useTranslation } from "react-i18next";

interface StudentShellProps { children: React.ReactNode; }

const NAV = [
  { icon: Home,       label: "Home",       labelZh: "首页",   labelAr: "الرئيسية",  path: "/student" },
  { icon: BookOpen,   label: "Learn",      labelZh: "学习",   labelAr: "التعلم",    path: "/student/learn" },
  { icon: Trophy,     label: "Challenge",  labelZh: "挑战",   labelAr: "التحديات",  path: "/student/challenges" },
  { icon: TrendingUp, label: "Progress",   labelZh: "进度",   labelAr: "التقدم",    path: "/student/progress" },
  { icon: User,       label: "Profile",    labelZh: "我",     labelAr: "حسابي",     path: "/student/profile" },
];

export function StudentShell({ children }: StudentShellProps) {
  const location = useLocation();
  const { i18n } = useTranslation();
  const isAr = i18n.language === "ar";
  const isZh = i18n.language === "zh";

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100dvh", background: "#060D09", overflow: "hidden" }}>
      {/* Main scrollable content */}
      <main style={{ flex: 1, overflowY: "auto", overflowX: "hidden" }}>
        {children}
      </main>

      {/* Bottom nav */}
      <nav style={{
        display: "flex", alignItems: "stretch",
        background: "#0C1810",
        borderTop: "1px solid rgba(16,185,129,0.12)",
        height: 60,
        flexShrink: 0,
        paddingBottom: "env(safe-area-inset-bottom, 0)",
      }}>
        {NAV.map(({ icon: Icon, label, labelZh, labelAr, path }) => {
          const exact = path === "/student";
          const active = exact ? location.pathname === path : location.pathname.startsWith(path);
          const displayLabel = isAr ? labelAr : isZh ? labelZh : label;

          return (
            <Link
              key={path}
              to={path}
              replace
              style={{
                flex: 1, display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center", gap: 3,
                textDecoration: "none", position: "relative",
                color: active ? "#10B981" : "#4B5563",
                transition: "color 0.15s",
              }}
            >
              {active && (
                <div style={{
                  position: "absolute", top: 0, left: "50%",
                  transform: "translateX(-50%)",
                  width: 32, height: 2.5, borderRadius: 2,
                  background: "linear-gradient(90deg,#10B981,#34D399)",
                }}/>
              )}
              <div style={{
                padding: "4px 12px", borderRadius: 10,
                background: active ? "rgba(16,185,129,0.1)" : "transparent",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Icon size={20} strokeWidth={active ? 2.5 : 1.8} />
              </div>
              <span style={{
                fontSize: 10, fontWeight: active ? 600 : 400,
                fontFamily: isAr ? '"Noto Naskh Arabic",serif' : isZh ? '"Noto Serif SC",serif' : '"Inter",sans-serif',
                lineHeight: 1,
              }}>
                {displayLabel}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}