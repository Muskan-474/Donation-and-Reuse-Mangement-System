/*
# Create project management tables (SPMF phase preparation)

1. Purpose
   - These tables support the Software Project Management & Finance
     academic module of the ShareHope mini-project. They are created now
     so the schema is ready, but are admin-managed and not exposed to
     regular users.

2. New Tables
   - project_tasks: WBS tasks with status, assignee, dates, effort.
   - project_resources: human/material resources for the project.
   - project_expenses: budgeted vs actual spend lines.
   - project_risks: risk register with severity and mitigation.
   - project_settings: key/value project configuration.
   - admin_roles: records which users have elevated admin roles.

3. Security
   - RLS enabled on every table.
   - All tables are admin-only (SELECT/INSERT/UPDATE/DELETE gated by
     is_admin()). Regular authenticated users get no grants and no
     matching policies, so they cannot reach these tables.
   - is_admin() is a SECURITY DEFINER function with a fixed search_path
     (created in migration 0001) — it does not trigger recursive RLS.

4. Notes
   - These tables are intentionally separate from the donation flow.
   - No client UI writes to them yet; they are prepared for the SPMF phase.
*/

-- ---------- project_tasks ----------
CREATE TABLE IF NOT EXISTS public.project_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'review', 'done', 'blocked')),
  assignee_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  start_date date,
  due_date date,
  effort_hours numeric DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS project_tasks_set_updated_at ON public.project_tasks;
CREATE TRIGGER project_tasks_set_updated_at
  BEFORE UPDATE ON public.project_tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.project_tasks ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_tasks TO authenticated;

DROP POLICY IF EXISTS "project_tasks_admin_all" ON public.project_tasks;
CREATE POLICY "project_tasks_admin_all"
  ON public.project_tasks FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "project_tasks_admin_insert" ON public.project_tasks;
CREATE POLICY "project_tasks_admin_insert"
  ON public.project_tasks FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "project_tasks_admin_update" ON public.project_tasks;
CREATE POLICY "project_tasks_admin_update"
  ON public.project_tasks FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "project_tasks_admin_delete" ON public.project_tasks;
CREATE POLICY "project_tasks_admin_delete"
  ON public.project_tasks FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ---------- project_resources ----------
CREATE TABLE IF NOT EXISTS public.project_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  resource_type text CHECK (resource_type IN ('human', 'material', 'financial', 'tool')),
  description text,
  cost numeric DEFAULT 0,
  availability text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.project_resources ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_resources TO authenticated;

DROP POLICY IF EXISTS "project_resources_admin_all" ON public.project_resources;
CREATE POLICY "project_resources_admin_all"
  ON public.project_resources FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "project_resources_admin_insert" ON public.project_resources;
CREATE POLICY "project_resources_admin_insert"
  ON public.project_resources FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "project_resources_admin_update" ON public.project_resources;
CREATE POLICY "project_resources_admin_update"
  ON public.project_resources FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "project_resources_admin_delete" ON public.project_resources;
CREATE POLICY "project_resources_admin_delete"
  ON public.project_resources FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ---------- project_expenses ----------
CREATE TABLE IF NOT EXISTS public.project_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  description text,
  budgeted_amount numeric DEFAULT 0,
  actual_amount numeric DEFAULT 0,
  expense_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.project_expenses ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_expenses TO authenticated;

DROP POLICY IF EXISTS "project_expenses_admin_all" ON public.project_expenses;
CREATE POLICY "project_expenses_admin_all"
  ON public.project_expenses FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "project_expenses_admin_insert" ON public.project_expenses;
CREATE POLICY "project_expenses_admin_insert"
  ON public.project_expenses FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "project_expenses_admin_update" ON public.project_expenses;
CREATE POLICY "project_expenses_admin_update"
  ON public.project_expenses FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "project_expenses_admin_delete" ON public.project_expenses;
CREATE POLICY "project_expenses_admin_delete"
  ON public.project_expenses FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ---------- project_risks ----------
CREATE TABLE IF NOT EXISTS public.project_risks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  severity text CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  likelihood text CHECK (likelihood IN ('low', 'medium', 'high')),
  mitigation text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'mitigated', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.project_risks ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_risks TO authenticated;

DROP POLICY IF EXISTS "project_risks_admin_all" ON public.project_risks;
CREATE POLICY "project_risks_admin_all"
  ON public.project_risks FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "project_risks_admin_insert" ON public.project_risks;
CREATE POLICY "project_risks_admin_insert"
  ON public.project_risks FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "project_risks_admin_update" ON public.project_risks;
CREATE POLICY "project_risks_admin_update"
  ON public.project_risks FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "project_risks_admin_delete" ON public.project_risks;
CREATE POLICY "project_risks_admin_delete"
  ON public.project_risks FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ---------- project_settings ----------
CREATE TABLE IF NOT EXISTS public.project_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value text,
  description text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS project_settings_set_updated_at ON public.project_settings;
CREATE TRIGGER project_settings_set_updated_at
  BEFORE UPDATE ON public.project_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.project_settings ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_settings TO authenticated;

DROP POLICY IF EXISTS "project_settings_admin_all" ON public.project_settings;
CREATE POLICY "project_settings_admin_all"
  ON public.project_settings FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "project_settings_admin_insert" ON public.project_settings;
CREATE POLICY "project_settings_admin_insert"
  ON public.project_settings FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "project_settings_admin_update" ON public.project_settings;
CREATE POLICY "project_settings_admin_update"
  ON public.project_settings FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "project_settings_admin_delete" ON public.project_settings;
CREATE POLICY "project_settings_admin_delete"
  ON public.project_settings FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ---------- admin_roles ----------
CREATE TABLE IF NOT EXISTS public.admin_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('admin', 'moderator', 'auditor')),
  granted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  granted_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_roles TO authenticated;

DROP POLICY IF EXISTS "admin_roles_admin_all" ON public.admin_roles;
CREATE POLICY "admin_roles_admin_all"
  ON public.admin_roles FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "admin_roles_admin_insert" ON public.admin_roles;
CREATE POLICY "admin_roles_admin_insert"
  ON public.admin_roles FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin_roles_admin_update" ON public.admin_roles;
CREATE POLICY "admin_roles_admin_update"
  ON public.admin_roles FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin_roles_admin_delete" ON public.admin_roles;
CREATE POLICY "admin_roles_admin_delete"
  ON public.admin_roles FOR DELETE
  TO authenticated
  USING (public.is_admin());
