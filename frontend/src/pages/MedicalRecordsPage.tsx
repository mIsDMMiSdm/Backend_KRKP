import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { apiFetch, readJson } from "../api/client";
import { Card, PageHeader, Spinner } from "../components/ui";

type MedicalListItem = {
  doctor: { name: string; surname: string; patronymic: string; uuid: string };
  medical_entry: { type: string; conclusion: string; uuid: string; date: string };
};

export function MedicalRecordsPage() {
  const [items, setItems] = useState<MedicalListItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch("/medical-records");
        if (!res.ok) throw new Error("Не удалось загрузить список.");
        const data = (await readJson(res)) as { medical_entries: MedicalListItem[] };
        setItems(data.medical_entries ?? []);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Ошибка");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader title="Медицинские записи" subtitle="Краткие карточки: тип, заключение, дата, врач." />

      {error ? (
        <Card>
          <div style={{ fontWeight: 850, color: "var(--danger)" }}>{error}</div>
        </Card>
      ) : null}

      <div className="vstack" style={{ gap: 12 }}>
        {items.map((row) => (
          <Card key={row.medical_entry.uuid}>
            <div className="hstack" style={{ justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
              <div className="vstack" style={{ gap: 6 }}>
                <div style={{ fontWeight: 950, letterSpacing: "-0.02em" }}>{row.medical_entry.type}</div>
                <div className="muted" style={{ fontWeight: 700 }}>
                  {row.doctor.surname} {row.doctor.name} {row.doctor.patronymic}
                </div>
                <div style={{ lineHeight: 1.45, fontWeight: 650 }}>{row.medical_entry.conclusion || "—"}</div>
                <div className="muted" style={{ fontSize: 12, fontWeight: 750 }}>
                  {new Date(row.medical_entry.date).toLocaleString()}
                </div>
              </div>
              <Link to={`/records/${row.medical_entry.uuid}`} style={{ color: "var(--primary)", fontWeight: 900 }}>
                Подробнее →
              </Link>
            </div>
          </Card>
        ))}
      </div>

      {!loading && items.length === 0 ? (
        <div className="muted" style={{ marginTop: 12, fontWeight: 750 }}>
          Пока нет записей (или у вас нет доступа к списку в текущей роли).
        </div>
      ) : null}
    </div>
  );
}
