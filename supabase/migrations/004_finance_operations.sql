/* 
  Finance Operations Update
  1. New 'expenses' table for operational costs
  2. Updates to 'payments' for billing (discounts, installments)
  3. Updates to 'payroll' for commissions
*/

-- 1. Create expenses table
CREATE TABLE expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  category text NOT NULL CHECK (category IN ('utilities', 'rent', 'marketing', 'supplies', 'maintenance', 'other')),
  date date NOT NULL DEFAULT CURRENT_DATE,
  recorded_by uuid REFERENCES auth.users(id) NOT NULL,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage expenses"
  ON expenses FOR ALL
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- 2. Update payments table
ALTER TABLE payments 
  ADD COLUMN IF NOT EXISTS discount_amount numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_installment boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS due_date date DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS payment_status text DEFAULT 'paid' CHECK (payment_status IN ('paid', 'pending', 'overdue'));

-- 3. Update payroll table
ALTER TABLE payroll
  ADD COLUMN IF NOT EXISTS commission_amount numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payroll_type text DEFAULT 'fixed_salary' CHECK (payroll_type IN ('fixed_salary', 'commission_based'));
