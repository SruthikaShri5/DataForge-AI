export function Spinner({ size='md', className='' }: { size?:'sm'|'md'|'lg'; className?: string }) {
  const s = { sm:'w-4 h-4 border-2', md:'w-6 h-6 border-2', lg:'w-10 h-10 border-[3px]' }[size]
  return <div className={`${s} rounded-full animate-spin ${className}`}
    style={{ borderColor:'rgba(255,255,255,0.1)', borderTopColor:'var(--teal)' }} />
}
