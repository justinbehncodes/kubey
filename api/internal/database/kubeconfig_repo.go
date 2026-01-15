package database

import (
	"database/sql"
	"encoding/json"
	"time"

	"github.com/google/uuid"
)

// KubeconfigRepository handles kubeconfig database operations
type KubeconfigRepository struct{}

// NewKubeconfigRepository creates a new kubeconfig repository
func NewKubeconfigRepository() *KubeconfigRepository {
	return &KubeconfigRepository{}
}

// Create creates a new kubeconfig
func (r *KubeconfigRepository) Create(kc *Kubeconfig) error {
	if kc.ID == "" {
		kc.ID = uuid.New().String()
	}
	now := time.Now()
	kc.CreatedAt = now
	kc.UpdatedAt = now

	_, err := db.Exec(`
		INSERT INTO kubeconfigs (id, user_id, name, encrypted_content, nonce, contexts, is_active, created_at, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, kc.ID, kc.UserID, kc.Name, kc.EncryptedContent, kc.Nonce, kc.Contexts, kc.IsActive, kc.CreatedAt, kc.UpdatedAt)

	return err
}

// GetByID retrieves a kubeconfig by ID
func (r *KubeconfigRepository) GetByID(id string) (*Kubeconfig, error) {
	kc := &Kubeconfig{}
	var isActive int

	err := db.QueryRow(`
		SELECT id, user_id, name, encrypted_content, nonce, contexts, is_active, created_at, updated_at
		FROM kubeconfigs WHERE id = ?
	`, id).Scan(&kc.ID, &kc.UserID, &kc.Name, &kc.EncryptedContent, &kc.Nonce, &kc.Contexts, &isActive, &kc.CreatedAt, &kc.UpdatedAt)

	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	kc.IsActive = isActive == 1
	return kc, nil
}

// GetByIDAndUser retrieves a kubeconfig by ID ensuring it belongs to the user
func (r *KubeconfigRepository) GetByIDAndUser(id, userID string) (*Kubeconfig, error) {
	kc := &Kubeconfig{}
	var isActive int

	err := db.QueryRow(`
		SELECT id, user_id, name, encrypted_content, nonce, contexts, is_active, created_at, updated_at
		FROM kubeconfigs WHERE id = ? AND user_id = ?
	`, id, userID).Scan(&kc.ID, &kc.UserID, &kc.Name, &kc.EncryptedContent, &kc.Nonce, &kc.Contexts, &isActive, &kc.CreatedAt, &kc.UpdatedAt)

	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	kc.IsActive = isActive == 1
	return kc, nil
}

// ListByUser retrieves all kubeconfigs for a user
func (r *KubeconfigRepository) ListByUser(userID string) ([]*Kubeconfig, error) {
	rows, err := db.Query(`
		SELECT id, user_id, name, encrypted_content, nonce, contexts, is_active, created_at, updated_at
		FROM kubeconfigs WHERE user_id = ? ORDER BY created_at DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var kubeconfigs []*Kubeconfig
	for rows.Next() {
		kc := &Kubeconfig{}
		var isActive int
		if err := rows.Scan(&kc.ID, &kc.UserID, &kc.Name, &kc.EncryptedContent, &kc.Nonce, &kc.Contexts, &isActive, &kc.CreatedAt, &kc.UpdatedAt); err != nil {
			return nil, err
		}
		kc.IsActive = isActive == 1
		kubeconfigs = append(kubeconfigs, kc)
	}

	return kubeconfigs, rows.Err()
}

// ListActiveByUser retrieves all active kubeconfigs for a user
func (r *KubeconfigRepository) ListActiveByUser(userID string) ([]*Kubeconfig, error) {
	rows, err := db.Query(`
		SELECT id, user_id, name, encrypted_content, nonce, contexts, is_active, created_at, updated_at
		FROM kubeconfigs WHERE user_id = ? AND is_active = 1 ORDER BY created_at DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var kubeconfigs []*Kubeconfig
	for rows.Next() {
		kc := &Kubeconfig{}
		var isActive int
		if err := rows.Scan(&kc.ID, &kc.UserID, &kc.Name, &kc.EncryptedContent, &kc.Nonce, &kc.Contexts, &isActive, &kc.CreatedAt, &kc.UpdatedAt); err != nil {
			return nil, err
		}
		kc.IsActive = isActive == 1
		kubeconfigs = append(kubeconfigs, kc)
	}

	return kubeconfigs, rows.Err()
}

// ListMetaByUser retrieves kubeconfig metadata (no encrypted content) for a user
func (r *KubeconfigRepository) ListMetaByUser(userID string) ([]*KubeconfigMeta, error) {
	rows, err := db.Query(`
		SELECT id, name, contexts, is_active, created_at, updated_at
		FROM kubeconfigs WHERE user_id = ? ORDER BY created_at DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var metas []*KubeconfigMeta
	for rows.Next() {
		meta := &KubeconfigMeta{}
		var contextsJSON string
		var isActive int
		if err := rows.Scan(&meta.ID, &meta.Name, &contextsJSON, &isActive, &meta.CreatedAt, &meta.UpdatedAt); err != nil {
			return nil, err
		}
		meta.IsActive = isActive == 1

		// Parse contexts JSON
		if contextsJSON != "" {
			if err := json.Unmarshal([]byte(contextsJSON), &meta.Contexts); err != nil {
				meta.Contexts = []string{}
			}
		} else {
			meta.Contexts = []string{}
		}

		metas = append(metas, meta)
	}

	return metas, rows.Err()
}

// Update updates a kubeconfig
func (r *KubeconfigRepository) Update(kc *Kubeconfig) error {
	kc.UpdatedAt = time.Now()

	_, err := db.Exec(`
		UPDATE kubeconfigs SET name = ?, encrypted_content = ?, nonce = ?, contexts = ?, is_active = ?, updated_at = ?
		WHERE id = ?
	`, kc.Name, kc.EncryptedContent, kc.Nonce, kc.Contexts, kc.IsActive, kc.UpdatedAt, kc.ID)

	return err
}

// SetActive sets the active status of a kubeconfig
func (r *KubeconfigRepository) SetActive(id, userID string, active bool) error {
	activeInt := 0
	if active {
		activeInt = 1
	}
	_, err := db.Exec(`
		UPDATE kubeconfigs SET is_active = ?, updated_at = ? WHERE id = ? AND user_id = ?
	`, activeInt, time.Now(), id, userID)
	return err
}

// SetActiveAdmin sets the active status of a kubeconfig (admin only, no user check)
// Used for system-mounted clusters which have user_id = "system"
func (r *KubeconfigRepository) SetActiveAdmin(id string, active bool) error {
	activeInt := 0
	if active {
		activeInt = 1
	}
	result, err := db.Exec(`
		UPDATE kubeconfigs SET is_active = ?, updated_at = ? WHERE id = ?
	`, activeInt, time.Now(), id)
	if err != nil {
		return err
	}
	rows, _ := result.RowsAffected()
	if rows == 0 {
		return sql.ErrNoRows
	}
	return nil
}

// Delete deletes a kubeconfig
func (r *KubeconfigRepository) Delete(id, userID string) error {
	result, err := db.Exec("DELETE FROM kubeconfigs WHERE id = ? AND user_id = ?", id, userID)
	if err != nil {
		return err
	}
	rows, _ := result.RowsAffected()
	if rows == 0 {
		return sql.ErrNoRows
	}
	return nil
}

// CountByUser returns the number of kubeconfigs for a user
func (r *KubeconfigRepository) CountByUser(userID string) (int, error) {
	var count int
	err := db.QueryRow("SELECT COUNT(*) FROM kubeconfigs WHERE user_id = ?", userID).Scan(&count)
	return count, err
}

// CreateShared creates a new shared kubeconfig (admin only)
func (r *KubeconfigRepository) CreateShared(kc *Kubeconfig, addedBy string) error {
	if kc.ID == "" {
		kc.ID = uuid.New().String()
	}
	now := time.Now()
	kc.CreatedAt = now
	kc.UpdatedAt = now
	kc.IsShared = true
	kc.AddedBy = addedBy

	_, err := db.Exec(`
		INSERT INTO kubeconfigs (id, user_id, name, encrypted_content, nonce, contexts, is_active, is_shared, added_by, created_at, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, kc.ID, kc.UserID, kc.Name, kc.EncryptedContent, kc.Nonce, kc.Contexts, kc.IsActive, 1, addedBy, kc.CreatedAt, kc.UpdatedAt)

	return err
}

// ListVisibleToUser returns shared clusters + user's personal clusters
func (r *KubeconfigRepository) ListVisibleToUser(userID string) ([]*Kubeconfig, error) {
	rows, err := db.Query(`
		SELECT id, user_id, name, encrypted_content, nonce, contexts, is_active, COALESCE(is_shared, 0), COALESCE(added_by, ''), created_at, updated_at
		FROM kubeconfigs
		WHERE is_active = 1 AND (is_shared = 1 OR user_id = ?)
		ORDER BY is_shared DESC, name ASC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var kubeconfigs []*Kubeconfig
	for rows.Next() {
		kc := &Kubeconfig{}
		var isActive, isShared int
		if err := rows.Scan(&kc.ID, &kc.UserID, &kc.Name, &kc.EncryptedContent, &kc.Nonce, &kc.Contexts, &isActive, &isShared, &kc.AddedBy, &kc.CreatedAt, &kc.UpdatedAt); err != nil {
			return nil, err
		}
		kc.IsActive = isActive == 1
		kc.IsShared = isShared == 1
		kubeconfigs = append(kubeconfigs, kc)
	}

	return kubeconfigs, rows.Err()
}

// ListMetaVisibleToUser returns kubeconfig metadata visible to a user (shared + personal)
func (r *KubeconfigRepository) ListMetaVisibleToUser(userID string) ([]*KubeconfigMeta, error) {
	rows, err := db.Query(`
		SELECT id, name, contexts, is_active, COALESCE(is_shared, 0), COALESCE(added_by, ''), created_at, updated_at
		FROM kubeconfigs
		WHERE is_active = 1 AND (is_shared = 1 OR user_id = ?)
		ORDER BY is_shared DESC, name ASC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var metas []*KubeconfigMeta
	for rows.Next() {
		meta := &KubeconfigMeta{}
		var contextsJSON string
		var isActive, isShared int
		if err := rows.Scan(&meta.ID, &meta.Name, &contextsJSON, &isActive, &isShared, &meta.AddedBy, &meta.CreatedAt, &meta.UpdatedAt); err != nil {
			return nil, err
		}
		meta.IsActive = isActive == 1
		meta.IsShared = isShared == 1

		// Parse contexts JSON
		if contextsJSON != "" {
			if err := json.Unmarshal([]byte(contextsJSON), &meta.Contexts); err != nil {
				meta.Contexts = []string{}
			}
		} else {
			meta.Contexts = []string{}
		}

		metas = append(metas, meta)
	}

	return metas, rows.Err()
}

// ListShared returns all shared kubeconfigs
func (r *KubeconfigRepository) ListShared() ([]*Kubeconfig, error) {
	rows, err := db.Query(`
		SELECT id, user_id, name, encrypted_content, nonce, contexts, is_active, COALESCE(is_shared, 0), COALESCE(added_by, ''), created_at, updated_at
		FROM kubeconfigs
		WHERE is_shared = 1
		ORDER BY name ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var kubeconfigs []*Kubeconfig
	for rows.Next() {
		kc := &Kubeconfig{}
		var isActive, isShared int
		if err := rows.Scan(&kc.ID, &kc.UserID, &kc.Name, &kc.EncryptedContent, &kc.Nonce, &kc.Contexts, &isActive, &isShared, &kc.AddedBy, &kc.CreatedAt, &kc.UpdatedAt); err != nil {
			return nil, err
		}
		kc.IsActive = isActive == 1
		kc.IsShared = isShared == 1
		kubeconfigs = append(kubeconfigs, kc)
	}

	return kubeconfigs, rows.Err()
}

// ListAll returns all kubeconfigs (for admin panel)
func (r *KubeconfigRepository) ListAll() ([]*Kubeconfig, error) {
	rows, err := db.Query(`
		SELECT id, user_id, name, encrypted_content, nonce, contexts, is_active, COALESCE(is_shared, 0), COALESCE(added_by, ''), created_at, updated_at
		FROM kubeconfigs
		ORDER BY is_shared DESC, name ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var kubeconfigs []*Kubeconfig
	for rows.Next() {
		kc := &Kubeconfig{}
		var isActive, isShared int
		if err := rows.Scan(&kc.ID, &kc.UserID, &kc.Name, &kc.EncryptedContent, &kc.Nonce, &kc.Contexts, &isActive, &isShared, &kc.AddedBy, &kc.CreatedAt, &kc.UpdatedAt); err != nil {
			return nil, err
		}
		kc.IsActive = isActive == 1
		kc.IsShared = isShared == 1
		kubeconfigs = append(kubeconfigs, kc)
	}

	return kubeconfigs, rows.Err()
}

// SetShared sets the shared status of a kubeconfig (admin only)
func (r *KubeconfigRepository) SetShared(id string, shared bool) error {
	sharedInt := 0
	if shared {
		sharedInt = 1
	}
	_, err := db.Exec(`
		UPDATE kubeconfigs SET is_shared = ?, updated_at = ? WHERE id = ?
	`, sharedInt, time.Now(), id)
	return err
}

// DeleteByID deletes a kubeconfig by ID (admin only, no user check)
func (r *KubeconfigRepository) DeleteByID(id string) error {
	result, err := db.Exec("DELETE FROM kubeconfigs WHERE id = ?", id)
	if err != nil {
		return err
	}
	rows, _ := result.RowsAffected()
	if rows == 0 {
		return sql.ErrNoRows
	}
	return nil
}

// GetByIDForAdmin retrieves a kubeconfig by ID (no user check, for admin)
func (r *KubeconfigRepository) GetByIDForAdmin(id string) (*Kubeconfig, error) {
	kc := &Kubeconfig{}
	var isActive, isShared int
	var addedBy sql.NullString

	err := db.QueryRow(`
		SELECT id, user_id, name, encrypted_content, nonce, contexts, is_active, COALESCE(is_shared, 0), added_by, created_at, updated_at
		FROM kubeconfigs WHERE id = ?
	`, id).Scan(&kc.ID, &kc.UserID, &kc.Name, &kc.EncryptedContent, &kc.Nonce, &kc.Contexts, &isActive, &isShared, &addedBy, &kc.CreatedAt, &kc.UpdatedAt)

	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	kc.IsActive = isActive == 1
	kc.IsShared = isShared == 1
	if addedBy.Valid {
		kc.AddedBy = addedBy.String
	}
	return kc, nil
}

// RegisterMountedClusters registers clusters from a mounted kubeconfig file as shared clusters
// This is called at startup when a kubeconfig file is provided
func (r *KubeconfigRepository) RegisterMountedClusters(contexts []string, sourceName string) (int, error) {
	registered := 0

	for _, contextName := range contexts {
		// Check if this context is already registered
		var count int
		err := db.QueryRow(`
			SELECT COUNT(*) FROM kubeconfigs
			WHERE name = ? AND added_by = 'system-mounted'
		`, contextName).Scan(&count)
		if err != nil {
			return registered, err
		}

		if count > 0 {
			// Already registered, skip
			continue
		}

		// Create a shared cluster entry for this context
		// Note: encrypted_content and nonce are empty blobs for mounted configs (loaded from file at startup)
		id := uuid.New().String()
		now := time.Now()
		contextsJSON, _ := json.Marshal([]string{contextName})

		_, err = db.Exec(`
			INSERT INTO kubeconfigs (id, user_id, name, encrypted_content, nonce, contexts, is_active, is_shared, added_by, created_at, updated_at)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		`, id, "system", contextName, []byte{}, []byte{}, string(contextsJSON), 1, 1, "system-mounted", now, now)

		if err != nil {
			return registered, err
		}
		registered++
	}

	return registered, nil
}

// CleanupMountedClusters removes mounted cluster entries that are no longer in the kubeconfig
func (r *KubeconfigRepository) CleanupMountedClusters(activeContexts []string) (int, error) {
	if len(activeContexts) == 0 {
		// If no contexts provided, remove all mounted clusters
		result, err := db.Exec(`DELETE FROM kubeconfigs WHERE added_by = 'system-mounted'`)
		if err != nil {
			return 0, err
		}
		rows, _ := result.RowsAffected()
		return int(rows), nil
	}

	// Get all mounted clusters
	rows, err := db.Query(`SELECT id, name FROM kubeconfigs WHERE added_by = 'system-mounted'`)
	if err != nil {
		return 0, err
	}
	defer rows.Close()

	// Build a set of active contexts
	activeSet := make(map[string]bool)
	for _, ctx := range activeContexts {
		activeSet[ctx] = true
	}

	// Find clusters to remove
	var toRemove []string
	for rows.Next() {
		var id, name string
		if err := rows.Scan(&id, &name); err != nil {
			return 0, err
		}
		if !activeSet[name] {
			toRemove = append(toRemove, id)
		}
	}

	// Remove stale clusters
	removed := 0
	for _, id := range toRemove {
		_, err := db.Exec(`DELETE FROM kubeconfigs WHERE id = ?`, id)
		if err != nil {
			return removed, err
		}
		removed++
	}

	return removed, nil
}
