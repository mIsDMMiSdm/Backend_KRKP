import React, { useState } from "react";

import { apiFetch } from "../api/client";
import { Button, Card, Field, PageHeader, TextArea, TextInput } from "../components/ui";

export function AdminPage() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    surname: "",
    patronymic: "",
    email: "",
    phone_number: "",
    sex: "",
    password: "",
    speciality: "",
    work_expirence: "",
    description: "",
  });

  return (
    <div className="vstack" style={{ gap: 12 }}>
      <PageHeader title="Администрирование" subtitle="Создание учётной записи врача (как в OpenAPI)." />

      <Card>
        <form
          className="vstack"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setMsg(null);
            try {
              const res = await apiFetch("/admins/doctor", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  name: form.name.trim(),
                  surname: form.surname.trim(),
                  patronymic: form.patronymic.trim(),
                  email: form.email.trim(),
                  phone_number: form.phone_number.trim(),
                  sex: form.sex || undefined,
                  password: form.password,
                  speciality: form.speciality.trim(),
                  work_expirence: form.work_expirence.trim(),
                  description: form.description.trim(),
                }),
              });
              if (!res.ok) throw new Error("Не удалось создать врача (проверьте права admin).");
              setMsg("Врач создан.");
              setForm((f) => ({ ...f, password: "" }));
            } catch (err) {
              setMsg(err instanceof Error ? err.message : "Ошибка");
            } finally {
              setBusy(false);
            }
          }}
        >
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
            <Field label="Имя">
              <TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </Field>
            <Field label="Фамилия">
              <TextInput value={form.surname} onChange={(e) => setForm({ ...form, surname: e.target.value })} required />
            </Field>
            <Field label="Отчество">
              <TextInput value={form.patronymic} onChange={(e) => setForm({ ...form, patronymic: e.target.value })} />
            </Field>
            <Field label="Email">
              <TextInput value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </Field>
            <Field label="Телефон">
              <TextInput value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} />
            </Field>
            <Field label="Пол">
              <TextInput value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value })} placeholder="male/female/…" />
            </Field>
            <Field label="Пароль">
              <TextInput
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
            </Field>
            <Field label="Специальность">
              <TextInput value={form.speciality} onChange={(e) => setForm({ ...form, speciality: e.target.value })} required />
            </Field>
            <Field label="Опыт">
              <TextInput value={form.work_expirence} onChange={(e) => setForm({ ...form, work_expirence: e.target.value })} />
            </Field>
          </div>

          <Field label="Описание">
            <TextArea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>

          {msg ? (
            <div
              style={{
                border: "1px solid rgba(15, 118, 110, 0.25)",
                background: "var(--teal-soft)",
                color: "var(--teal)",
                padding: "10px 12px",
                borderRadius: "var(--radius-sm)",
                fontWeight: 850,
              }}
            >
              {msg}
            </div>
          ) : null}

          <Button type="submit" disabled={busy}>
            {busy ? "Создаём…" : "Создать врача"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
