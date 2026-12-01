export default function Messages({ t }) {
  return (
    <main className="container-fluid px-3 px-lg-4 py-4">
      <h3 className="fw-bold mb-4">{t.messages}</h3>
      <div className="hot-card p-4">
        <div className="d-flex align-items-center gap-3 mb-3">
          <div className="hot-kpi-icon hot-kpi-whatsapp">
            <i className="bi bi-whatsapp"></i>
          </div>
          <div>
            <h5 className="fw-bold mb-0">Bandeja Omnicanal Socket.IO</h5>
            <small className="text-secondary">
              Lista para recibir eventos en tiempo real desde WhatsApp, Instagram DM y Messenger.
            </small>
          </div>
        </div>
        <div className="alert alert-dark border border-warning-subtle mb-0">
          Conecta tu servidor Socket.IO en <code>.env</code> (<code>VITE_API_SOCKET_URL_DEV</code>) para activar la mensajería en vivo.
        </div>
      </div>
    </main>
  );
}
