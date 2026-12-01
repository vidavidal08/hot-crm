const CAMPAIGNS = [
  { id: 1, name: "Ecosistema Digital PyMEs", platform: "Meta Ads", status: "Activa", leads: 64, cpl: "$42 MXN" },
  { id: 2, name: "Reels Lanzamiento Web", platform: "Instagram", status: "Activa", leads: 39, cpl: "$38 MXN" },
  { id: 3, name: "Bot WhatsApp Express", platform: "WhatsApp", status: "Activa", leads: 45, cpl: "$29 MXN" },
];

export default function Campaigns({ t }) {
  return (
    <main className="container-fluid px-3 px-lg-4 py-4">
      <h3 className="fw-bold mb-4">{t.campaigns}</h3>
      <div className="row g-3">
        {CAMPAIGNS.map((c) => (
          <div className="col-12 col-md-4" key={c.id}>
            <div className="hot-card p-4 h-100">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="badge text-bg-info">{c.platform}</span>
                <span className="badge text-bg-success">{c.status}</span>
              </div>
              <h5 className="fw-bold mb-3">{c.name}</h5>
              <div className="d-flex justify-content-between small text-secondary">
                <span>Leads generados: <strong className="text-body">{c.leads}</strong></span>
                <span>CPL: <strong className="text-warning">{c.cpl}</strong></span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
