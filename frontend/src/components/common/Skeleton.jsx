// Esqueletos de carga: ocupan el mismo espacio que el contenido real para que la página no "salte".
export function Skeleton({ width, height = 16, radius, className = "", style }) {
  return (
    <span
      className={"cpc-skel " + className}
      style={{ width, height, borderRadius: radius, ...style }}
      aria-hidden="true"
    />
  );
}
export function SkeletonCards({ count = 6, planes = false }) {
  return (
    <>
      <span className="cpc-sr-only" role="status">
        Cargando…
      </span>
      {Array.from({ length: count }, (_, i) => (
        <div
          className={"cpc-skel-card" + (planes ? " cpc-skel-card--plan" : "")}
          key={i}
          aria-hidden="true"
        >
          <Skeleton className="cpc-skel-img" />
          <div className="cpc-skel-body">
            <Skeleton width="40%" height={12} />
            <Skeleton width="80%" height={20} />
            <Skeleton width="100%" height={12} />
            <Skeleton width="65%" height={12} />
            <Skeleton width="45%" height={34} radius={999} />
          </div>
        </div>
      ))}
    </>
  );
}
export function SkeletonPage({ rows = 4 }) {
  return (
    <div className="cpc-skel-page" role="status" aria-label="Cargando">
      <Skeleton width="35%" height={30} />
      <Skeleton width="60%" height={14} />
      <div className="cpc-skel-rows">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} height={64} radius={14} />
        ))}
      </div>
    </div>
  );
}
export function SkeletonTable({ rows = 6 }) {
  return (
    <div className="cpc-skel-rows" role="status" aria-label="Cargando">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} height={44} radius={10} />
      ))}
    </div>
  );
}
