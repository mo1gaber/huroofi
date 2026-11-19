import { Menu, Bell, Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../../store/authStore";
import { HuroofiLogo } from "../brand/HuroofiLogo";

interface TopBarProps { onMenuClick: () => void; title?: string; }

export function TopBar({ onMenuClick, title }: TopBarProps) {
  const { user } = useAuthStore();
  const { i18n } = useTranslation();
  const isAr = i18n.language === "ar";

  function toggleLanguage() {
    const next = isAr ? "zh" : "ar";
    localStorage.setItem("aq-language", next);
    i18n.changeLanguage(next);
  }

  return (
    <header style={{
      height: 56, display: "flex", alignItems: "center",
      padding: "0 1rem", gap: 12,
      background: "#060D09",
      borderBottom: "1px solid rgba(16,185,129,0.1)",
      flexShrink: 0,
    }}>
      <button
        onClick={onMenuClick}
        className="lg:hidden"
        style={{ color: "#6B7280", padding: 4, display: "flex", alignItems: "center" }}
      >
        <Menu size={22} />
      </button>
      <div className="hidden lg:block">
        <HuroofiLogo size={30} showText />
      </div>
      {title && (
        <h1 style={{
          color: "#F0FDF4", fontWeight: 600, fontSize: 15, marginLeft: 8,
          fontFamily: isAr ? '"Noto Naskh Arabic", serif' : '"Noto Serif SC", serif',
        }}>
          {title}
        </h1>
      )}
      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10 }}>
        {/* Language switch button */}
        <button
          onClick={toggleLanguage}
          title={isAr ? "التبديل إلى الصينية" : "切换为阿拉伯语"}
          style={{
            display: "flex", alignItems: "center", gap: 5,
            padding: "5px 10px", borderRadius: "0.6rem",
            background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)",
            color: "#10B981", cursor: "pointer", fontSize: 12, fontWeight: 600,
          }}
        >
          <Globe size={14} />
          <span>{isAr ? "中文" : "العربية"}</span>
        </button>

        <button style={{
          position: "relative", padding: 6, borderRadius: "0.6rem",
          background: "rgba(16,185,129,0.06)", border: "1px solid rgba(16,185,129,0.12)",
          color: "#6B7280", cursor: "pointer", display: "flex",
        }}>
          <Bell size={17} />
        </button>
        <div style={{
          width: 30, height: 30, borderRadius: "50%",
          background: "rgba(16,185,129,0.15)", color: "#10B981",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontWeight: 700, fontSize: 13, border: "1.5px solid rgba(16,185,129,0.3)",
        }}>
          {user?.full_name?.[0] ?? "A"}
        </div>
      </div>
    </header>
  );
}
