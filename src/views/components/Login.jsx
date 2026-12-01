import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { useTheme } from "../../context/ThemeContext";
import "./login.css";

export default function Login() {
  const { user, login, loginDemo } = useAuth();
  const { language, toggleLanguage, t } = useLanguage();
  const { theme, toggle } = useTheme();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) {
    return <Navigate to="/crm/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Ingresa tu correo electrónico y contraseña.");
      return;
    }

    setLoading(true);
    try {
      const result = await login(email.trim(), password);
      if (!result.success) {
        setError(result.error || "Credenciales inválidas.");
      }
    } catch {
      setError("Error inesperado al iniciar sesión.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="hot-login-wrapper">
      <div className="hot-login-left">
        <div className="hot-login-card">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <span className="badge rounded-pill text-bg-dark border border-warning-subtle px-3 py-2">
              <i className="bi bi-fire text-warning me-1"></i>
              HOT MARKETING DIGITAL
            </span>
            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm rounded-pill"
                onClick={toggleLanguage}
              >
                {language === "es" ? "🇲🇽 ES" : "🇺🇸 EN"}
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm rounded-circle"
                onClick={toggle}
              >
                <i className={theme === "dark" ? "bi bi-sun-fill text-warning" : "bi bi-moon-stars-fill"}></i>
              </button>
            </div>
          </div>

          <div className="text-center mb-4">
            <img
              src="/logo-hot.jpg"
              alt="Hot Marketing Digital"
              className="rounded-4 shadow mb-3"
              style={{ width: "92px", height: "92px", objectFit: "cover" }}
            />
            <h2 className="fw-bold mb-1 hot-brand-text">{t.brand}</h2>
            <p className="text-secondary small mb-0">{t.slogan}</p>
          </div>

          {error && (
            <div className="alert alert-danger py-2 small" role="alert">
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label htmlFor="crm-email" className="form-label small fw-semibold text-secondary">
                {t.email}
              </label>
              <div className="input-group">
                <span className="input-group-text">
                  <i className="bi bi-envelope"></i>
                </span>
                <input
                  id="crm-email"
                  type="email"
                  className="form-control"
                  placeholder="admin@hotmarketingdigital.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="mb-4">
              <label htmlFor="crm-password" className="form-label small fw-semibold text-secondary">
                {t.password}
              </label>
              <div className="input-group">
                <span className="input-group-text">
                  <i className="bi bi-lock"></i>
                </span>
                <input
                  id="crm-password"
                  type="password"
                  className="form-control"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-hot-flame w-100 py-2 rounded-3 mb-2"
              disabled={loading}
            >
              {loading ? "Conectando..." : t.login}
            </button>

            <button
              type="button"
              className="btn btn-outline-info w-100 py-2 rounded-3 small"
              onClick={() => loginDemo(email)}
            >
              <i className="bi bi-lightning-charge-fill me-1"></i>
              {t.demoLogin}
            </button>
          </form>
        </div>
      </div>

      <div className="hot-login-right">
        <div className="hot-login-glow"></div>
        <img
          src="/logo-hot.jpg"
          alt="Hot Marketing Digital Ecosistema"
          className="img-fluid rounded-4 shadow-lg position-relative mb-4"
          style={{ maxWidth: "360px", border: "1px solid rgba(255, 107, 0, 0.35)" }}
        />
        <h3 className="text-white fw-bold position-relative">
          Ecosistema CRM en Tiempo Real
        </h3>
        <p className="text-secondary position-relative" style={{ maxWidth: "420px" }}>
          Centraliza leads de Meta, Instagram, WhatsApp y Web en una sola PWA conectada por Socket.IO.
        </p>
      </div>
    </div>
  );
}
