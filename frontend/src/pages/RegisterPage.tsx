import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthContext";
import { Button, Card, Field, PageHeader, Select, TextInput } from "../components/ui";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [patronymic, setPatronymic] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [sex, setSex] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <div className="container" style={{ paddingTop: 42, maxWidth: 720 }}>
      <PageHeader title="Регистрация" subtitle="Создаётся учётная запись пациента (как в API)." />

      <Card>
        <form
          className="vstack"
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            setBusy(true);
            try {
              await register({
                name: name.trim(),
                surname: surname.trim(),
                patronymic: patronymic.trim(),
                email: email.trim(),
                phone_number: phone.trim(),
                sex: sex || undefined,
                password,
              });
              navigate("/profile", { replace: true });
            } catch (err) {
              setError(err instanceof Error ? err.message : "Ошибка");
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="grid2">
            <Field label="Имя">
              <TextInput value={name} onChange={(e) => setName(e.target.value)} required />
            </Field>
            <Field label="Фамилия">
              <TextInput value={surname} onChange={(e) => setSurname(e.target.value)} required />
            </Field>
          </div>

          <Field label="Отчество">
            <TextInput value={patronymic} onChange={(e) => setPatronymic(e.target.value)} />
          </Field>

          <div className="grid2">
            <Field label="Email">
              <TextInput value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </Field>
            <Field label="Телефон">
              <TextInput value={phone} onChange={(e) => setPhone(e.target.value)} />
            </Field>
          </div>

          <div className="grid2">
            <Field label="Пол">
              <Select value={sex} onChange={(e) => setSex(e.target.value)}>
                <option value="">Не указано</option>
                <option value="male">male</option>
                <option value="female">female</option>
                <option value="other">other</option>
              </Select>
            </Field>
            <Field label="Пароль">
              <TextInput
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                autoComplete="new-password"
                required
              />
            </Field>
          </div>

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
              {busy ? "Создаём…" : "Создать аккаунт"}
            </Button>
            <Link to="/login" className="muted" style={{ fontWeight: 650 }}>
              Уже есть аккаунт
            </Link>
          </div>
        </form>
      </Card>
    </div>
  );
}
