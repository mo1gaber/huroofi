import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Home, Users, BookOpen, Trophy, BarChart3, Gamepad2, X, LogOut } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { useAuth } from "../../providers/AuthProvider";
import { cn } from "../../utils";
import { HuroofiLogo } from "../brand/HuroofiLogo";

interface SidebarProps { isOpen: boolean; onClose: () => void; }

const adminNav = [
  { icon: Home,      label: "Dashboard",  labelAr: "الرئيسية",   path: "/admin" },
  { icon: Users,     label: "Students",   labelAr: "الطلاب",     path: "/admin/aq-students" },
  { icon: BookOpen,  label: "Courses",    labelAr: "الدورات",    path: "/admin/aq-courses" },
  { icon: Trophy,    label: "Challenges", labelAr: "التحديات",   path: "/admin/aq-challenges" },
  { icon: Gamepad2,  label: "Games",      labelAr: "الألعاب",    path: "/admin/aq-games" },
  { icon: BarChart3, label: "Analytics",  labelAr: "التحليلات",  path: "/admin/analytics" },
];

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { user } = useAuthStore();
  const { signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate("/login", { replace: true });
  }

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}
          onClick={onClose}
        />
      )}
      <aside
        className={cn(
          "fixed top-0 left-0 h-full z-50 flex flex-col transition-transform duration-300 ease-in-out",
          "lg:relative lg:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
        style={{ width: 230, background: "#0C1810", borderRight: "1px solid rgba(16,185,129,0.12)" }}
      >
        {/* Logo */}
        <div style={{
          padding: "1.25rem 1rem",
          borderBottom: "1px solid rgba(16,185,129,0.1)",
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <HuroofiLogo size={38} showText />
          <button onClick={onClose} className="lg:hidden" style={{ color: "#6B7280", padding: 4 }}>
            <X size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, overflowY: "auto", padding: "0.75rem 0.5rem" }}>
          {adminNav.map(({ icon: Icon, label, path }) => {
            const active = location.pathname === path || (path !== "/admin" && location.pathname.startsWith(path));
            return (
              <Link
                key={path}
                to={path}
                onClick={onClose}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "0.65rem 0.875rem",
                  borderRadius: "0.75rem",
                  marginBottom: 2,
                  background: active ? "rgba(16,185,129,0.12)" : "transparent",
                  color: active ? "#10B981" : "#9CA3AF",
                  textDecoration: "none",
                  transition: "all 0.15s",
                  fontWeight: active ? 600 : 400,
                  fontSize: 14,
                }}
              >
                <Icon size={18} />
                <span>{label}</span>
                {active && (
                  <div style={{
                    marginLeft: "auto", width: 6, height: 6,
                    borderRadius: "50%", background: "#10B981",
                  }}/>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bayan Center branding */}
        <div style={{
          margin: "0 0.75rem 0.5rem",
          padding: "0.6rem 0.75rem",
          borderRadius: "0.75rem",
          background: "rgba(16,185,129,0.04)",
          border: "1px solid rgba(16,185,129,0.1)",
          display: "flex", alignItems: "center", gap: 8,
        }}>
          <img
            src="/bayan-emblem.png"
            alt="Bayan Center"
            style={{ width: 28, height: 28, objectFit: "contain", opacity: 0.85 }}
          />
          <div>
            <p style={{ color: "#6B7280", fontSize: 9, marginBottom: 1 }}>Powered by</p>
            <p style={{ color: "#9CA3AF", fontSize: 11, fontWeight: 600 }}>مركز بيان</p>
          </div>
        </div>

        {/* User + Sign out */}
        <div style={{ padding: "0.75rem", borderTop: "1px solid rgba(16,185,129,0.1)" }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 10,
            padding: "0.6rem 0.75rem", borderRadius: "0.75rem",
            background: "rgba(16,185,129,0.06)", marginBottom: 8,
          }}>
            <div style={{
              width: 32, height: 32, borderRadius: "50%",
              background: "rgba(16,185,129,0.2)", color: "#10B981",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontWeight: 700, fontSize: 14, flexShrink: 0,
            }}>
              {user?.full_name?.[0] ?? "A"}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ color: "#F0FDF4", fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {user?.full_name ?? "Admin"}
              </p>
              <p style={{ color: "#10B981", fontSize: 11 }}>Admin</p>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            style={{
              width: "100%", display: "flex", alignItems: "center", gap: 8,
              padding: "0.6rem 0.75rem", borderRadius: "0.75rem",
              background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.15)",
              color: "#F87171", cursor: "pointer", fontSize: 13, fontWeight: 500,
            }}
          >
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
