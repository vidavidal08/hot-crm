import { createContext, useContext, useState } from "react";

const LanguageContext = createContext();

const translations = {
  es: {
    brand: "HOT CRM",
    slogan: "Diseñamos ecosistemas digitales a tu alcance",
    login: "Iniciar sesión",
    demoLogin: "Entrar en modo Demo",
    email: "Correo electrónico",
    password: "Contraseña",
    dashboard: "Dashboard Summary",
    clients: "Clientes",
    prospecting: "Hot Scanner (Prospección en frío)",
    website: "Sitio Web",
    socialMedia: "Redes Sociales",
    agentsMonitoring: "Agentes Monitoring",
    income: "Ingresos",
    leads: "Leads & Clientes",
    campaigns: "Campañas",
    messages: "Mensajería",
    tasks: "Seguimiento",
    logout: "Cerrar sesión",
    welcome: "Bienvenido",
    socketOnline: "Socket en línea",
    socketOffline: "Sin conexión en tiempo real",
    noResponseFromServer: "No se recibió respuesta del servidor.",
    footer: {
      appName: "Hot CRM",
      description: "Ecosistema CRM en tiempo real — Hot Marketing Digital",
      rights: "Todos los derechos reservados",
    },
  },
  en: {
    brand: "HOT CRM",
    slogan: "We design digital ecosystems within your reach",
    login: "Sign in",
    demoLogin: "Enter Demo Mode",
    email: "Email address",
    password: "Password",
    dashboard: "Dashboard Summary",
    clients: "Clients",
    prospecting: "Hot Scanner (Cold Prospecting)",
    website: "Website",
    socialMedia: "Social Media",
    agentsMonitoring: "Agents Monitoring",
    income: "Revenue",
    leads: "Leads & Clients",
    campaigns: "Campaigns",
    messages: "Messaging",
    tasks: "Follow-ups",
    logout: "Log out",
    welcome: "Welcome",
    socketOnline: "Socket online",
    socketOffline: "Real-time offline",
    noResponseFromServer: "No response from server.",
    footer: {
      appName: "Hot CRM",
      description: "Real-time CRM Ecosystem — Hot Marketing Digital",
      rights: "All rights reserved",
    },
  },
};

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(
    () => localStorage.getItem("hot_crm_lang") || "es"
  );

  const toggleLanguage = () => {
    setLanguage((prev) => {
      const next = prev === "es" ? "en" : "es";
      localStorage.setItem("hot_crm_lang", next);
      return next;
    });
  };

  return (
    <LanguageContext.Provider
      value={{ language, toggleLanguage, t: translations[language] }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
