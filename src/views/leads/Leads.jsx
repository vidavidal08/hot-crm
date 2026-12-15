import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { getLeads, subscribeToLeadsUpdates } from "../../services/leadsSocket";

const INITIAL_LEADS = [
  { id: 1, name: "Clínica Dental Aurora", channel: "WhatsApp", stage: "Calificado", budget: "$18,000 MXN" },
  { id: 2, name: "Inmobiliaria Torre Sur", channel: "Meta Ads", stage: "Propuesta", budget: "$35,000 MXN" },
  { id: 3, name: "Studio Fit León", channel: "Instagram", stage: "Nuevo", budget: "$12,500 MXN" },
];

export default function Leads({ t }) {
  const [leads, setLeads] = useState(INITIAL_LEADS);
  const [search, setSearch] = useState("");

  useEffect(() => {
    getLeads({ t, silent: true })
      .then((res) => {
        if (Array.isArray(res?.data)) setLeads(res.data);
      })
      .catch(() => {
        // Mantiene datos locales mientras el backend Socket.IO esté apagado
      });

    const unsubscribe = subscribeToLeadsUpdates((updated) => {
      if (Array.isArray(updated)) {
        setLeads(updated);
        toast.success("Leads actualizados en tiempo real");
      }
    });

    return () => unsubscribe();
  }, [t]);

  const filtered = leads.filter(
    (l) =>
      l.name.toLowerCase().includes(search.toLowerCase()) ||
      l.channel.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="container-fluid px-3 px-lg-4 py-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <h3 className="fw-bold mb-0">{t.leads}</h3>
        <input
          type="search"
          className="form-control"
          style={{ maxWidth: "320px" }}
          placeholder="Buscar lead o canal..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="hot-card p-3">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Cliente / Prospecto</th>
                <th>Canal</th>
                <th>Etapa</th>
                <th>Valor Estimado</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((lead) => (
                <tr key={lead.id}>
                  <td className="fw-semibold">{lead.name}</td>
                  <td>
                    <span className="badge text-bg-dark border border-info-subtle">{lead.channel}</span>
                  </td>
                  <td>
                    <span className="badge text-bg-warning">{lead.stage}</span>
                  </td>
                  <td>{lead.budget}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
