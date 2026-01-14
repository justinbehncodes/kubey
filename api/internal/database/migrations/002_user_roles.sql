-- Add role and is_enabled columns to users table
ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'user';
ALTER TABLE users ADD COLUMN is_enabled INTEGER DEFAULT 1;

-- Update existing users to have 'user' role
UPDATE users SET role = 'user' WHERE role IS NULL;

-- Update local user to be admin (for single-user mode)
UPDATE users SET role = 'admin' WHERE id = 'local';

-- Index for role lookups
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
