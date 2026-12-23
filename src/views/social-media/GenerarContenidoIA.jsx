import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../services/api";
import { useClient } from "../../context/ClientContext";

const AGENT_ID = "publicador-multicanal-blogs";
const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const MONTH_NAMES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const CHANNEL_META = {
  facebook: { label: "Facebook", short: "FB", icon: "bi-facebook", badgeClass: "bg-primary text-white" },
  instagram: { label: "Instagram", short: "IG", icon: "bi-instagram", badgeClass: "bg-danger text-white" },
  linkedin: { label: "LinkedIn", short: "in", icon: "bi-linkedin", badgeClass: "bg-info text-dark" },
  tiktok: { label: "TikTok", short: "TT", icon: "bi-tiktok", badgeClass: "bg-dark text-white border border-secondary" },
  blog: { label: "Blog SEO/GEO", short: "Blog", icon: "bi-journal-richtext", badgeClass: "bg-warning text-dark" },
};

function toDateInputValue(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(d.getDate() + days);
  return toDateInputValue(d);
}

function formatFechaEs(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || "";
  const d = new Date(`${dateStr}T12:00:00`);
  return new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

function buildCalendarGrid(year, month) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const totalDays = lastDay.getDate();

  const cells = [];
  for (let i = 0; i < startOffset; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= totalDays; day += 1) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    cells.push({ day, dateStr });
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

function toTimeInputValue(horaStr) {
  if (!horaStr || typeof horaStr !== "string") return "10:00";
  const match = horaStr.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return "10:00";
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

function toDbTimeValue(horaStr) {
  return `${toTimeInputValue(horaStr)}:00`;
}

function getNowTimeHHMM() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function mapDbRowToPost(row) {
  return {
    id: `db-${row.id_publicacion}`,
    id_publicacion: row.id_publicacion,
    id_buyer_persona: row.id_buyer_persona ?? null,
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
    estado: row.estado || "borrador",
    external_post_id: row.external_post_id || null,
  };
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

function formatMarkdownBoldToUnicode(text) {
  if (!text) return "";
  return String(text).replace(/\*\*([^\n*]+?)\*\*/g, (_, inner) => toUnicodeBold(inner));
}

function stripDuplicateHook(hook, copy) {
  const cleanHook = (hook || "").trim();
  const cleanCopy = (copy || "").trim();
  if (!cleanHook || !cleanCopy) return cleanCopy;
  const normalize = (s) => s.replace(/\*\*/g, "").trim().toLowerCase();
  const normHook = normalize(cleanHook);
  const normCopy = normalize(cleanCopy);
  if (normCopy.startsWith(normHook)) {
    // Remove the duplicated hook from the start of copy
    const lines = cleanCopy.split(/\n+/);
    if (lines.length > 1 && normalize(lines[0]) === normHook) {
      return lines.slice(1).join("\n\n").trim();
    }
    return cleanCopy.slice(cleanHook.length).replace(/^[\s\n]+/, "").trim();
  }
  return cleanCopy;
}

function extractPostsFromReply(replyText, defaultCanal, defaultObjetivo, defaultBuyerPersona) {
  if (!replyText || typeof replyText !== "string") return [];

  const cleaned = replyText
    .replace(/```json\s*/gi, "")
    .replace(/```\s*/g, "")
    .trim();

  const startIdx = cleaned.indexOf("[");
  const endIdx = cleaned.lastIndexOf("]");
  if (startIdx !== -1 && endIdx > startIdx) {
    try {
      const parsed = JSON.parse(cleaned.slice(startIdx, endIdx + 1));
      if (Array.isArray(parsed)) {
        return parsed.map((item, idx) => {
          const formattedHook = formatMarkdownBoldToUnicode(item.hook || "");
          const rawCopy = stripDuplicateHook(formattedHook, item.copy || item.texto || "");
          const formattedCopy = formatMarkdownBoldToUnicode(rawCopy);
          const formattedCta = formatMarkdownBoldToUnicode(item.cta || "");
          return {
            id: `tmp-${Date.now()}-${idx}`,
            canal: (item.canal || defaultCanal || "facebook").toLowerCase(),
            fecha: item.fecha || "",
            hora: toTimeInputValue(item.hora || item.hora_programada),
            buyer_persona: item.buyer_persona || defaultBuyerPersona || "General",
            objetivo: item.objetivo || (defaultObjetivo !== "mixto" ? defaultObjetivo : "Atracción"),
            titulo: item.titulo || (formattedHook ? String(formattedHook).slice(0, 120) : ""),
            hook: formattedHook,
            copy: formattedCopy,
            cta: formattedCta,
            hashtags: Array.isArray(item.hashtags) ? item.hashtags.join(" ") : item.hashtags || "",
            idea_visual: item.idea_visual || "",
            estado: "borrador",
          };
        });
      }
    } catch {
      // Fallback to raw text below
    }
  }
  return [];
}

export default function GenerarContenidoIA() {
  const navigate = useNavigate();
  const { clients, selectedClientId, selectClient } = useClient();

  const resolvedClientId =
    selectedClientId && selectedClientId !== "all" && selectedClientId !== "todos"
      ? String(selectedClientId)
      : clients[0]?.id_cliente
        ? String(clients[0].id_cliente)
        : "";

  const activeClient = useMemo(
    () => clients.find((c) => String(c.id_cliente) === String(resolvedClientId)) || null,
    [clients, resolvedClientId]
  );

  const [personas, setPersonas] = useState([]);
  const [loadingContext, setLoadingContext] = useState(false);
  const [selectedPersonaId, setSelectedPersonaId] = useState("general");
  const [pageIdFacebook, setPageIdFacebook] = useState("");

  const [canal, setCanal] = useState("facebook");
  const [cantidadPosts, setCantidadPosts] = useState(1);
  const [tipoObjetivo, setTipoObjetivo] = useState("mixto");
  const [periodoPreset, setPeriodoPreset] = useState("1_semana"); // 1_dia | 1_semana | 1_mes | custom
  const todayStr = useMemo(() => toDateInputValue(new Date()), []);
  const [fechaInicio, setFechaInicio] = useState(todayStr);
  const [fechaFin, setFechaFin] = useState(() => addDays(todayStr, 6));
  const [horarioModo, setHorarioModo] = useState("agente"); // ahora | manual | agente
  const [horaManual, setHoraManual] = useState("10:00");
  const [temaCampana, setTemaCampana] = useState("");

  const [generating, setGenerating] = useState(false);
  const [posts, setPosts] = useState([]);
  const [rawReply, setRawReply] = useState("");
  const [publishingPostId, setPublishingPostId] = useState(null);
  const [savingPostId, setSavingPostId] = useState(null);
  const [previewIds, setPreviewIds] = useState({});

  const togglePreview = (postId) => {
    setPreviewIds((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  const [viewMode, setViewMode] = useState("calendar"); // calendar | list
  const [calYear, setCalYear] = useState(() => new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth());
  const [zoomDate, setZoomDate] = useState(null);

  const calendarCells = useMemo(
    () => buildCalendarGrid(calYear, calMonth),
    [calYear, calMonth]
  );

  const postsByDate = useMemo(() => {
    const map = {};
    for (const p of posts) {
      if (!p.fecha) continue;
      if (!map[p.fecha]) map[p.fecha] = [];
      map[p.fecha].push(p);
    }
    return map;
  }, [posts]);

  const zoomDayPosts = useMemo(
    () => (zoomDate ? postsByDate[zoomDate] || [] : []),
    [zoomDate, postsByDate]
  );

  const loadClientContext = useCallback(async () => {
    if (!resolvedClientId) {
      setPersonas([]);
      setPageIdFacebook("");
      setPosts([]);
      return;
    }
    setLoadingContext(true);
    try {
      const [bpRes, redesRes, calRes] = await Promise.allSettled([
        api.get(`/estrategia/${resolvedClientId}/buyer-personas`),
        api.get(`/clientes/${resolvedClientId}/redes-sociales`),
        api.get(`/publicaciones-calendario/${resolvedClientId}`),
      ]);

      if (bpRes.status === "fulfilled") {
        const list = Array.isArray(bpRes.value.data) ? bpRes.value.data : [];
        setPersonas(list);
        setSelectedPersonaId(list.length > 0 ? "all" : "general");
      } else {
        setPersonas([]);
        setSelectedPersonaId("general");
      }

      if (redesRes.status === "fulfilled") {
        setPageIdFacebook(redesRes.value.data?.page_id_facebook?.trim() || "");
      } else {
        setPageIdFacebook("");
      }

      if (calRes.status === "fulfilled") {
        const rows = Array.isArray(calRes.value.data) ? calRes.value.data : [];
        setPosts(rows.map(mapDbRowToPost));
      } else {
        setPosts([]);
      }
    } finally {
      setLoadingContext(false);
    }
  }, [resolvedClientId]);

  useEffect(() => {
    setRawReply("");
    setZoomDate(null);
    loadClientContext();
  }, [loadClientContext]);

  const handlePresetChange = (preset) => {
    setPeriodoPreset(preset);
    const baseStart = fechaInicio < todayStr ? todayStr : fechaInicio;
    setFechaInicio(baseStart);
    if (preset === "1_dia") {
      setFechaFin(baseStart);
    } else if (preset === "1_semana") {
      setFechaFin(addDays(baseStart, 6));
    } else if (preset === "1_mes") {
      setFechaFin(addDays(baseStart, 29));
    }
  };

  const handleFechaInicioChange = (val) => {
    const safeVal = val < todayStr ? todayStr : val;
    setFechaInicio(safeVal);
    if (fechaFin < safeVal) {
      setFechaFin(safeVal);
    }
  };

  const handlePrevMonth = () => {
    if (calMonth === 0) {
      setCalYear((y) => y - 1);
      setCalMonth(11);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (calMonth === 11) {
      setCalYear((y) => y + 1);
      setCalMonth(0);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!resolvedClientId) {
      toast.error("Selecciona un cliente primero.");
      return;
    }
    if (!cantidadPosts || Number(cantidadPosts) < 1) {
      toast.error("Indica al menos 1 publicación.");
      return;
    }
    if (!fechaInicio || !fechaFin || fechaInicio < todayStr || fechaFin < fechaInicio) {
      toast.error("Verifica que las fechas sean de hoy en adelante y el rango sea válido.");
      return;
    }

    const isGeneral = selectedPersonaId === "general";
    const targetPersonas =
      isGeneral
        ? []
        : selectedPersonaId === "all"
          ? personas
          : personas.filter((p) => String(p.id_buyer_persona) === String(selectedPersonaId));

    const defaultBuyerName = isGeneral
      ? "General"
      : targetPersonas.length === 1
        ? targetPersonas[0].nombre_perfil
        : "General";

    const personasText =
      targetPersonas.length > 0
        ? targetPersonas
          .map(
            (p, idx) =>
              `${idx + 1}. Perfil: ${p.nombre_perfil} | Ubicación/Demografía: ${p.edad_ubicacion || "N/A"} | Dolor: ${p.dolor_principal || "N/A"} | Objeciones: ${p.objeciones || "N/A"} | Motivadores: ${p.motivadores || "N/A"} | Promesa: ${p.promesa_valor || "N/A"}`
          )
          .join("\n")
        : "Categoría General: presentar el negocio, sus servicios principales, beneficios y llamado a la acción claro (sin Buyer Persona específico).";

    const horaAhora = getNowTimeHHMM();
    const horarioInstruction =
      horarioModo === "ahora"
        ? `- Horario de publicación: Justo ahora (${horaAhora} hrs, formato 24h) para hoy ${todayStr}.`
        : horarioModo === "manual"
          ? `- Horario de publicación obligatorio: ${horaManual} hrs (formato 24h) en todas las publicaciones.`
          : `- Horario de publicación: elige tú las horas estratégicas óptimas (formato 24h "HH:MM") según el canal (${canal.toUpperCase()}) y el Buyer Persona.`;

    const prompt = [
      `Genera exactamente ${cantidadPosts} publicaciones para ${canal.toUpperCase()} del cliente:`,
      `- id_cliente: ${resolvedClientId}`,
      `- Nombre comercial: ${activeClient?.nombre_comercial || activeClient?.nombre_contacto || `Cliente #${resolvedClientId}`}`,
      `- Periodo de publicación: del ${fechaInicio} al ${fechaFin} (distribuye las ${cantidadPosts} fechas dentro de ese rango).`,
      horarioInstruction,
      tipoObjetivo !== "mixto"
        ? `- Clasificación / Tipo de contenido obligatorio: ${tipoObjetivo} (enfoca todas las publicaciones en "${tipoObjetivo}").`
        : `- Clasificación / Tipo de contenido: distribuye entre Atracción, Objeciones y Conversión.`,
      temaCampana.trim() ? `- Objetivo / Campaña: ${temaCampana.trim()}` : "",
      `- Buyer Personas objetivo:\n${personasText}`,
      `- Formato visual y estructura del contenido (MUY IMPORTANTE para ${canal.toUpperCase()}):`,
      `  * Estructura escaneable y aireada (prohibido mandar un solo bloque largo de texto):`,
      `    1) En "hook": 1 título/gancho corto enmarcado con emojis al inicio y al final, en negrita (ej. **🚀✨ ¡Haz crecer tu negocio hoy! ✨🚀**).`,
      `    2) En "copy" (NUNCA repitas aquí la frase del "hook"): inicia con 1-2 líneas cortas conectando con el dolor del cliente, seguido de una lista de 4 a 6 beneficios/puntos usando un ícono/emoji distinto y acorde al tema de cada línea (NUNCA repitas ✅ ni el mismo ícono en toda la lista; varía según lo que dice cada punto, ej. 🎯, 📈, ⚡, 💡, 🔥, 💰, 📱; cada punto en su propia línea usando \\n), y luego 1 o 2 bloques cortos de detalles/valor iniciando con emoji (📍, 💡, 🎯, 🕒) separados por doble salto de línea (\\n\\n).`,
      `    3) En "cta": llamado a la acción claro iniciando con emoji (📩 o 👉) + invitación breve a comentar o compartir si aplica.`,
      `  * NEGRITAS OBLIGATORIAS: Usa **palabra o frase** (doble asterisco) para resaltar siempre la idea principal, los encabezados de cada bloque y 2-3 palabras clave importantes (el sistema las convertirá automáticamente a negritas Unicode reales para Facebook).`,
      `  * ESPACIADO Y VARIEDAD DE ÍCONOS: Usa \\n entre elementos de lista y \\n\\n entre cada sección para que sea muy fácil de leer en celular. Nunca uses íconos repetitivos (evita ✅ en todo); elige emojis acordes al contexto de cada frase.`,
      "",
      "IMPORTANTE: Responde ÚNICAMENTE con un arreglo JSON válido (sin texto adicional fuera del JSON) con esta estructura exacta por cada publicación:",
      `[`,
      `  {`,
      `    "fecha": "YYYY-MM-DD",`,
      `    "hora": "HH:MM",`,
      `    "buyer_persona": "${defaultBuyerName}",`,
      `    "objetivo": "Atracción / Objeciones / Conversión",`,
      `    "hook": "Primera frase de alto impacto",`,
      `    "copy": "Cuerpo completo del post listo para publicar",`,
      `    "cta": "Llamado a la acción claro",`,
      `    "hashtags": "#tag1 #tag2 #tag3",`,
      `    "idea_visual": "Descripción breve de imagen o video sugerido"`,
      `  }`,
      `]`,
    ]
      .filter(Boolean)
      .join("\n");

    setGenerating(true);
    setRawReply("");
    try {
      const { data } = await api.post(
        `/hermes-agentes-monitoring/hermes/agentes/${AGENT_ID}/chat`,
        {
          message: prompt,
          sessionId: `gen-contenido-cli-${resolvedClientId}-${Date.now()}`,
        }
      );

      const reply = data?.reply || data?.response || data?.message || "";
      const parsed = extractPostsFromReply(reply, canal, tipoObjetivo, defaultBuyerName);

      if (parsed.length > 0) {
        const totalCostUsd =
          typeof data?.costUsd === "number"
            ? data.costUsd
            : typeof data?.actualCostUsd === "number"
              ? data.actualCostUsd
              : typeof data?.estimatedCostUsd === "number"
                ? data.estimatedCostUsd
                : null;
        const perPostCostUsd =
          totalCostUsd !== null && Number.isFinite(totalCostUsd)
            ? Number((totalCostUsd / parsed.length).toFixed(6))
            : null;
        const usedModel = data?.model || null;
        const hermesSessionId = data?.hermesSessionId || data?.sessionId || null;

        const itemsToSave = parsed.map((item) => {
          const matchedPersona = personas.find(
            (bp) =>
              bp.nombre_perfil?.toLowerCase() === item.buyer_persona?.toLowerCase()
          );
          return {
            id_buyer_persona: matchedPersona?.id_buyer_persona ?? null,
            canal: item.canal || canal,
            clasificacion: item.objetivo || (tipoObjetivo !== "mixto" ? tipoObjetivo : "Atracción"),
            fecha_programada:
              horarioModo === "ahora"
                ? todayStr
                : /^\d{4}-\d{2}-\d{2}$/.test(item.fecha)
                  ? item.fecha
                  : fechaInicio,
            hora_programada:
              horarioModo === "ahora"
                ? toDbTimeValue(horaAhora)
                : horarioModo === "manual"
                  ? toDbTimeValue(horaManual)
                  : toDbTimeValue(item.hora),
            buyer_persona_nombre: item.buyer_persona || defaultBuyerName,
            titulo: item.titulo || item.hook?.slice(0, 120) || "",
            hook: item.hook,
            copy: item.copy,
            cta: item.cta,
            hashtags: item.hashtags,
            idea_visual: item.idea_visual,
            estado: "borrador",
            costo_usd: perPostCostUsd,
            modelo: usedModel,
            hermes_session_id: hermesSessionId,
          };
        });

        const { data: savedRows } = await api.post(
          `/publicaciones-calendario/${resolvedClientId}/lote`,
          { items: itemsToSave }
        );

        const mappedSaved = (Array.isArray(savedRows) ? savedRows : []).map(mapDbRowToPost);
        setPosts((prev) => [...prev, ...mappedSaved]);

        const firstDate = mappedSaved[0]?.fecha;
        if (firstDate && /^\d{4}-\d{2}-\d{2}$/.test(firstDate)) {
          const [y, m] = firstDate.split("-").map(Number);
          setCalYear(y);
          setCalMonth(m - 1);
        }
        toast.success(`Se generaron y guardaron ${mappedSaved.length} borradores en el calendario.`);
      } else {
        setRawReply(reply || "El agente no devolvió contenido.");
        toast.success("Respuesta recibida del agente.");
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudo generar el contenido con Hermes."
      );
    } finally {
      setGenerating(false);
    }
  };

  const updatePostField = (postId, field, value) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, [field]: value } : p))
    );
  };

  const handleSavePostChanges = async (post) => {
    if (!post.id_publicacion || !resolvedClientId) return;
    setSavingPostId(post.id);
    try {
      const { data } = await api.put(
        `/publicaciones-calendario/${resolvedClientId}/${post.id_publicacion}`,
        {
          fecha_programada: post.fecha,
          hora_programada: toDbTimeValue(post.hora),
          clasificacion: post.objetivo,
          buyer_persona_nombre: post.buyer_persona,
          titulo: post.hook?.slice(0, 120) || post.titulo || "",
          hook: post.hook,
          copy: post.copy,
          cta: post.cta,
          hashtags: post.hashtags,
          idea_visual: post.idea_visual,
        }
      );
      const updated = mapDbRowToPost(data);
      setPosts((prev) => prev.map((p) => (p.id === post.id ? updated : p)));
      toast.success("Cambios guardados en el calendario.");
    } catch (err) {
      toast.error(err.response?.data?.message || "No se pudieron guardar los cambios.");
    } finally {
      setSavingPostId(null);
    }
  };

  const handleDeletePost = async (post) => {
    if (!resolvedClientId) return;
    try {
      if (post.id_publicacion) {
        await api.delete(
          `/publicaciones-calendario/${resolvedClientId}/${post.id_publicacion}`
        );
      }
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
      toast.success("Publicación eliminada del calendario.");
    } catch (err) {
      toast.error(err.response?.data?.message || "No se pudo eliminar la publicación.");
    }
  };

  const buildFullText = (post) => {
    const hookText = formatMarkdownBoldToUnicode(post.hook);
    const copyText = formatMarkdownBoldToUnicode(stripDuplicateHook(hookText, post.copy));
    const ctaText = formatMarkdownBoldToUnicode(post.cta);
    return [hookText, copyText, ctaText, post.hashtags].filter(Boolean).join("\n\n");
  };

  const handleCopyPost = async (post) => {
    try {
      await navigator.clipboard.writeText(buildFullText(post));
      toast.success("Texto copiado al portapapeles.");
    } catch {
      toast.error("No se pudo copiar el texto.");
    }
  };

  const handlePublishFacebook = async (post, publishNow) => {
    const fullMessage = buildFullText(post);
    if (!fullMessage.trim()) {
      toast.error("El post está vacío.");
      return;
    }
    if (!publishNow && !post.fecha) {
      toast.error("Asigna una fecha válida para programar.");
      return;
    }

    setPublishingPostId(post.id);
    try {
      const formData = new FormData();
      if (pageIdFacebook) formData.append("pageId", pageIdFacebook);
      formData.append("message", fullMessage);
      formData.append("mediaType", "none");
      formData.append("published", String(publishNow));

      if (!publishNow && post.fecha) {
        const horaUso = toTimeInputValue(post.hora);
        const scheduledDate = new Date(`${post.fecha}T${horaUso}:00`);
        if (scheduledDate.getTime() <= Date.now() + 10 * 60 * 1000) {
          toast.error(
            "Para programar en Facebook, la fecha/hora debe ser al menos 15 min en el futuro."
          );
          setPublishingPostId(null);
          return;
        }
        formData.append("scheduledPublishTime", scheduledDate.toISOString());
      }

      const { data } = await api.post("/meta/facebook/page/publish", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const nextEstado = publishNow ? "publicado" : "programado";
      if (post.id_publicacion && resolvedClientId) {
        await api.put(
          `/publicaciones-calendario/${resolvedClientId}/${post.id_publicacion}`,
          {
            fecha_programada: post.fecha,
            hora_programada: toDbTimeValue(post.hora),
            hook: post.hook,
            copy: post.copy,
            cta: post.cta,
            hashtags: post.hashtags,
            estado: nextEstado,
            external_post_id: data?.id ? String(data.id) : null,
          }
        );
      }

      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? { ...p, estado: nextEstado, external_post_id: data?.id || p.external_post_id }
            : p
        )
      );

      toast.success(
        publishNow
          ? `Publicado en Facebook${data?.id ? ` (ID: ${data.id})` : ""}.`
          : "Publicación programada en Facebook."
      );
      setZoomDate(null);
    } catch (err) {
      const errMsg = err.response?.data?.message || "No se pudo publicar en Facebook.";
      toast.error(Array.isArray(errMsg) ? errMsg.join(", ") : errMsg);
    } finally {
      setPublishingPostId(null);
    }
  };

  const renderPostCard = (post, idxLabel) => {
    const ch = CHANNEL_META[post.canal] || CHANNEL_META.facebook;
    const isPreview = Boolean(previewIds[post.id]);
    const clientDisplayName =
      activeClient?.nombre_comercial || activeClient?.nombre_contacto || "Tu Página de Facebook";

    return (
      <div
        key={post.id}
        className="border border-secondary-subtle rounded-3 p-3 bg-body-tertiary bg-opacity-50"
      >
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span className={`badge ${ch.badgeClass}`}>
              <i className={`bi ${ch.icon} me-1`}></i>
              {ch.label}
            </span>
            {idxLabel && <span className="badge bg-warning text-dark">{idxLabel}</span>}
            {post.buyer_persona && (
              <span className="badge bg-primary text-white">{post.buyer_persona}</span>
            )}
            {post.objetivo && (
              <span className="badge bg-secondary text-white">{post.objetivo}</span>
            )}
            {post.estado !== "borrador" && (
              <span className="badge bg-success">
                {post.estado === "publicado" ? "Publicado" : "Programado"}
              </span>
            )}
          </div>
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className={`btn btn-sm ${isPreview ? "btn-warning" : "btn-secondary"}`}
              onClick={() => togglePreview(post.id)}
              title="Alternar entre edición y vista previa tipo Facebook"
            >
              <i className={`bi ${isPreview ? "bi-pencil-square" : "bi-eye"} me-1`}></i>
              {isPreview ? "Editar" : "Vista previa FB"}
            </button>
            <input
              type="date"
              min={todayStr}
              className="form-control form-control-sm"
              style={{ width: 145 }}
              value={post.fecha}
              onChange={(e) => updatePostField(post.id, "fecha", e.target.value)}
            />
            <input
              type="time"
              className="form-control form-control-sm"
              style={{ width: 110 }}
              value={post.hora || "10:00"}
              onChange={(e) => updatePostField(post.id, "hora", e.target.value)}
            />
          </div>
        </div>

        {isPreview ? (
          <div className="rounded-3 border border-secondary-subtle p-3 mb-3 bg-body">
            <div className="d-flex align-items-center gap-2 mb-3">
              <div
                className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold flex-shrink-0"
                style={{ width: 40, height: 40, fontSize: "1rem" }}
              >
                {clientDisplayName.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="fw-bold lh-sm">{clientDisplayName}</div>
                <div className="text-secondary" style={{ fontSize: "0.75rem" }}>
                  {post.fecha ? formatFechaEs(post.fecha) : "Sin fecha"} · {post.hora || "10:00"} hrs ·{" "}
                  <i className="bi bi-globe-americas"></i>
                </div>
              </div>
            </div>

            <div
              className="mb-3"
              style={{ whiteSpace: "pre-wrap", fontSize: "0.95rem", lineHeight: 1.55 }}
            >
              {buildFullText(post) || "Sin contenido todavía."}
            </div>

            {post.idea_visual && (
              <div className="rounded border border-secondary-subtle p-2 bg-body-tertiary small text-secondary">
                <i className="bi bi-image me-1 text-warning"></i>
                <strong>Sugerencia visual:</strong> {post.idea_visual}
              </div>
            )}

            <div className="d-flex justify-content-between text-secondary small border-top border-secondary-subtle pt-2 mt-3">
              <span><i className="bi bi-hand-thumbs-up me-1"></i>Me gusta</span>
              <span><i className="bi bi-chat me-1"></i>Comentar</span>
              <span><i className="bi bi-share me-1"></i>Compartir</span>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-2">
              <label className="form-label text-secondary mb-1" style={{ fontSize: "0.75rem" }}>
                Hook (gancho inicial)
              </label>
              <input
                type="text"
                className="form-control form-control-sm fw-semibold"
                value={post.hook}
                onChange={(e) => updatePostField(post.id, "hook", e.target.value)}
              />
            </div>

            <div className="mb-2">
              <label className="form-label text-secondary mb-1" style={{ fontSize: "0.75rem" }}>
                Copy del post (editable)
              </label>
              <textarea
                className="form-control form-control-sm"
                rows={8}
                value={post.copy}
                onChange={(e) => updatePostField(post.id, "copy", e.target.value)}
              />
            </div>

            <div className="row g-2 mb-2">
              <div className="col-12 col-md-6">
                <label className="form-label text-secondary mb-1" style={{ fontSize: "0.75rem" }}>
                  CTA
                </label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={post.cta}
                  onChange={(e) => updatePostField(post.id, "cta", e.target.value)}
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label text-secondary mb-1" style={{ fontSize: "0.75rem" }}>
                  Hashtags
                </label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={post.hashtags}
                  onChange={(e) => updatePostField(post.id, "hashtags", e.target.value)}
                />
              </div>
            </div>

            {post.idea_visual && (
              <div className="small text-secondary mb-3">
                <i className="bi bi-image me-1 text-warning"></i>
                <strong>Idea visual:</strong> {post.idea_visual}
              </div>
            )}
          </>
        )}

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <button
            type="button"
            className="btn btn-sm btn-danger"
            onClick={() => handleDeletePost(post)}
          >
            <i className="bi bi-trash me-1"></i>
            Eliminar
          </button>

          <div className="d-flex flex-wrap gap-2">
            {post.id_publicacion && (
              <button
                type="button"
                className="btn btn-sm btn-warning"
                disabled={savingPostId === post.id}
                onClick={() => handleSavePostChanges(post)}
              >
                <i className="bi bi-save me-1"></i>
                {savingPostId === post.id ? "Guardando..." : "Guardar"}
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => handleCopyPost(post)}
            >
              <i className="bi bi-clipboard me-1"></i>
              Copiar
            </button>
            <button
              type="button"
              className="btn btn-sm btn-info"
              disabled={publishingPostId === post.id}
              onClick={() => handlePublishFacebook(post, false)}
              title={`Programar en Facebook para ${post.fecha || "la fecha"} a las ${post.hora || "10:00"}`}
            >
              <i className="bi bi-calendar-event me-1"></i>
              Programar en FB
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              disabled={publishingPostId === post.id}
              onClick={() => handlePublishFacebook(post, true)}
            >
              {publishingPostId === post.id ? (
                <span className="spinner-border spinner-border-sm me-1" role="status"></span>
              ) : (
                <i className="bi bi-facebook me-1"></i>
              )}
              Publicar ahora en FB
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="hot-card p-4 mb-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <h4 className="fw-bold mb-1">
              <i className="bi bi-magic text-warning me-2"></i>
              Social Media — Generar Contenido IA (Hermes)
            </h4>
            <p className="text-secondary small mb-0">
              Selecciona el cliente, sus Buyer Personas, la cantidad de posts y el periodo para que{" "}
              <code>publicador-multicanal-blogs</code> genere tus borradores y los guarde en el calendario mensual.
            </p>
          </div>
          <span className="badge bg-dark text-white border border-warning px-3 py-2">
            <i className="bi bi-robot text-warning me-1"></i>
            Agente: Publicador Multicanal Blogs y Redes
          </span>
        </div>
      </div>

      <div className="row g-4">
        {/* Columna izquierda: Configuración */}
        <div className="col-12 col-lg-4">
          <form onSubmit={handleGenerate} className="hot-card p-4 d-flex flex-column gap-3">
            <div>
              <label className="form-label small fw-semibold">Cliente *</label>
              <select
                className="form-select"
                value={resolvedClientId}
                onChange={(e) => selectClient(e.target.value)}
              >
                {clients.map((c) => (
                  <option key={c.id_cliente} value={String(c.id_cliente)}>
                    {c.nombre_comercial || c.nombre_contacto}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="d-flex align-items-center justify-content-between mb-1">
                <label className="form-label small fw-semibold mb-0">Buyer Persona</label>
                <Link
                  to="/crm/estrategia/buyer-persona"
                  className="small text-warning text-decoration-none"
                >
                  Gestionar
                </Link>
              </div>
              <select
                className="form-select"
                value={selectedPersonaId}
                onChange={(e) => setSelectedPersonaId(e.target.value)}
                disabled={loadingContext}
              >
                <option value="general">
                  General (Presentación y servicios del negocio)
                </option>
                {personas.length > 0 && (
                  <option value="all">
                    Todos los Buyer Personas ({personas.length} registrados)
                  </option>
                )}
                {personas.map((bp) => (
                  <option key={bp.id_buyer_persona} value={bp.id_buyer_persona}>
                    {bp.nombre_perfil}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label small fw-semibold">Canal</label>
              <select
                className="form-select"
                value={canal}
                onChange={(e) => setCanal(e.target.value)}
              >
                <option value="facebook">Facebook</option>
              </select>
              <small className="text-secondary d-block mt-1">
                Por el momento conectado a Facebook (próximamente Instagram, LinkedIn y Blog).
              </small>
            </div>

            <div>
              <label className="form-label small fw-semibold">
                Clasificación / Tipo de contenido
              </label>
              <select
                className="form-select"
                value={tipoObjetivo}
                onChange={(e) => setTipoObjetivo(e.target.value)}
              >
                <option value="mixto">Mixto (Atracción, Objeciones y Conversión)</option>
                <option value="Atracción">Atracción (TOFU — Alcance y valor)</option>
                <option value="Objeciones">Objeciones (MOFU — Confianza y dudas)</option>
                <option value="Conversión">Conversión (BOFU — Oferta y leads)</option>
              </select>
            </div>

            <div>
              <label className="form-label small fw-semibold">Cantidad de posts</label>
              <input
                type="number"
                min={1}
                max={31}
                className="form-control"
                style={{ maxWidth: 120 }}
                value={cantidadPosts}
                onChange={(e) => setCantidadPosts(Number(e.target.value) || 1)}
              />
            </div>

            <div>
              <label className="form-label small fw-semibold">Periodo</label>
              <div className="btn-group w-100 mb-2" role="group">
                {[
                  { id: "1_dia", label: "1 día" },
                  { id: "1_semana", label: "1 semana" },
                  { id: "1_mes", label: "1 mes" },
                  { id: "custom", label: "Rango" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`btn btn-sm ${periodoPreset === opt.id ? "btn-warning" : "btn-outline-secondary"
                      }`}
                    onClick={() => handlePresetChange(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {periodoPreset === "custom" ? (
                <div className="row g-2">
                  <div className="col-6">
                    <label
                      className="form-label text-secondary mb-0"
                      style={{ fontSize: "0.75rem" }}
                    >
                      Desde
                    </label>
                    <input
                      type="date"
                      min={todayStr}
                      className="form-control form-control-sm"
                      value={fechaInicio}
                      onChange={(e) => handleFechaInicioChange(e.target.value)}
                    />
                  </div>
                  <div className="col-6">
                    <label
                      className="form-label text-secondary mb-0"
                      style={{ fontSize: "0.75rem" }}
                    >
                      Hasta
                    </label>
                    <input
                      type="date"
                      min={fechaInicio || todayStr}
                      className="form-control form-control-sm"
                      value={fechaFin}
                      onChange={(e) => setFechaFin(e.target.value)}
                    />
                  </div>
                </div>
              ) : (
                <div className="small text-secondary">
                  <i className="bi bi-calendar-range me-1 text-warning"></i>
                  Del <strong>{formatFechaEs(fechaInicio)}</strong> al{" "}
                  <strong>{formatFechaEs(fechaFin)}</strong>
                </div>
              )}
            </div>

            <div>
              <label className="form-label small fw-semibold">Horario de publicación</label>
              <div className="btn-group w-100 mb-2" role="group">
                {[
                  { id: "ahora", label: "Justo ahora" },
                  { id: "manual", label: "Elegir hora" },
                  { id: "agente", label: "Decide el agente" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`btn btn-sm ${
                      horarioModo === opt.id ? "btn-warning" : "btn-outline-secondary"
                    }`}
                    onClick={() => setHorarioModo(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {horarioModo === "manual" ? (
                <input
                  type="time"
                  className="form-control form-control-sm"
                  style={{ maxWidth: 150 }}
                  value={horaManual}
                  onChange={(e) => setHoraManual(e.target.value || "10:00")}
                />
              ) : horarioModo === "ahora" ? (
                <div className="small text-secondary">
                  <i className="bi bi-clock me-1 text-warning"></i>
                  Se asignará la fecha de hoy y la hora actual al generar.
                </div>
              ) : (
                <div className="small text-secondary">
                  <i className="bi bi-stars me-1 text-warning"></i>
                  El agente elegirá las horas estratégicas según el canal y buyer persona.
                </div>
              )}
            </div>

            <div>
              <label className="form-label small fw-semibold">
                Objetivo / Tema de campaña (opcional)
              </label>
              <textarea
                className="form-control"
                rows={2}
                placeholder="Ej. Promoción del mes, atraer leads por WhatsApp..."
                value={temaCampana}
                onChange={(e) => setTemaCampana(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn btn-warning fw-semibold w-100 py-2"
              disabled={generating || !resolvedClientId}
            >
              {generating ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                  Generando borradores con Hermes...
                </>
              ) : (
                <>
                  <i className="bi bi-stars me-1"></i>
                  Generar Agente Publicador Multicanal Blogs y Redes
                </>
              )}
            </button>
          </form>
        </div>

        {/* Columna derecha: Calendario con counters + Zoom al día */}
        <div className="col-12 col-lg-8">
          <div className="hot-card p-4 h-100">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <div className="d-flex align-items-center gap-2">
                <h5 className="fw-bold mb-0">
                  <i className="bi bi-calendar3 text-warning me-2"></i>
                  Calendario Mensual
                </h5>
                {posts.length > 0 && (
                  <span className="badge bg-dark text-white border border-secondary">
                    {posts.length} publicaciones
                  </span>
                )}
              </div>

              <div className="btn-group btn-group-sm" role="group">
                <button
                  type="button"
                  className={`btn ${viewMode === "calendar" ? "btn-warning" : "btn-outline-secondary"
                    }`}
                  onClick={() => setViewMode("calendar")}
                >
                  <i className="bi bi-calendar3 me-1"></i>
                  Calendario
                </button>
                <button
                  type="button"
                  className={`btn ${viewMode === "list" ? "btn-warning" : "btn-outline-secondary"
                    }`}
                  onClick={() => setViewMode("list")}
                >
                  <i className="bi bi-list-ul me-1"></i>
                  Lista
                </button>
              </div>
            </div>

            {generating || loadingContext ? (
              <div className="text-center text-secondary py-5">
                <div className="spinner-border text-warning mb-3" role="status"></div>
                <p className="mb-0">
                  {generating
                    ? "Hermes está analizando los Buyer Personas y redactando las publicaciones..."
                    : "Cargando calendario del cliente..."}
                </p>
              </div>
            ) : rawReply ? (
              <pre
                className="p-3 rounded border border-secondary-subtle bg-body-tertiary small mb-0"
                style={{ whiteSpace: "pre-wrap", fontFamily: "inherit" }}
              >
                {rawReply}
              </pre>
            ) : viewMode === "calendar" ? (
              <div>
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    onClick={handlePrevMonth}
                  >
                    <i className="bi bi-chevron-left"></i>
                  </button>
                  <div className="fw-semibold">
                    {MONTH_NAMES[calMonth]} {calYear}
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    onClick={handleNextMonth}
                  >
                    <i className="bi bi-chevron-right"></i>
                  </button>
                </div>

                <div
                  className="d-grid gap-1 mb-1 text-center text-secondary small fw-semibold"
                  style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}
                >
                  {WEEKDAYS.map((wd) => (
                    <div key={wd} className="py-1">
                      {wd}
                    </div>
                  ))}
                </div>

                <div
                  className="d-grid gap-1"
                  style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}
                >
                  {calendarCells.map((cell, idx) => {
                    if (!cell) {
                      return (
                        <div
                          key={`empty-${idx}`}
                          className="rounded border border-secondary-subtle opacity-25"
                          style={{ minHeight: 96 }}
                        />
                      );
                    }

                    const dayPosts = postsByDate[cell.dateStr] || [];
                    const inSelectedRange =
                      cell.dateStr >= fechaInicio && cell.dateStr <= fechaFin;
                    const isToday = cell.dateStr === todayStr;

                    // Counters por canal para este día
                    const channelCounts = dayPosts.reduce((acc, p) => {
                      const ch = (p.canal || "facebook").toLowerCase();
                      acc[ch] = (acc[ch] || 0) + 1;
                      return acc;
                    }, {});

                    return (
                      <div
                        key={cell.dateStr}
                        role={dayPosts.length > 0 ? "button" : undefined}
                        onClick={() => {
                          if (dayPosts.length === 0) return;
                          const qs = new URLSearchParams({ fecha: cell.dateStr });
                          if (resolvedClientId) qs.set("clienteId", resolvedClientId);
                          navigate(`/crm/social-media/generar-contenido/publicaciones?${qs.toString()}`);
                        }}
                        className={`rounded border p-1 d-flex flex-column justify-content-between ${isToday
                          ? "border-warning"
                          : inSelectedRange
                            ? "border-primary border-opacity-50 bg-primary bg-opacity-10"
                            : "border-secondary-subtle"
                          }`}
                        style={{
                          minHeight: 96,
                          cursor: dayPosts.length > 0 ? "pointer" : "default",
                        }}
                        title={
                          dayPosts.length > 0
                            ? "Clic para abrir la tabla de publicaciones de este día"
                            : undefined
                        }
                      >
                        <div className="d-flex align-items-center justify-content-between px-1">
                          <span
                            className={`small fw-semibold ${isToday ? "text-warning" : "text-body"
                              }`}
                            style={{ fontSize: "0.75rem" }}
                          >
                            {cell.day}
                          </span>
                          <div className="d-flex align-items-center gap-1">
                            {dayPosts.length > 0 && (
                              <i
                                className="bi bi-zoom-in text-warning"
                                style={{ fontSize: "0.7rem" }}
                              ></i>
                            )}
                            {inSelectedRange && (
                              <span
                                className="rounded-circle bg-warning d-inline-block"
                                style={{ width: 7, height: 7 }}
                                title="Día dentro del periodo seleccionado"
                              />
                            )}
                          </div>
                        </div>

                        {dayPosts.length > 0 && (
                          <div className="d-flex flex-wrap gap-1 mt-1 px-1">
                            {Object.entries(channelCounts).map(([chKey, count]) => {
                              const meta = CHANNEL_META[chKey] || CHANNEL_META.facebook;
                              return (
                                <span
                                  key={chKey}
                                  className={`badge ${meta.badgeClass} d-inline-flex align-items-center gap-1`}
                                  style={{ fontSize: "0.68rem", padding: "2px 5px" }}
                                >
                                  <i className={`bi ${meta.icon}`}></i>
                                  {meta.short} · {count}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="text-center text-secondary small mt-3">
                  {posts.length === 0 ? (
                    <>
                      Los puntos amarillos marcan tu periodo (
                      <strong>{formatFechaEs(fechaInicio)}</strong> a{" "}
                      <strong>{formatFechaEs(fechaFin)}</strong>). Da clic en{" "}
                      <strong>Generar Agente Publicador Multicanal Blogs y Redes</strong> para llenar el calendario.
                    </>
                  ) : (
                    <>
                      Haz clic en cualquier día con contadores para abrir la{" "}
                      <strong>tabla de publicaciones</strong> y ver o editar su detalle.
                    </>
                  )}
                </div>
              </div>
            ) : posts.length === 0 ? (
              <div className="text-center text-secondary py-5">
                <i className="bi bi-card-text fs-1 d-block mb-2"></i>
                <p className="mb-0">
                  Aún no hay publicaciones guardadas para este cliente.
                </p>
              </div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {posts.map((post, idx) => renderPostCard(post, `Post #${idx + 1}`))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal de Zoom al Día */}
      {zoomDate && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          role="dialog"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.65)" }}
          onClick={() => setZoomDate(null)}
        >
          <div
            className="modal-dialog modal-xl modal-fullscreen-lg-down modal-dialog-centered modal-dialog-scrollable"
            style={{ maxWidth: "min(1180px, 94vw)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-zoom-in text-warning me-2"></i>
                  Detalle del día — {formatFechaEs(zoomDate)} ({zoomDayPosts.length}{" "}
                  {zoomDayPosts.length === 1 ? "publicación" : "publicaciones"})
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Cerrar"
                  onClick={() => setZoomDate(null)}
                ></button>
              </div>
              <div className="modal-body d-flex flex-column gap-3">
                {zoomDayPosts.length === 0 ? (
                  <div className="text-center text-secondary py-4">
                    No hay publicaciones para este día.
                  </div>
                ) : (
                  zoomDayPosts.map((post, idx) =>
                    renderPostCard(post, `#${idx + 1}`)
                  )
                )}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setZoomDate(null)}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
