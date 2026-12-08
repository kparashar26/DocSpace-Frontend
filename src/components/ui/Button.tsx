import type { ButtonHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'
import { buttonStyles, type ButtonSize, type ButtonVariant } from './buttonStyles'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
}

export default function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return <button type={type} className={cn(buttonStyles(variant, size), className)} {...props} />
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Required: icon-only buttons need an accessible name. */
  'aria-label': string
  tone?: 'default' | 'danger' | 'primary'
}

export function IconButton({
  tone = 'default',
  type = 'button',
  className,
  ...props
}: IconButtonProps) {
  const tones = {
    default: 'text-muted hover:bg-surface-2 hover:text-fg',
    primary: 'text-muted hover:bg-primary-soft hover:text-primary-soft-fg',
    danger: 'text-muted hover:bg-danger-soft hover:text-danger-soft-fg',
  }
  return (
    <button
      type={type}
      title={props['aria-label']}
      className={cn(
        'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors disabled:opacity-50',
        tones[tone],
        className,
      )}
      {...props}
    />
  )
}
