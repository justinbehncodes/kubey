-- Settings table for organization-wide configuration
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Default settings
INSERT OR IGNORE INTO settings (key, value) VALUES ('allowed_domains', '');
INSERT OR IGNORE INTO settings (key, value) VALUES ('invite_only', 'false');
