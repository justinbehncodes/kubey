package license

import "errors"

var (
	ErrInvalidLicenseFormat = errors.New("invalid license format")
	ErrInvalidTier          = errors.New("invalid license tier")
	ErrLicenseExpired       = errors.New("license has expired")
	ErrFeatureNotAvailable  = errors.New("feature not available in current tier")
	ErrClusterLimitReached  = errors.New("cluster limit reached for current tier")
)
