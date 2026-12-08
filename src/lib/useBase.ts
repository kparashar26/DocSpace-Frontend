import { useLocation } from 'react-router-dom'

/** The current area's base path: "/app", "/viewer" or "/admin". */
export function useBase(): string {
  const { pathname } = useLocation()
  return '/' + (pathname.split('/')[1] ?? 'app')
}
