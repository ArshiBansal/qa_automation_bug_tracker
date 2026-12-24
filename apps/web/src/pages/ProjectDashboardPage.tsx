import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import type { AuthUser, ProjectDashboard } from "../types";

interface Props {
  user: AuthUser;
  onSignOut: () => void;
}

const statuses = ["Open", "In Progress", "Resolved", "Closed"] as const;
const priorities = ["Critical", "High", "Medium", "Low"] as const;

export default function ProjectDashboardPage({ user, onSignOut }: Props) {
  const { projectId } = useParams();
  const [dashboard, setDashboard] = useState<ProjectDashboard | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    if (!projectId) return;
    const currentRequestId = ++requestId.current;
    setDashboard(null);
    setLoading(true);
    setError("");
    try {
      const response = await api.request<ProjectDashboard>(`/api/projects/${projectId}/dashboard`);
      if (currentRequestId === requestId.current) setDashboard(response);
    } catch (loadError) {
      if (currentRequestId === requestId.current) {
        setError(loadError instanceof Error ? loadError.message : "Unable to load the project dashboard.");
      }
    } finally {
      if (currentRequestId === requestId.current) setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void load();
    return () => { requestId.current += 1; };
  }, [load]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="topbar-brand" to="/projects">Bug Tracker</Link>
        <div className="account-actions">
          <span>{user.email} · {user.role}</span>
          <button type="button" className="secondary" onClick={onSignOut}>Sign out</button>
        </div>
      </header>
      <main className="content">
        <div className="page-heading">
          <div>
            <Link className="back-link" to="/projects">← Projects</Link>
            <p className="eyebrow">Project overview</p>
            <h1>{dashboard?.project.name ?? "Project dashboard"}</h1>
          </div>
          {projectId && <Link className="card-link" to={`/projects/${projectId}/issues`}>View issues →</Link>}
        </div>
        {loading ? (
          <p className="loading-status" role="status" aria-live="polite">Loading project dashboard...</p>
        ) : error ? (
          <section className="panel dashboard-error" aria-labelledby="dashboard-error-title">
            <h2 id="dashboard-error-title">Dashboard unavailable</h2>
            <p className="form-error" role="alert">{error}</p>
            <button type="button" onClick={() => void load()}>Try again</button>
          </section>
        ) : dashboard ? (
          <>
            <section className="dashboard-summary" aria-label="Issue summary">
              <article className="panel metric-card">
                <h2>Total issues</h2>
                <p>{dashboard.summary.total_issues}</p>
              </article>
              <article className="panel metric-card">
                <h2>Open issues</h2>
                <p>{dashboard.summary.open_issues}</p>
              </article>
              <article className="panel metric-card">
                <h2>Overdue issues</h2>
                <p>{dashboard.summary.overdue_issues}</p>
              </article>
            </section>
            <div className="dashboard-columns">
              <section className="panel" aria-labelledby="status-breakdown">
                <h2 id="status-breakdown">Issues by status</h2>
                <dl className="dashboard-breakdown">
                  {statuses.map((status) => (
                    <div key={status}><dt>{status}</dt><dd>{dashboard.byStatus[status]}</dd></div>
                  ))}
                </dl>
              </section>
              <section className="panel" aria-labelledby="priority-breakdown">
                <h2 id="priority-breakdown">Issues by priority</h2>
                <dl className="dashboard-breakdown">
                  {priorities.map((priority) => (
                    <div key={priority}><dt>{priority}</dt><dd>{dashboard.byPriority[priority]}</dd></div>
                  ))}
                </dl>
              </section>
            </div>
            <section className="panel dashboard-activity" aria-labelledby="recent-activity">
              <h2 id="recent-activity">Recent activity</h2>
              {!dashboard.recentActivity.length ? (
                <p className="empty-state">No issue activity has been recorded yet.</p>
              ) : (
                <ol className="history">
                  {dashboard.recentActivity.map((activity, index) => (
                    <li key={`${activity.issue_key}-${activity.field_name}-${activity.created_at}-${index}`}>
                      <strong>{activity.issue_key}</strong> · {activity.title} — {activity.field_name}
                      {activity.new_value !== null && <>: {activity.new_value}</>}
                      <small>
                        {activity.actor_name ?? "System"} · {new Date(activity.created_at).toLocaleString()}
                      </small>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </>
        ) : (
          <p className="empty-state">No dashboard data is available.</p>
        )}
      </main>
    </div>
  );
}
