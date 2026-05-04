import React, { useEffect, useState } from "react";

import { apiFetch, getAccessToken, readJson } from "../api/client";
import { Button, Card, Field, PageHeader, TextArea, TextInput } from "../components/ui";

type DoctorProfile = {
  doctor_id: string;
  name: string;
  surname: string;
  patronymic: string;
  email: string;
  phone_number: string;
  sex: string;
  speciality: string;
};

export function MedicalRecordCreatePage() {
  const [profile, setProfile] = useState<DoctorProfile | null>(null);
  const [patientId, setPatientId] = useState("");
  const [type, setType] = useState("осмотр");
  const [description, setDescription] = useState("");
  const [recomendations, setRecomendations] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileId, setFileId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const res = await apiFetch("/users/profile/doctor");
      if (res.ok) setProfile((await readJson(res)) as DoctorProfile);
    })();
  }, []);

  return (
    <div className="vstack" style={{ gap: 12 }}>
      <PageHeader
        title="Новая медицинская запись"
        subtitle="Сначала загрузите файл (если нужно), затем сохраните запись и привяжите file_id."
      />

      <Card>
        <div className="vstack" style={{ gap: 12 }}>
          <div className="muted" style={{ fontWeight: 750 }}>
            Врач:{" "}
            <span style={{ color: "var(--text)", fontWeight: 900 }}>
              {profile ? `${profile.surname} ${profile.name}` : "…"}
            </span>
            {profile?.doctor_id ? (
              <span style={{ marginLeft: 10 }} className="muted">
                (doctor_id: {profile.doctor_id})
              </span>
            ) : null}
          </div>

          <Field label="ID пациента (UUID)">
            <TextInput value={patientId} onChange={(e) => setPatientId(e.target.value)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" />
          </Field>

          <div className="grid2">
            <Field label="Тип записи">
              <TextInput value={type} onChange={(e) => setType(e.target.value)} required />
            </Field>
            <Field label="Файл (multipart)">
              <input
                type="file"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                style={{ width: "100%", padding: "8px 0" }}
              />
            </Field>
          </div>

          <Field label="Описание">
            <TextArea value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <Field label="Рекомендации">
            <TextArea value={recomendations} onChange={(e) => setRecomendations(e.target.value)} />
          </Field>

          <div className="hstack" style={{ flexWrap: "wrap" }}>
            <Button
              variant="secondary"
              disabled={busy || !patientId || !file}
              onClick={async () => {
                if (!file) return;
                setBusy(true);
                setMsg(null);
                try {
                  const fd = new FormData();
                  fd.append("patient_id", patientId.trim());
                  fd.append("file", file);
                  const token = getAccessToken();
                  const res = await fetch("/medical-records/files", {
                    method: "POST",
                    credentials: "include",
                    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
                    body: fd,
                  });
                  if (!res.ok) throw new Error("Загрузка файла не удалась.");
                  const data = (await res.json()) as { file_id: string };
                  setFileId(data.file_id);
                  setMsg(`Файл загружен. file_id: ${data.file_id}`);
                } catch (e) {
                  setMsg(e instanceof Error ? e.message : "Ошибка");
                } finally {
                  setBusy(false);
                }
              }}
            >
              Загрузить файл
            </Button>

            <Button
              disabled={busy || !profile || !patientId.trim()}
              onClick={async () => {
                if (!profile) return;
                setBusy(true);
                setMsg(null);
                try {
                  const attached_files =
                    fileId && file
                      ? [
                          {
                            name: file.name,
                            file_id: fileId,
                          },
                        ]
                      : [];

                  const res = await apiFetch("/medical-records", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      type: type.trim(),
                      description: description.trim(),
                      recomendations: recomendations.trim(),
                      doctor_id: profile.doctor_id,
                      patient_id: patientId.trim(),
                      attached_files,
                    }),
                  });
                  if (!res.ok) throw new Error("Не удалось создать запись.");
                  setMsg("Медицинская запись создана.");
                } catch (e) {
                  setMsg(e instanceof Error ? e.message : "Ошибка");
                } finally {
                  setBusy(false);
                }
              }}
            >
              Сохранить запись
            </Button>
          </div>

          {msg ? (
            <div
              style={{
                border: "1px solid rgba(29, 78, 216, 0.18)",
                background: "var(--primary-soft)",
                color: "var(--primary)",
                padding: "10px 12px",
                borderRadius: "var(--radius-sm)",
                fontWeight: 850,
              }}
            >
              {msg}
            </div>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
