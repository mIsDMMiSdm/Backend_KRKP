import React, { useEffect, useState } from "react";

import { apiFetch, readJson } from "../api/client";
import { Badge, Button, Card, PageHeader, Spinner } from "../components/ui";

type AppointmentRow = {
  appointment_id: string;
  status: string;
  user: { name: string; surname: string; patronymic: string; room_number: string };
  date: string;
  service: string;
};

export function DoctorWorkspacePage() {
  const [rows, setRows] = useState<AppointmentRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function reload() {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch("/appointments/doctor");
      if (!res.ok) throw new Error("Не удалось загрузить записи.");
      const data = (await readJson(res)) as { appointments: AppointmentRow[] };
      setRows(data.appointments ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
  }, []);

  async function act(appointmentId: string, path: string, method: "POST" | "DELETE") {
    setBusyId(appointmentId);
    try {
      const res = await apiFetch(path, { method });
      if (!res.ok) throw new Error("Операция не выполнена.");
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <Spinner />;

  return (
    <div className="vstack" style={{ gap: 12 }}>
      <PageHeader title="Расписание приёмов" subtitle="Подтверждение, старт, завершение и отмена — в рамках вашей роли врача." />

      {error ? (
        <Card>
          <div style={{ fontWeight: 900, color: "var(--danger)" }}>{error}</div>
        </Card>
      ) : null}

      <div className="vstack" style={{ gap: 12 }}>
        {rows.map((a) => (
          <Card key={a.appointment_id}>
            <div className="hstack" style={{ justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
              <div className="vstack" style={{ gap: 6, minWidth: 260 }}>
                <div style={{ fontWeight: 950, letterSpacing: "-0.02em" }}>
                  {a.user.surname} {a.user.name} {a.user.patronymic}
                </div>
                <div className="muted" style={{ fontWeight: 750 }}>
                  {new Date(a.date).toLocaleString()} · каб. {a.user.room_number || "—"} · {a.service || "услуга не указана"}
                </div>
                <Badge>статус: {a.status}</Badge>
              </div>

              <div className="hstack" style={{ flexWrap: "wrap", justifyContent: "flex-end" }}>
                <Button
                  variant="secondary"
                  disabled={busyId !== null}
                  onClick={() => act(a.appointment_id, `/appointments/${a.appointment_id}/confirm`, "POST")}
                >
                  Подтвердить
                </Button>
                <Button
                  variant="secondary"
                  disabled={busyId !== null}
                  onClick={() => act(a.appointment_id, `/appointments/${a.appointment_id}/start`, "POST")}
                >
                  Начать
                </Button>
                <Button
                  variant="secondary"
                  disabled={busyId !== null}
                  onClick={() => act(a.appointment_id, `/appointments/${a.appointment_id}/end`, "POST")}
                >
                  Завершить
                </Button>
                <Button
                  variant="danger"
                  disabled={busyId !== null}
                  onClick={() => act(a.appointment_id, `/appointments/${a.appointment_id}/cancel`, "DELETE")}
                >
                  Отменить
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {!loading && rows.length === 0 ? (
        <div className="muted" style={{ fontWeight: 750 }}>
          Записей пока нет.
        </div>
      ) : null}
    </div>
  );
}
