import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { useState } from "react";
import LoginPage from "./pages/LoginPage";
import ProjectsPage from "./pages/ProjectsPage";
import IssuesPage from "./pages/IssuesPage";
import IssueDetailPage from "./pages/IssueDetailPage";
import ProjectDashboardPage from "./pages/ProjectDashboardPage";
import type { AuthUser } from "./types";

export default function App() {
  const navigate = useNavigate();
  const [user, setUser] = useState<AuthUser | null>(() => {
    const saved = localStorage.getItem("bugtracker_user");
    return saved ? JSON.parse(saved) : null;
  });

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
