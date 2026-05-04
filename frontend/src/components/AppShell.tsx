import React from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthContext";
import { Badge, Button } from "./ui";

function navClass({ isActive }: { isActive: boolean }) {
  return {
    padding: "10px 12px",
    borderRadius: 10,
    fontWeight: 650,
    color: isActive ? "var(--primary)" : "var(--muted)",
    background: isActive ? "var(--primary-soft)" : "transparent",
    border: `1px solid ${isActive ? "rgba(29, 78, 216, 0.18)" : "transparent"}`,
  } as React.CSSProperties;
}

export function AppShell() {
  const { role, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div style={{ minHeight: "100%" }}>
      <div
        style={{
          borderBottom: "1px solid var(--border)",
          background: "rgba(255,255,255,0.78)",
          backdropFilter: "blur(10px)",
          position: "sticky",
          top: 0,
          zIndex: 10,
        }}
      >
        <div className="container hstack" style={{ justifyContent: "space-between", padding: "14px 0" }}>
          <div className="hstack" style={{ gap: 16 }}>
            <Link to="/profile" className="hstack" style={{ gap: 10 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  background: "linear-gradient(135deg, var(--primary), var(--teal))",
                  boxShadow: "0 10px 22px rgba(29, 78, 216, 0.25)",
                }}
              />
              <div style={{ lineHeight: 1.1 }}>
                <div style={{ fontWeight: 800, letterSpacing: "-0.02em" }}>МедПортал</div>
                <div className="muted" style={{ fontSize: 12 }}>
                  учёт медицинских записей
                </div>
              </div>
            </Link>

            <nav className="hstack" style={{ gap: 8, flexWrap: "wrap" }}>
              <NavLink to="/profile" style={navClass}>
                Профиль
              </NavLink>
              {role === "patient" ? (
                <NavLink to="/doctors" style={navClass}>
                  Врачи
                </NavLink>
              ) : null}
              <NavLink to="/records" style={navClass}>
                Медзаписи
              </NavLink>
              {role === "doctor" ? (
                <NavLink to="/workspace" style={navClass}>
                  Приёмы
                </NavLink>
              ) : null}
              {role === "doctor" ? (
                <NavLink to="/records/new" style={navClass}>
                  Новая запись
                </NavLink>
              ) : null}
              {role === "admin" ? (
                <NavLink to="/admin" style={navClass}>
                  Админ
                </NavLink>
              ) : null}
            </nav>
          </div>

          <div className="hstack" style={{ gap: 10 }}>
            {role ? <Badge>{role === "patient" ? "Пациент" : role === "doctor" ? "Врач" : "Админ"}</Badge> : null}
            <Button
              variant="secondary"
              onClick={async () => {
                await logout();
                navigate("/login", { replace: true });
              }}
            >
              Выйти
            </Button>
          </div>
        </div>
      </div>

      <main className="container" style={{ padding: "22px 0 40px" }}>
        <Outlet />
      </main>

      <footer style={{ borderTop: "1px solid var(--border)", background: "rgba(255,255,255,0.65)" }}>
        <div className="container muted" style={{ padding: "14px 0", fontSize: 12 }}>
          Демонстрационный интерфейс для курсовой: React + TypeScript + Vite. Данные не являются медицинской тайной в
          смысле закона — используйте только тестовые профили.
        </div>
      </footer>
    </div>
  );
}
