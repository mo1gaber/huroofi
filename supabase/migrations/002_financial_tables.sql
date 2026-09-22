-- ============================================================
-- Educational Center PWA — Financials & Payroll Tables
-- Run this in your Supabase SQL Editor AFTER 001_initial_schema.sql
-- ============================================================

-- ============================================================
-- PAYMENTS (Student fee payments & tuition tracking)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.payments (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title          TEXT NOT NULL,
  amount         NUMERIC(10,2) NOT NULL,
  due_date       TIMESTAMPTZ NOT NULL,
  payment_date   TIMESTAMPTZ,
  status         TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('paid', 'unpaid', 'overdue')),
  payment_method TEXT CHECK (payment_method IN ('cash', 'card', 'bank_transfer', 'online')),
  receipt_no     TEXT UNIQUE NOT NULL,
  notes          TEXT,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_student  ON public.payments(student_id);
CREATE INDEX IF NOT EXISTS idx_payments_status   ON public.payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_due_date ON public.payments(due_date);

-- Trigger for payments updated_at
CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- PAYROLL (Teacher & Staff salary payouts)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.payroll (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role         TEXT NOT NULL CHECK (role IN ('admin', 'teacher', 'student')),
  base_salary  NUMERIC(10,2) NOT NULL,
  bonus        NUMERIC(10,2) DEFAULT 0,
  deductions   NUMERIC(10,2) DEFAULT 0,
  net_salary   NUMERIC(10,2) NOT NULL,
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('processed', 'pending')),
  payment_date TIMESTAMPTZ,
  period       TEXT NOT NULL, -- e.g. "July 2026"
  notes        TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payroll_staff  ON public.payroll(staff_id);
CREATE INDEX IF NOT EXISTS idx_payroll_status ON public.payroll(status);
CREATE INDEX IF NOT EXISTS idx_payroll_period ON public.payroll(period);

-- Trigger for payroll updated_at
CREATE TRIGGER trg_payroll_updated_at
  BEFORE UPDATE ON public.payroll
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY — PAYMENTS & PAYROLL
-- ============================================================
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll  ENABLE ROW LEVEL SECURITY;

-- Payments RLS
CREATE POLICY "payments_admin_all"
  ON public.payments FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

CREATE POLICY "payments_student_select"
  ON public.payments FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = student_id);

-- Payroll RLS
CREATE POLICY "payroll_admin_all"
  ON public.payroll FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

CREATE POLICY "payroll_staff_select"
  ON public.payroll FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = staff_id);
