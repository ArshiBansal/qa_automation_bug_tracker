import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import type { AuthUser, Issue, Role } from "../types";

function formatDueDate(value: string): string {
  const datePart = value.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (!match) return new Date(value).toLocaleDateString();

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const localDate = new Date(year, month - 1, day);
  if (localDate.getFullYear() !== year || localDate.getMonth() !== month - 1 || localDate.getDate() !== day) {
    return new Date(value).toLocaleDateString();
  }
  return localDate.toLocaleDateString();
}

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
  const [members, setMembers] = useState<Array<{ id: number; display_name: string; membership_role: Role }>>([]);
  const [projectMembership, setProjectMembership] = useState<{
    issueId: string;
    role: Role | null;
  } | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Issue["priority"]>("Medium");
  const [severity, setSeverity] = useState<"Low" | "Medium" | "High" | "Critical" | "">("");
  const [reproductionSteps, setReproductionSteps] = useState("");
  const [expectedBehavior, setExpectedBehavior] = useState("");
  const [actualBehavior, setActualBehavior] = useState("");
  const [environment, setEnvironment] = useState("");
  const [browser, setBrowser] = useState("");
  const [appVersion, setAppVersion] = useState("");
  const [resolutionReason, setResolutionReason] = useState("");
  const [fixedVersion, setFixedVersion] = useState("");
  const [projectLabels, setProjectLabels] = useState<Array<{ id: number; name: string }>>([]);
  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
  const [assigneeId, setAssigneeId] = useState("");
  const [dueDate, setDueDate] = useState("");

  async function load() {
    if (!issueId) {
      setLoading(false);
      setError("Issue not found.");
      return;
    }
    const activeIssueId = issueId;
    setLoading(true);
    setError("");
    setProjectMembership(null);
    try {
      const issueResult = await api.request<Issue>(`/api/issues/${activeIssueId}`);
      const projectDetailsPromise = issueResult.project_id
        ? Promise.all([
          api.request<{ data: typeof members }>(`/api/projects/${issueResult.project_id}/members`),
          api.request<{ data: Array<{ id: number; name: string }> }>(`/api/projects/${issueResult.project_id}/labels`)
        ]).catch(() => null)
        : Promise.resolve(null);
      const [commentResult, historyResult, projectDetails] = await Promise.all([
        api.request<{ data: typeof comments }>(`/api/issues/${activeIssueId}/comments`),
        api.request<{ data: typeof history }>(`/api/issues/${activeIssueId}/history`),
        projectDetailsPromise
      ]);
      setIssue(issueResult);
      setTitle(issueResult.title);
      setDescription(issueResult.description);
      setPriority(issueResult.priority);
      setSeverity(issueResult.severity ?? "");
      setReproductionSteps(issueResult.reproduction_steps ?? "");
      setExpectedBehavior(issueResult.expected_behavior ?? "");
      setActualBehavior(issueResult.actual_behavior ?? "");
      setEnvironment(issueResult.environment ?? "");
      setBrowser(issueResult.browser ?? "");
      setAppVersion(issueResult.app_version ?? "");
      setResolutionReason(issueResult.resolution_reason ?? "");
      setFixedVersion(issueResult.fixed_version ?? "");
      setSelectedLabels(issueResult.labels ?? []);
      setAssigneeId(issueResult.assignee_id ? String(issueResult.assignee_id) : "");
      setDueDate(issueResult.due_date ? issueResult.due_date.slice(0, 10) : "");
      setComments(commentResult.data);
      setHistory(historyResult.data);
      if (issueResult.project_id) {
        if (projectDetails) {
          const [memberResult, labelResult] = projectDetails;
          setMembers(memberResult.data);
          setProjectLabels(labelResult.data);
          setProjectMembership({
            issueId: activeIssueId,
            role: memberResult.data.find((member) => member.id === user.id)?.membership_role ?? null
          });
        } else {
          setMembers([]);
          setProjectLabels([]);
          setProjectMembership({ issueId: activeIssueId, role: null });
        }
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load issue.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [issueId]);
  const projectRole = projectMembership && projectMembership.issueId === issueId ? projectMembership.role : null;
  const canWrite = projectRole === "admin" || projectRole === "member";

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
          reproductionSteps,
          expectedBehavior,
          actualBehavior,
          environment,
          browser,
          appVersion,
          resolutionReason,
          fixedVersion,
          labels: selectedLabels,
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
              {canWrite && (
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
                <section aria-label="Bug report details">
                  <h3>Bug report details</h3>
                  <dl>
                    <dt>Reproduction steps</dt><dd>{issue.reproduction_steps || "Not provided"}</dd>
                    <dt>Expected behavior</dt><dd>{issue.expected_behavior || "Not provided"}</dd>
                    <dt>Actual behavior</dt><dd>{issue.actual_behavior || "Not provided"}</dd>
                    <dt>Environment</dt><dd>{issue.environment || "Not provided"}</dd>
                    <dt>Browser</dt><dd>{issue.browser || "Not provided"}</dd>
                    <dt>App version</dt><dd>{issue.app_version || "Not provided"}</dd>
                  </dl>
                </section>
                <dl>
                  <dt>Priority</dt><dd>{issue.priority}</dd>
                  <dt>Severity</dt><dd>{issue.severity || "Not set"}</dd>
                  <dt>Resolution reason</dt><dd>{issue.resolution_reason || "Not provided"}</dd>
                  <dt>Fixed version</dt><dd>{issue.fixed_version || "Not provided"}</dd>
                  <dt>Labels</dt><dd>{issue.labels?.length ? issue.labels.join(", ") : "None"}</dd>
                  <dt>Assignee</dt><dd>{issue.assignee_name || "Unassigned"}</dd>
                  <dt>Due date</dt><dd>{issue.due_date ? formatDueDate(issue.due_date) : "Not set"}</dd>
                  <dt>Updated</dt><dd>{new Date(issue.updated_at).toLocaleString()}</dd>
                </dl>
                {canWrite && (
                  <form className="edit-issue" onSubmit={saveIssue}>
                    <h3>Edit issue</h3>
                    <label htmlFor="edit-title">Title</label>
                    <input id="edit-title" value={title} onChange={(event) => setTitle(event.target.value)} minLength={3} maxLength={200} required />
                    <label htmlFor="edit-description">Description</label>
                    <textarea id="edit-description" value={description} onChange={(event) => setDescription(event.target.value)} minLength={10} maxLength={5000} required />
                    <label htmlFor="edit-reproduction-steps">Reproduction steps (optional)</label>
                    <textarea id="edit-reproduction-steps" value={reproductionSteps} onChange={(event) => setReproductionSteps(event.target.value)} maxLength={5000} />
                    <label htmlFor="edit-expected-behavior">Expected behavior (optional)</label>
                    <textarea id="edit-expected-behavior" value={expectedBehavior} onChange={(event) => setExpectedBehavior(event.target.value)} maxLength={2000} />
                    <label htmlFor="edit-actual-behavior">Actual behavior (optional)</label>
                    <textarea id="edit-actual-behavior" value={actualBehavior} onChange={(event) => setActualBehavior(event.target.value)} maxLength={2000} />
                    <label htmlFor="edit-environment">Environment (optional)</label>
                    <textarea id="edit-environment" value={environment} onChange={(event) => setEnvironment(event.target.value)} maxLength={1000} />
                    <label htmlFor="edit-browser">Browser (optional)</label>
                    <input id="edit-browser" value={browser} onChange={(event) => setBrowser(event.target.value)} maxLength={100} />
                    <label htmlFor="edit-app-version">App version (optional)</label>
                    <input id="edit-app-version" value={appVersion} onChange={(event) => setAppVersion(event.target.value)} maxLength={100} />
                    <label htmlFor="edit-resolution-reason">Resolution reason (optional)</label>
                    <textarea id="edit-resolution-reason" value={resolutionReason} onChange={(event) => setResolutionReason(event.target.value)} maxLength={500} />
                    <label htmlFor="edit-fixed-version">Fixed version (optional)</label>
                    <input id="edit-fixed-version" value={fixedVersion} onChange={(event) => setFixedVersion(event.target.value)} maxLength={100} />
                    <fieldset>
                      <legend>Issue labels (optional, up to 10)</legend>
                      {projectLabels.map((projectLabel) => (
                        <label key={projectLabel.id}>
                          <input
                            type="checkbox"
                            checked={selectedLabels.includes(projectLabel.name)}
                            onChange={(event) => setSelectedLabels((current) => event.target.checked
                              ? [...current, projectLabel.name]
                              : current.filter((name) => name !== projectLabel.name))}
                          />
                          {projectLabel.name}
                        </label>
                      ))}
                      {!projectLabels.length && <p>No project labels are available.</p>}
                    </fieldset>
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
                  {canWrite && (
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
