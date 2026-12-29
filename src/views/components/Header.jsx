import { useEffect, useState } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  isSocketConnected,
  onSocketConnect,
  offSocketConnect,
  onSocketDisconnect,
  offSocketDisconnect,
} from "../../services/socket";

const AGENTES_SUBMENU = [
  { to: "/crm/agentes-monitoring/dashboard", icon: "bi-speedometer2", label: "Dashboard General" },
  { to: "/crm/agentes-monitoring/agentes/hermes", icon: "bi-robot", label: "Agentes / Hermes" },
  { to: "/crm/agentes-monitoring/agentes/antigravity", icon: "bi-robot", label: "Agentes / Antigravity" },
  { to: "/crm/agentes-monitoring/sesiones", icon: "bi-collection", label: "Sesiones (DTO)" },
  { to: "/crm/agentes-monitoring/mensajes", icon: "bi-chat-left-text", label: "Mensajes (DTO)" },
  { to: "/crm/agentes-monitoring/uso-modelos", icon: "bi-cpu", label: "Uso de Modelos (DTO)" },
];

const HOT_SCANNER_SUBMENU = [
  { to: "/crm/hot-scanner/zona", icon: "bi-geo-alt-fill", label: "Búsqueda por zona" },
  { to: "/crm/hot-scanner/linkedin", icon: "bi-linkedin", label: "LinkedIn" },
  { to: "/crm/hot-scanner/apollo", icon: "bi-rocket-takeoff-fill", label: "Apollo.io" },
];

const SOCIAL_CHANNELS_SUBMENU = [
  { to: "/crm/social-media/facebook", icon: "bi-facebook", label: "Facebook" },
  { to: "/crm/social-media/instagram", icon: "bi-instagram", label: "Instagram" },
  { to: "/crm/social-media/linkedin", icon: "bi-linkedin", label: "LinkedIn" },
  { to: "/crm/social-media/tiktok", icon: "bi-tiktok", label: "TikTok" },
];

const CAMPANAS_SUBMENU = [
  { to: "/crm/campanas/facebook", icon: "bi-facebook", label: "Facebook" },
  { to: "/crm/campanas/instagram", icon: "bi-instagram", label: "Instagram" },
  { to: "/crm/campanas/whatsapp", icon: "bi-whatsapp", label: "WhatsApp" },
  { to: "/crm/campanas/linkedin", icon: "bi-linkedin", label: "LinkedIn" },
  { to: "/crm/campanas/tiktok", icon: "bi-tiktok", label: "TikTok" },
  { to: "/crm/campanas/google-ads", icon: "bi-google", label: "Google Ads" },
];

const ESTRATEGIA_SUBMENU = [
  { to: "/crm/estrategia/buyer-persona", icon: "bi-person-hearts", label: "Buyer Persona" },
];

const SITIO_WEB_SUBMENU = [
  { to: "/crm/sitio-web/landing-formularios", icon: "bi-ui-checks-grid", label: "Landing Page / Formularios" },
  { to: "/crm/sitio-web", icon: "bi-globe2", label: "Ver Sitio Web", end: true },
  { to: "/crm/sitio-web/google-analytics", icon: "bi-graph-up-arrow", label: "Google Analytics" },
  { to: "/crm/sitio-web/search-console", icon: "bi-search", label: "Google Search Console" },
  { to: "/crm/sitio-web/pagespeed", icon: "bi-speedometer", label: "PageSpeed / SEO Score" },
  { to: "/crm/sitio-web/geo-tracker", icon: "bi-stars", label: "GEO Tracker" },
  { to: "/crm/sitio-web/blog", icon: "bi-journal-richtext", label: "Blog" },
];

export default function Header({
  theme,
  toggleTheme,
  language,
  toggleLanguage,
  t,
  collapsed = false,
  onToggleCollapse,
}) {
  const { logout, user } = useAuth();
  const location = useLocation();
  const isMonitoringRoute = location.pathname.startsWith("/crm/agentes-monitoring");
  const isHotScannerRoute = location.pathname.startsWith("/crm/hot-scanner");
  const isSocialMediaRoute = location.pathname.startsWith("/crm/social-media");
  const isSocialChannelsRoute = SOCIAL_CHANNELS_SUBMENU.some((item) =>
    location.pathname.startsWith(item.to)
  );
  const isCampanasRoute = location.pathname.startsWith("/crm/campanas");
  const isEstrategiaRoute = location.pathname.startsWith("/crm/estrategia");
  const isSitioWebRoute = location.pathname.startsWith("/crm/sitio-web");

  const [socketOnline, setSocketOnline] = useState(() => isSocketConnected());
  const [mobileOpen, setMobileOpen] = useState(false);
  const [monitoringOpen, setMonitoringOpen] = useState(isMonitoringRoute);
  const [scannerOpen, setScannerOpen] = useState(isHotScannerRoute);
  const [socialOpen, setSocialOpen] = useState(isSocialMediaRoute);
  const [redesOpen, setRedesOpen] = useState(isSocialChannelsRoute);
  const [campanasOpen, setCampanasOpen] = useState(isCampanasRoute);
  const [estrategiaOpen, setEstrategiaOpen] = useState(isEstrategiaRoute);
  const [sitioWebOpen, setSitioWebOpen] = useState(isSitioWebRoute);

  useEffect(() => {
    const handleConnect = () => setSocketOnline(true);
    const handleDisconnect = () => setSocketOnline(false);

    onSocketConnect(handleConnect);
    onSocketDisconnect(handleDisconnect);

    return () => {
      offSocketConnect(handleConnect);
      offSocketDisconnect(handleDisconnect);
    };
  }, []);

  useEffect(() => {
    if (isMonitoringRoute) setMonitoringOpen(true);
  }, [isMonitoringRoute]);

  useEffect(() => {
    if (isHotScannerRoute) setScannerOpen(true);
  }, [isHotScannerRoute]);

  useEffect(() => {
    if (isSocialMediaRoute) setSocialOpen(true);
  }, [isSocialMediaRoute]);

  useEffect(() => {
    if (isCampanasRoute) setCampanasOpen(true);
  }, [isCampanasRoute]);

  useEffect(() => {
    if (isSitioWebRoute) setSitioWebOpen(true);
  }, [isSitioWebRoute]);

  const closeMobile = () => setMobileOpen(false);

  return (
    <>
      {/* Barra superior visible solo en móvil */}
      <div className="hot-mobile-topbar d-lg-none">
        <Link className="d-flex align-items-center gap-2 text-decoration-none" to="/crm/dashboard">
          <img
            src="/logo-hot.jpg"
            alt="Hot Marketing Digital"
            width="34"
            height="34"
            className="rounded-circle border border-warning-subtle"
            style={{ objectFit: "cover" }}
          />
          <span className="hot-brand-text fs-5">{t.brand}</span>
        </Link>
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Abrir menú"
        >
          <i className={`bi ${mobileOpen ? "bi-x-lg" : "bi-list"} fs-5`}></i>
        </button>
      </div>

      {/* Backdrop en móvil */}
      {mobileOpen && (
        <div
          className="hot-sidebar-backdrop d-lg-none"
          onClick={closeMobile}
          aria-hidden="true"
        />
      )}

      {/* Sidebar izquierdo */}
      <aside className={`hot-sidebar ${mobileOpen ? "open" : ""} ${collapsed ? "collapsed" : ""}`}>
        <div className="hot-sidebar-header d-flex align-items-center justify-content-between gap-2">
          <Link
            className="d-flex align-items-center gap-2 text-decoration-none"
            to="/crm/dashboard"
            onClick={closeMobile}
          >
            <img
              src="/logo-hot.jpg"
              alt="Hot Marketing Digital"
              width="40"
              height="40"
              className="rounded-circle border border-warning-subtle"
              style={{ objectFit: "cover" }}
            />
            <div>
              <div className="hot-brand-text fs-5 lh-1">{t.brand}</div>
              <small className="text-secondary" style={{ fontSize: "0.7rem" }}>
                Hot Marketing Digital
              </small>
            </div>
          </Link>

          {onToggleCollapse && (
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-none d-lg-inline-flex align-items-center justify-content-center"
              onClick={onToggleCollapse}
              title="Contraer menú"
              aria-label="Contraer menú"
            >
              <i className="bi bi-list fs-5"></i>
            </button>
          )}
        </div>

        <nav className="hot-sidebar-nav" aria-label="Navegación principal">
          <div
            className="text-uppercase text-secondary fw-semibold px-3 mb-2"
            style={{ fontSize: "0.7rem", letterSpacing: "0.08em" }}
          >
            Menú
          </div>
          <ul className="nav flex-column gap-1">
            {/* 1. Dashboard Summary hasta arriba */}
            <li className="nav-item">
              <NavLink
                className="nav-link hot-nav-link hot-sidebar-link"
                to="/crm/dashboard"
                onClick={closeMobile}
              >
                <i className="bi bi-speedometer2"></i>
                <span>{t.dashboard}</span>
              </NavLink>
            </li>

            {/* 2. Clientes */}
            <li className="nav-item">
              <NavLink
                className="nav-link hot-nav-link hot-sidebar-link"
                to="/crm/clientes"
                onClick={closeMobile}
              >
                <i className="bi bi-building-check"></i>
                <span>{t.clients}</span>
              </NavLink>
            </li>

            {/* 2.1 Ventas */}
            <li className="nav-item">
              <NavLink
                className="nav-link hot-nav-link hot-sidebar-link"
                to="/crm/ventas"
                onClick={closeMobile}
              >
                <i className="bi bi-cash-coin"></i>
                <span>Ventas</span>
              </NavLink>
            </li>

            {/* 3. Submenú Agentes Monitoring */}
            <li className="nav-item">
              <button
                type="button"
                className={`nav-link hot-nav-link hot-sidebar-link w-100 text-start justify-content-between border-0 bg-transparent ${
                  isMonitoringRoute ? "active" : ""
                }`}
                onClick={() => setMonitoringOpen((prev) => !prev)}
                aria-expanded={monitoringOpen}
              >
                <span className="d-flex align-items-center gap-2">
                  <i className="bi bi-robot"></i>
                  <span>{t.agentsMonitoring}</span>
                </span>
                <i className={`bi ${monitoringOpen ? "bi-chevron-up" : "bi-chevron-down"} small`}></i>
              </button>

              {monitoringOpen && (
                <ul className="nav flex-column gap-1 mt-1 ps-3">
                  {AGENTES_SUBMENU.map((sub) => (
                    <li className="nav-item" key={sub.to}>
                      <NavLink
                        className="nav-link hot-nav-link hot-sidebar-sublink"
                        to={sub.to}
                        onClick={closeMobile}
                      >
                        <i className={`bi ${sub.icon}`}></i>
                        <span>{sub.label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </li>

            {/* Mensajes y Workflow (arriba de Campañas, abajo de Agentes Monitoring) */}
            <li className="nav-item">
              <NavLink
                className="nav-link hot-nav-link hot-sidebar-link"
                to="/crm/mensajes-workflow"
                onClick={closeMobile}
              >
                <i className="bi bi-diagram-3-fill"></i>
                <span>Mensajes y Workflow</span>
              </NavLink>
            </li>

            {/* Submenú Estrategia */}
            <li className="nav-item">
              <button
                type="button"
                className={`nav-link hot-nav-link hot-sidebar-link w-100 text-start justify-content-between border-0 bg-transparent ${
                  isEstrategiaRoute ? "active" : ""
                }`}
                onClick={() => setEstrategiaOpen((prev) => !prev)}
                aria-expanded={estrategiaOpen}
              >
                <span className="d-flex align-items-center gap-2">
                  <i className="bi bi-compass-fill"></i>
                  <span>Estrategia</span>
                </span>
                <i className={`bi ${estrategiaOpen ? "bi-chevron-up" : "bi-chevron-down"} small`}></i>
              </button>

              {estrategiaOpen && (
                <ul className="nav flex-column gap-1 mt-1 ps-3">
                  {ESTRATEGIA_SUBMENU.map((sub) => (
                    <li className="nav-item" key={sub.to}>
                      <NavLink
                        className="nav-link hot-nav-link hot-sidebar-sublink"
                        to={sub.to}
                        onClick={closeMobile}
                      >
                        <i className={`bi ${sub.icon}`}></i>
                        <span>{sub.label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </li>

            {/* Submenú Campañas (abajo de Mensajes y Workflow) */}
            <li className="nav-item">
              <button
                type="button"
                className={`nav-link hot-nav-link hot-sidebar-link w-100 text-start justify-content-between border-0 bg-transparent ${
                  isCampanasRoute ? "active" : ""
                }`}
                onClick={() => setCampanasOpen((prev) => !prev)}
                aria-expanded={campanasOpen}
              >
                <span className="d-flex align-items-center gap-2">
                  <i className="bi bi-megaphone-fill"></i>
                  <span>{t.campaigns}</span>
                </span>
                <i className={`bi ${campanasOpen ? "bi-chevron-up" : "bi-chevron-down"} small`}></i>
              </button>

              {campanasOpen && (
                <ul className="nav flex-column gap-1 mt-1 ps-3">
                  {CAMPANAS_SUBMENU.map((sub) => (
                    <li className="nav-item" key={sub.to}>
                      <NavLink
                        className="nav-link hot-nav-link hot-sidebar-sublink"
                        to={sub.to}
                        onClick={closeMobile}
                      >
                        <i className={`bi ${sub.icon}`}></i>
                        <span>{sub.label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </li>

            {/* Submenú Hot Scanner */}
            <li className="nav-item">
              <button
                type="button"
                className={`nav-link hot-nav-link hot-sidebar-link w-100 text-start justify-content-between border-0 bg-transparent ${
                  isHotScannerRoute ? "active" : ""
                }`}
                onClick={() => setScannerOpen((prev) => !prev)}
                aria-expanded={scannerOpen}
              >
                <span className="d-flex align-items-center gap-2">
                  <i className="bi bi-radar"></i>
                  <span>{t.prospecting}</span>
                </span>
                <i className={`bi ${scannerOpen ? "bi-chevron-up" : "bi-chevron-down"} small`}></i>
              </button>

              {scannerOpen && (
                <ul className="nav flex-column gap-1 mt-1 ps-3">
                  {HOT_SCANNER_SUBMENU.map((sub) => (
                    <li className="nav-item" key={sub.to}>
                      <NavLink
                        className="nav-link hot-nav-link hot-sidebar-sublink"
                        to={sub.to}
                        onClick={closeMobile}
                      >
                        <i className={`bi ${sub.icon}`}></i>
                        <span>{sub.label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </li>

            {/* Submenú Sitio Web arriba de Social Media */}
            <li className="nav-item">
              <button
                type="button"
                className={`nav-link hot-nav-link hot-sidebar-link w-100 text-start justify-content-between border-0 bg-transparent ${
                  isSitioWebRoute ? "active" : ""
                }`}
                onClick={() => setSitioWebOpen((prev) => !prev)}
                aria-expanded={sitioWebOpen}
              >
                <span className="d-flex align-items-center gap-2">
                  <i className="bi bi-globe2"></i>
                  <span>{t.website}</span>
                </span>
                <i className={`bi ${sitioWebOpen ? "bi-chevron-up" : "bi-chevron-down"} small`}></i>
              </button>

              {sitioWebOpen && (
                <ul className="nav flex-column gap-1 mt-1 ps-3">
                  {SITIO_WEB_SUBMENU.map((sub) => (
                    <li className="nav-item" key={sub.to}>
                      <NavLink
                        className="nav-link hot-nav-link hot-sidebar-sublink"
                        to={sub.to}
                        end={Boolean(sub.end)}
                        onClick={closeMobile}
                      >
                        <i className={`bi ${sub.icon}`}></i>
                        <span>{sub.label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </li>

            {/* Integraciones */}
            <li className="nav-item">
              <NavLink
                className="nav-link hot-nav-link hot-sidebar-link"
                to="/crm/integraciones"
                onClick={closeMobile}
              >
                <i className="bi bi-plug-fill"></i>
                <span>Integraciones</span>
              </NavLink>
            </li>

            {/* Submenú Redes Sociales (arriba de Ingresos) */}
            <li className="nav-item">
              <button
                type="button"
                className={`nav-link hot-nav-link hot-sidebar-link w-100 text-start justify-content-between border-0 bg-transparent ${
                  isSocialMediaRoute ? "active" : ""
                }`}
                onClick={() => setSocialOpen((prev) => !prev)}
                aria-expanded={socialOpen}
              >
                <span className="d-flex align-items-center gap-2">
                  <i className="bi bi-share-fill"></i>
                  <span>{t.socialMedia}</span>
                </span>
                <i className={`bi ${socialOpen ? "bi-chevron-up" : "bi-chevron-down"} small`}></i>
              </button>

              {socialOpen && (
                <ul className="nav flex-column gap-1 mt-1 ps-3">
                  <li className="nav-item">
                    <NavLink
                      className="nav-link hot-nav-link hot-sidebar-sublink"
                      to="/crm/social-media/generar-contenido"
                      onClick={closeMobile}
                    >
                      <i className="bi bi-magic"></i>
                      <span>Generar Contenido IA</span>
                    </NavLink>
                  </li>

                  <li className="nav-item">
                    <button
                      type="button"
                      className={`nav-link hot-nav-link hot-sidebar-sublink w-100 text-start justify-content-between border-0 bg-transparent ${
                        isSocialChannelsRoute ? "active" : ""
                      }`}
                      onClick={() => setRedesOpen((prev) => !prev)}
                      aria-expanded={redesOpen}
                    >
                      <span className="d-flex align-items-center gap-2">
                        <i className="bi bi-diagram-3"></i>
                        <span>Redes</span>
                      </span>
                      <i className={`bi ${redesOpen ? "bi-chevron-up" : "bi-chevron-down"} small`}></i>
                    </button>

                    {redesOpen && (
                      <ul className="nav flex-column gap-1 mt-1 ps-3">
                        {SOCIAL_CHANNELS_SUBMENU.map((sub) => (
                          <li className="nav-item" key={sub.to}>
                            <NavLink
                              className="nav-link hot-nav-link hot-sidebar-sublink"
                              to={sub.to}
                              onClick={closeMobile}
                            >
                              <i className={`bi ${sub.icon}`}></i>
                              <span>{sub.label}</span>
                            </NavLink>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>

                  <li className="nav-item">
                    <NavLink
                      className="nav-link hot-nav-link hot-sidebar-sublink"
                      to="/crm/social-media/creativos"
                      onClick={closeMobile}
                    >
                      <i className="bi bi-palette2"></i>
                      <span>Creativos</span>
                    </NavLink>
                  </li>
                </ul>
              )}
            </li>

            {/* Ingresos hasta abajo */}
            <li className="nav-item">
              <NavLink
                className="nav-link hot-nav-link hot-sidebar-link"
                to="/crm/ingresos"
                onClick={closeMobile}
              >
                <i className="bi bi-cash-coin"></i>
                <span>{t.income}</span>
              </NavLink>
            </li>
          </ul>
        </nav>

        <div className="hot-sidebar-footer">
          <div className="mb-3">
            <span className={`socket-pill w-100 justify-content-center ${socketOnline ? "online" : "offline"}`}>
              <span className="socket-dot"></span>
              {socketOnline ? t.socketOnline : t.socketOffline}
            </span>
          </div>

          <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm rounded-pill px-3 flex-grow-1"
              onClick={toggleLanguage}
            >
              {language === "es" ? "🇲🇽 ES" : "🇺🇸 EN"}
            </button>

            <button
              type="button"
              className="btn btn-outline-secondary btn-sm rounded-circle"
              onClick={toggleTheme}
              title={theme === "dark" ? "Modo claro" : "Modo oscuro"}
            >
              <i className={theme === "dark" ? "bi bi-sun-fill text-warning" : "bi bi-moon-stars-fill"}></i>
            </button>
          </div>

          <div className="pt-2 border-top">
            <div className="small fw-semibold text-truncate mb-2" title={user?.email}>
              <i className="bi bi-person-circle text-warning me-2"></i>
              {user?.name || user?.email}
            </div>
            <button
              type="button"
              className="btn btn-outline-danger btn-sm rounded-pill w-100"
              onClick={logout}
            >
              <i className="bi bi-box-arrow-right me-1"></i>
              {t.logout}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
