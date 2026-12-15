import { Link } from "react-router-dom";

const KPIS = [
  { label: "Leads Activos", value: "148", delta: "+18% hoy", icon: "bi-fire", tone: "hot-kpi-flame" },
  { label: "Conversaciones WhatsApp", value: "64", delta: "En tiempo real", icon: "bi-whatsapp", tone: "hot-kpi-whatsapp" },
  { label: "Campañas Meta & IG", value: "12", delta: "ROAS 4.2x", icon: "bi-instagram", tone: "hot-kpi-magenta" },
  { label: "Sitios & Embudos Web", value: "9", delta: "99.9% uptime", icon: "bi-code-slash", tone: "hot-kpi-cyan" },
];

export default function Dashboard({ t }) {
  return (
    <main className="container-fluid px-3 px-lg-4 py-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h2 className="fw-bold mb-1">
            {t.dashboard} <span className="hot-brand-text">Hot CRM</span>
          </h2>
          <p className="text-secondary mb-0">{t.slogan}</p>
        </div>
        <div className="d-flex gap-2">
          <Link to="/crm/leads" className="btn btn-hot-flame rounded-pill px-4">
            <i className="bi bi-plus-lg me-1"></i> Nuevo Lead
          </Link>
          <Link to="/crm/campanas" className="btn btn-hot-cyber rounded-pill px-4">
            <i className="bi bi-broadcast me-1"></i> Ver Campañas
          </Link>
        </div>
      </div>

      <div className="row g-3 mb-4">
        {KPIS.map((item) => (
          <div className="col-12 col-sm-6 col-xl-3" key={item.label}>
            <div className="hot-card p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <div className="small text-secondary mb-1">{item.label}</div>
                <div className="fs-3 fw-bold">{item.value}</div>
                <span className="badge text-bg-dark border border-secondary-subtle mt-1">
                  {item.delta}
                </span>
              </div>
              <div className={`hot-kpi-icon ${item.tone}`}>
                <i className={`bi ${item.icon}`}></i>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-3">
        <div className="col-12 col-lg-7">
          <div className="hot-card p-4 h-100">
            <h5 className="fw-bold mb-3">
              <i className="bi bi-funnel-fill text-warning me-2"></i>
              Pipeline Comercial en Tiempo Real
            </h5>
            <div className="d-flex flex-column gap-3">
              {[
                { stage: "Nuevo Contacto (Meta / IG / Web)", count: 52, pct: 85, color: "bg-info" },
                { stage: "Calificado por WhatsApp", count: 38, pct: 65, color: "bg-success" },
                { stage: "Propuesta Enviada", count: 24, pct: 45, color: "bg-warning" },
                { stage: "Cerrado / Ganado", count: 14, pct: 28, color: "bg-danger" },
              ].map((row) => (
                <div key={row.stage}>
                  <div className="d-flex justify-content-between small mb-1">
                    <span>{row.stage}</span>
                    <strong>{row.count}</strong>
                  </div>
                  <div className="progress" style={{ height: "8px" }}>
                    <div className={`progress-bar ${row.color}`} style={{ width: `${row.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-5">
          <div className="hot-card p-4 h-100">
            <h5 className="fw-bold mb-3">
              <i className="bi bi-lightning-charge-fill text-info me-2"></i>
              Canales Conectados
            </h5>
            <ul className="list-group list-group-flush">
              <li className="list-group-item bg-transparent d-flex justify-content-between align-items-center px-0">
                <span><i className="bi bi-facebook text-primary me-2"></i>Facebook Ads</span>
                <span className="badge text-bg-success">Activo</span>
              </li>
              <li className="list-group-item bg-transparent d-flex justify-content-between align-items-center px-0">
                <span><i className="bi bi-instagram text-danger me-2"></i>Instagram DM</span>
                <span className="badge text-bg-success">Activo</span>
              </li>
              <li className="list-group-item bg-transparent d-flex justify-content-between align-items-center px-0">
                <span><i className="bi bi-whatsapp text-success me-2"></i>WhatsApp Business</span>
                <span className="badge text-bg-success">Activo</span>
              </li>
              <li className="list-group-item bg-transparent d-flex justify-content-between align-items-center px-0">
                <span><i className="bi bi-globe text-info me-2"></i>Landing & Web</span>
                <span className="badge text-bg-info">Socket.IO</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </main>
  );
}
