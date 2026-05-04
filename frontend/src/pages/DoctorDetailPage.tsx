import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";

import { apiFetch, readJson } from "../api/client";
import { Badge, Button, Card, Field, PageHeader, Spinner, TextInput } from "../components/ui";

type DoctorDetails = {
  doctor: {
    name: string;
    surname: string;
    patronymic: string;
    specialty: string;
    work_expirence: string;
    description: string;
    photo: string;
  };
  services: Array<{ id: number; name: string; price: number; available_slots: string[] }>;
};

export function DoctorDetailPage() {
  const { doctorId } = useParams();

  const [details, setDetails] = useState<DoctorDetails | null>(null);
  const [error, setError] = useState<string | null>(null);

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [date, setDate] = useState(today);
  const [service, setService] = useState("");

  const [slots, setSlots] = useState<string[]>([]);
  const [slotBusy, setSlotBusy] = useState(false);

  const [bookBusy, setBookBusy] = useState(false);
  const [bookMsg, setBookMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setError(null);
      if (!doctorId) return;
      try {
        const res = await apiFetch(`/users/doctors/${doctorId}/details`);
        if (!res.ok) throw new Error("Не удалось загрузить карточку врача.");
        setDetails((await readJson(res)) as DoctorDetails);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Ошибка");
      }
    })();
  }, [doctorId]);

  const loadSlots = useCallback(async () => {
    if (!doctorId) return;
    setSlotBusy(true);
    setBookMsg(null);
    try {
      const qs = new URLSearchParams({ date });
      if (service.trim()) qs.set("service", service.trim());
      const res = await apiFetch(`/users/doctors/${doctorId}/calendar?${qs.toString()}`);
      if (!res.ok) throw new Error("Не удалось загрузить слоты.");
      const data = (await readJson(res)) as { available_slots: string[] };
      setSlots(data.available_slots ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setSlotBusy(false);
    }
  }, [doctorId, date, service]);

  useEffect(() => {
    if (!details) return;
    void loadSlots();
  }, [details, loadSlots]);

  if (!doctorId) return <div className="muted">Некорректная ссылка.</div>;

  if (!details && !error) return <Spinner />;
  if (error && !details) {
    return (
      <Card>
        <div style={{ fontWeight: 800 }}>{error}</div>
      </Card>
    );
  }
  if (!details) return null;

  return (
    <div className="vstack" style={{ gap: 14 }}>
      <PageHeader
        title={`${details.doctor.surname} ${details.doctor.name}`}
        subtitle={details.doctor.specialty}
      />

      <div className="grid2">
        <Card>
          <div className="vstack" style={{ gap: 10 }}>
            <div className="hstack" style={{ justifyContent: "space-between" }}>
              <div style={{ fontWeight: 900, letterSpacing: "-0.02em" }}>О враче</div>
              <Badge>опыт: {details.doctor.work_expirence || "—"}</Badge>
            </div>
            <div className="muted" style={{ lineHeight: 1.55, fontWeight: 650 }}>
              {details.doctor.description || "Описание не заполнено."}
            </div>
          </div>
        </Card>

        <Card>
          <div className="vstack" style={{ gap: 10 }}>
            <div style={{ fontWeight: 900, letterSpacing: "-0.02em" }}>Услуги</div>
            <div style={{ border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead style={{ background: "var(--surface-2)" }}>
                  <tr>
                    <th style={{ textAlign: "left", padding: "10px 12px", color: "var(--muted)" }}>Услуга</th>
                    <th style={{ textAlign: "right", padding: "10px 12px", color: "var(--muted)" }}>Цена</th>
                  </tr>
                </thead>
                <tbody>
                  {details.services.map((s) => (
                    <tr key={s.id} style={{ borderTop: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px 12px", fontWeight: 750 }}>{s.name}</td>
                      <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 800 }}>
                        {s.price.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <div className="vstack" style={{ gap: 12 }}>
          <div style={{ fontWeight: 900, letterSpacing: "-0.02em" }}>Запись на приём</div>

          <div className="grid2">
            <Field label="Дата">
              <TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Услуга (опционально)" hint="Фильтр по точному названию услуги.">
              <TextInput value={service} onChange={(e) => setService(e.target.value)} placeholder="Например: Консультация" />
            </Field>
          </div>

          <div className="hstack" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
            <div className="muted" style={{ fontSize: 12, fontWeight: 700 }}>
              Слоты пересчитываются автоматически при изменении даты/услуги.
            </div>
            <Button variant="secondary" onClick={loadSlots} disabled={slotBusy}>
              {slotBusy ? "Обновляем…" : "Обновить слоты"}
            </Button>
          </div>

          {bookMsg ? (
            <div
              style={{
                border: "1px solid rgba(15, 118, 110, 0.25)",
                background: "var(--teal-soft)",
                color: "var(--teal)",
                padding: "10px 12px",
                borderRadius: "var(--radius-sm)",
                fontSize: 13,
                fontWeight: 800,
              }}
            >
              {bookMsg}
            </div>
          ) : null}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
              gap: 10,
            }}
          >
            {slots.map((iso) => (
              <button
                key={iso}
                type="button"
                onClick={async () => {
                  setBookBusy(true);
                  setBookMsg(null);
                  try {
                    const res = await apiFetch("/appointments", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ date: iso, doctor_id: doctorId }),
                    });
                    if (!res.ok) throw new Error("Не удалось создать запись.");
                    setBookMsg("Запись создана. Дальнейшие действия — у врача (подтверждение/приём).");
                  } catch (e) {
                    setBookMsg(e instanceof Error ? e.message : "Ошибка");
                  } finally {
                    setBookBusy(false);
                  }
                }}
                disabled={bookBusy}
                style={{
                  cursor: bookBusy ? "not-allowed" : "pointer",
                  textAlign: "left",
                  borderRadius: 12,
                  border: "1px solid var(--border)",
                  background: "var(--surface)",
                  padding: "12px 12px",
                  boxShadow: "0 10px 22px rgba(15, 23, 42, 0.04)",
                }}
              >
                <div style={{ fontWeight: 900 }}>{new Date(iso).toLocaleString()}</div>
                <div className="muted" style={{ marginTop: 6, fontSize: 12, fontWeight: 750 }}>
                  Нажмите, чтобы записаться
                </div>
              </button>
            ))}
          </div>

          {!slotBusy && slots.length === 0 ? (
            <div className="muted" style={{ fontWeight: 700 }}>
              На выбранную дату свободных слотов не найдено.
            </div>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
