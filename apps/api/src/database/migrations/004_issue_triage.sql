ALTER TABLE issues
  ADD COLUMN IF NOT EXISTS resolution_reason VARCHAR(500),
  ADD COLUMN IF NOT EXISTS fixed_version VARCHAR(100);

CREATE TABLE IF NOT EXISTS project_labels (
  id SERIAL PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name VARCHAR(50) NOT NULL CHECK (LENGTH(BTRIM(name)) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_project_labels_name
  ON project_labels(project_id, LOWER(name));

CREATE TABLE IF NOT EXISTS issue_labels (
  issue_id INTEGER NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  label_id INTEGER NOT NULL REFERENCES project_labels(id) ON DELETE CASCADE,
  PRIMARY KEY (issue_id, label_id)
);

CREATE INDEX IF NOT EXISTS idx_issue_labels_label_id ON issue_labels(label_id);

CREATE TABLE IF NOT EXISTS saved_issue_filters (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name VARCHAR(80) NOT NULL CHECK (LENGTH(BTRIM(name)) > 0),
  filters JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_saved_issue_filters_name
  ON saved_issue_filters(user_id, project_id, LOWER(name));
