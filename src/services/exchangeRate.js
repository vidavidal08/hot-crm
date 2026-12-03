const CACHE_KEY = "hot_crm_usd_mxn_rate";
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutos

export async function fetchUsdToMxnRate() {
  try {
    const cachedRaw = sessionStorage.getItem(CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (
        cached &&
        typeof cached.rate === "number" &&
        Date.now() - cached.fetchedAt < CACHE_TTL_MS
      ) {
        return cached.rate;
      }
    }
  } catch {
    // ignorar errores de sessionStorage
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    const rate = Number(data?.rates?.MXN);
    if (!Number.isFinite(rate) || rate <= 0) {
      throw new Error("Tipo de cambio MXN inválido");
    }

    try {
      sessionStorage.setItem(
        CACHE_KEY,
        JSON.stringify({ rate, fetchedAt: Date.now() }),
      );
    } catch {
      // ignorar errores de sessionStorage
    }

    return rate;
  } finally {
    clearTimeout(timeoutId);
  }
}
