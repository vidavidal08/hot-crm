const INTEGRACIONES_CARDS = [
  {
    id: "google-business",
    title: "Google Business Profile",
    subtitle: "Reseñas y Google Maps",
    icon: "bi-google",
    badge: "Prioritaria",
    badgeClass: "bg-warning text-dark",
    description:
      "Conecta la ficha de Google Maps (OAuth / Place ID) para enviar links de reseña por WhatsApp al cerrar una venta y responder reseñas desde el CRM.",
    actionLabel: "Por conectar",
  },
  {
    id: "google-calendar",
    title: "Google Calendar",
    subtitle: "Agenda y citas automáticas",
    icon: "bi-calendar-check",
    badge: "Próximamente",
    badgeClass: "bg-secondary",
    description:
      "Sincroniza horarios disponibles del negocio para que tus prospectos o agentes de IA agenden citas sin empalmes.",
    actionLabel: "Por conectar",
  },
  {
    id: "webhooks",
    title: "Webhooks Externos",
    subtitle: "WordPress, Elementor, Make, Zapier",
    icon: "bi-hdd-network",
    badge: "Disponible pronto",
    badgeClass: "bg-secondary",
    description:
      "Genera una URL única por cliente para recibir leads desde formularios externos o automatizaciones directo en tu CRM.",
    actionLabel: "Configurar",
  },
  {
    id: "tiktok-ads",
    title: "TikTok Ads",
    subtitle: "Campañas y captura de leads",
    icon: "bi-tiktok",
    badge: "Próximamente",
    badgeClass: "bg-secondary",
    description:
      "Vincula la cuenta publicitaria de TikTok para sincronizar formularios de leads y métricas en la sección de Campañas.",
    actionLabel: "Por conectar",
  },
];

export default function Integraciones() {
  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="hot-card p-4 mb-4">
        <h4 className="fw-bold mb-1">
          <i className="bi bi-plug-fill text-warning me-2"></i>
          Integraciones
        </h4>
        <p className="text-secondary small mb-0">
          Conecta las herramientas externas clave de cada negocio para automatizar reseñas, citas y captura de leads.
        </p>
      </div>

      <div className="row g-3">
        {INTEGRACIONES_CARDS.map((item) => (
          <div className="col-12 col-md-6 col-xl-4" key={item.id}>
            <div className="hot-card p-4 h-100 d-flex flex-column justify-content-between">
              <div>
                <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
                  <div className="d-flex align-items-center gap-2">
                    <div
                      className="rounded-3 bg-warning bg-opacity-10 text-warning d-flex align-items-center justify-content-center"
                      style={{ width: 42, height: 42 }}
                    >
                      <i className={`bi ${item.icon} fs-5`}></i>
                    </div>
                    <div>
                      <h6 className="fw-bold mb-0">{item.title}</h6>
                      <small className="text-secondary">{item.subtitle}</small>
                    </div>
                  </div>
                  <span className={`badge ${item.badgeClass}`}>{item.badge}</span>
                </div>
                <p className="text-secondary small mb-4">{item.description}</p>
              </div>

              <div className="d-flex justify-content-end">
                <button
                  type="button"
                  className="btn btn-outline-warning btn-sm fw-semibold"
                  disabled
                >
                  <i className="bi bi-link-45deg me-1"></i>
                  {item.actionLabel}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
