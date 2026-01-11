'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Settings, Users, Database, Shield, ToggleLeft, ToggleRight, Globe, Lock } from 'lucide-react'

export function AdminDemo() {
  const [inviteOnly, setInviteOnly] = useState(true)
  const [activeTab, setActiveTab] = useState<'users' | 'clusters' | 'settings'>('settings')

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-border bg-muted/50 px-4 py-3">
        <Shield className="h-5 w-5 text-primary" />
        <span className="text-sm font-semibold text-foreground">Admin Panel</span>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border">
        {[
          { id: 'users', icon: Users, label: 'Users' },
          { id: 'clusters', icon: Database, label: 'Clusters' },
          { id: 'settings', icon: Settings, label: 'Settings' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`flex flex-1 items-center justify-center gap-2 py-2.5 text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-b-2 border-primary text-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <tab.icon className="h-3.5 w-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="p-4">
        {activeTab === 'settings' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4"
          >
            {/* Invite Only Toggle */}
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-3">
              <div className="flex items-center gap-3">
                {inviteOnly ? (
                  <Lock className="h-4 w-4 text-primary" />
                ) : (
                  <Globe className="h-4 w-4 text-muted-foreground" />
                )}
                <div>
                  <div className="text-sm font-medium text-foreground">Invite-Only Mode</div>
                  <div className="text-xs text-muted-foreground">
                    {inviteOnly ? 'Only invited users can sign in' : 'Anyone can sign up'}
                  </div>
                </div>
              </div>
              <button onClick={() => setInviteOnly(!inviteOnly)} className="text-primary">
                {inviteOnly ? (
                  <ToggleRight className="h-6 w-6" />
                ) : (
                  <ToggleLeft className="h-6 w-6" />
                )}
              </button>
            </div>

            {/* Allowed Domains */}
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <div className="mb-2 text-sm font-medium text-foreground">Allowed Domains</div>
              <div className="flex flex-wrap gap-2">
                {['company.com', 'partner.org'].map(domain => (
                  <span
                    key={domain}
                    className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
                  >
                    @{domain}
                  </span>
                ))}
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-border bg-muted/30 p-3 text-center">
                <div className="text-2xl font-bold text-foreground">12</div>
                <div className="text-xs text-muted-foreground">Total Users</div>
              </div>
              <div className="rounded-lg border border-border bg-muted/30 p-3 text-center">
                <div className="text-2xl font-bold text-foreground">3</div>
                <div className="text-xs text-muted-foreground">Admins</div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'users' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-2"
          >
            {[
              { name: 'Sarah Chen', role: 'admin', enabled: true },
              { name: 'Marcus Johnson', role: 'user', enabled: true },
              { name: 'Old Employee', role: 'user', enabled: false },
            ].map((user, idx) => (
              <div
                key={idx}
                className={`flex items-center justify-between rounded-lg border p-2.5 ${
                  user.enabled ? 'border-border' : 'border-border/50 opacity-60'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-bold">
                    {user.name[0]}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-foreground">{user.name}</div>
                    <div className="text-xs text-muted-foreground">{user.role}</div>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    user.enabled
                      ? 'bg-green-500/10 text-green-500'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {user.enabled ? 'Active' : 'Disabled'}
                </span>
              </div>
            ))}
          </motion.div>
        )}

        {activeTab === 'clusters' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-2"
          >
            {[
              { name: 'production', contexts: 3, shared: true },
              { name: 'staging', contexts: 2, shared: true },
              { name: 'dev-local', contexts: 1, shared: false },
            ].map((cluster, idx) => (
              <div key={idx} className="flex items-center justify-between rounded-lg border border-border p-2.5">
                <div className="flex items-center gap-2">
                  <Database className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <div className="text-sm font-medium text-foreground">{cluster.name}</div>
                    <div className="text-xs text-muted-foreground">{cluster.contexts} contexts</div>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    cluster.shared
                      ? 'bg-blue-500/10 text-blue-500'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {cluster.shared ? 'Shared' : 'Private'}
                </span>
              </div>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  )
}
