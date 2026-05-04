import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";

import { useAuth } from "../auth/AuthContext";
import { Button, Card, Field, PageHeader, TextInput } from "../components/ui";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/profile";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <div className="container" style={{ paddingTop: 42, maxWidth: 520 }}>
      <PageHeader
        title="Вход"
        subtitle="Строгий интерфейс для работы с медицинскими записями: доступ по ролям, аккуратная навигация."
      />

      <Card>
        <form
          className="vstack"
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            setBusy(true);
            try {
              await login(email.trim(), password);
              navigate(from, { replace: true });
            } catch (err) {
              setError(err instanceof Error ? err.message : "Ошибка");
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field label="Email">
            <TextInput value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </Field>
          <Field label="Пароль">
            <TextInput
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              autoComplete="current-password"
              required
            />
          </Field>

          {error ? (
            <div
              style={{
                border: "1px solid rgba(185, 28, 28, 0.25)",
                background: "var(--danger-soft)",
                color: "var(--danger)",
                padding: "10px 12px",
                borderRadius: "var(--radius-sm)",
                fontSize: 13,
                fontWeight: 650,
              }}
            >
              {error}
            </div>
          ) : null}

          <div className="hstack" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
            <Button type="submit" disabled={busy}>
              {busy ? "Входим…" : "Войти"}
            </Button>
            <Link to="/register" className="muted" style={{ fontWeight: 650 }}>
              Регистрация пациента
            </Link>
          </div>
        </form>
      </Card>
    </div>
  );
}
