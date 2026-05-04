const API_BASE = import.meta.env.VITE_API_BASE ?? "";

const STORAGE_KEY = "accessToken";

export function getAccessToken(): string | null {
  return localStorage.getItem(STORAGE_KEY);
}

export function setAccessToken(token: string | null): void {
  if (!token) localStorage.removeItem(STORAGE_KEY);
  else localStorage.setItem(STORAGE_KEY, token);
}

export type UserRole = "patient" | "doctor" | "admin";

export async function detectRole(): Promise<UserRole> {
  const token = getAccessToken();
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const r1 = await fetch(`${API_BASE}/users/profile/patient`, {
    headers,
    credentials: "include",
  });
  if (r1.ok) return "patient";

  const r2 = await fetch(`${API_BASE}/users/profile/doctor`, {
    headers,
    credentials: "include",
  });
  if (r2.ok) return "doctor";

  return "admin";
}

export async function refreshSession(): Promise<string | null> {
  const res = await fetch(`${API_BASE}/auth/refresh`, {
    method: "POST",
    credentials: "include",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { accessToken: string };
  setAccessToken(data.accessToken);
  return data.accessToken;
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const url = `${API_BASE}${path}`;
  const reqInit: RequestInit = { ...init, headers, credentials: "include" };

  let res = await fetch(url, reqInit);
  if (res.status === 401) {
    const newToken = await refreshSession();
    if (newToken) {
      headers.set("Authorization", `Bearer ${newToken}`);
      res = await fetch(url, { ...init, headers, credentials: "include" });
    }
  }
  return res;
}

export async function readJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  if (!text) return {} as T;
  return JSON.parse(text) as T;
}
