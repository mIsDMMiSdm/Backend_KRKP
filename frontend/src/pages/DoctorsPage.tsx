import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { apiFetch, readJson } from "../api/client";
import { Button, Card, Field, PageHeader, TextInput } from "../components/ui";

type DoctorSearchItem = {
  name: string;
  surname: string;
  patronymic: string;
  work_expirence: string;
  photo: string;
  uuid: string;
};

export function DoctorsPage() {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<DoctorSearchItem[]>([]);

  const query = useMemo(() => new URLSearchParams(), []);
  query.set("params", q); // not used until search

  async function runSearch() {
    setBusy(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (q.trim()) qs.set("params", q.trim());
      const res = await apiFetch(`/users/doctors/search?${qs.toString()}`);
      if (!res.ok) throw new Error("Не удалось получить список врачей.");
      const data = (await readJson(res)) as { doctors: DoctorSearchItem[] };
      setItems(data.doctors ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title="Врачи" subtitle="Поиск по ФИО, специальности и ключевым словам из карточки врача." />

      <Card>
        <div className="vstack">
          <div className="hstack" style={{ alignItems: "flex-end", flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 360px" }}>
              <Field label="Запрос" hint="Например: терапевт, кардиолог, фамилия.">
                <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Введите текст…" />
              </Field>
            </div>
            <Button onClick={runSearch} disabled={busy}>
              {busy ? "Ищем…" : "Найти"}
            </Button>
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
        </div>
      </Card>

      <div style={{ height: 14 }} />

      <div className="grid2">
        {items.map((d) => (
          <Card key={d.uuid}>
            <div className="hstack" style={{ justifyContent: "space-between", gap: 14 }}>
              <div className="vstack" style={{ gap: 6 }}>
                <div style={{ fontWeight: 850, letterSpacing: "-0.02em" }}>
                  {d.surname} {d.name} {d.patronymic}
                </div>
                <div className="muted" style={{ fontSize: 13, fontWeight: 650 }}>
                  Опыт: {d.work_expirence || "—"}
                </div>
                <Link to={`/doctors/${d.uuid}`} style={{ color: "var(--primary)", fontWeight: 800 }}>
                  Открыть карточку →
                </Link>
              </div>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 14,
                  border: "1px solid var(--border)",
                  background: "var(--surface-2)",
                  overflow: "hidden",
                  flex: "0 0 auto",
                }}
              >
                {d.photo ? (
                  <img src={d.photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  <div className="muted" style={{ fontSize: 12, padding: 10, fontWeight: 800 }}>
                    Нет фото
                  </div>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {!busy && items.length === 0 ? (
        <div className="muted" style={{ marginTop: 14, fontWeight: 650 }}>
          Пока пусто: нажмите «Найти», чтобы загрузить список (или уточните запрос).
        </div>
      ) : null}
    </div>
  );
}
