import type { LucideIcon } from 'lucide-react'
import {
  FileText,
  FolderKanban,
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react'
import type { BadgeTone } from '../ui/Badge'

export function getRoleBadgeTone(role: string): BadgeTone {
  switch (role.toLowerCase()) {
    case 'admin':
      return 'info'
    case 'editor':
      return 'success'
    default:
      return 'neutral'
  }
}

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  description: string
  section: 'workspace' | 'admin'
  /**
   * UI visibility hint only. Backend authorization remains authoritative
   * because role permissions can be customized by administrators.
   */
  suggestedRole?: 'admin'
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: 'Overview',
    to: '/',
    icon: LayoutDashboard,
    description: 'Workspace summary and backend readiness',
    section: 'workspace',
  },
  {
    label: 'Documents',
    to: '/documents',
    icon: FileText,
    description: 'Upload, search, filter, and download files',
    section: 'workspace',
  },
  {
    label: 'Workspaces',
    to: '/workspaces',
    icon: FolderKanban,
    description: 'Browse and organize document workspaces',
    section: 'workspace',
  },
  {
    label: 'AI Chat',
    to: '/chat',
    icon: MessageSquare,
    description: 'Ask grounded questions with document citations',
    section: 'workspace',
  },
  {
    label: 'Admin',
    to: '/admin',
    icon: ShieldCheck,
    description: 'Users, roles, permissions, and system activity',
    section: 'admin',
    suggestedRole: 'admin',
  },
]

export interface RouteMeta {
  title: string
  subtitle: string
}

const ROUTE_META_MAP: Array<{ match: (path: string) => boolean; meta: RouteMeta }> = [
  {
    match: (path) => path === '/',
    meta: {
      title: 'Overview',
      subtitle: 'Workspace status and quick navigation',
    },
  },
  {
    match: (path) => path.startsWith('/documents'),
    meta: {
      title: 'Documents',
      subtitle: 'Manage PDF, DOCX, and TXT files in your library',
    },
  },
  {
    match: (path) => path.startsWith('/workspaces'),
    meta: {
      title: 'Workspaces',
      subtitle: 'Shared workspace categories for your documents',
    },
  },
  {
    match: (path) => path.startsWith('/chat'),
    meta: {
      title: 'AI Chat',
      subtitle: 'Grounded Q&A across your uploaded documents',
    },
  },
  {
    match: (path) => path.startsWith('/admin'),
    meta: {
      title: 'Administration',
      subtitle: 'Manage users, roles, permissions, and audit activity',
    },
  },
  {
    match: (path) => path.startsWith('/login'),
    meta: {
      title: 'Sign In',
      subtitle: 'Authenticate with your DocSpace account',
    },
  },
  {
    match: (path) => path.startsWith('/register'),
    meta: {
      title: 'Create Account',
      subtitle: 'Register a new DocSpace viewer account',
    },
  },
]

export function getRouteMeta(pathname: string): RouteMeta {
  const matched = ROUTE_META_MAP.find((entry) => entry.match(pathname))
  return (
    matched?.meta ?? {
      title: 'DocSpace',
      subtitle: 'Document & AI Workspace',
    }
  )
}
