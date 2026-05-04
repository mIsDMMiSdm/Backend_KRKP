import React, { useEffect, useMemo, useState } from "react";

import { apiFetch, readJson } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { Button, Card, Field, PageHeader, Select, Spinner, TextInput } from "../components/ui";

type PatientProfile = {
  name: string;
  surname: string;
  patronymic: string;
  email: string;
  phone_number: string;
  sex: string;
};

type DoctorProfile = PatientProfile & { speciality: string };

export function ProfilePage() {
  const { ready, role, refreshRole } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    surname: "",
    patronymic: "",
    phone_number: "",
    sex: "",
  });

  const title = useMemo(() => {
    if (role === "doctor") return "Профиль врача";
    if (role === "admin") return "Профиль администратора";
    return "Профиль пациента";
  }, [role]);

  useEffect(() => {
    if (!ready) return;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const currentRole = await refreshRole();
        const path = currentRole === "doctor" ? "/users/profile/doctor" : "/users/profile/patient";
        const res = await apiFetch(path);
        if (!res.ok) {
          // админ: оба профиля могут быть недоступны — покажем заглушку
          if (currentRole === "admin") {
            setForm({ name: "", surname: "", patronymic: "", phone_number: "", sex: "" });
            return;
          }
          throw new Error("Не удалось загрузить профиль.");
        }
        const data = (await readJson(res)) as DoctorProfile | PatientProfile;
        setForm({
          name: data.name ?? "",
          surname: data.surname ?? "",
          patronymic: data.patronymic ?? "",
          phone_number: data.phone_number ?? "",
          sex: data.sex ?? "",
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Ошибка");
      } finally {
        setLoading(false);
      }
    })();
  }, [ready, refreshRole]);

  if (!ready || loading) return <Spinner />;

  return (
    <div>
      <PageHeader title={title} subtitle="Обновление контактных данных. Email меняется только через поддержку." />

      {role === "admin" ? (
        <Card>
          <div className="muted" style={{ fontWeight: 650 }}>
            Для роли администратора отдельного «паспортного» профиля в API нет — используйте админ‑раздел и Django Admin
            при необходимости.
          </div>
        </Card>
      ) : (
        <Card>
          <form
            className="vstack"
            onSubmit={async (e) => {
              e.preventDefault();
              setSaving(true);
              setError(null);
              try {
                const res = await apiFetch("/users/profile", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    name: form.name.trim(),
                    surname: form.surname.trim(),
                    patronymic: form.patronymic.trim(),
                    phone_number: form.phone_number.trim(),
                    sex: form.sex || undefined,
                  }),
                });
                if (!res.ok) throw new Error("Не удалось сохранить.");
              } catch (err) {
                setError(err instanceof Error ? err.message : "Ошибка");
              } finally {
                setSaving(false);
              }
            }}
          >
            <div className="grid2">
              <Field label="Имя">
                <TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </Field>
              <Field label="Фамилия">
                <TextInput
                  value={form.surname}
                  onChange={(e) => setForm({ ...form, surname: e.target.value })}
                  required
                />
              </Field>
            </div>

            <Field label="Отчество">
              <TextInput value={form.patronymic} onChange={(e) => setForm({ ...form, patronymic: e.target.value })} />
            </Field>

            <div className="grid2">
              <Field label="Телефон">
                <TextInput
                  value={form.phone_number}
                  onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                />
              </Field>
              <Field label="Пол">
                <Select value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value })}>
                  <option value="">Не указано</option>
                  <option value="male">male</option>
                  <option value="female">female</option>
                  <option value="other">other</option>
                </Select>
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

            <div className="hstack">
              <Button type="submit" disabled={saving}>
                {saving ? "Сохраняем…" : "Сохранить"}
              </Button>
              <span className="muted" style={{ fontSize: 12, fontWeight: 650 }}>
                Поля врача (специальность) через API профиля не меняются.
              </span>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
