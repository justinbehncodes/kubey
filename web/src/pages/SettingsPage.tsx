import { useEffect, useState, useRef } from 'react'
import { Upload, Trash2, Check, X, FileText, AlertCircle, Sun, Moon, Monitor } from 'lucide-react'
import DefaultLayout from '@/components/layout/DefaultLayout'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import { useTheme } from '@/components/theme-provider'
import type { Kubeconfig } from '@/types/kubeconfig'
import * as kubeconfigService from '@/services/kubeconfig/kubeconfigService'

export default function SettingsPage() {
  const { user, mode } = useAuth()
  const { theme, setTheme } = useTheme()
  const [kubeconfigs, setKubeconfigs] = useState<Kubeconfig[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [uploadMode, setUploadMode] = useState<'file' | 'paste'>('file')
  const [pasteContent, setPasteContent] = useState('')
  const [pasteName, setPasteName] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    loadKubeconfigs()
  }, [])

  async function loadKubeconfigs() {
    try {
      setIsLoading(true)
      const configs = await kubeconfigService.listKubeconfigs()
      setKubeconfigs(configs)
      setError(null)
    } catch (err) {
      setError('Failed to load kubeconfigs')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  async function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      setIsUploading(true)
      setUploadError(null)
      const config = await kubeconfigService.uploadKubeconfigFile(file)
      setKubeconfigs(prev => [config, ...prev])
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
      const config = await kubeconfigService.uploadKubeconfig({
        name: pasteName,
        content: pasteContent,
      })
      setKubeconfigs(prev => [config, ...prev])
      setPasteContent('')
      setPasteName('')
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload')
    } finally {
      setIsUploading(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this kubeconfig?')) return

    try {
      await kubeconfigService.deleteKubeconfig(id)
      setKubeconfigs(prev => prev.filter(k => k.id !== id))
    } catch (err) {
      setError('Failed to delete kubeconfig')
    }
  }

  async function handleToggleActive(id: string, currentlyActive: boolean) {
    try {
      if (currentlyActive) {
        await kubeconfigService.deactivateKubeconfig(id)
      } else {
        await kubeconfigService.activateKubeconfig(id)
      }
      setKubeconfigs(prev =>
        prev.map(k => (k.id === id ? { ...k, isActive: !currentlyActive } : k))
      )
    } catch (err) {
      setError('Failed to update kubeconfig')
    }
  }

  return (
    <DefaultLayout>
      <div className="container mx-auto max-w-4xl p-6">
        <h1 className="mb-6 text-2xl font-bold text-foreground">Settings</h1>

        {/* User Info Section */}
        <section className="mb-8 rounded-lg border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Account</h2>
          <div className="flex items-center gap-4">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="h-16 w-16 rounded-full"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted text-2xl font-bold text-foreground">
                {user?.name?.[0]?.toUpperCase() || 'U'}
              </div>
            )}
            <div>
              <div className="text-lg font-medium text-foreground">{user?.name || 'User'}</div>
              {user?.email && (
                <div className="text-sm text-muted-foreground">{user.email}</div>
              )}
              <div className="mt-1 text-xs text-muted-foreground">
                Mode: {mode === 'single' ? 'Single User' : 'Multi User'}
                {user?.provider && user.provider !== 'local' && ` (${user.provider})`}
              </div>
            </div>
          </div>
        </section>

        {/* Appearance Section */}
        <section className="mb-8 rounded-lg border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Appearance</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Choose your preferred theme for the application.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => setTheme('light')}
              className={`flex flex-col items-center gap-2 rounded-lg border p-4 transition-colors hover:bg-muted ${
                theme === 'light' ? 'border-primary bg-primary/5' : 'border-border'
              }`}
            >
              <Sun className="h-6 w-6 text-foreground" />
              <span className="text-sm font-medium text-foreground">Light</span>
            </button>
            <button
              onClick={() => setTheme('dark')}
              className={`flex flex-col items-center gap-2 rounded-lg border p-4 transition-colors hover:bg-muted ${
                theme === 'dark' ? 'border-primary bg-primary/5' : 'border-border'
              }`}
            >
              <Moon className="h-6 w-6 text-foreground" />
              <span className="text-sm font-medium text-foreground">Dark</span>
            </button>
            <button
              onClick={() => setTheme('system')}
              className={`flex flex-col items-center gap-2 rounded-lg border p-4 transition-colors hover:bg-muted ${
                theme === 'system' ? 'border-primary bg-primary/5' : 'border-border'
              }`}
            >
              <Monitor className="h-6 w-6 text-foreground" />
              <span className="text-sm font-medium text-foreground">System</span>
            </button>
          </div>
        </section>

        {/* Kubeconfig Management Section */}
        <section className="rounded-lg border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Kubernetes Configurations</h2>
          <p className="mb-6 text-sm text-muted-foreground">
            Upload your kubeconfig files to connect to Kubernetes clusters.
            Your configurations are encrypted at rest.
          </p>

          {/* Upload Section */}
          <div className="mb-6 rounded-lg border p-4">
            <div className="mb-4 flex gap-2">
              <Button
                variant={uploadMode === 'file' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setUploadMode('file')}
              >
                <Upload className="mr-2 h-4 w-4" />
                Upload File
              </Button>
              <Button
                variant={uploadMode === 'paste' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setUploadMode('paste')}
              >
                <FileText className="mr-2 h-4 w-4" />
                Paste YAML
              </Button>
            </div>

            {uploadError && (
              <div className="mb-4 flex items-center gap-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="h-4 w-4" />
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
                  id="kubeconfig-file"
                />
                <label
                  htmlFor="kubeconfig-file"
                  className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 transition-colors hover:border-primary hover:bg-muted/50"
                >
                  <Upload className="mb-2 h-8 w-8 text-muted-foreground" />
                  <span className="text-sm font-medium">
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
                    placeholder="My Cluster Config"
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
                    rows={10}
                    className="w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <Button
                  onClick={handlePasteUpload}
                  disabled={isUploading || !pasteContent || !pasteName}
                >
                  {isUploading ? 'Uploading...' : 'Upload Configuration'}
                </Button>
              </div>
            )}
          </div>

          {/* Kubeconfig List */}
          {isLoading ? (
            <div className="py-8 text-center text-muted-foreground">
              Loading configurations...
            </div>
          ) : error ? (
            <div className="py-8 text-center text-destructive">{error}</div>
          ) : kubeconfigs.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              No kubeconfigs uploaded yet. Upload one to get started.
            </div>
          ) : (
            <div className="space-y-3">
              {kubeconfigs.map(config => (
                <div
                  key={config.id}
                  className="flex items-center justify-between rounded-lg border p-4"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">{config.name}</span>
                      {config.isActive ? (
                        <span className="rounded-full bg-green-500/10 px-2 py-0.5 text-xs font-medium text-green-500">
                          Active
                        </span>
                      ) : (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                          Inactive
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      Contexts: {config.contexts.join(', ') || 'None'}
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      Added: {new Date(config.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleToggleActive(config.id, config.isActive)}
                      title={config.isActive ? 'Deactivate' : 'Activate'}
                    >
                      {config.isActive ? (
                        <X className="h-4 w-4" />
                      ) : (
                        <Check className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(config.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </DefaultLayout>
  )
}
