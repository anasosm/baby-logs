-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE babies ENABLE ROW LEVEL SECURITY;
ALTER TABLE logs ENABLE ROW LEVEL SECURITY;

-- Create policies for users table
CREATE POLICY "Users can view their own data" ON users
  FOR SELECT USING (email = current_setting('app.current_user_email', true));

CREATE POLICY "Users can insert their own data" ON users
  FOR INSERT WITH CHECK (email = current_setting('app.current_user_email', true));

-- Create policies for rooms table
CREATE POLICY "Users can view rooms they own or have access to" ON rooms
  FOR SELECT USING (
    owner_email = current_setting('app.current_user_email', true)
  );

CREATE POLICY "Users can create rooms" ON rooms
  FOR INSERT WITH CHECK (owner_email = current_setting('app.current_user_email', true));

CREATE POLICY "Room owners can update their rooms" ON rooms
  FOR UPDATE USING (owner_email = current_setting('app.current_user_email', true));

CREATE POLICY "Room owners can delete their rooms" ON rooms
  FOR DELETE USING (owner_email = current_setting('app.current_user_email', true));

-- Create policies for babies table
CREATE POLICY "Users can view babies in their rooms" ON babies
  FOR SELECT USING (
    room_id IN (
      SELECT id FROM rooms WHERE owner_email = current_setting('app.current_user_email', true)
    )
  );

CREATE POLICY "Users can create babies in their rooms" ON babies
  FOR INSERT WITH CHECK (
    room_id IN (
      SELECT id FROM rooms WHERE owner_email = current_setting('app.current_user_email', true)
    )
  );

CREATE POLICY "Users can update babies in their rooms" ON babies
  FOR UPDATE USING (
    room_id IN (
      SELECT id FROM rooms WHERE owner_email = current_setting('app.current_user_email', true)
    )
  );

CREATE POLICY "Users can delete babies in their rooms" ON babies
  FOR DELETE USING (
    room_id IN (
      SELECT id FROM rooms WHERE owner_email = current_setting('app.current_user_email', true)
    )
  );

-- Create policies for logs table
CREATE POLICY "Users can view logs for babies in their rooms" ON logs
  FOR SELECT USING (
    baby_id IN (
      SELECT b.id FROM babies b
      JOIN rooms r ON b.room_id = r.id
      WHERE r.owner_email = current_setting('app.current_user_email', true)
    )
  );

CREATE POLICY "Users can create logs for babies in their rooms" ON logs
  FOR INSERT WITH CHECK (
    baby_id IN (
      SELECT b.id FROM babies b
      JOIN rooms r ON b.room_id = r.id
      WHERE r.owner_email = current_setting('app.current_user_email', true)
    )
  );

CREATE POLICY "Users can update logs for babies in their rooms" ON logs
  FOR UPDATE USING (
    baby_id IN (
      SELECT b.id FROM babies b
      JOIN rooms r ON b.room_id = r.id
      WHERE r.owner_email = current_setting('app.current_user_email', true)
    )
  );

CREATE POLICY "Users can delete logs for babies in their rooms" ON logs
  FOR DELETE USING (
    baby_id IN (
      SELECT b.id FROM babies b
      JOIN rooms r ON b.room_id = r.id
      WHERE r.owner_email = current_setting('app.current_user_email', true)
    )
  );
