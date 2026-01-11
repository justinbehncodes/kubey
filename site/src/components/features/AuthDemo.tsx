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
  { name: 'Sarah Chen', email: 'sarah@co.com', avatar: 'SC', role: 'admin', provider: 'github' },
  { name: 'Marcus J', email: 'marcus@co.com', avatar: 'MJ', role: 'user', provider: 'google' },
  { name: 'Alex R', email: 'alex@co.com', avatar: 'AR', role: 'user', provider: 'github' },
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
          className="p-4 sm:p-6"
        >
          <div className="mb-4 text-center sm:mb-6">
            <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 sm:mb-3 sm:h-12 sm:w-12">
              <Shield className="h-5 w-5 text-primary sm:h-6 sm:w-6" />
            </div>
            <h3 className="text-base font-semibold text-foreground sm:text-lg">Sign in to Kubey</h3>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              Use your company account
            </p>
          </div>

          <div className="space-y-2 sm:space-y-3">
            <button
              onClick={() => setShowLogin(false)}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5 text-xs font-medium text-foreground transition-all hover:bg-muted sm:gap-3 sm:px-4 sm:py-3 sm:text-sm"
            >
              <Github className="h-4 w-4 sm:h-5 sm:w-5" />
              Continue with GitHub
            </button>
            <button
              onClick={() => setShowLogin(false)}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5 text-xs font-medium text-foreground transition-all hover:bg-muted sm:gap-3 sm:px-4 sm:py-3 sm:text-sm"
            >
              <Chrome className="h-4 w-4 sm:h-5 sm:w-5" />
              Continue with Google
            </button>
          </div>

          <div className="mt-4 rounded-lg bg-muted/50 p-2 text-center text-[10px] text-muted-foreground sm:mt-6 sm:p-3 sm:text-xs">
            Only @company.com emails allowed
          </div>
        </motion.div>
      ) : (
        // Team View
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className="flex items-center justify-between border-b border-border bg-muted/50 px-3 py-2 sm:px-4 sm:py-3">
            <div className="flex items-center gap-2">
              <Users className="h-3.5 w-3.5 text-muted-foreground sm:h-4 sm:w-4" />
              <span className="text-xs font-medium text-foreground sm:text-sm">Team</span>
            </div>
            <button
              onClick={() => setShowLogin(true)}
              className="text-[10px] text-primary hover:underline sm:text-xs"
            >
              Login
            </button>
          </div>

          <div className="divide-y divide-border">
            {teamMembers.map((member, idx) => (
              <motion.div
                key={member.email}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="flex items-center justify-between px-3 py-2 sm:px-4 sm:py-3"
              >
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary sm:h-8 sm:w-8 sm:text-xs">
                    {member.avatar}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <span className="text-xs font-medium text-foreground sm:text-sm">{member.name}</span>
                      {member.role === 'admin' && (
                        <span className="rounded bg-primary/10 px-1 py-0.5 text-[8px] font-medium text-primary sm:px-1.5 sm:text-xs">
                          Admin
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-muted-foreground sm:text-xs">{member.email}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  {member.provider === 'github' ? (
                    <Github className="h-3 w-3 text-muted-foreground sm:h-4 sm:w-4" />
                  ) : (
                    <Chrome className="h-3 w-3 text-muted-foreground sm:h-4 sm:w-4" />
                  )}
                  <div className="flex h-4 w-4 items-center justify-center rounded-full bg-green-500/10 sm:h-5 sm:w-5">
                    <Check className="h-2.5 w-2.5 text-green-500 sm:h-3 sm:w-3" />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="border-t border-border bg-muted/30 px-3 py-1.5 text-center text-[10px] text-muted-foreground sm:px-4 sm:py-2 sm:text-xs">
            3 team members
          </div>
        </motion.div>
      )}
    </div>
  )
}
