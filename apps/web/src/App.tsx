import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { useState } from "react";
import LoginPage from "./pages/LoginPage";
import ProjectsPage from "./pages/ProjectsPage";
import IssuesPage from "./pages/IssuesPage";
import IssueDetailPage from "./pages/IssueDetailPage";
import ProjectDashboardPage from "./pages/ProjectDashboardPage";
import type { AuthUser } from "./types";

function isAuthUser(value: unknown): value is AuthUser {
  return typeof value === "object" && value !== null &&
    "id" in value && typeof value.id === "number" && Number.isInteger(value.id) && value.id > 0 &&
    "email" in value && typeof value.email === "string" && value.email.trim().length > 0 &&
    "role" in value && (value.role === "admin" || value.role === "member" || value.role === "viewer");
}

function clearStoredSession() {
  for (const key of ["bugtracker_token", "bugtracker_user"]) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Storage may be unavailable; the app still starts signed out.
    }
  }
}

function loadStoredUser(): AuthUser | null {
  try {
    const saved = localStorage.getItem("bugtracker_user");
    if (!saved) {
      clearStoredSession();
      return null;
    }
    const parsed: unknown = JSON.parse(saved);
    if (isAuthUser(parsed)) return parsed;
    clearStoredSession();
  } catch {
    clearStoredSession();
  }
  return null;
}

export default function App() {
  const navigate = useNavigate();
  const [user, setUser] = useState<AuthUser | null>(loadStoredUser);

  function signOut() {
    localStorage.removeItem("bugtracker_token");
    localStorage.removeItem("bugtracker_user");
    setUser(null);
    navigate("/login");
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/projects" replace /> : <LoginPage onLogin={setUser} />} />
      <Route path="/projects" element={user ? (
        <ProjectsPage user={user} onSignOut={signOut} />
      ) : <Navigate to="/login" replace />} />
      <Route path="/projects/:projectId/dashboard" element={user ? (
        <ProjectDashboardPage user={user} onSignOut={signOut} />
      ) : <Navigate to="/login" replace />} />
      <Route path="/projects/:projectId/issues" element={user ? (
        <IssuesPage user={user} onSignOut={signOut} />
      ) : <Navigate to="/login" replace />} />
      <Route path="/issues/:issueId" element={user ? (
        <IssueDetailPage user={user} onSignOut={signOut} />
      ) : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to={user ? "/projects" : "/login"} replace />} />
    </Routes>
  );
}
