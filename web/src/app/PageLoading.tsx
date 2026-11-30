/**
 * First-load placeholder for a page with nothing cached: ruled rows the shape of
 * the list that will arrive. The Shell's WakingNotice explains long waits.
 */
export function PageLoading({ rows = 3, offline, className = 'mt-4' }: { rows?: number; offline?: string; className?: string }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">Loading…</span>
      {offline && <p className="mb-2 text-muted">{offline}</p>}
      <ul aria-hidden="true" className="animate-pulse">
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} data-skeleton className="flex items-center gap-4 border-b border-rule py-4">
            <span className="h-10 w-10 shrink-0 rounded-full bg-paper-2" />
            <span className="flex-1">
              <span className="block h-4 rounded bg-paper-2" style={{ width: `${[62, 48, 70, 55][i % 4]}%` }} />
              <span className="mt-2 block h-3 w-1/4 rounded bg-paper-2" />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
