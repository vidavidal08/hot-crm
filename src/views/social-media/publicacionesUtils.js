export const CHANNEL_META = {
  facebook: { label: "Facebook", short: "FB", icon: "bi-facebook", badgeClass: "bg-primary text-white" },
  instagram: { label: "Instagram", short: "IG", icon: "bi-instagram", badgeClass: "bg-danger text-white" },
  linkedin: { label: "LinkedIn", short: "in", icon: "bi-linkedin", badgeClass: "bg-info text-dark" },
  tiktok: { label: "TikTok", short: "TT", icon: "bi-tiktok", badgeClass: "bg-dark text-white border border-secondary" },
  blog: { label: "Blog SEO/GEO", short: "Blog", icon: "bi-journal-richtext", badgeClass: "bg-warning text-dark" },
};

export function toDateInputValue(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatFechaEs(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || "";
  const d = new Date(`${dateStr}T12:00:00`);
  return new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

export function toTimeInputValue(horaStr) {
  if (!horaStr || typeof horaStr !== "string") return "10:00";
  const match = horaStr.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return "10:00";
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

export function toDbTimeValue(horaStr) {
  return `${toTimeInputValue(horaStr)}:00`;
}

export function formatHora12h(horaStr) {
  const [hStr, mStr] = toTimeInputValue(horaStr).split(":");
  const h24 = Number(hStr);
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 || 12;
  return `${h12}:${mStr} ${period}`;
}

export function mapDbRowToPost(row) {
  return {
    id: `db-${row.id_publicacion}`,
    id_publicacion: row.id_publicacion,
    id_buyer_persona: row.id_buyer_persona ?? null,
    id_servicio: row.id_servicio ?? null,
    servicio_nombre: row.servicio_nombre || "",
    canal: (row.canal || "facebook").toLowerCase(),
    fecha: row.fecha_programada || "",
    hora: toTimeInputValue(row.hora_programada),
    buyer_persona: row.buyer_persona_nombre || "General",
    objetivo: row.clasificacion || "Atracción",
    titulo: row.titulo || "",
    hook: row.hook || "",
    copy: row.copy || "",
    cta: row.cta || "",
    hashtags: row.hashtags || "",
    idea_visual: row.idea_visual || "",
    formato: (row.formato || "texto").toLowerCase(),
    cantidad_imagenes: Number(row.cantidad_imagenes || 0),
    origen_media: row.origen_media || null,
    media_url: row.media_url || null,
    media_urls: Array.isArray(row.media_urls)
      ? row.media_urls
      : row.media_url
        ? [row.media_url]
        : [],
    localFiles: [],
    estado: row.estado || "borrador",
    external_post_id: row.external_post_id || null,
    costo_usd:
      row.costo_usd !== null && row.costo_usd !== undefined && row.costo_usd !== ""
        ? Number(row.costo_usd)
        : null,
    modelo: row.modelo || null,
    hermes_session_id: row.hermes_session_id || null,
    tokens_input:
      row.tokens_input !== null && row.tokens_input !== undefined && row.tokens_input !== ""
        ? Number(row.tokens_input)
        : null,
    tokens_output:
      row.tokens_output !== null && row.tokens_output !== undefined && row.tokens_output !== ""
        ? Number(row.tokens_output)
        : null,
  };
}

export function formatCostUsd(val) {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return "—";
  const num = Number(val);
  if (num === 0) return "$0.0000 USD";
  return `$${num.toFixed(num < 0.01 ? 5 : 4)} USD`;
}

export function formatCostMxn(usdVal, rate) {
  if (
    usdVal === null ||
    usdVal === undefined ||
    !Number.isFinite(Number(usdVal)) ||
    !Number.isFinite(Number(rate)) ||
    Number(rate) <= 0
  ) {
    return "—";
  }
  const mxn = Number(usdVal) * Number(rate);
  if (mxn === 0) return "$0.00 MXN";
  return `$${mxn.toFixed(mxn < 1 ? 4 : 2)} MXN`;
}

const UNICODE_BOLD_ACCENTS = {
  á: "𝗮\u0301",
  é: "𝗲\u0301",
  í: "𝗶\u0301",
  ó: "𝗼\u0301",
  ú: "𝘂\u0301",
  ü: "𝘂\u0308",
  ñ: "𝗻\u0303",
  Á: "𝗔\u0301",
  É: "𝗘\u0301",
  Í: "𝗜\u0301",
  Ó: "𝗢\u0301",
  Ú: "𝗨\u0301",
  Ü: "𝗨\u0308",
  Ñ: "𝗡\u0303",
};

function toUnicodeBold(text) {
  if (!text) return "";
  return Array.from(String(text))
    .map((ch) => {
      if (UNICODE_BOLD_ACCENTS[ch]) return UNICODE_BOLD_ACCENTS[ch];
      const code = ch.codePointAt(0);
      if (code >= 65 && code <= 90) return String.fromCodePoint(0x1d5d4 + (code - 65));
      if (code >= 97 && code <= 122) return String.fromCodePoint(0x1d5ee + (code - 97));
      if (code >= 48 && code <= 57) return String.fromCodePoint(0x1d7ec + (code - 48));
      return ch;
    })
    .join("");
}

export function formatMarkdownBoldToUnicode(text) {
  if (!text) return "";
  return String(text).replace(/\*\*([^\n*]+?)\*\*/g, (_, inner) => toUnicodeBold(inner));
}

export function stripDuplicateHook(hook, copy) {
  const cleanHook = (hook || "").trim();
  const cleanCopy = (copy || "").trim();
  if (!cleanHook || !cleanCopy) return cleanCopy;
  const normalize = (s) => s.replace(/\*\*/g, "").trim().toLowerCase();
  const normHook = normalize(cleanHook);
  const normCopy = normalize(cleanCopy);
  if (normCopy.startsWith(normHook)) {
    const lines = cleanCopy.split(/\n+/);
    if (lines.length > 1 && normalize(lines[0]) === normHook) {
      return lines.slice(1).join("\n\n").trim();
    }
    return cleanCopy.slice(cleanHook.length).replace(/^[\s\n]+/, "").trim();
  }
  return cleanCopy;
}

export function buildFullText(post) {
  if (!post) return "";
  const hookText = formatMarkdownBoldToUnicode(post.hook);
  const copyText = formatMarkdownBoldToUnicode(stripDuplicateHook(hookText, post.copy));
  const ctaText = formatMarkdownBoldToUnicode(post.cta);
  return [hookText, copyText, ctaText, post.hashtags].filter(Boolean).join("\n\n");
}
