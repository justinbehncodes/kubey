-- Add password_hash column for local authentication
ALTER TABLE users ADD COLUMN password_hash TEXT;

-- Create index for email lookups (for local login)
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
