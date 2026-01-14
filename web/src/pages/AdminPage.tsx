import { useEffect, useState, useRef } from 'react'
import { Navigate } from 'react-router-dom'
import { Users, Database, Shield, Trash2, UserCheck, UserX, Globe, Lock, Plus, X, Eye, EyeOff, Upload, FileText, Settings, MailCheck, UserPlus, Key, CheckCircle2, AlertCircle, Crown, Server, ToggleLeft, ToggleRight } from 'lucide-react'
import DefaultLayout from '@/components/layout/DefaultLayout'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import * as adminService from '@/services/admin/adminService'
import * as kubeconfigService from '@/services/kubeconfig/kubeconfigService'
import * as licenseService from '@/services/license/licenseService'
import * as clusterService from '@/services/cluster/clusterService'
import type { AdminUser, AdminCluster, AdminStats, AdminSettings } from '@/services/admin/adminService'
import type { LicenseInfo } from '@/services/license/licenseService'
import type { ClusterManagementInfo } from '@/services/cluster/clusterService'

type TabType = 'users' | 'clusters' | 'settings'

export default function AdminPage() {
  const { user, isLoading: authLoading } = useAuth()
  const [activeTab, setActiveTab] = useState<TabType>('users')
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [clusters, setClusters] = useState<AdminCluster[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Create user form state
  const [showCreateUser, setShowCreateUser] = useState(false)
  const [newUserEmail, setNewUserEmail] = useState('')
  const [newUserName, setNewUserName] = useState('')
  const [newUserPassword, setNewUserPassword] = useState('')
  const [newUserRole, setNewUserRole] = useState<'admin' | 'user'>('user')
  const [showPassword, setShowPassword] = useState(false)
  const [isCreating, setIsCreating] = useState(false)

  // Upload cluster state
  const [showUploadCluster, setShowUploadCluster] = useState(false)
  const [uploadMode, setUploadMode] = useState<'file' | 'paste'>('file')
  const [pasteContent, setPasteContent] = useState('')
  const [pasteName, setPasteName] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Settings state
  const [settings, setSettings] = useState<AdminSettings | null>(null)
  const [domainsInput, setDomainsInput] = useState('')
  const [isSavingSettings, setIsSavingSettings] = useState(false)

  // License state
  const [license, setLicense] = useState<LicenseInfo | null>(null)
  const [licenseKeyInput, setLicenseKeyInput] = useState('')
  const [isUpdatingLicense, setIsUpdatingLicense] = useState(false)
  const [licenseUpdateError, setLicenseUpdateError] = useState<string | null>(null)
  const [licenseUpdateSuccess, setLicenseUpdateSuccess] = useState(false)

  // Cluster management state (works without admin_panel feature)
  const [managedClusters, setManagedClusters] = useState<ClusterManagementInfo[]>([])
  const [clusterLimit, setClusterLimit] = useState<number>(-1)
  const [displayedCount, setDisplayedCount] = useState<number>(0)
  const [overLimitCount, setOverLimitCount] = useState<number>(0)

  // Check if user is admin
  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    if (isAdmin) {
      loadData()
    }
  }, [isAdmin])

  async function loadData() {
    try {
      setIsLoading(true)
      setError(null)

      // Always load license info and cluster management (don't require admin_panel feature)
      try {
        const [licenseData, clustersManagement] = await Promise.all([
          licenseService.getLicenseInfo(),
          clusterService.getClustersManagement(),
        ])
        setLicense(licenseData)
        setManagedClusters(clustersManagement.clusters)
        setClusterLimit(clustersManagement.limit)
        setDisplayedCount(clustersManagement.displayedCount)
        setOverLimitCount(clustersManagement.overLimitCount)
      } catch {
        // License/cluster info should always work, but don't block on it
      }

      // Try to load admin data (requires admin_panel feature)
      try {
        const [statsData, usersData, clustersData, settingsData] = await Promise.all([
          adminService.getAdminStats(),
          adminService.listUsers(),
          adminService.listClusters(),
          adminService.getSettings(),
        ])
        setStats(statsData)
        setUsers(usersData)
        setClusters(clustersData)
        setSettings(settingsData)
        setDomainsInput(settingsData.allowedDomains.join(', '))
      } catch (err) {
        // Admin data failed - likely due to license restriction
        // We still show the page so user can update license
        const message = err instanceof Error ? err.message : 'Failed to load admin data'
        if (message.includes('license')) {
          // Don't set error for license issues - we show the license section instead
        } else {
          setError(message)
        }
      }
    } finally {
      setIsLoading(false)
    }
  }

  async function handleToggleUserRole(userId: string, currentRole: 'admin' | 'user') {
    try {
      const newRole = currentRole === 'admin' ? 'user' : 'admin'
      const updatedUser = await adminService.updateUser(userId, { role: newRole })
      setUsers(prev => prev.map(u => (u.id === userId ? updatedUser : u)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user')
    }
  }

  async function handleToggleUserEnabled(userId: string, isEnabled: boolean) {
    try {
      const updatedUser = await adminService.updateUser(userId, { isEnabled: !isEnabled })
      setUsers(prev => prev.map(u => (u.id === userId ? updatedUser : u)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user')
    }
  }

  async function handleDeleteUser(userId: string) {
    if (!confirm('Are you sure you want to delete this user? This cannot be undone.')) return
    try {
      await adminService.deleteUser(userId)
      setUsers(prev => prev.filter(u => u.id !== userId))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete user')
    }
  }

  async function handleToggleClusterShared(clusterId: string, isShared: boolean) {
    try {
      const updatedCluster = await adminService.updateCluster(clusterId, { isShared: !isShared })
      setClusters(prev => prev.map(c => (c.id === clusterId ? updatedCluster : c)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update cluster')
    }
  }

  async function handleToggleClusterActive(clusterId: string, isActive: boolean) {
    try {
      const updatedCluster = await adminService.updateCluster(clusterId, { isActive: !isActive })
      setClusters(prev => prev.map(c => (c.id === clusterId ? updatedCluster : c)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update cluster')
    }
  }

  async function handleDeleteCluster(clusterId: string) {
    if (!confirm('Are you sure you want to delete this cluster? This cannot be undone.')) return
    try {
      await adminService.deleteCluster(clusterId)
      setClusters(prev => prev.filter(c => c.id !== clusterId))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete cluster')
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setIsCreating(true)

    try {
      const newUser = await adminService.createUser({
        email: newUserEmail,
        name: newUserName,
        password: newUserPassword,
        role: newUserRole,
      })
      setUsers(prev => [newUser, ...prev])
      setShowCreateUser(false)
      setNewUserEmail('')
      setNewUserName('')
      setNewUserPassword('')
      setNewUserRole('user')
      // Update stats
      if (stats) {
        setStats({
          ...stats,
          totalUsers: stats.totalUsers + 1,
          adminUsers: newUserRole === 'admin' ? stats.adminUsers + 1 : stats.adminUsers,
        })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create user')
    } finally {
      setIsCreating(false)
    }
  }

  async function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      setIsUploading(true)
      setUploadError(null)
      await kubeconfigService.uploadKubeconfigFile(file, true) // shared = true
      // Reload clusters to get the admin view
      const clustersData = await adminService.listClusters()
      setClusters(clustersData)
      setShowUploadCluster(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload')
    } finally {
      setIsUploading(false)
    }
  }

  async function handlePasteUpload() {
    if (!pasteContent.trim()) {
      setUploadError('Please paste kubeconfig content')
      return
    }
    if (!pasteName.trim()) {
      setUploadError('Please enter a name')
      return
    }

    try {
      setIsUploading(true)
      setUploadError(null)
      await kubeconfigService.uploadKubeconfig({
        name: pasteName,
        content: pasteContent,
        shared: true, // Admin uploads are shared by default
      })
      // Reload clusters to get the admin view
      const clustersData = await adminService.listClusters()
      setClusters(clustersData)
      setShowUploadCluster(false)
      setPasteContent('')
      setPasteName('')
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload')
    } finally {
      setIsUploading(false)
    }
  }

  async function handleSaveAllowedDomains() {
    try {
      setIsSavingSettings(true)
      setError(null)
      // Parse comma-separated domains
      const domains = domainsInput
        .split(',')
        .map(d => d.trim().toLowerCase())
        .filter(d => d.length > 0)
      const updatedSettings = await adminService.updateSettings({ allowedDomains: domains })
      setSettings(updatedSettings)
      setDomainsInput(updatedSettings.allowedDomains.join(', '))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update allowed domains')
    } finally {
      setIsSavingSettings(false)
    }
  }

  async function handleToggleInviteOnly() {
    if (!settings) return
    try {
      setIsSavingSettings(true)
      setError(null)
      const updatedSettings = await adminService.updateSettings({ inviteOnly: !settings.inviteOnly })
      setSettings(updatedSettings)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update invite-only setting')
    } finally {
      setIsSavingSettings(false)
    }
  }

  async function handleUpdateLicense() {
    if (!licenseKeyInput.trim()) {
      setLicenseUpdateError('Please enter a license key')
      return
    }
    try {
      setIsUpdatingLicense(true)
      setLicenseUpdateError(null)
      setLicenseUpdateSuccess(false)
      const updatedLicense = await licenseService.updateLicenseKey(licenseKeyInput.trim())
      setLicense(updatedLicense)
      setLicenseKeyInput('')
      setLicenseUpdateSuccess(true)
      // Reload cluster management to update counts
      const clustersManagement = await clusterService.getClustersManagement()
      setManagedClusters(clustersManagement.clusters)
      setClusterLimit(clustersManagement.limit)
      setDisplayedCount(clustersManagement.displayedCount)
      setOverLimitCount(clustersManagement.overLimitCount)
      // Auto-hide success message after 3 seconds
      setTimeout(() => setLicenseUpdateSuccess(false), 3000)
    } catch (err) {
      setLicenseUpdateError(err instanceof Error ? err.message : 'Failed to update license')
    } finally {
      setIsUpdatingLicense(false)
    }
  }

  async function handleToggleManagedCluster(clusterId: string, currentlyActive: boolean) {
    // Optimistic update - immediately show the change (before any async work)
    setManagedClusters(prev => prev.map(c =>
      c.id === clusterId ? { ...c, isEnabled: !currentlyActive } : c
    ))

    try {
      // Make the API call
      if (currentlyActive) {
        await kubeconfigService.deactivateKubeconfig(clusterId)
      } else {
        await kubeconfigService.activateKubeconfig(clusterId)
      }

      // Refresh data in background to get accurate displayed/overflow counts
      clusterService.getClustersManagement().then(clustersManagement => {
        setManagedClusters(clustersManagement.clusters)
        setDisplayedCount(clustersManagement.displayedCount)
        setOverLimitCount(clustersManagement.overLimitCount)
      }).catch(() => {
        // Silently ignore refresh errors - optimistic state is already shown
      })
    } catch (err) {
      // Revert optimistic update on error
      setManagedClusters(prev => prev.map(c =>
        c.id === clusterId ? { ...c, isEnabled: currentlyActive } : c
      ))
      setError(err instanceof Error ? err.message : 'Failed to toggle cluster')
    }
  }

  // Redirect non-admin users
  if (!authLoading && !isAdmin) {
    return <Navigate to="/" replace />
  }

  return (
    <DefaultLayout>
      <div className="container mx-auto max-w-6xl p-6">
        <div className="mb-6 flex items-center gap-3">
          <Shield className="h-8 w-8 text-primary" />
          <h1 className="text-2xl font-bold text-foreground">Admin Panel</h1>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="mb-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border bg-card p-4">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-2xl font-bold text-foreground">{stats.totalUsers}</div>
                  <div className="text-sm text-muted-foreground">Total Users</div>
                </div>
              </div>
            </div>
            <div className="rounded-lg border bg-card p-4">
              <div className="flex items-center gap-3">
                <Shield className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-2xl font-bold text-foreground">{stats.adminUsers}</div>
                  <div className="text-sm text-muted-foreground">Admin Users</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="mb-6 flex gap-2 border-b">
          <button
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'users'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Users className="h-4 w-4" />
            Users ({users.length})
          </button>
          <button
            onClick={() => setActiveTab('clusters')}
            className={`flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'clusters'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Database className="h-4 w-4" />
            Clusters ({managedClusters.length})
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'settings'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Settings className="h-4 w-4" />
            Settings
          </button>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-4 rounded-lg bg-destructive/10 p-4 text-destructive">
            {error}
            <button
              onClick={() => setError(null)}
              className="ml-2 underline hover:no-underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Content */}
        {isLoading ? (
          <div className="py-12 text-center text-muted-foreground">Loading...</div>
        ) : (
          <>
            {/* Users Tab */}
            {activeTab === 'users' && (
              <div className="space-y-4">
                {/* Create User Button/Form */}
                {!showCreateUser ? (
                  <Button onClick={() => setShowCreateUser(true)} className="mb-4">
                    <Plus className="mr-2 h-4 w-4" />
                    Create User
                  </Button>
                ) : (
                  <form onSubmit={handleCreateUser} className="mb-4 rounded-lg border bg-card p-4">
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-foreground">Create New User</h3>
                      <button
                        type="button"
                        onClick={() => setShowCreateUser(false)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-foreground">Email</label>
                        <input
                          type="email"
                          value={newUserEmail}
                          onChange={e => setNewUserEmail(e.target.value)}
                          placeholder="user@example.com"
                          required
                          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-foreground">Name</label>
                        <input
                          type="text"
                          value={newUserName}
                          onChange={e => setNewUserName(e.target.value)}
                          placeholder="John Doe"
                          required
                          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-foreground">Password</label>
                        <div className="relative">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            value={newUserPassword}
                            onChange={e => setNewUserPassword(e.target.value)}
                            placeholder="Minimum 6 characters"
                            required
                            minLength={6}
                            className="w-full rounded-md border border-border bg-background px-3 py-2 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-foreground">Role</label>
                        <select
                          value={newUserRole}
                          onChange={e => setNewUserRole(e.target.value as 'admin' | 'user')}
                          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                          <option value="user">User</option>
                          <option value="admin">Admin</option>
                        </select>
                      </div>
                    </div>
                    <div className="mt-4 flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        className="text-foreground"
                        onClick={() => setShowCreateUser(false)}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" disabled={isCreating}>
                        {isCreating ? 'Creating...' : 'Create User'}
                      </Button>
                    </div>
                  </form>
                )}

                {/* Users List */}
                {users.length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground">
                    No users found. Create one to get started.
                  </div>
                ) : (
                  users.map(u => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between rounded-lg border bg-card p-4"
                    >
                      <div className="flex items-center gap-4">
                        {u.avatarUrl ? (
                          <img
                            src={u.avatarUrl}
                            alt={u.name}
                            className="h-10 w-10 rounded-full"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted font-bold">
                            {u.name?.[0]?.toUpperCase() || 'U'}
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-foreground">{u.name}</span>
                            {u.role === 'admin' && (
                              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                                Admin
                              </span>
                            )}
                            {!u.isEnabled && (
                              <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                                Disabled
                              </span>
                            )}
                          </div>
                          <div className="text-sm text-muted-foreground">{u.email}</div>
                          <div className="text-xs text-muted-foreground">
                            Provider: {u.provider} | Joined:{' '}
                            {new Date(u.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-foreground"
                          onClick={() => handleToggleUserRole(u.id, u.role)}
                          title={u.role === 'admin' ? 'Demote to user' : 'Promote to admin'}
                        >
                          <Shield className="mr-1 h-4 w-4" />
                          {u.role === 'admin' ? 'Demote' : 'Promote'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-foreground"
                          onClick={() => handleToggleUserEnabled(u.id, u.isEnabled)}
                          title={u.isEnabled ? 'Disable user' : 'Enable user'}
                        >
                          {u.isEnabled ? (
                            <>
                              <UserX className="mr-1 h-4 w-4" />
                              Disable
                            </>
                          ) : (
                            <>
                              <UserCheck className="mr-1 h-4 w-4" />
                              Enable
                            </>
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteUser(u.id)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Clusters Tab */}
            {activeTab === 'clusters' && (
              <div className="space-y-4">
                {/* Cluster Management - works without Pro license */}
                {managedClusters.length > 0 && (
                  <div className="rounded-lg border bg-card p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Server className="h-5 w-5 text-primary" />
                        <div>
                          <h3 className="text-lg font-semibold text-foreground">Mounted Clusters</h3>
                          <p className="text-sm text-muted-foreground">
                            Toggle which clusters are active. {clusterLimit > 0 && `Your license allows ${clusterLimit} active online clusters.`}
                          </p>
                        </div>
                      </div>
                      {clusterLimit > 0 && (
                        <span className={`text-sm font-medium ${displayedCount >= clusterLimit ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'}`}>
                          {displayedCount} / {clusterLimit} displayed
                        </span>
                      )}
                    </div>
                    <div className="space-y-2 max-h-80 overflow-y-auto">
                      {[...managedClusters].sort((a, b) => a.name.localeCompare(b.name)).map(cluster => {
                        const isOverLimit = cluster.isEnabled && !cluster.isDisplayed && cluster.isOnline
                        return (
                          <div
                            key={cluster.id}
                            className={`flex items-center justify-between p-3 rounded-md border ${
                              !cluster.isOnline
                                ? 'bg-muted/10 border-border opacity-60'
                                : cluster.isDisplayed
                                  ? 'bg-green-500/5 border-green-500/20'
                                  : isOverLimit
                                    ? 'bg-amber-500/5 border-amber-500/20'
                                    : 'bg-muted/30 border-border'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`h-2 w-2 rounded-full ${
                                !cluster.isOnline ? 'bg-zinc-400'
                                : cluster.isDisplayed ? 'bg-green-500'
                                : isOverLimit ? 'bg-amber-500'
                                : 'bg-zinc-400'
                              }`} />
                              <div>
                                <span className="text-sm font-medium text-foreground">{cluster.name}</span>
                                {cluster.provider && (
                                  <span className="ml-2 text-xs text-muted-foreground">({cluster.provider})</span>
                                )}
                                {!cluster.isOnline && (
                                  <span className="ml-2 text-xs text-amber-600 dark:text-amber-400">offline</span>
                                )}
                                {isOverLimit && (
                                  <span className="ml-2 text-xs text-amber-600 dark:text-amber-400">over limit</span>
                                )}
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={!cluster.isEnabled && clusterLimit > 0 && displayedCount >= clusterLimit && cluster.isOnline}
                              onClick={() => handleToggleManagedCluster(cluster.id, cluster.isEnabled)}
                              className={cluster.isEnabled ? (cluster.isDisplayed ? 'text-green-600 hover:text-green-700' : 'text-amber-600 hover:text-amber-700') : 'text-muted-foreground'}
                            >
                              {cluster.isEnabled ? (
                                <><ToggleRight className="h-5 w-5 mr-1" /> Enabled</>
                              ) : (
                                <><ToggleLeft className="h-5 w-5 mr-1" /> Disabled</>
                              )}
                            </Button>
                          </div>
                        )
                      })}
                    </div>
                    {overLimitCount > 0 && (
                      <p className="mt-3 text-sm text-amber-600 dark:text-amber-400">
                        {overLimitCount} cluster{overLimitCount > 1 ? 's are' : ' is'} enabled but not displayed due to your license limit. Disable some clusters or upgrade your license.
                      </p>
                    )}
                  </div>
                )}

                {/* Upload Cluster Button/Form - requires Pro license */}
                {settings && (
                  !showUploadCluster ? (
                    <Button onClick={() => setShowUploadCluster(true)} className="mb-4">
                      <Upload className="mr-2 h-4 w-4" />
                      Upload Shared Cluster
                    </Button>
                  ) : (
                  <div className="mb-4 rounded-lg border bg-card p-4">
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-foreground">Upload Shared Kubeconfig</h3>
                      <button
                        type="button"
                        onClick={() => {
                          setShowUploadCluster(false)
                          setUploadError(null)
                        }}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                    <p className="mb-4 text-sm text-muted-foreground">
                      Uploaded clusters will be shared with all users.
                    </p>

                    {/* Upload Mode Toggle */}
                    <div className="mb-4 flex gap-2">
                      <Button
                        variant={uploadMode === 'file' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setUploadMode('file')}
                        className={uploadMode !== 'file' ? 'text-foreground' : ''}
                      >
                        <Upload className="mr-2 h-4 w-4" />
                        Upload File
                      </Button>
                      <Button
                        variant={uploadMode === 'paste' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setUploadMode('paste')}
                        className={uploadMode !== 'paste' ? 'text-foreground' : ''}
                      >
                        <FileText className="mr-2 h-4 w-4" />
                        Paste YAML
                      </Button>
                    </div>

                    {uploadError && (
                      <div className="mb-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                        {uploadError}
                      </div>
                    )}

                    {uploadMode === 'file' ? (
                      <div>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".yaml,.yml,.conf"
                          onChange={handleFileUpload}
                          className="hidden"
                          id="admin-kubeconfig-file"
                        />
                        <label
                          htmlFor="admin-kubeconfig-file"
                          className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border p-8 transition-colors hover:border-primary hover:bg-muted/50"
                        >
                          <Upload className="mb-2 h-8 w-8 text-muted-foreground" />
                          <span className="text-sm font-medium text-foreground">
                            {isUploading ? 'Uploading...' : 'Click to upload kubeconfig'}
                          </span>
                          <span className="mt-1 text-xs text-muted-foreground">
                            Supports .yaml, .yml, and .conf files
                          </span>
                        </label>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div>
                          <label className="mb-1 block text-sm font-medium text-foreground">Name</label>
                          <input
                            type="text"
                            value={pasteName}
                            onChange={e => setPasteName(e.target.value)}
                            placeholder="Production Cluster"
                            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-sm font-medium text-foreground">
                            Kubeconfig YAML
                          </label>
                          <textarea
                            value={pasteContent}
                            onChange={e => setPasteContent(e.target.value)}
                            placeholder="Paste your kubeconfig YAML here..."
                            rows={8}
                            className="w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            className="text-foreground"
                            onClick={() => {
                              setShowUploadCluster(false)
                              setUploadError(null)
                            }}
                          >
                            Cancel
                          </Button>
                          <Button
                            onClick={handlePasteUpload}
                            disabled={isUploading || !pasteContent || !pasteName}
                          >
                            {isUploading ? 'Uploading...' : 'Upload Configuration'}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                  )
                )}

                {/* Clusters List - requires Pro license */}
                {settings && (
                  clusters.length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground">
                    No clusters found. Upload a shared kubeconfig to get started.
                  </div>
                ) : (
                  clusters.map(c => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded-lg border bg-card p-4"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Database className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium text-foreground">{c.name}</span>
                          {c.isShared && (
                            <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-xs font-medium text-blue-500">
                              Shared
                            </span>
                          )}
                          {c.isActive ? (
                            <span className="rounded-full bg-green-500/10 px-2 py-0.5 text-xs font-medium text-green-500">
                              Active
                            </span>
                          ) : (
                            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                              Inactive
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-sm text-muted-foreground">
                          Contexts: {c.contexts.length > 0 ? c.contexts.join(', ') : 'None'}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Owner: {c.userId} | Added:{' '}
                          {new Date(c.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-foreground"
                          onClick={() => handleToggleClusterShared(c.id, c.isShared)}
                          title={c.isShared ? 'Make private' : 'Share with all users'}
                        >
                          {c.isShared ? (
                            <>
                              <Lock className="mr-1 h-4 w-4" />
                              Private
                            </>
                          ) : (
                            <>
                              <Globe className="mr-1 h-4 w-4" />
                              Share
                            </>
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-foreground"
                          onClick={() => handleToggleClusterActive(c.id, c.isActive)}
                        >
                          {c.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteCluster(c.id)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))
                )
                )}
              </div>
            )}

            {/* Settings Tab */}
            {activeTab === 'settings' && (
              <div className="space-y-6">
                {/* License Information - always show for upgrade path */}
                {license && (
                  <div className="rounded-lg border bg-card p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Key className="h-5 w-5 text-primary" />
                        <div>
                          <h3 className="text-lg font-semibold text-foreground">License</h3>
                          <p className="text-sm text-muted-foreground">
                            Current license status and tier information
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {license.tier === 'free' ? (
                          <span className="flex items-center gap-1.5 rounded-full bg-zinc-500/10 px-3 py-1 text-sm font-medium text-zinc-600 dark:text-zinc-400">
                            Free Tier
                          </span>
                        ) : license.isValid ? (
                          <span className="flex items-center gap-1.5 rounded-full bg-green-500/10 px-3 py-1 text-sm font-medium text-green-600 dark:text-green-400">
                            <CheckCircle2 className="h-4 w-4" />
                            Valid
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 rounded-full bg-red-500/10 px-3 py-1 text-sm font-medium text-red-600 dark:text-red-400">
                            <AlertCircle className="h-4 w-4" />
                            Invalid
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="rounded-lg border border-border bg-muted/30 p-4">
                        <div className="flex items-center gap-2">
                          <Crown className="h-4 w-4 text-primary" />
                          <span className="text-sm font-medium text-muted-foreground">Tier</span>
                        </div>
                        <div className="mt-1 text-xl font-bold capitalize text-foreground">
                          {license.tier}
                        </div>
                      </div>
                      <div className="rounded-lg border border-border bg-muted/30 p-4">
                        <div className="text-sm font-medium text-muted-foreground">Clusters</div>
                        <div className="mt-1 text-xl font-bold text-foreground">
                          {license.currentClusters} / {license.maxClusters < 0 ? 'Unlimited' : license.maxClusters}
                        </div>
                      </div>
                      <div className="rounded-lg border border-border bg-muted/30 p-4">
                        <div className="text-sm font-medium text-muted-foreground">Expires</div>
                        <div className="mt-1 text-xl font-bold text-foreground">
                          {license.expiresAt
                            ? new Date(license.expiresAt).toLocaleDateString()
                            : 'Never'}
                        </div>
                      </div>
                    </div>

                    {license.features && license.features.length > 0 && (
                      <div className="mt-4">
                        <div className="text-sm font-medium text-muted-foreground mb-2">Enabled Features</div>
                        <div className="flex flex-wrap gap-2">
                          {license.features.map(feature => (
                            <span
                              key={feature}
                              className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
                            >
                              {feature.replace('_', ' ')}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {license.message && (
                      <div className="mt-4 rounded-md bg-amber-500/10 p-3 text-sm text-amber-600 dark:text-amber-400">
                        {license.message}
                      </div>
                    )}

                    <div className="mt-4 rounded-md bg-muted/50 p-4">
                      <div className="text-sm font-medium text-foreground mb-2">Update License Key</div>
                      <p className="text-sm text-muted-foreground mb-3">
                        Enter your license key to unlock additional features and cluster limits.
                      </p>
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={licenseKeyInput}
                          onChange={e => setLicenseKeyInput(e.target.value)}
                          placeholder="Enter license key..."
                          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                        />
                        {licenseUpdateError && (
                          <div className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">
                            {licenseUpdateError}
                          </div>
                        )}
                        {licenseUpdateSuccess && (
                          <div className="rounded-md bg-green-500/10 p-2 text-sm text-green-600 dark:text-green-400">
                            License updated successfully!
                          </div>
                        )}
                        <Button
                          onClick={handleUpdateLicense}
                          disabled={isUpdatingLicense || !licenseKeyInput.trim()}
                        >
                          {isUpdatingLicense ? 'Updating...' : 'Update License'}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Allowed Domains - requires Pro license */}
                {settings && (
                  <div className="rounded-lg border bg-card p-6">
                    <div className="mb-4 flex items-center gap-3">
                      <MailCheck className="h-5 w-5 text-primary" />
                      <div>
                        <h3 className="text-lg font-semibold text-foreground">Allowed Email Domains</h3>
                        <p className="text-sm text-muted-foreground">
                          Restrict sign-ups to users with specific email domains. Leave empty to allow all domains.
                        </p>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-foreground">
                          Domains (comma-separated)
                        </label>
                        <input
                          type="text"
                          value={domainsInput}
                          onChange={e => setDomainsInput(e.target.value)}
                          placeholder="company.com, partner.org"
                          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                        />
                        <p className="mt-1 text-xs text-muted-foreground">
                          Example: company.com, partner.org
                        </p>
                      </div>
                      <Button
                        onClick={handleSaveAllowedDomains}
                        disabled={isSavingSettings}
                      >
                        {isSavingSettings ? 'Saving...' : 'Save Domains'}
                      </Button>
                      {settings.allowedDomains.length > 0 && (
                        <div className="mt-2">
                          <span className="text-sm text-muted-foreground">Current allowed domains: </span>
                          <span className="text-sm font-medium text-foreground">
                            {settings.allowedDomains.join(', ')}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Invite Only Mode - requires Pro license */}
                {settings && (
                  <div className="rounded-lg border bg-card p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <UserPlus className="h-5 w-5 text-primary" />
                        <div>
                          <h3 className="text-lg font-semibold text-foreground">Invite-Only Mode</h3>
                          <p className="text-sm text-muted-foreground">
                            When enabled, only pre-created users (invited by admin) can sign in via OAuth.
                            New users must be created in the Users tab before they can log in.
                          </p>
                        </div>
                      </div>
                      <Button
                        variant={settings.inviteOnly ? 'default' : 'outline'}
                        onClick={handleToggleInviteOnly}
                        disabled={isSavingSettings}
                        className={!settings.inviteOnly ? 'text-foreground' : ''}
                      >
                        {settings.inviteOnly ? (
                          <>
                            <Lock className="mr-2 h-4 w-4" />
                            Enabled
                          </>
                        ) : (
                          <>
                            <Globe className="mr-2 h-4 w-4" />
                            Disabled
                          </>
                        )}
                      </Button>
                    </div>
                    {settings.inviteOnly && (
                      <div className="mt-4 rounded-md bg-amber-500/10 p-3 text-sm text-amber-600 dark:text-amber-400">
                        Invite-only mode is enabled. New users must be created manually before they can sign in.
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </DefaultLayout>
  )
}
