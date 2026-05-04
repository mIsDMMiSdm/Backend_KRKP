import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import { getAccessToken } from "./api/client";
import { useAuth } from "./auth/AuthContext";
import { AppShell } from "./components/AppShell";
import { RequireAuth } from "./components/RequireAuth";
import { RequireRole } from "./components/RequireRole";
import { Spinner } from "./components/ui";
import { AdminPage } from "./pages/AdminPage";
import { DoctorDetailPage } from "./pages/DoctorDetailPage";
import { DoctorsPage } from "./pages/DoctorsPage";
import { DoctorWorkspacePage } from "./pages/DoctorWorkspacePage";
import { LoginPage } from "./pages/LoginPage";
import { MedicalRecordCreatePage } from "./pages/MedicalRecordCreatePage";
import { MedicalRecordDetailPage } from "./pages/MedicalRecordDetailPage";
import { MedicalRecordsPage } from "./pages/MedicalRecordsPage";
import { ProfilePage } from "./pages/ProfilePage";
import { RegisterPage } from "./pages/RegisterPage";

function HomeRedirect() {
  const { ready } = useAuth();
  if (!ready) return <Spinner />;
  return <Navigate to={getAccessToken() ? "/profile" : "/login"} replace />;
}

function GuestOnly({ children }: { children: React.ReactElement }) {
  const { ready } = useAuth();
  if (!ready) return <Spinner />;
  if (getAccessToken()) return <Navigate to="/profile" replace />;
  return children;
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />

      <Route
        path="/login"
        element={
          <GuestOnly>
            <LoginPage />
          </GuestOnly>
        }
      />
      <Route
        path="/register"
        element={
          <GuestOnly>
            <RegisterPage />
          </GuestOnly>
        }
      />

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/doctors" element={<DoctorsPage />} />
          <Route path="/doctors/:doctorId" element={<DoctorDetailPage />} />
          <Route path="/records" element={<MedicalRecordsPage />} />
          <Route
            path="/records/new"
            element={
              <RequireRole roles={["doctor"]}>
                <MedicalRecordCreatePage />
              </RequireRole>
            }
          />
          <Route path="/records/:recordId" element={<MedicalRecordDetailPage />} />
          <Route
            path="/workspace"
            element={
              <RequireRole roles={["doctor"]}>
                <DoctorWorkspacePage />
              </RequireRole>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireRole roles={["admin"]}>
                <AdminPage />
              </RequireRole>
            }
          />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
