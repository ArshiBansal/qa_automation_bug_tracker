export type Role = "admin" | "member" | "viewer";

export interface AuthUser {
  id: number;
  email: string;
  role: Role;
}

export interface Project {
  id: number;
  name: string;
  description: string;
  creator_id: number;
}

export interface Issue {
  id: number;
  issue_key: string;
  project_id: number;
  title: string;
  description: string;
  status: "Open" | "In Progress" | "Resolved" | "Closed";
  priority: "Low" | "Medium" | "High" | "Critical";
  severity?: "Low" | "Medium" | "High" | "Critical";
  reproduction_steps?: string | null;
  expected_behavior?: string | null;
  actual_behavior?: string | null;
  environment?: string | null;
  browser?: string | null;
  app_version?: string | null;
  resolution_reason?: string | null;
  fixed_version?: string | null;
  labels?: string[];
  due_date?: string | null;
  assignee_id?: number | null;
  assignee_name?: string;
  reporter_id: number;
  reporter_name?: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectDashboard {
  project: { id: number; name: string };
  summary: {
    total_issues: number;
    open_issues: number;
    overdue_issues: number;
  };
  byStatus: Record<Issue["status"], number>;
  byPriority: Record<Issue["priority"], number>;
  recentActivity: Array<{
    issue_key: string;
    title: string;
    field_name: string;
    old_value: string | null;
    new_value: string | null;
    created_at: string;
    actor_name: string | null;
  }>;
}
