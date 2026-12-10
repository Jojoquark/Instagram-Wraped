import { useId } from 'react'

export function Mark({ className = 'h-7 w-7' }: { className?: string }) {
  // unique gradient id per instance: a shared id breaks when the first <svg> on the page is hidden
  const id = `mark-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#ffc93d" />
          <stop offset=".45" stopColor="#ff2e7e" />
          <stop offset="1" stopColor="#7a3cff" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="22" fill="none" stroke={`url(#${id})`} strokeWidth="8" />
      <circle cx="32" cy="32" r="7" fill={`url(#${id})`} />
    </svg>
  )
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Mark />
      <span className="whitespace-nowrap font-display text-[0.95rem] font-semibold tracking-[-0.02em]">
        Instagram <span className="bg-gradient-to-r from-sun via-pink to-violet bg-clip-text text-transparent">Wrapped</span>
      </span>
    </span>
  )
}
