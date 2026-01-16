'use client'

import { Link2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AnchorHeadingProps {
  id: string
  level?: 2 | 3
  children: React.ReactNode
  className?: string
}

export function AnchorHeading({ id, level = 2, children, className }: AnchorHeadingProps) {
  const Tag = level === 2 ? 'h2' : 'h3'

  const baseStyles = level === 2
    ? 'mt-10 scroll-mt-20 text-2xl font-bold'
    : 'mt-8 scroll-mt-20 text-xl font-semibold'

  return (
    <Tag id={id} className={cn('group flex items-center gap-2', baseStyles, className)}>
      <a href={`#${id}`} className="flex items-center gap-2 hover:text-primary transition-colors">
        {children}
        <Link2 className="h-4 w-4 opacity-0 group-hover:opacity-50 transition-opacity" />
      </a>
    </Tag>
  )
}
