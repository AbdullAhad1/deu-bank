import './Skeleton.css'

interface SkeletonProps {
  width?: string
  height?: string
  borderRadius?: string
  className?: string
}

export function Skeleton({ width = '100%', height = '16px', borderRadius = '8px', className = '' }: SkeletonProps) {
  return <div className={`skeleton ${className}`} style={{ width, height, borderRadius }} />
}

export function SkeletonCard() {
  return (
    <div className="skeleton-card">
      <div className="skeleton-card-header">
        <Skeleton width="40px" height="40px" borderRadius="10px" />
        <div style={{ flex: 1 }}>
          <Skeleton width="60%" height="14px" />
          <Skeleton width="40%" height="10px" />
        </div>
      </div>
      <Skeleton width="80%" height="24px" />
      <Skeleton width="50%" height="12px" />
    </div>
  )
}

export function SkeletonList({ rows = 4 }: { rows?: number }) {
  return (
    <div className="skeleton-list">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton-list-item">
          <Skeleton width="36px" height="36px" borderRadius="50%" />
          <div style={{ flex: 1 }}>
            <Skeleton width="70%" height="13px" />
            <Skeleton width="40%" height="10px" />
          </div>
          <Skeleton width="60px" height="14px" />
        </div>
      ))}
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="dashboard-skeleton">
      {/* Balance card skeleton */}
      <div className="skeleton-balance">
        <Skeleton width="120px" height="14px" />
        <Skeleton width="200px" height="36px" />
        <Skeleton width="150px" height="12px" />
        <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
          <Skeleton width="140px" height="40px" borderRadius="10px" />
          <Skeleton width="140px" height="40px" borderRadius="10px" />
        </div>
      </div>

      {/* Account cards skeleton */}
      <div style={{ display: 'flex', gap: 16, marginTop: 24 }}>
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>

      {/* Transactions skeleton */}
      <div style={{ marginTop: 24 }}>
        <Skeleton width="180px" height="20px" />
        <SkeletonList rows={4} />
      </div>
    </div>
  )
}
