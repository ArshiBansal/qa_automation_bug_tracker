import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import type { AuthUser, Issue } from "../types";

interface Props {
  user: AuthUser;
  onSignOut: () => void;
}

export default function IssueDetailPage({ user, onSignOut }: Props) {
  const { issueId } = useParams();
  const [issue, setIssue] = useState<Issue | null>(null);
  const [comments, setComments] = useState<Array<{ id: number; body: string; author_name: string; created_at: string }>>([]);
  const [history, setHistory] = useState<Array<{ id: number; field_name: string; old_value: string; new_value: string; actor_name: string; created_at: string }>>([]);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState<Array<{ id: number; display_name: string; membership_role: string }>>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Issue["priority"]>("Medium");
  const [severity, setSeverity] = useState<"Low" | "Medium" | "High" | "Critical" | "">("");
  const [assigneeId, setAssigneeId] = useState("");
  const [dueDate, setDueDate] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [issueResult, commentResult, historyResult] = await Promise.all([
        api.request<Issue>(`/api/issues/${issueId}`),
        api.request<{ data: typeof comments }>(`/api/issues/${issueId}/comments`),
        api.request<{ data: typeof history }>(`/api/issues/${issueId}/history`)
      ]);
      setIssue(issueResult);
      setTitle(issueResult.title);
      setDescription(issueResult.description);
      setPriority(issueResult.priority);
      setSeverity(issueResult.severity ?? "");
      setAssigneeId(issueResult.assignee_id ? String(issueResult.assignee_id) : "");
      setDueDate(issueResult.due_date ? issueResult.due_date.slice(0, 10) : "");
      setComments(commentResult.data);
      setHistory(historyResult.data);
      if (issueResult.project_id) {
        try {
          const memberResult = await api.request<{ data: typeof members }>(
            `/api/projects/${issueResult.project_id}/members`
          );
          setMembers(memberResult.data);
        } catch {
          setMembers([]);
        }
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load issue.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [issueId]);

  async function updateStatus(status: Issue["status"]) {
    setError("");
    try {
      const updated = await api.request<Issue>(`/api/issues/${issueId}`, {
        method: "PATCH",
        body: JSON.stringify({ status })
      });
      setIssue(updated);
      await load();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Unable to update status.");
    }
  }

  async function addComment(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await api.request(`/api/issues/${issueId}/comments`, {
        method: "POST",
        body: JSON.stringify({ body: comment })
      });
      setComment("");
      await load();
    } catch (commentError) {
      setError(commentError instanceof Error ? commentError.message : "Unable to add comment.");
    }
  }

  async function saveIssue(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await api.request<Issue>(`/api/issues/${issueId}`, {
        method: "PATCH",
        body: JSON.stringify({
          title,
          description,
          priority,
          severity: severity || null,
          assigneeId: assigneeId ? Number(assigneeId) : null,
          dueDate: dueDate || null
        })
      });
      await load();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Unable to update issue.");
    }
  }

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
        {loading ? <p>Loading issue...</p> : !issue ? (
          <p className="form-error" role="alert">{error || "Issue not found."}</p>
        ) : (
          <>
            <Link className="back-link" to={`/projects/${issue.project_id}/issues`}>← Issue list</Link>
            <div className="issue-header">
              <div>
                <p className="eyebrow">{issue.issue_key}</p>
                <h1>{issue.title}</h1>
              </div>
              {user.role !== "viewer" && (
                <label htmlFor="status">Status
                  <select id="status" value={issue.status} onChange={(event) => void updateStatus(event.target.value as Issue["status"])}>
                    <option>Open</option><option>In Progress</option><option>Resolved</option><option>Closed</option>
                  </select>
                </label>
              )}
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="detail-grid">
              <section className="panel">
                <h2>Description</h2>
                <p>{issue.description}</p>
                <dl>
                  <dt>Priority</dt><dd>{issue.priority}</dd>
                  <dt>Severity</dt><dd>{issue.severity || "Not set"}</dd>
                  <dt>Assignee</dt><dd>{issue.assignee_name || "Unassigned"}</dd>
                  <dt>Due date</dt><dd>{issue.due_date ? new Date(issue.due_date).toLocaleDateString() : "Not set"}</dd>
                  <dt>Updated</dt><dd>{new Date(issue.updated_at).toLocaleString()}</dd>
                </dl>
                {user.role !== "viewer" && (
                  <form className="edit-issue" onSubmit={saveIssue}>
                    <h3>Edit issue</h3>
                    <label htmlFor="edit-title">Title</label>
                    <input id="edit-title" value={title} onChange={(event) => setTitle(event.target.value)} minLength={3} maxLength={200} required />
                    <label htmlFor="edit-description">Description</label>
                    <textarea id="edit-description" value={description} onChange={(event) => setDescription(event.target.value)} minLength={10} maxLength={5000} required />
                    <label htmlFor="edit-priority">Priority</label>
                    <select id="edit-priority" value={priority} onChange={(event) => setPriority(event.target.value as Issue["priority"])}>
                      <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
                    </select>
                    <label htmlFor="edit-severity">Severity</label>
                    <select id="edit-severity" value={severity} onChange={(event) => setSeverity(event.target.value as typeof severity)}>
                      <option value="">Not set</option>
                      <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
                    </select>
                    <label htmlFor="edit-assignee">Assignee</label>
                    <select id="edit-assignee" value={assigneeId} onChange={(event) => setAssigneeId(event.target.value)}>
                      <option value="">Unassigned</option>
                      {members.map((member) => (
                        <option key={member.id} value={member.id}>{member.display_name}</option>
                      ))}
                    </select>
                    <label htmlFor="edit-due-date">Due date</label>
                    <input id="edit-due-date" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
                    <button type="submit">Save changes</button>
                  </form>
                )}
              </section>
              <aside>
                <section className="panel">
                  <h2>Comments</h2>
                  {comments.map((item) => (
                    <article className="comment" key={item.id}>
                      <strong>{item.author_name}</strong>
                      <p>{item.body}</p>
                    </article>
                  ))}
                  {!comments.length && <p>No comments yet.</p>}
                  {user.role !== "viewer" && (
                    <form onSubmit={addComment}>
                      <label htmlFor="comment">Add comment</label>
                      <textarea id="comment" value={comment} onChange={(event) => setComment(event.target.value)} minLength={1} maxLength={2000} required />
                      <button type="submit">Add comment</button>
                    </form>
                  )}
                </section>
                <section className="panel">
                  <h2>History</h2>
                  <ol className="history">
                    {history.map((item) => (
                      <li key={item.id}>
                        <strong>{item.field_name}</strong>
                        {item.old_value ? `: ${item.old_value} → ${item.new_value}` : `: ${item.new_value}`}
                        <small>{item.actor_name} · {new Date(item.created_at).toLocaleString()}</small>
                      </li>
                    ))}
                  </ol>
                </section>
              </aside>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
