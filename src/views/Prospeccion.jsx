import { useState } from "react";
import toast from "react-hot-toast";

const SCAN_MODES = [
  {
    id: "zona",
    title: "Búsqueda por zona",
    subtitle: "Escaneo geolocalizado de negocios locales (Google Maps / radio por km)",
    icon: "bi-geo-alt-fill",
    accent: "text-warning",
    badge: "Local",
    fields: [
      { name: "ubicacion", label: "Ciudad, estado o código postal", placeholder: "Ej. Guadalajara, Jalisco" },
      { name: "giro", label: "Categoría / giro de negocio", placeholder: "Ej. Clínicas dentales, Restaurantes" },
      { name: "radio", label: "Radio (km)", placeholder: "Ej. 10 km" },
    ],
    sampleResults: [
      {
        id: "z-1",
        nombre: "Clínica Dental Sonrisa Real",
        detalle: "Av. Chapultepec 420, Guadalajara • ★ 4.8",
        contacto: "33 1456 7890",
        extra: "Sitio web detectado",
      },
      {
        id: "z-2",
        nombre: "Grupo Médico Providencia",
        detalle: "Pablo Neruda 2880, Guadalajara • ★ 4.6",
        contacto: "33 2987 6543",
        extra: "Sin pauta activa en Meta",
      },
    ],
  },
  {
    id: "linkedin",
    title: "LinkedIn",
    subtitle: "Prospección B2B por puesto, industria y empresa",
    icon: "bi-linkedin",
    accent: "text-info",
    badge: "B2B",
    fields: [
      { name: "cargo", label: "Cargo / puesto", placeholder: "Ej. Director Comercial, CEO, Marketing" },
      { name: "industria", label: "Industria", placeholder: "Ej. Inmobiliaria, Salud, SaaS" },
      { name: "ubicacion", label: "País o ciudad", placeholder: "Ej. México" },
    ],
    sampleResults: [
      {
        id: "li-1",
        nombre: "Ing. Carlos Méndez",
        detalle: "Director Comercial • Inmobiliaria Torre Sur",
        contacto: "linkedin.com/in/carlos-mendez-demo",
        extra: "50-200 empleados",
      },
      {
        id: "li-2",
        nombre: "Lic. Valeria Gómez",
        detalle: "Gerente de Marketing • Grupo Óptico Visión",
        contacto: "linkedin.com/in/valeria-gomez-demo",
        extra: "11-50 empleados",
      },
    ],
  },
  {
    id: "apollo",
    title: "Apollo.io",
    subtitle: "Inteligencia comercial y enriquecimiento de correos y teléfonos verificados",
    icon: "bi-rocket-takeoff-fill",
    accent: "text-danger",
    badge: "Enriquecimiento",
    fields: [
      { name: "dominio", label: "Dominio o empresa", placeholder: "Ej. torresur.com" },
      { name: "cargo", label: "Rol objetivo", placeholder: "Ej. Founder, Head of Growth" },
      { name: "tamano", label: "Tamaño de empresa", placeholder: "Ej. 10-50 empleados" },
    ],
    sampleResults: [
      {
        id: "ap-1",
        nombre: "Roberto Castellanos",
        detalle: "Founder & CEO • Desarrollos del Valle",
        contacto: "rcastellanos@desarrollosvalle.mx (Verificado)",
        extra: "Tel: +52 33 1890 4412",
      },
      {
        id: "ap-2",
        nombre: "Fernanda Ibarra",
        detalle: "Head of Growth • Studio Fit León",
        contacto: "fernanda@studiofit.mx (Verificado)",
        extra: "Tel: +52 477 312 9088",
      },
    ],
  },
];

export default function Prospeccion({ t }) {
  const [activeMode, setActiveMode] = useState("zona");
  const [queryValues, setQueryValues] = useState({});

  const currentMode = SCAN_MODES.find((m) => m.id === activeMode) || SCAN_MODES[0];

  const handleFieldChange = (fieldName, value) => {
    setQueryValues((prev) => ({
      ...prev,
      [`${activeMode}_${fieldName}`]: value,
    }));
  };

  const handleScan = (e) => {
    e.preventDefault();
    toast.success(`Escaneo iniciado en ${currentMode.title} (vista previa)`);
  };

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h3 className="fw-bold mb-1">
            <i className="bi bi-radar text-warning me-2"></i>
            {t.prospecting}
          </h3>
          <p className="text-secondary small mb-0">
            Motor de prospección multicanal: Zona geográfica, LinkedIn y Apollo.io
          </p>
        </div>
      </div>

      {/* Selector de fuentes de Hot Scanner */}
      <div className="row g-3 mb-4">
        {SCAN_MODES.map((mode) => {
          const isSelected = mode.id === activeMode;
          return (
            <div className="col-12 col-md-4" key={mode.id}>
              <button
                type="button"
                onClick={() => setActiveMode(mode.id)}
                className={`hot-card w-100 text-start p-3 h-100 border ${
                  isSelected ? "border-warning shadow-sm" : ""
                }`}
                style={{
                  background: isSelected ? "rgba(255, 107, 0, 0.08)" : undefined,
                }}
              >
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <i className={`bi ${mode.icon} fs-4 ${mode.accent}`}></i>
                  <span className="badge rounded-pill text-bg-dark border border-secondary-subtle">
                    {mode.badge}
                  </span>
                </div>
                <h6 className="fw-bold mb-1">{mode.title}</h6>
                <p className="small text-secondary mb-0">{mode.subtitle}</p>
              </button>
            </div>
          );
        })}
      </div>

      {/* Formulario de búsqueda según fuente activa */}
      <div className="hot-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center gap-2 mb-3">
          <i className={`bi ${currentMode.icon} fs-5 ${currentMode.accent}`}></i>
          <h5 className="fw-bold mb-0">{currentMode.title}</h5>
        </div>

        <form onSubmit={handleScan} className="row g-3 align-items-end">
          {currentMode.fields.map((field) => (
            <div className="col-12 col-md-4 col-lg-3" key={field.name}>
              <label className="form-label small fw-semibold text-secondary">
                {field.label}
              </label>
              <input
                type="text"
                className="form-control"
                placeholder={field.placeholder}
                value={queryValues[`${activeMode}_${field.name}`] || ""}
                onChange={(e) => handleFieldChange(field.name, e.target.value)}
              />
            </div>
          ))}
          <div className="col-12 col-lg-3">
            <button type="submit" className="btn btn-hot-flame w-100">
              <i className="bi bi-search me-2"></i>
              Escanear en {currentMode.title}
            </button>
          </div>
        </form>
      </div>

      {/* Resultados de muestra */}
      <div className="hot-card p-3 p-md-4">
        <h6 className="fw-bold mb-3">
          Resultados recientes — {currentMode.title}
        </h6>
        <div className="row g-3">
          {currentMode.sampleResults.map((item) => (
            <div className="col-12 col-md-6" key={item.id}>
              <div className="p-3 rounded-3 border h-100 d-flex flex-column justify-content-between">
                <div>
                  <div className="fw-bold mb-1">{item.nombre}</div>
                  <div className="small text-secondary mb-2">{item.detalle}</div>
                  <div className="small mb-1">
                    <i className="bi bi-envelope-check text-info me-1"></i>
                    {item.contacto}
                  </div>
                  <div className="small text-warning">{item.extra}</div>
                </div>
                <div className="mt-3 pt-2 border-top d-flex justify-content-end">
                  <button
                    type="button"
                    className="btn btn-outline-info btn-sm rounded-pill px-3"
                    onClick={() => toast.success(`${item.nombre} guardado como prospecto`)}
                  >
                    <i className="bi bi-person-plus me-1"></i>
                    Guardar prospecto
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
