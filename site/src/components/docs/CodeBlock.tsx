'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { cn } from '@/lib/utils'

interface CodeBlockProps {
  children: string
  language?: string
  title?: string
}

export function CodeBlock({ children, language, title }: CodeBlockProps) {
  const [copied, setCopied] = useState(false)

  const copy = () => {
    navigator.clipboard.writeText(children)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="not-prose my-6 overflow-hidden rounded-lg border border-border bg-card">
      {title && (
        <div className="flex items-center justify-between border-b border-border bg-muted/50 px-4 py-2">
          <span className="text-sm font-medium text-muted-foreground">{title}</span>
          {language && (
            <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
              {language}
            </span>
          )}
        </div>
      )}
      <div className="relative">
        <button
          onClick={copy}
          className={cn(
            'absolute right-2 top-2 rounded-md p-2 transition-colors',
            copied
              ? 'bg-green-500/10 text-green-500'
              : 'bg-muted text-muted-foreground hover:bg-muted hover:text-foreground'
          )}
          title="Copy to clipboard"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        </button>
        <pre className="overflow-x-auto p-4 pr-12">
          <code className="font-mono text-sm">{children}</code>
        </pre>
      </div>
    </div>
  )
}
