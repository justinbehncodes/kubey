import { User, Settings, LogOut, Shield } from 'lucide-react'
import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useClickOutside } from '@/hooks/useClickOutside'
import { useKeydownShortcut } from '@/hooks/useKeydownShortcut'
import { useAuth } from '@/contexts/AuthContext'

export default function UserMenu() {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const { user, mode, logout } = useAuth()

  const toggleOpen = () => setIsOpen(prev => !prev)

  useClickOutside(menuRef, () => setIsOpen(false))
  useKeydownShortcut(
    { key: 'u', ctrl: false, alt: false, shift: false, meta: false },
    toggleOpen,
    'Toggle User Menu',
    'Open or close the user menu'
  )

  const handleSettings = () => {
    setIsOpen(false)
    navigate('/settings')
  }

  const handleAdmin = () => {
    setIsOpen(false)
    navigate('/admin')
  }

  const handleLogout = async () => {
    setIsOpen(false)
    await logout()
  }

  const isAdmin = user?.role === 'admin'

  // Get user display info
  const displayName = user?.name || 'User'
  const displayEmail = user?.email || ''
  const avatarUrl = user?.avatarUrl

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={toggleOpen}
        className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 w-10 cursor-pointer"
      >
        <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center hover:bg-accent cursor-pointer transition-colors overflow-hidden">
          {avatarUrl ? (
            <img src={avatarUrl} alt={displayName} className="h-full w-full object-cover" />
          ) : (
            <User className="h-7 w-7 text-muted-foreground" />
          )}
        </div>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full z-50 mt-1 w-48 rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md">
          <div className="px-2 py-1.5 text-sm font-semibold">
            {displayName}
          </div>
          {displayEmail && (
            <div className="px-2 py-1 text-xs text-muted-foreground">
              {displayEmail}
            </div>
          )}
          <div className="my-1 h-px bg-border" />

          {isAdmin && (
            <button
              onClick={handleAdmin}
              className="relative flex w-full cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground text-foreground"
            >
              <Shield className="mr-2 h-4 w-4" />
              Admin Panel
            </button>
          )}

          <button
            onClick={handleSettings}
            className="relative flex w-full cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground text-foreground"
          >
            <Settings className="mr-2 h-4 w-4" />
            Settings
          </button>

          {mode !== 'single' && (
            <>
              <div className="my-1 h-px bg-border" />
              <button
                onClick={handleLogout}
                className="relative flex w-full cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground text-foreground"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}