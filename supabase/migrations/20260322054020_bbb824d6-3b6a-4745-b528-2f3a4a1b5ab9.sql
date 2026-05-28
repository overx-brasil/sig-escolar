-- Fix #1: Allow anon users to SELECT and INSERT into login_history for brute-force protection
CREATE POLICY "Anon can check login_history" ON login_history
  FOR SELECT TO anon USING (true);

CREATE POLICY "Anon can insert login_history" ON login_history
  FOR INSERT TO anon WITH CHECK (true);

-- Also allow authenticated users to insert with null user_id (for failed attempts before knowing user)
DROP POLICY IF EXISTS "Users can insert own login_history" ON login_history;
CREATE POLICY "Users can insert login_history" ON login_history
  FOR INSERT TO authenticated WITH CHECK (true);