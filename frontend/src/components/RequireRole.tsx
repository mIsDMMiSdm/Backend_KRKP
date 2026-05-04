import React from "react";
import { Navigate } from "react-router-dom";

import type { UserRole } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { Spinner } from "./ui";

export function RequireRole({ roles, children }: { roles: UserRole[]; children: React.ReactElement }) {
  const { ready, role } = useAuth();

  if (!ready) return <Spinner />;
  if (!role || !roles.includes(role)) {
    return <Navigate to="/profile" replace />;
  }

  return children;
}
