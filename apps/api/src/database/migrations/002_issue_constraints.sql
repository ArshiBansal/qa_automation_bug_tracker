DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'issues_severity_check' AND conrelid = 'issues'::regclass
  ) THEN
    ALTER TABLE issues ADD CONSTRAINT issues_severity_check
      CHECK (severity IS NULL OR severity IN ('Low', 'Medium', 'High', 'Critical')) NOT VALID;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'issues_title_not_blank' AND conrelid = 'issues'::regclass
  ) THEN
    ALTER TABLE issues ADD CONSTRAINT issues_title_not_blank
      CHECK (LENGTH(BTRIM(title)) > 0) NOT VALID;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'issues_description_not_blank' AND conrelid = 'issues'::regclass
  ) THEN
    ALTER TABLE issues ADD CONSTRAINT issues_description_not_blank
      CHECK (LENGTH(BTRIM(description)) > 0) NOT VALID;
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_issues_project_status ON issues(project_id, status);
CREATE INDEX IF NOT EXISTS idx_issues_project_priority ON issues(project_id, priority);
CREATE INDEX IF NOT EXISTS idx_issues_project_due_date ON issues(project_id, due_date)
  WHERE due_date IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_issue_history_issue_created
  ON issue_history(issue_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_issue_history_recent
  ON issue_history(created_at DESC, id DESC);
