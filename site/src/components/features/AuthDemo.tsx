'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Github, Chrome, Shield, Users, Check } from 'lucide-react'

interface TeamMember {
  name: string
  email: string
  avatar: string
  role: 'admin' | 'user'
  provider: 'github' | 'google'
}

const teamMembers: TeamMember[] = [
  { name: 'Sarah Chen', email: 'sarah@company.com', avatar: 'SC', role: 'admin', provider: 'github' },
  { name: 'Marcus Johnson', email: 'marcus@company.com', avatar: 'MJ', role: 'user', provider: 'google' },
  { name: 'Alex Rivera', email: 'alex@company.com', avatar: 'AR', role: 'user', provider: 'github' },
  { name: 'Jordan Kim', email: 'jordan@company.com', avatar: 'JK', role: 'user', provider: 'google' },
]

export function AuthDemo() {
  const [showLogin, setShowLogin] = useState(true)

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      {showLogin ? (
        // Login View
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="p-6"
        >
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">Sign in to Kubey</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Use your company account to continue
            </p>
          </div>

          <div className="space-y-3">
            <button
              onClick={() => setShowLogin(false)}
              className="flex w-full items-center justify-center gap-3 rounded-lg border border-border bg-background px-4 py-3 text-sm font-medium text-foreground transition-all hover:bg-muted"
            >
              <Github className="h-5 w-5" />
              Continue with GitHub
            </button>
            <button
              onClick={() => setShowLogin(false)}
              className="flex w-full items-center justify-center gap-3 rounded-lg border border-border bg-background px-4 py-3 text-sm font-medium text-foreground transition-all hover:bg-muted"
            >
              <Chrome className="h-5 w-5" />
              Continue with Google
            </button>
          </div>

          <div className="mt-6 rounded-lg bg-muted/50 p-3 text-center text-xs text-muted-foreground">
            Only @company.com emails are allowed
          </div>
        </motion.div>
      ) : (
        // Team View
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className="flex items-center justify-between border-b border-border bg-muted/50 px-4 py-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">Team Members</span>
            </div>
            <button
              onClick={() => setShowLogin(true)}
              className="text-xs text-primary hover:underline"
            >
              View login
            </button>
          </div>

          <div className="divide-y divide-border">
            {teamMembers.map((member, idx) => (
              <motion.div
                key={member.email}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="flex items-center justify-between px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {member.avatar}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">{member.name}</span>
                      {member.role === 'admin' && (
                        <span className="rounded bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                          Admin
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">{member.email}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {member.provider === 'github' ? (
                    <Github className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Chrome className="h-4 w-4 text-muted-foreground" />
                  )}
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-green-500/10">
                    <Check className="h-3 w-3 text-green-500" />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="border-t border-border bg-muted/30 px-4 py-2 text-center text-xs text-muted-foreground">
            4 team members with access
          </div>
        </motion.div>
      )}
    </div>
  )
}
