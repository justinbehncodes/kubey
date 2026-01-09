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
