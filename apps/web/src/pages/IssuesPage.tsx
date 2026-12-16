import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import type { AuthUser, Issue } from "../types";

interface Props {
  user: AuthUser;
  onSignOut: () => void;
}

export default function IssuesPage({ user, onSignOut }: Props) {
  const { projectId } = useParams();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [newPriority, setNewPriority] = useState("Medium");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortDirection, setSortDirection] = useState("desc");
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    if (search.trim() !== debouncedSearch) {
      return () => { active = false; };
    }

    async function load() {
      try {
        const params = new URLSearchParams();
        if (debouncedSearch) params.set("search", debouncedSearch);
        if (status) params.set("status", status);
        if (priority) params.set("priority", priority);
        params.set("page", String(page));
        params.set("pageSize", "20");
        params.set("sortBy", sortBy);
        params.set("sortDirection", sortDirection);
        const response = await api.request<{ data: Issue[]; pagination: { total: number } }>(
          `/api/projects/${projectId}/issues?${params}`
        );
        if (active) {
          setIssues(response.data);
          setTotal(response.pagination.total);
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Unable to load issues.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => { active = false; };
  }, [projectId, page, sortBy, sortDirection, search, debouncedSearch, status, priority, refreshVersion]);

  async function createIssue(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await api.request(`/api/projects/${projectId}/issues`, {
        method: "POST",
        body: JSON.stringify({ title, description, priority: newPriority })
      });
      setTitle("");
      setDescription("");
      setShowCreate(false);
      setPage(1);
      setRefreshVersion((current) => current + 1);
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create issue.");
    }
  }

  const hasActiveFilters = Boolean(search.trim() || status || priority);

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
            <h1>Issues</h1>
          </div>
          {user.role !== "viewer" && (
            <button type="button" onClick={() => setShowCreate((current) => !current)}>
              {showCreate ? "Cancel" : "Create issue"}
            </button>
          )}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {showCreate && (
          <section className="panel">
            <h2>New issue</h2>
            <form onSubmit={createIssue}>
              <label htmlFor="issue-title">Title</label>
              <input id="issue-title" value={title} onChange={(event) => setTitle(event.target.value)} minLength={3} maxLength={200} required />
              <label htmlFor="issue-description">Description</label>
              <textarea id="issue-description" value={description} onChange={(event) => setDescription(event.target.value)} minLength={10} maxLength={5000} required />
              <label htmlFor="issue-priority">Priority</label>
              <select id="issue-priority" value={newPriority} onChange={(event) => setNewPriority(event.target.value)}>
                <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
              </select>
              <button type="submit">Create issue</button>
            </form>
          </section>
        )}
        <section className="filters" aria-label="Issue filters">
          <label htmlFor="search">Search</label>
          <input
            id="search"
            type="search"
            aria-label="Search"
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            placeholder="Title or description"
          />
          <label htmlFor="status-filter">Status</label>
          <select id="status-filter" aria-label="Status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">All</option>
            <option>Open</option><option>In Progress</option><option>Resolved</option><option>Closed</option>
          </select>
          <label htmlFor="priority-filter">Priority</label>
          <select id="priority-filter" aria-label="Priority" value={priority} onChange={(event) => { setPriority(event.target.value); setPage(1); }}>
            <option value="">All</option>
            <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
          </select>
          <button
            type="button"
            className="secondary"
            onClick={() => { setSearch(""); setStatus(""); setPriority(""); setPage(1); }}
            disabled={!hasActiveFilters}
          >
            Clear filters
          </button>
          <label htmlFor="sort-field">Sort</label>
          <select id="sort-field" aria-label="Sort" value={sortBy} onChange={(event) => { setPage(1); setSortBy(event.target.value); }}>
            <option value="createdAt">Created</option>
            <option value="updatedAt">Updated</option>
            <option value="title">Title</option>
            <option value="priority">Priority</option>
          </select>
          <label htmlFor="sort-direction">Direction</label>
          <select id="sort-direction" aria-label="Sort direction" value={sortDirection} onChange={(event) => { setPage(1); setSortDirection(event.target.value); }}>
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </section>
        {loading ? <p className="loading-status" role="status" aria-live="polite">Loading issues...</p> : (
          <>
            <div className="issue-table" role="table" aria-label="Issue list">
              {issues.map((issue) => (
                <Link className="issue-row" key={issue.id} to={`/issues/${issue.id}`} role="row">
                  <span className="issue-key" role="cell">{issue.issue_key}</span>
                  <span className="issue-title" role="cell">{issue.title}</span>
                  <span className={`badge status-${issue.status.toLowerCase().replaceAll(" ", "-")}`} role="cell">{issue.status}</span>
                  <span className={`badge priority-${issue.priority.toLowerCase()}`} role="cell">{issue.priority}</span>
                </Link>
              ))}
              {!issues.length && (
                <div className="empty-state">
                  <h2>{hasActiveFilters ? "No matching issues" : "No issues yet"}</h2>
                  <p>{hasActiveFilters ? "Try changing or clearing the filters." : "Create an issue to get started."}</p>
                </div>
              )}
            </div>
            <nav className="pagination" aria-label="Issue pages">
              <button type="button" className="secondary" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button>
              <span>Page {page} · {total} issue{total === 1 ? "" : "s"}</span>
              <button type="button" className="secondary" disabled={page * 20 >= total} onClick={() => setPage((current) => current + 1)}>Next</button>
            </nav>
          </>
        )}
      </main>
    </div>
  );
}
