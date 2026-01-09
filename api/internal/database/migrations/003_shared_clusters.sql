-- Add is_shared and added_by columns to kubeconfigs table
ALTER TABLE kubeconfigs ADD COLUMN is_shared INTEGER DEFAULT 0;
ALTER TABLE kubeconfigs ADD COLUMN added_by TEXT;

-- Index for shared clusters lookup
CREATE INDEX IF NOT EXISTS idx_kubeconfigs_shared ON kubeconfigs(is_shared);
