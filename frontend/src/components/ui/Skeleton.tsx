// Skeleton loading components — match page layout shapes

function SkeletonBox({ className = '', style = {} }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`skeleton ${className}`} style={style} />
}

export function SkeletonDashboard() {
  return (
    <div className="page-wrapper">
      {/* Header */}
      <div className="space-y-2">
        <SkeletonBox className="h-3 w-32 rounded" />
        <SkeletonBox className="h-7 w-48 rounded-lg" />
        <SkeletonBox className="h-3 w-56 rounded" />
      </div>
      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl p-5 space-y-3" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
            <SkeletonBox className="h-3 w-24 rounded" />
            <SkeletonBox className="h-8 w-16 rounded-lg" />
          </div>
        ))}
      </div>
      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-2xl p-5 flex items-center gap-4" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
            <SkeletonBox className="w-10 h-10 rounded-xl flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <SkeletonBox className="h-3 w-28 rounded" />
              <SkeletonBox className="h-2.5 w-40 rounded" />
            </div>
          </div>
        ))}
      </div>
      {/* Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
            <div className="px-5 py-4" style={{ borderBottom: '1px solid var(--border)' }}>
              <SkeletonBox className="h-4 w-40 rounded" />
            </div>
            {Array.from({ length: 4 }).map((_, j) => (
              <div key={j} className="flex items-center gap-3 px-5 py-3.5" style={{ borderBottom: '1px solid var(--border)' }}>
                <SkeletonBox className="w-8 h-8 rounded-lg flex-shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <SkeletonBox className="h-3 w-36 rounded" />
                  <SkeletonBox className="h-2.5 w-24 rounded" />
                </div>
                <SkeletonBox className="h-5 w-16 rounded-full" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export function SkeletonDatasets() {
  return (
    <div className="page-wrapper">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <SkeletonBox className="h-7 w-32 rounded-lg" />
          <SkeletonBox className="h-3 w-24 rounded" />
        </div>
        <SkeletonBox className="h-9 w-28 rounded-xl" />
      </div>
      <SkeletonBox className="h-10 w-64 rounded-xl" />
      <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
        <div className="px-4 py-3" style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border)' }}>
          <div className="flex gap-6">
            {Array.from({ length: 7 }).map((_, i) => (
              <SkeletonBox key={i} className="h-3 rounded" style={{ width: `${40 + i * 10}px` }} />
            ))}
          </div>
        </div>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-3.5" style={{ borderBottom: '1px solid var(--border)' }}>
            <div className="flex items-center gap-2.5">
              <SkeletonBox className="w-7 h-7 rounded-lg flex-shrink-0" />
              <SkeletonBox className="h-3 w-40 rounded" />
            </div>
            <SkeletonBox className="h-3 w-14 rounded ml-auto" />
            <SkeletonBox className="h-3 w-12 rounded" />
            <SkeletonBox className="h-3 w-10 rounded" />
            <SkeletonBox className="h-5 w-20 rounded-full" />
            <SkeletonBox className="h-5 w-14 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function SkeletonExperiments() {
  return (
    <div className="page-wrapper">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <SkeletonBox className="h-7 w-36 rounded-lg" />
          <SkeletonBox className="h-3 w-28 rounded" />
        </div>
        <SkeletonBox className="h-9 w-36 rounded-xl" />
      </div>
      <SkeletonBox className="h-10 w-64 rounded-xl" />
      <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-3.5" style={{ borderBottom: '1px solid var(--border)' }}>
            <div className="flex items-center gap-2.5 flex-1">
              <SkeletonBox className="w-7 h-7 rounded-lg flex-shrink-0" />
              <SkeletonBox className="h-3 w-48 rounded" />
            </div>
            <SkeletonBox className="h-5 w-16 rounded-full" />
            <SkeletonBox className="h-5 w-20 rounded-full" />
            <SkeletonBox className="h-3 w-12 rounded ml-auto" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function SkeletonDatasetDetail() {
  return (
    <div className="page-wrapper">
      <div className="flex items-center gap-4">
        <SkeletonBox className="w-11 h-11 rounded-2xl flex-shrink-0" />
        <div className="space-y-2">
          <SkeletonBox className="h-6 w-56 rounded-lg" />
          <SkeletonBox className="h-3 w-40 rounded" />
        </div>
      </div>
      <div className="rounded-2xl p-5 space-y-4" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
        <SkeletonBox className="h-4 w-48 rounded" />
        <div className="flex gap-4">
          <SkeletonBox className="h-10 w-44 rounded-xl" />
          <SkeletonBox className="h-10 w-52 rounded-xl" />
          <SkeletonBox className="h-10 w-32 rounded-xl" />
        </div>
      </div>
      <div className="flex gap-1">
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonBox key={i} className="h-9 w-28 rounded-lg" />
        ))}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="rounded-2xl p-4 space-y-2" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
            <SkeletonBox className="h-2.5 w-20 rounded" />
            <SkeletonBox className="h-7 w-16 rounded-lg" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl p-6 space-y-4" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
          <SkeletonBox className="h-4 w-40 rounded" />
          <SkeletonBox className="h-48 w-full rounded-xl" />
        </div>
        <div className="rounded-2xl p-6 space-y-4" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
          <SkeletonBox className="h-4 w-36 rounded" />
          <SkeletonBox className="h-48 w-full rounded-xl" />
        </div>
      </div>
    </div>
  )
}

export function SkeletonExperimentDetail() {
  return (
    <div className="page-wrapper">
      <div className="flex items-center gap-4">
        <SkeletonBox className="w-11 h-11 rounded-2xl flex-shrink-0" />
        <div className="space-y-2">
          <SkeletonBox className="h-6 w-64 rounded-lg" />
          <div className="flex gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonBox key={i} className="h-5 w-20 rounded-full" />
            ))}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl p-4 space-y-2" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
            <SkeletonBox className="h-2.5 w-16 rounded mx-auto" />
            <SkeletonBox className="h-8 w-20 rounded-lg mx-auto" />
            <SkeletonBox className="h-2.5 w-14 rounded mx-auto" />
          </div>
        ))}
      </div>
      <div className="flex gap-1">
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonBox key={i} className="h-9 w-28 rounded-lg" />
        ))}
      </div>
      <div className="rounded-2xl p-6 space-y-4" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
        <SkeletonBox className="h-4 w-44 rounded" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-xl p-3 space-y-2" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
              <SkeletonBox className="h-2.5 w-16 rounded" />
              <SkeletonBox className="h-4 w-20 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
