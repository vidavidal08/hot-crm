import api from "./api";

export const FALLBACK_HERMES_PROFILES = [
  { id: "default", name: "Default Gateway (Hermes)", isDefault: true },
  { id: "agente-torre-brasil", name: "agente-torre-brasil", isDefault: false },
];

export async function fetchHermesProfiles() {
  try {
    const { data } = await api.get("/hermes-agentes-monitoring/hermes/profiles");
    const list = Array.isArray(data?.profiles) ? data.profiles : [];
    return list.length > 0 ? list : FALLBACK_HERMES_PROFILES;
  } catch {
    return FALLBACK_HERMES_PROFILES;
  }
}
