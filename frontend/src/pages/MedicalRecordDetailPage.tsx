import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import { apiFetch, getAccessToken, readJson } from "../api/client";
import { Button, Card, PageHeader, Spinner } from "../components/ui";

type Detail = {
  doctor: { name: string; surname: string; patronymic: string; id: string };
  medical_entry: {
    type: string;
    conclusion: string;
    recomendations: string;
    description: string;
    id: string;
    date: string;
  };
  attached_files: Array<{ name: string; file_id: string }>;
};

async function downloadFile(fileId: string, filename: string) {
  const token = getAccessToken();
  const res = await fetch(`/internal/medical-files/${fileId}/download`, {
    credentials: "include",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!res.ok) throw new Error("Не удалось скачать файл.");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || "file";
  a.click();
  URL.revokeObjectURL(url);
}

export function MedicalRecordDetailPage() {
  const { recordId } = useParams();
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [dl, setDl] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (!recordId) return;
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch(`/medical-records/${recordId}`);
        if (!res.ok) throw new Error("Не удалось открыть запись.");
        setData((await readJson(res)) as Detail);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Ошибка");
      } finally {
        setLoading(false);
      }
    })();
  }, [recordId]);

  if (!recordId) return <div className="muted">Некорректная ссылка.</div>;
  if (loading) return <Spinner />;
  if (error || !data) {
    return (
      <Card>
        <div style={{ fontWeight: 900, color: "var(--danger)" }}>{error ?? "Нет данных"}</div>
      </Card>
    );
  }

  return (
    <div className="vstack" style={{ gap: 12 }}>
      <PageHeader title="Медицинская запись" subtitle={`ID: ${data.medical_entry.id}`} />

      <div className="grid2">
        <Card>
          <div className="vstack" style={{ gap: 10 }}>
            <div style={{ fontWeight: 950 }}>Врач</div>
            <div style={{ fontWeight: 850 }}>
              {data.doctor.surname} {data.doctor.name} {data.doctor.patronymic}
            </div>
            <div className="muted" style={{ fontSize: 12, fontWeight: 750 }}>
              doctor_id: {data.doctor.id}
            </div>
          </div>
        </Card>

        <Card>
          <div className="vstack" style={{ gap: 10 }}>
            <div style={{ fontWeight: 950 }}>Сводка</div>
            <div className="muted" style={{ fontWeight: 750 }}>
              Дата: <span style={{ color: "var(--text)", fontWeight: 900 }}>{new Date(data.medical_entry.date).toLocaleString()}</span>
            </div>
            <div className="muted" style={{ fontWeight: 750 }}>
              Тип: <span style={{ color: "var(--text)", fontWeight: 900 }}>{data.medical_entry.type}</span>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <div className="vstack" style={{ gap: 10 }}>
          <div style={{ fontWeight: 950 }}>Описание</div>
          <div style={{ lineHeight: 1.6, fontWeight: 650 }}>{data.medical_entry.description || "—"}</div>
        </div>
      </Card>

      <div className="grid2">
        <Card>
          <div className="vstack" style={{ gap: 10 }}>
            <div style={{ fontWeight: 950 }}>Заключение</div>
            <div style={{ lineHeight: 1.6, fontWeight: 650 }}>{data.medical_entry.conclusion || "—"}</div>
          </div>
        </Card>
        <Card>
          <div className="vstack" style={{ gap: 10 }}>
            <div style={{ fontWeight: 950 }}>Рекомендации</div>
            <div style={{ lineHeight: 1.6, fontWeight: 650 }}>{data.medical_entry.recomendations || "—"}</div>
          </div>
        </Card>
      </div>

      <Card>
        <div className="vstack" style={{ gap: 12 }}>
          <div style={{ fontWeight: 950 }}>Вложения</div>
          {data.attached_files.length === 0 ? (
            <div className="muted" style={{ fontWeight: 750 }}>
              Файлы не прикреплены.
            </div>
          ) : (
            <div className="vstack" style={{ gap: 10 }}>
              {data.attached_files.map((f) => (
                <div key={f.file_id} className="hstack" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
                  <div style={{ fontWeight: 850 }}>{f.name || "Файл"}</div>
                  <Button
                    variant="secondary"
                    disabled={dl === f.file_id}
                    onClick={async () => {
                      setDl(f.file_id);
                      try {
                        await downloadFile(f.file_id, f.name || "file");
                      } catch (e) {
                        alert(e instanceof Error ? e.message : "Ошибка");
                      } finally {
                        setDl(null);
                      }
                    }}
                  >
                    {dl === f.file_id ? "Скачиваем…" : "Скачать"}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
