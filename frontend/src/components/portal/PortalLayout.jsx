// Estructura común del portal: portada, menú lateral por pestañas y paneles.
// Sirve para "Mi cuenta" (cliente) y "Mi viaje" (estudiante).
const VARIANTS = {
  cliente: {
    prefix: "mc",
    role: "Cliente",
    cover: "Resumen de tu cuenta",
    nav: "Secciones de mi cuenta",
    sub: "Administra tus datos de contacto y tu contraseña, y revisa el historial de tus cotizaciones y reservas.",
  },
  estudiante: {
    prefix: "mv",
    role: "Estudiante",
    cover: "Resumen de tu viaje",
    nav: "Secciones del portal del estudiante",
    sub: "Sigue el estado de tu viaje de grado: etapas, pagos, servicios incluidos y tus boletas.",
  },
};
const initials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();

// tabs: [{ key, label, icon, count? }]   panels: { [key]: nodo }
export default function PortalLayout({
  variant,
  user,
  stats,
  tabs,
  tab,
  onTab,
  panels,
  railExtra,
}) {
  const v = VARIANTS[variant];
  return (
    <main className="pt-main">
      <section className="pt-cover" aria-label={v.cover}>
        <div className="pt-cover-inner">
          <div className={"pt-avatar pt-avatar--" + variant} aria-hidden="true">
            {initials(user.name)}
          </div>
          <div className="pt-id">
            <span className={"pt-role pt-role--" + variant}>{v.role}</span>
            <h1>Hola, {user.name.split(" ")[0]} 👋</h1>
            <p className="pt-sub">{v.sub}</p>
          </div>
          <div className="pt-cover-stats">{stats}</div>
        </div>
      </section>

      <div className="pt-layout">
        <aside className="pt-rail">
          <nav className="pt-card pt-nav" role="tablist" aria-label={v.nav}>
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                id={`${v.prefix}Tab${t.key}Btn`}
                role="tab"
                aria-controls={`${v.prefix}Panel${t.key}`}
                className={"pt-nav-btn" + (tab === t.key ? " active" : "")}
                aria-selected={tab === t.key}
                onClick={() => onTab(t.key)}
              >
                <i className={"ti " + t.icon} aria-hidden="true"></i> {t.label}
                {t.count !== undefined && (
                  <span className="pt-nav-count">{t.count}</span>
                )}
              </button>
            ))}
          </nav>
          {railExtra}
          <div className="pt-card pt-rail-card pt-help">
            <div className="pt-rail-title">¿Necesitas ayuda?</div>
            <p>Nuestro equipo responde en menos de 24 horas.</p>
            <a href="https://w.app/k0myt7" target="_blank" rel="noopener">
              <i className="ti ti-brand-whatsapp" aria-hidden="true"></i>{" "}
              Escríbenos por WhatsApp
            </a>
          </div>
        </aside>

        <div className="pt-content">
          {tabs.map((t) => (
            <section
              key={t.key}
              id={`${v.prefix}Panel${t.key}`}
              className="pt-panel"
              role="tabpanel"
              aria-labelledby={`${v.prefix}Tab${t.key}Btn`}
              hidden={tab !== t.key}
            >
              {panels[t.key]}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
