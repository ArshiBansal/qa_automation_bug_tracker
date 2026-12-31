import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import type { AuthUser, Project } from "../types";

interface Props {
  user: AuthUser;
  onSignOut: () => void;
}

export default function ProjectsPage({ user, onSignOut }: Props) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [members, setMembers] = useState<Array<{ id: number; display_name: string; email: string; membership_role: string }>>([]);
  const [membersProjectId, setMembersProjectId] = useState<number | null>(null);
  const [users, setUsers] = useState<Array<{ id: number; display_name: string; email: string }>>([]);
  const [memberUserId, setMemberUserId] = useState("");
  const [memberRole, setMemberRole] = useState<"admin" | "member" | "viewer">("member");
  const [membershipLoading, setMembershipLoading] = useState(false);
  const membershipRequestId = useRef(0);
  const selectedProjectRef = useRef<number | null>(null);

  async function load() {
    setLoading(true);
    try {
      const response = await api.request<{ data: Project[] }>("/api/projects");
      setProjects(response.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load projects.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  function isCurrentMembershipRequest(projectId: number, requestId: number) {
    return membershipRequestId.current === requestId && selectedProjectRef.current === projectId;
  }

  async function loadMembers(projectId: number, requestId: number) {
    try {
      const [memberResponse, userResponse] = await Promise.all([
        api.request<{ data: typeof members }>(`/api/projects/${projectId}/members`),
        api.request<{ data: typeof users }>("/api/users")
      ]);
      if (!isCurrentMembershipRequest(projectId, requestId)) return;
      setMembers(memberResponse.data);
      setUsers(userResponse.data);
      setMembersProjectId(projectId);
    } catch (manageError) {
      if (isCurrentMembershipRequest(projectId, requestId)) {
        setError(manageError instanceof Error ? manageError.message : "Unable to load membership.");
      }
    } finally {
      if (isCurrentMembershipRequest(projectId, requestId)) setMembershipLoading(false);
    }
  }

  async function manageMembers(projectId: number) {
    const requestId = ++membershipRequestId.current;
    selectedProjectRef.current = projectId;
    setSelectedProjectId(projectId);
    setMembers([]);
    setMembersProjectId(null);
    setUsers([]);
    setMemberUserId("");
    setMembershipLoading(true);
    setError("");
    await loadMembers(projectId, requestId);
  }

  async function addMember(event: FormEvent) {
    event.preventDefault();
    const projectId = selectedProjectId;
    if (!projectId || !memberUserId || selectedProjectRef.current !== projectId) return;
    const requestId = membershipRequestId.current;
    setError("");
    try {
      await api.request(`/api/projects/${projectId}/members`, {
        method: "POST",
        body: JSON.stringify({ userId: Number(memberUserId), role: memberRole })
      });
      if (isCurrentMembershipRequest(projectId, requestId)) {
        setMemberUserId("");
        setMembershipLoading(true);
        await loadMembers(projectId, requestId);
      }
    } catch (memberError) {
      if (isCurrentMembershipRequest(projectId, requestId)) {
        setError(memberError instanceof Error ? memberError.message : "Unable to add member.");
      }
    }
  }

  async function removeMember(projectId: number, userId: number) {
    if (!projectId || selectedProjectRef.current !== projectId || membersProjectId !== projectId) return;
    const requestId = membershipRequestId.current;
    setError("");
    try {
      await api.request(`/api/projects/${projectId}/members/${userId}`, { method: "DELETE" });
      if (isCurrentMembershipRequest(projectId, requestId)) {
        setMembershipLoading(true);
        await loadMembers(projectId, requestId);
      }
    } catch (removeError) {
      if (isCurrentMembershipRequest(projectId, requestId)) {
        setError(removeError instanceof Error ? removeError.message : "Unable to remove member.");
      }
    }
  }

  async function createProject(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await api.request("/api/projects", {
        method: "POST",
        body: JSON.stringify({ name, description })
      });
      setName("");
      setDescription("");
      await load();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create project.");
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
        <div className="page-heading">
          <div>
            <p className="eyebrow">Workspace</p>
            <h1>Projects</h1>
          </div>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {loading ? <p>Loading projects...</p> : (
          <div className="project-grid">
            {projects.map((project) => (
              <article className="project-card" key={project.id}>
                <span className="project-key">P-{project.id}</span>
                <h2>{project.name}</h2>
                <p>{project.description || "No description"}</p>
                <div className="card-actions">
                  <span className="project-links">
                    <Link className="card-link" to={`/projects/${project.id}/dashboard`}>Dashboard</Link>
                    <Link className="card-link" to={`/projects/${project.id}/issues`}>View issues →</Link>
                  </span>
                  {user.role === "admin" && (
                    <button type="button" className="secondary" onClick={() => void manageMembers(project.id)}>
                      Manage members
                    </button>
                  )}
                </div>
              </article>
            ))}
            {!projects.length && <p>No projects are assigned to this account.</p>}
          </div>
        )}
        {user.role === "admin" && (
          <div className="admin-grid">
            <section className="panel create-project">
              <h2>Create project</h2>
              <form onSubmit={createProject}>
                <label htmlFor="project-name">Project name</label>
                <input id="project-name" value={name} onChange={(event) => setName(event.target.value)} minLength={3} maxLength={100} required />
                <label htmlFor="project-description">Description</label>
                <textarea id="project-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={1000} />
                <button type="submit">Create project</button>
              </form>
            </section>
            {selectedProjectId && (
              <section className="panel membership-panel">
                <h2>Manage membership{projects.find((project) => project.id === selectedProjectId)?.name
                  ? `: ${projects.find((project) => project.id === selectedProjectId)?.name}`
                  : ""}</h2>
                <form onSubmit={addMember}>
                  <label htmlFor="member-user">User</label>
                  <select id="member-user" value={memberUserId} onChange={(event) => setMemberUserId(event.target.value)} disabled={membershipLoading} required>
                    <option value="">Select a user</option>
                    {users.map((account) => (
                      <option key={account.id} value={account.id}>{account.display_name} ({account.email})</option>
                    ))}
                  </select>
                  <label htmlFor="member-role">Membership role</label>
                  <select id="member-role" value={memberRole} onChange={(event) => setMemberRole(event.target.value as typeof memberRole)}>
                    <option value="member">Member</option>
                    <option value="viewer">Viewer</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button type="submit" disabled={membershipLoading}>Add or update member</button>
                </form>
                <h3>Current members</h3>
                {membershipLoading && <p role="status">Loading members...</p>}
                {membersProjectId === selectedProjectId && members.map((member) => (
                  <div className="member-row" key={member.id}>
                    <span><strong>{member.display_name}</strong><small>{member.email} · {member.membership_role}</small></span>
                    {member.email !== user.email && (
                      <button type="button" className="secondary" onClick={() => void removeMember(selectedProjectId, member.id)}>Remove</button>
                    )}
                  </div>
                ))}
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
