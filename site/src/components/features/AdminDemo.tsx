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
      <div className="flex items-center gap-2 border-b border-border bg-muted/50 px-3 py-2 sm:gap-3 sm:px-4 sm:py-3">
        <Shield className="h-4 w-4 text-primary sm:h-5 sm:w-5" />
        <span className="text-xs font-semibold text-foreground sm:text-sm">Admin</span>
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
            className={`flex flex-1 items-center justify-center gap-1 py-2 text-[10px] font-medium transition-colors sm:gap-2 sm:py-2.5 sm:text-xs ${
              activeTab === tab.id
                ? 'border-b-2 border-primary text-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <tab.icon className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="p-3 sm:p-4">
        {activeTab === 'settings' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-3 sm:space-y-4"
          >
            {/* Invite Only Toggle */}
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-2 sm:p-3">
              <div className="flex items-center gap-2 sm:gap-3">
                {inviteOnly ? (
                  <Lock className="h-3.5 w-3.5 text-primary sm:h-4 sm:w-4" />
                ) : (
                  <Globe className="h-3.5 w-3.5 text-muted-foreground sm:h-4 sm:w-4" />
                )}
                <div>
                  <div className="text-xs font-medium text-foreground sm:text-sm">Invite-Only</div>
                  <div className="text-[10px] text-muted-foreground sm:text-xs">
                    {inviteOnly ? 'Invited users only' : 'Open signup'}
                  </div>
                </div>
              </div>
              <button onClick={() => setInviteOnly(!inviteOnly)} className="text-primary">
                {inviteOnly ? (
                  <ToggleRight className="h-5 w-5 sm:h-6 sm:w-6" />
                ) : (
                  <ToggleLeft className="h-5 w-5 sm:h-6 sm:w-6" />
                )}
              </button>
            </div>

            {/* Allowed Domains */}
            <div className="rounded-lg border border-border bg-muted/30 p-2 sm:p-3">
              <div className="mb-1.5 text-xs font-medium text-foreground sm:mb-2 sm:text-sm">Domains</div>
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {['@co.com', '@partner.org'].map(domain => (
                  <span
                    key={domain}
                    className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary sm:px-2.5 sm:py-1 sm:text-xs"
                  >
                    {domain}
                  </span>
                ))}
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              <div className="rounded-lg border border-border bg-muted/30 p-2 text-center sm:p-3">
                <div className="text-xl font-bold text-foreground sm:text-2xl">12</div>
                <div className="text-[10px] text-muted-foreground sm:text-xs">Users</div>
              </div>
              <div className="rounded-lg border border-border bg-muted/30 p-2 text-center sm:p-3">
                <div className="text-xl font-bold text-foreground sm:text-2xl">3</div>
                <div className="text-[10px] text-muted-foreground sm:text-xs">Admins</div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'users' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-1.5 sm:space-y-2"
          >
            {[
              { name: 'Sarah C', role: 'admin', enabled: true },
              { name: 'Marcus J', role: 'user', enabled: true },
              { name: 'Old User', role: 'user', enabled: false },
            ].map((user, idx) => (
              <div
                key={idx}
                className={`flex items-center justify-between rounded-lg border p-2 sm:p-2.5 ${
                  user.enabled ? 'border-border' : 'border-border/50 opacity-60'
                }`}
              >
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-muted text-[10px] font-bold sm:h-7 sm:w-7 sm:text-xs">
                    {user.name[0]}
                  </div>
                  <div>
                    <div className="text-xs font-medium text-foreground sm:text-sm">{user.name}</div>
                    <div className="text-[10px] text-muted-foreground sm:text-xs">{user.role}</div>
                  </div>
                </div>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] sm:px-2 sm:text-xs ${
                    user.enabled
                      ? 'bg-green-500/10 text-green-500'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {user.enabled ? 'Active' : 'Off'}
                </span>
              </div>
            ))}
          </motion.div>
        )}

        {activeTab === 'clusters' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-1.5 sm:space-y-2"
          >
            {[
              { name: 'prod', contexts: 3, shared: true },
              { name: 'staging', contexts: 2, shared: true },
              { name: 'dev', contexts: 1, shared: false },
            ].map((cluster, idx) => (
              <div key={idx} className="flex items-center justify-between rounded-lg border border-border p-2 sm:p-2.5">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <Database className="h-3.5 w-3.5 text-muted-foreground sm:h-4 sm:w-4" />
                  <div>
                    <div className="text-xs font-medium text-foreground sm:text-sm">{cluster.name}</div>
                    <div className="text-[10px] text-muted-foreground sm:text-xs">{cluster.contexts} ctx</div>
                  </div>
                </div>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] sm:px-2 sm:text-xs ${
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
