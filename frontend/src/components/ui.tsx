import React from "react";

export function PageHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <header style={{ marginBottom: 18 }}>
      <h1 style={{ margin: 0, fontSize: 22, letterSpacing: "-0.02em", fontWeight: 700 }}>{title}</h1>
      {subtitle ? (
        <p className="muted" style={{ margin: "8px 0 0", maxWidth: 72 * 16 }}>
          {subtitle}
        </p>
      ) : null}
    </header>
  );
}

export function Card({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius)",
        boxShadow: "var(--shadow)",
        padding: 16,
      }}
    >
      {children}
    </div>
  );
}

export function Button({
  children,
  onClick,
  type = "button",
  variant = "primary",
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "primary" | "secondary" | "danger" | "ghost";
  disabled?: boolean;
}) {
  const palette =
    variant === "primary"
      ? { bg: "var(--primary)", fg: "#fff", border: "var(--primary)", hover: "var(--primary-hover)" }
      : variant === "danger"
        ? { bg: "var(--danger)", fg: "#fff", border: "var(--danger)", hover: "#991b1b" }
        : variant === "ghost"
          ? { bg: "transparent", fg: "var(--text)", border: "transparent", hover: "rgba(15,23,42,0.06)" }
          : { bg: "var(--surface)", fg: "var(--text)", border: "var(--border)", hover: "var(--surface-2)" };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      style={{
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.55 : 1,
        border: `1px solid ${palette.border}`,
        background: palette.bg,
        color: palette.fg,
        padding: "10px 14px",
        borderRadius: "var(--radius-sm)",
        fontWeight: 650,
        letterSpacing: "-0.01em",
      }}
      onMouseEnter={(e) => {
        if (disabled) return;
        (e.currentTarget as HTMLButtonElement).style.background = palette.hover;
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLButtonElement).style.background = palette.bg;
      }}
    >
      {children}
    </button>
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label style={{ display: "grid", gap: 8 }}>
      <span style={{ fontSize: 12, color: "var(--muted)", fontWeight: 650 }}>{label}</span>
      {children}
      {hint ? (
        <span className="muted" style={{ fontSize: 12 }}>
          {hint}
        </span>
      ) : null}
    </label>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      style={{
        width: "100%",
        padding: "11px 12px",
        borderRadius: "var(--radius-sm)",
        border: "1px solid var(--border)",
        background: "var(--surface)",
        outline: "none",
        ...(props.style ?? {}),
      }}
    />
  );
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      style={{
        width: "100%",
        padding: "10px 12px",
        borderRadius: "var(--radius-sm)",
        border: "1px solid var(--border)",
        background: "var(--surface)",
        outline: "none",
        ...(props.style ?? {}),
      }}
    />
  );
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      style={{
        width: "100%",
        padding: "11px 12px",
        borderRadius: "var(--radius-sm)",
        border: "1px solid var(--border)",
        background: "var(--surface)",
        outline: "none",
        minHeight: 110,
        resize: "vertical",
        ...(props.style ?? {}),
      }}
    />
  );
}

export function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        padding: "6px 10px",
        borderRadius: 999,
        border: "1px solid var(--border)",
        background: "var(--surface-2)",
        color: "var(--muted)",
        fontSize: 12,
        fontWeight: 700,
      }}
    >
      {children}
    </span>
  );
}

export function Spinner() {
  return (
    <div className="muted" style={{ padding: 18 }}>
      Загрузка…
    </div>
  );
}
