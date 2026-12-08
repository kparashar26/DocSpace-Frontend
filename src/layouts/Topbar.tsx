import { Layers3, Menu } from 'lucide-react'
import { IconButton } from '../components/ui/Button'

/** Slim header shown on phones/tablets only; on desktop the sidebar is always visible. */
export default function Topbar({ onMenu }: { onMenu: () => void }) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-surface px-4 sm:px-6 lg:hidden">
      <IconButton aria-label="Open menu" onClick={onMenu}>
        <Menu size={20} />
      </IconButton>
      <div className="flex items-center gap-2">
        <span className="rounded-lg bg-primary p-1.5 text-white">
          <Layers3 size={16} aria-hidden />
        </span>
        <span className="font-bold text-fg">DocSpace</span>
      </div>
    </header>
  )
}
