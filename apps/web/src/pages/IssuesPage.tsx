import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import type { AuthUser, Issue, Role } from "../types";

interface Props {
  user: AuthUser;
  onSignOut: () => void;
}

export default function IssuesPage({ user, onSignOut }: Props) {
  const { projectId } = useParams();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [projectMembership, setProjectMembership] = useState<{ projectId: string; role: Role | null } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [newAssigneeId, setNewAssigneeId] = useState("");
  const [members, setMembers] = useState<Array<{ id: number; display_name: string; membership_role: Role }>>([]);
  const [label, setLabel] = useState("");
  const [projectLabels, setProjectLabels] = useState<Array<{ id: number; name: string }>>([]);
  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
  const [newLabel, setNewLabel] = useState("");
  const [savedFilters, setSavedFilters] = useState<Array<{
    id: number;
    name: string;
    filters: {
      search?: string;
      status?: Issue["status"];
      priority?: Issue["priority"];
      assigneeId?: number;
      label?: string;
      sortBy?: string;
      sortDirection?: string;
    };
  }>>([]);
  const [filterName, setFilterName] = useState("");
  const [selectedFilterId, setSelectedFilterId] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [newPriority, setNewPriority] = useState("Medium");
  const [reproductionSteps, setReproductionSteps] = useState("");
  const [expectedBehavior, setExpectedBehavior] = useState("");
  const [actualBehavior, setActualBehavior] = useState("");
  const [environment, setEnvironment] = useState("");
  const [browser, setBrowser] = useState("");
  const [appVersion, setAppVersion] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortDirection, setSortDirection] = useState("desc");
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let active = true;
    if (!projectId) return () => { active = false; };
    async function loadTriageOptions() {
      try {
        const [labelsResponse, filtersResponse] = await Promise.all([
          api.request<{ data: Array<{ id: number; name: string }> }>(`/api/projects/${projectId}/labels`),
          api.request<{ data: typeof savedFilters }>(`/api/projects/${projectId}/issue-filters`)
        ]);
        if (active) {
          setProjectLabels(labelsResponse.data);
          setSavedFilters(filtersResponse.data);
        }
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load issue filters.");
      }
    }
    void loadTriageOptions();
    return () => { active = false; };
  }, [projectId, refreshVersion]);

  useEffect(() => {
    let active = true;
    if (!projectId) return () => { active = false; };
    const activeProjectId = projectId;

    async function loadProjectRole() {
      try {
        const response = await api.request<{
          data: typeof members;
        }>(`/api/projects/${activeProjectId}/members`);
        if (active) {
          setMembers(response.data);
          setProjectMembership({
            projectId: activeProjectId,
            role: response.data.find((member) => member.id === user.id)?.membership_role ?? null
          });
        }
      } catch {
        if (active) {
          setMembers([]);
          setProjectMembership({ projectId: activeProjectId, role: null });
        }
      }
    }

    void loadProjectRole();
    return () => { active = false; };
  }, [projectId, user.id]);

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
        if (assigneeId) params.set("assigneeId", assigneeId);
        if (label) params.set("label", label);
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
  }, [projectId, page, sortBy, sortDirection, search, debouncedSearch, status, priority, assigneeId, label, refreshVersion]);

  async function createIssue(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await api.request(`/api/projects/${projectId}/issues`, {
        method: "POST",
        body: JSON.stringify({
          title,
          description,
          priority: newPriority,
          assigneeId: newAssigneeId ? Number(newAssigneeId) : null,
          reproductionSteps,
          expectedBehavior,
          actualBehavior,
          environment,
          browser,
          appVersion,
          labels: selectedLabels
        })
      });
      setTitle("");
      setDescription("");
      setNewAssigneeId("");
      setReproductionSteps("");
      setExpectedBehavior("");
      setActualBehavior("");
      setEnvironment("");
      setBrowser("");
      setAppVersion("");
      setSelectedLabels([]);
      setShowCreate(false);
      setPage(1);
      setRefreshVersion((current) => current + 1);
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create issue.");
    }
  }

  async function createProjectLabel(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const created = await api.request<{ id: number; name: string }>(`/api/projects/${projectId}/labels`, {
        method: "POST",
        body: JSON.stringify({ name: newLabel })
      });
      setProjectLabels((current) => [...current, created].sort((left, right) => left.name.localeCompare(right.name)));
      setNewLabel("");
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create label.");
    }
  }

  async function deleteProjectLabel(labelId: number, name: string) {
    setError("");
    try {
      await api.request(`/api/projects/${projectId}/labels/${labelId}`, { method: "DELETE" });
      setProjectLabels((current) => current.filter((projectLabel) => projectLabel.id !== labelId));
      setSelectedLabels((current) => current.filter((selected) => selected !== name));
      if (label === name) setLabel("");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete label.");
    }
  }

  async function saveFilter(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const result = await api.request<(typeof savedFilters)[number]>(`/api/projects/${projectId}/issue-filters`, {
        method: "POST",
        body: JSON.stringify({
          name: filterName,
          filters: {
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(status ? { status } : {}),
            ...(priority ? { priority } : {}),
            ...(assigneeId ? { assigneeId: Number(assigneeId) } : {}),
            ...(label ? { label } : {}),
            sortBy,
            sortDirection
          }
        })
      });
      setSavedFilters((current) => [...current, result].sort((left, right) => left.name.localeCompare(right.name)));
      setFilterName("");
      setSelectedFilterId(String(result.id));
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save issue filter.");
    }
  }

  function applySavedFilter(filterId: string) {
    setSelectedFilterId(filterId);
    const saved = savedFilters.find((item) => String(item.id) === filterId);
    if (!saved) return;
    setSearch(saved.filters.search ?? "");
    setStatus(saved.filters.status ?? "");
    setPriority(saved.filters.priority ?? "");
    setAssigneeId(saved.filters.assigneeId ? String(saved.filters.assigneeId) : "");
    setLabel(saved.filters.label ?? "");
    setSortBy(saved.filters.sortBy ?? "createdAt");
    setSortDirection(saved.filters.sortDirection ?? "desc");
    setPage(1);
  }

  async function deleteSavedFilter() {
    if (!selectedFilterId) return;
    setError("");
    try {
      await api.request(`/api/projects/${projectId}/issue-filters/${selectedFilterId}`, { method: "DELETE" });
      setSavedFilters((current) => current.filter((item) => String(item.id) !== selectedFilterId));
      setSelectedFilterId("");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete issue filter.");
    }
  }

  const hasActiveFilters = Boolean(search.trim() || status || priority || assigneeId || label);
  const projectRole = projectMembership && projectMembership.projectId === projectId ? projectMembership.role : null;
  const canWrite = projectRole === "admin" || projectRole === "member";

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
            {projectId && <Link className="card-link" to={`/projects/${projectId}/dashboard`}>Project dashboard</Link>}
          </div>
          {canWrite && (
            <button type="button" onClick={() => setShowCreate((current) => !current)}>
              {showCreate ? "Cancel" : "Create issue"}
            </button>
          )}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {showCreate && canWrite && (
          <section className="panel">
            <h2>New issue</h2>
            <form onSubmit={createIssue}>
              <label htmlFor="issue-title">Title</label>
              <input id="issue-title" value={title} onChange={(event) => setTitle(event.target.value)} minLength={3} maxLength={200} required />
              <label htmlFor="issue-description">Description</label>
              <textarea id="issue-description" value={description} onChange={(event) => setDescription(event.target.value)} minLength={10} maxLength={5000} required />
              <label htmlFor="issue-reproduction-steps">Reproduction steps (optional)</label>
              <textarea id="issue-reproduction-steps" value={reproductionSteps} onChange={(event) => setReproductionSteps(event.target.value)} maxLength={5000} />
              <label htmlFor="issue-expected-behavior">Expected behavior (optional)</label>
              <textarea id="issue-expected-behavior" value={expectedBehavior} onChange={(event) => setExpectedBehavior(event.target.value)} maxLength={2000} />
              <label htmlFor="issue-actual-behavior">Actual behavior (optional)</label>
              <textarea id="issue-actual-behavior" value={actualBehavior} onChange={(event) => setActualBehavior(event.target.value)} maxLength={2000} />
              <label htmlFor="issue-environment">Environment (optional)</label>
              <textarea id="issue-environment" value={environment} onChange={(event) => setEnvironment(event.target.value)} maxLength={1000} />
              <label htmlFor="issue-browser">Browser (optional)</label>
              <input id="issue-browser" value={browser} onChange={(event) => setBrowser(event.target.value)} maxLength={100} />
              <label htmlFor="issue-app-version">App version (optional)</label>
              <input id="issue-app-version" value={appVersion} onChange={(event) => setAppVersion(event.target.value)} maxLength={100} />
              <label htmlFor="issue-labels">Labels (optional, up to 10)</label>
              <select id="issue-labels" multiple value={selectedLabels} onChange={(event) => setSelectedLabels(
                Array.from(event.target.selectedOptions, (option) => option.value)
              )}>
                {projectLabels.map((projectLabel) => <option key={projectLabel.id}>{projectLabel.name}</option>)}
              </select>
              <label htmlFor="issue-priority">Priority</label>
              <select id="issue-priority" value={newPriority} onChange={(event) => setNewPriority(event.target.value)}>
                <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
              </select>
              <label htmlFor="issue-assignee">Assignee (optional)</label>
              <select id="issue-assignee" value={newAssigneeId} onChange={(event) => setNewAssigneeId(event.target.value)}>
                <option value="">Unassigned</option>
                {members.map((member) => <option key={member.id} value={member.id}>{member.display_name}</option>)}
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
          <label htmlFor="assignee-filter">Assignee</label>
          <select id="assignee-filter" aria-label="Assignee" value={assigneeId} onChange={(event) => { setAssigneeId(event.target.value); setPage(1); }}>
            <option value="">All</option>
            {members.map((member) => <option key={member.id} value={member.id}>{member.display_name}</option>)}
          </select>
          <label htmlFor="label-filter">Label</label>
          <select id="label-filter" aria-label="Label" value={label} onChange={(event) => { setLabel(event.target.value); setPage(1); }}>
            <option value="">All</option>
            {projectLabels.map((projectLabel) => <option key={projectLabel.id}>{projectLabel.name}</option>)}
          </select>
          <button
            type="button"
            className="secondary"
            onClick={() => { setSearch(""); setStatus(""); setPriority(""); setAssigneeId(""); setLabel(""); setPage(1); }}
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
        <section className="filters" aria-label="Saved issue filters">
          <label htmlFor="saved-filter">Saved filters</label>
          <select id="saved-filter" value={selectedFilterId} onChange={(event) => applySavedFilter(event.target.value)}>
            <option value="">Choose a saved filter</option>
            {savedFilters.map((saved) => <option key={saved.id} value={saved.id}>{saved.name}</option>)}
          </select>
          <button type="button" className="secondary" onClick={() => void deleteSavedFilter()} disabled={!selectedFilterId}>
            Delete saved filter
          </button>
          <form onSubmit={saveFilter}>
            <label htmlFor="saved-filter-name">Save current filters as</label>
            <input id="saved-filter-name" value={filterName} onChange={(event) => setFilterName(event.target.value)} minLength={1} maxLength={80} required />
            <button type="submit">Save filter</button>
          </form>
        </section>
        {canWrite && (
          <section aria-label="Project labels">
            <form className="filters" onSubmit={createProjectLabel}>
              <label htmlFor="new-project-label">Add project label</label>
              <input id="new-project-label" value={newLabel} onChange={(event) => setNewLabel(event.target.value)} maxLength={50} required />
              <button type="submit">Add label</button>
            </form>
            <ul>
              {projectLabels.map((projectLabel) => (
                <li key={projectLabel.id}>
                  {projectLabel.name}
                  <button
                    type="button"
                    className="secondary"
                    aria-label={`Delete ${projectLabel.name} label`}
                    onClick={() => void deleteProjectLabel(projectLabel.id, projectLabel.name)}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {loading ? <p className="loading-status" role="status" aria-live="polite">Loading issues...</p> : (
          <>
            <div className="issue-table" role="table" aria-label="Issue list">
              {issues.map((issue) => (
                <Link className="issue-row" key={issue.id} to={`/issues/${issue.id}`} role="row">
                  <span className="issue-key" role="cell">{issue.issue_key}</span>
                  <span className="issue-title" role="cell">{issue.title}</span>
                  <span className={`badge status-${issue.status.toLowerCase().replaceAll(" ", "-")}`} role="cell">{issue.status}</span>
                  <span className={`badge priority-${issue.priority.toLowerCase()}`} role="cell">{issue.priority}</span>
                  {issue.labels?.map((issueLabel) => <span className="badge" role="cell" key={issueLabel}>{issueLabel}</span>)}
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
