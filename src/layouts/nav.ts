
import {
  Bot,
  FolderKanban,
  Files,
  History,
  LayoutDashboard,
  MessageSquare,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type Area = 'app' | 'viewer' | 'admin'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  end?: boolean
  also?: string[]
}

export interface NavSection {
  title: string
  items: NavItem[]
}

export interface AreaConfig {
  subtitle: string
  sections: NavSection[]
}

const account = (base: string): NavSection => ({
  title: 'Account',
  items: [
    { label: 'Settings', to: `${base}/settings`, icon: Settings },
  ],
})

export const NAV: Record<Area, AreaConfig> = {
  app: {
    subtitle: 'Workspace',
    sections: [
      {
        title: 'Workspace',
        items: [
          { label: 'Dashboard', to: '/app', icon: LayoutDashboard, end: true },
          { label: 'My Documents', to: '/app/documents', icon: Files, also: ['/app/upload'] },
          { label: 'AI Chat', to: '/app/chat', icon: MessageSquare },
          { label: 'Chat History', to: '/app/history', icon: History },
        ],
      },
      account('/app'),
    ],
  },

  viewer: {
    subtitle: 'Viewer workspace',
    sections: [
      {
        title: 'Workspace',
        items: [
          { label: 'Dashboard', to: '/viewer', icon: LayoutDashboard, end: true },
          { label: 'My Documents', to: '/viewer/documents', icon: Files },
          { label: 'AI Chat', to: '/viewer/chat', icon: MessageSquare },
          { label: 'Chat History', to: '/viewer/history', icon: History },
        ],
      },
      account('/viewer'),
    ],
  },

  admin: {
    subtitle: 'Administration',
    sections: [
      {
        title: 'Admin menu',
        items: [
          { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
          { label: 'User Management', to: '/admin/users', icon: Users },
          { label: 'Roles & Permissions', to: '/admin/roles', icon: ShieldCheck },
          { label: 'Documents', to: '/admin/documents', icon: Files, also: ['/admin/upload'] },
          { label: 'Workspaces', to: '/admin/workspaces', icon: FolderKanban },
          { label: 'AI Analytics', to: '/admin/analytics', icon: Bot },
          { label: 'Settings', to: '/admin/settings', icon: Settings },
        ],
      },
    ],
  },
}
