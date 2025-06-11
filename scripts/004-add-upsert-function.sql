-- Create a function to handle user login/registration safely
CREATE OR REPLACE FUNCTION login_or_register_user(user_email text)
RETURNS TABLE(email text, created_at timestamptz) AS $$
BEGIN
  -- Try to insert the user, ignore if already exists
  INSERT INTO users (email) 
  VALUES (user_email) 
  ON CONFLICT (email) DO NOTHING;
  
  -- Return the user (whether it was just created or already existed)
  RETURN QUERY 
  SELECT u.email, u.created_at 
  FROM users u 
  WHERE u.email = user_email;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION login_or_register_user(text) TO anon;
GRANT EXECUTE ON FUNCTION login_or_register_user(text) TO authenticated;
