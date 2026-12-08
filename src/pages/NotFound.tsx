import { Link } from 'react-router-dom'
import { buttonStyles } from '../components/ui/buttonStyles'

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-canvas p-6 text-center">
      <p className="text-5xl font-bold text-primary">404</p>
      <h1 className="text-xl font-semibold text-fg">Page not found</h1>
      <p className="max-w-sm text-sm text-muted">
        The page you're looking for doesn't exist or has moved.
      </p>
      <Link to="/" className={buttonStyles('primary', 'lg')}>
        Back to DocSpace
      </Link>
    </div>
  )
}
