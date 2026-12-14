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
import Dashboard from "./views/Dashboard";
import Clientes from "./views/Clientes";
import Ventas from "./views/Ventas";
import DetallesCliente from "./views/DetallesCliente";
import ConfiguracionCliente from "./views/ConfiguracionCliente";
import MensajesWorkflow from "./views/mensajes_workflow";
import Prospeccion from "./views/Prospeccion";
import HotScannerZona from "./views/HotScannerZona";
import HotScannerLinkedIn from "./views/HotScannerLinkedIn";
import HotScannerApollo from "./views/HotScannerApollo";
import AgentesMonitoring from "./views/AgentesMonitoring";
import AgentesDashboard from "./views/AgentesDashboard";
import AgentesConsulta from "./views/AgentesConsulta";
import AgentesConsumo from "./views/AgentesConsumo";
import AgentesSesiones from "./views/AgentesSesiones";
import AgentesMensajes from "./views/AgentesMensajes";
import AgentesUsoModelos from "./views/AgentesUsoModelos";
import Ingresos from "./views/Ingresos";
import CampanasFacebook from "./views/CampanasFacebook";
import CampanasInstagram from "./views/CampanasInstagram";
import CampanasWhatsApp from "./views/CampanasWhatsApp";
import CampanasLinkedIn from "./views/CampanasLinkedIn";
import CampanasGoogleAds from "./views/CampanasGoogleAds";
import SocialFacebook from "./views/SocialFacebook";
import SocialInstagram from "./views/SocialInstagram";
import SocialLinkedIn from "./views/SocialLinkedIn";
import SocialTikTok from "./views/SocialTikTok";
import SitioWeb from "./views/SitioWeb";
import Leads from "./views/Leads";
import Campaigns from "./views/Campaigns";
import Messages from "./views/Messages";
import Tasks from "./views/Tasks";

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
                <Route path="/crm/clientes/:id/configuracion/mensajes-workflow" element={<MensajesWorkflow />} />
                <Route path="/crm/mensajes-workflow" element={<MensajesWorkflow />} />
                <Route path="/crm/ventas" element={<Ventas />} />
                <Route path="/crm/prospeccion" element={<Prospeccion t={t} />} />
                <Route path="/crm/hot-scanner/zona" element={<HotScannerZona />} />
                <Route path="/crm/hot-scanner/linkedin" element={<HotScannerLinkedIn />} />
                <Route path="/crm/hot-scanner/apollo" element={<HotScannerApollo />} />
                <Route path="/crm/sitio-web" element={<SitioWeb />} />
                <Route path="/crm/social-media/facebook" element={<SocialFacebook />} />
                <Route path="/crm/social-media/instagram" element={<SocialInstagram />} />
                <Route path="/crm/social-media/linkedin" element={<SocialLinkedIn />} />
                <Route path="/crm/social-media/tiktok" element={<SocialTikTok />} />
                <Route path="/crm/agentes-monitoring" element={<AgentesMonitoring />} />
                <Route path="/crm/agentes-monitoring/dashboard" element={<AgentesDashboard />} />
                <Route path="/crm/agentes-monitoring/consulta" element={<AgentesConsulta />} />
                <Route path="/crm/agentes-monitoring/consumo" element={<AgentesConsumo />} />
                <Route path="/crm/agentes-monitoring/sesiones" element={<AgentesSesiones />} />
                <Route path="/crm/agentes-monitoring/mensajes" element={<AgentesMensajes />} />
                <Route path="/crm/agentes-monitoring/uso-modelos" element={<AgentesUsoModelos />} />
                <Route path="/crm/ingresos" element={<Ingresos />} />
                <Route path="/crm/leads" element={<Leads t={t} />} />
                <Route path="/crm/campanas" element={<Campaigns t={t} />} />
                <Route path="/crm/campanas/facebook" element={<CampanasFacebook />} />
                <Route path="/crm/campanas/facebook/:campanaId/configuracion" element={<ConfiguracionCliente />} />
                <Route path="/crm/campanas/facebook/:campanaId/configuracion/mensajes-workflow" element={<MensajesWorkflow />} />
                <Route path="/crm/campanas/instagram" element={<CampanasInstagram />} />
                <Route path="/crm/campanas/whatsapp" element={<CampanasWhatsApp />} />
                <Route path="/crm/campanas/linkedin" element={<CampanasLinkedIn />} />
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
