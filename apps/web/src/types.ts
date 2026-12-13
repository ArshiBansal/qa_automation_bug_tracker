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
  due_date?: string | null;
  assignee_id?: number | null;
  assignee_name?: string;
  reporter_id: number;
  reporter_name?: string;
  created_at: string;
  updated_at: string;
}
