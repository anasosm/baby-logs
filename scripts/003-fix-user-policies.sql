-- Drop existing user policies
DROP POLICY IF EXISTS "Users can view their own data" ON users;
DROP POLICY IF EXISTS "Users can insert their own data" ON users;

-- Create new policies that allow user registration
CREATE POLICY "Users can view their own data" ON users
  FOR SELECT USING (email = current_setting('app.current_user_email', true));

CREATE POLICY "Anyone can insert new users" ON users
  FOR INSERT WITH CHECK (true);

-- Create a function to set user context
CREATE OR REPLACE FUNCTION set_user_context(user_email text)
RETURNS void AS $$
BEGIN
  PERFORM set_config('app.current_user_email', user_email, true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
