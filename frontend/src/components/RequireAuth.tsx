import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

import { getAccessToken } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { Spinner } from "./ui";

export function RequireAuth() {
  const { ready } = useAuth();
  const location = useLocation();

  if (!ready) return <Spinner />;

  if (!getAccessToken()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
