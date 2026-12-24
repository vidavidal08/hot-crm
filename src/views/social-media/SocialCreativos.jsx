import { Link } from "react-router-dom";

export default function SocialCreativos() {
  const providers = [
    {
      title: "Unsplash (Stock & Referencias)",
      badge: "Activo",
      badgeClass: "bg-success",
      icon: "bi-images",
      desc: "Búsqueda de fotografías profesionales por tema, orientación y formato para posts y carruseles.",
    },
    {
      title: "Banners con IA & Plantillas (Remotion Still)",
      badge: "Próximamente",
      badgeClass: "bg-warning text-dark",
      icon: "bi-easel2",
      desc: "Generación de banners publicitarios con el logo, colores y oferta de cada cliente en 1:1, 4:5 y 9:16.",
    },
    {
      title: "Videos & Reels con IA",
      badge: "Próximamente",
      badgeClass: "bg-info text-dark",
      icon: "bi-camera-reels",
      desc: "Creación de videos cortos y Reels automatizados por proveedor (Remotion / FFmpeg / Video IA).",
    },
  ];

  return (
    <div className="container-fluid py-3">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-1">
            <i className="bi bi-palette2 text-warning me-2"></i>
            Galería de Creativos
          </h4>
          <p className="text-secondary small mb-0">
            Espacio centralizado para administrar imágenes, banners y videos generados para las campañas de tus clientes.
          </p>
        </div>
        <Link to="/crm/social-media/generar-contenido" className="btn btn-warning btn-sm fw-semibold">
          <i className="bi bi-magic me-1"></i>
          Ir a Generar Contenido IA
        </Link>
      </div>

      <div className="row g-3">
        {providers.map((item) => (
          <div className="col-12 col-md-4" key={item.title}>
            <div className="card h-100 border-secondary-subtle">
              <div className="card-body d-flex flex-column gap-2">
                <div className="d-flex align-items-center justify-content-between">
                  <i className={`bi ${item.icon} fs-4 text-warning`}></i>
                  <span className={`badge ${item.badgeClass}`}>{item.badge}</span>
                </div>
                <h6 className="fw-bold mb-0">{item.title}</h6>
                <p className="text-secondary small mb-0">{item.desc}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
