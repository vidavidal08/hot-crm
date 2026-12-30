import { useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { useLanguage } from "./context/LanguageContext";
import { useTheme } from "./context/ThemeContext";
import { useAuth } from "./context/AuthContext";
import Header from "./views/components/Header";
import ClientHeaderBar from "./views/components/ClientHeaderBar";
import Footer from "./views/components/Footer";
import HermesVoiceBubble from "./componentes/HermesVoiceBubble";
import Login from "./views/components/Login";
import NotFound from "./views/components/NotFound";
import Dashboard from "./views/dashboard/Dashboard";
import Clientes from "./views/clientes/Clientes";
import Ventas from "./views/ventas/Ventas";
import DetallesCliente from "./views/clientes/DetallesCliente";
import ConfiguracionCliente from "./views/clientes/ConfiguracionCliente";
import CalificacionProspectos from "./views/clientes/CalificacionProspectos";
import MensajesWorkflow from "./views/mensajes-workflow/mensajes_workflow";
import Prospeccion from "./views/hot-scanner/Prospeccion";
import HotScannerZona from "./views/hot-scanner/HotScannerZona";
import HotScannerLinkedIn from "./views/hot-scanner/HotScannerLinkedIn";
import HotScannerApollo from "./views/hot-scanner/HotScannerApollo";
import AgentesMonitoring from "./views/agentes-monitoring/AgentesMonitoring";
import AgentesDashboard from "./views/agentes-monitoring/AgentesDashboard";
import AgentesConsulta from "./views/agentes-monitoring/AgentesConsulta";
import AgentesConsumo from "./views/agentes-monitoring/AgentesConsumo";
import AgentesSesiones from "./views/agentes-monitoring/AgentesSesiones";
import AgentesMensajes from "./views/agentes-monitoring/AgentesMensajes";
import AgentesUsoModelos from "./views/agentes-monitoring/AgentesUsoModelos";
import Ingresos from "./views/ingresos/Ingresos";
import CampanasFacebook from "./views/campanas/CampanasFacebook";
import CampanasInstagram from "./views/campanas/CampanasInstagram";
import CampanasWhatsApp from "./views/campanas/CampanasWhatsApp";
import CampanasLinkedIn from "./views/campanas/CampanasLinkedIn";
import CampanasTikTok from "./views/campanas/CampanasTikTok";
import CampanasGoogleAds from "./views/campanas/CampanasGoogleAds";
import SocialFacebook from "./views/social-media/SocialFacebook";
import SocialFacebookPublicaciones from "./views/social-media/SocialFacebookPublicaciones";
import GenerarContenidoIA from "./views/social-media/GenerarContenidoIA";
import SocialPublicacionesLista from "./views/social-media/SocialPublicacionesLista";
import SocialPublicacionDetalle from "./views/social-media/SocialPublicacionDetalle";
import SocialCreativos from "./views/social-media/SocialCreativos";
import EstrategiaBuyerPersona from "./views/estrategia/EstrategiaBuyerPersona";
import SocialInstagram from "./views/social-media/SocialInstagram";
import SocialLinkedIn from "./views/social-media/SocialLinkedIn";
import SocialTikTok from "./views/social-media/SocialTikTok";
import SitioWeb from "./views/sitio-web/SitioWeb";
import LandingFormularios from "./views/sitio-web/LandingFormularios";
import SitioWebAnalytics from "./views/sitio-web/SitioWebAnalytics";
import SitioWebSearchConsole from "./views/sitio-web/SitioWebSearchConsole";
import SitioWebPageSpeed from "./views/sitio-web/SitioWebPageSpeed";
import SitioWebGeoTracker from "./views/sitio-web/SitioWebGeoTracker";
import SitioWebBlog from "./views/sitio-web/SitioWebBlog";
import SitioWebBlogLista from "./views/sitio-web/SitioWebBlogLista";
import SitioWebBlogDetalle from "./views/sitio-web/SitioWebBlogDetalle";
import Integraciones from "./views/integraciones/Integraciones";
import Leads from "./views/leads/Leads";
import Campaigns from "./views/campanas/Campaigns";
import Messages from "./views/mensajeria/Messages";
import Tasks from "./views/seguimiento/Tasks";

function Protected() {
  const { user } = useAuth();
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

export default function App() {
  const { theme, toggle: toggleTheme } = useTheme();
  const { language, toggleLanguage, t } = useLanguage();
  const { user } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem("hot_crm_sidebar_collapsed") === "true"
  );

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("hot_crm_sidebar_collapsed", String(next));
      return next;
    });
  };

  return (
    <Router>
      <div className={user ? "hot-app-shell" : "d-flex flex-column min-vh-100"}>
        {user && (
          <Header
            theme={theme}
            toggleTheme={toggleTheme}
            language={language}
            toggleLanguage={toggleLanguage}
            t={t}
            collapsed={sidebarCollapsed}
            onToggleCollapse={toggleSidebarCollapsed}
          />
        )}

        <div className={user ? "hot-main-content" : "d-flex flex-column flex-grow-1"}>
          {user && (
            <ClientHeaderBar
              sidebarCollapsed={sidebarCollapsed}
              onToggleSidebar={toggleSidebarCollapsed}
            />
          )}
          <main className="flex-grow-1">
            <Routes>
              <Route path="/login" element={<Login />} />

              <Route element={<Protected />}>
                <Route path="/" element={<Navigate to="/crm/dashboard" replace />} />
                <Route path="/crm" element={<Navigate to="/crm/dashboard" replace />} />
                <Route path="/crm/dashboard" element={<Dashboard t={t} />} />
                <Route path="/crm/clientes" element={<Clientes t={t} />} />
                <Route path="/crm/clientes/:id/detalle" element={<DetallesCliente />} />
                <Route path="/crm/clientes/:id/configuracion" element={<ConfiguracionCliente />} />
                <Route path="/crm/clientes/:id/configuracion/calificacion-prospectos" element={<CalificacionProspectos />} />
                <Route path="/crm/clientes/:id/configuracion/mensajes-workflow" element={<MensajesWorkflow />} />
                <Route path="/crm/mensajes-workflow" element={<MensajesWorkflow />} />
                <Route path="/crm/ventas" element={<Ventas />} />
                <Route path="/crm/prospeccion" element={<Prospeccion t={t} />} />
                <Route path="/crm/hot-scanner/zona" element={<HotScannerZona />} />
                <Route path="/crm/hot-scanner/linkedin" element={<HotScannerLinkedIn />} />
                <Route path="/crm/hot-scanner/apollo" element={<HotScannerApollo />} />
                <Route path="/crm/sitio-web" element={<SitioWeb />} />
                <Route path="/crm/sitio-web/landing-formularios" element={<LandingFormularios />} />
                <Route path="/crm/sitio-web/google-analytics" element={<SitioWebAnalytics />} />
                <Route path="/crm/sitio-web/search-console" element={<SitioWebSearchConsole />} />
                <Route path="/crm/sitio-web/pagespeed" element={<SitioWebPageSpeed />} />
                <Route path="/crm/sitio-web/geo-tracker" element={<SitioWebGeoTracker />} />
                <Route path="/crm/sitio-web/blog" element={<SitioWebBlog />} />
                <Route path="/crm/sitio-web/blog/publicaciones" element={<SitioWebBlogLista />} />
                <Route path="/crm/sitio-web/blog/publicaciones/:blogId" element={<SitioWebBlogDetalle />} />
                <Route path="/crm/integraciones" element={<Integraciones />} />
                <Route path="/crm/social-media/generar-contenido" element={<GenerarContenidoIA />} />
                <Route path="/crm/social-media/generar-contenido/publicaciones" element={<SocialPublicacionesLista />} />
                <Route path="/crm/social-media/generar-contenido/publicaciones/:postId" element={<SocialPublicacionDetalle />} />
                <Route path="/crm/social-media/creativos" element={<SocialCreativos />} />
                <Route path="/crm/social-media/facebook" element={<SocialFacebook />} />
                <Route path="/crm/social-media/facebook/:clienteId/publicaciones" element={<SocialFacebookPublicaciones />} />
                <Route path="/crm/estrategia/buyer-persona" element={<EstrategiaBuyerPersona />} />
                <Route path="/crm/social-media/instagram" element={<SocialInstagram />} />
                <Route path="/crm/social-media/linkedin" element={<SocialLinkedIn />} />
                <Route path="/crm/social-media/tiktok" element={<SocialTikTok />} />
                <Route path="/crm/agentes-monitoring" element={<AgentesMonitoring />} />
                <Route path="/crm/agentes-monitoring/dashboard" element={<AgentesDashboard />} />
                <Route path="/crm/agentes-monitoring/consulta" element={<AgentesConsulta />} />
                <Route path="/crm/agentes-monitoring/agentes/hermes" element={<AgentesConsulta engineFilter="hermes" />} />
                <Route path="/crm/agentes-monitoring/agentes/antigravity" element={<AgentesConsulta engineFilter="antigravity" />} />
                <Route path="/crm/agentes-monitoring/consumo" element={<AgentesConsumo />} />
                <Route path="/crm/agentes-monitoring/sesiones" element={<AgentesSesiones />} />
                <Route path="/crm/agentes-monitoring/mensajes" element={<AgentesMensajes />} />
                <Route path="/crm/agentes-monitoring/uso-modelos" element={<AgentesUsoModelos />} />
                <Route path="/crm/ingresos" element={<Ingresos />} />
                <Route path="/crm/leads" element={<Leads t={t} />} />
                <Route path="/crm/campanas" element={<Campaigns t={t} />} />
                <Route path="/crm/campanas/facebook" element={<CampanasFacebook />} />
                <Route path="/crm/campanas/facebook/:campanaId/configuracion" element={<ConfiguracionCliente />} />
                <Route path="/crm/campanas/facebook/:campanaId/configuracion/calificacion-prospectos" element={<CalificacionProspectos />} />
                <Route path="/crm/campanas/facebook/:campanaId/configuracion/mensajes-workflow" element={<MensajesWorkflow />} />
                <Route path="/crm/campanas/instagram" element={<CampanasInstagram />} />
                <Route path="/crm/campanas/whatsapp" element={<CampanasWhatsApp />} />
                <Route path="/crm/campanas/linkedin" element={<CampanasLinkedIn />} />
                <Route path="/crm/campanas/tiktok" element={<CampanasTikTok />} />
                <Route path="/crm/campanas/google-ads" element={<CampanasGoogleAds />} />
                <Route path="/crm/mensajeria" element={<Messages t={t} />} />
                <Route path="/crm/seguimiento" element={<Tasks t={t} />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>

          {user && <Footer t={t} />}
        </div>
      </div>

      {user && <HermesVoiceBubble />}
      <Toaster position="bottom-right" reverseOrder={false} toastOptions={{ duration: 3000 }} />
    </Router>
  );
}
