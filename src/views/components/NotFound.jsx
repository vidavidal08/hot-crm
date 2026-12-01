import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="container py-5 text-center my-auto">
      <h1 className="display-1 fw-bold hot-brand-text">404</h1>
      <p className="lead text-secondary mb-4">
        La ruta que buscas no existe en Hot CRM.
      </p>
      <Link to="/crm/dashboard" className="btn btn-hot-flame rounded-pill px-4">
        Volver al Dashboard
      </Link>
    </div>
  );
}
