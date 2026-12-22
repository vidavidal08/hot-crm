import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../services/api";
import { fetchUsdToMxnRate } from "../../services/exchangeRate";
import { useClient } from "../../context/ClientContext";
import HotTable from "../../componentes/HotTable";

function formatDate(val) {
  if (!val) return "Sin actividad";
  const num = Number(val);
  const d = Number.isFinite(num) && num > 0 ? new Date(num * 1000) : new Date(val);
  return Number.isNaN(d.getTime()) ? String(val) : d.toLocaleString("es-MX");
}

function formatUsd(val, decimals = 4) {
  const num = Number(val ?? 0);
  if (!Number.isFinite(num)) return "$0.0000";
  return `$${num.toFixed(decimals)}`;
}

function formatMxn(usdVal, rate, decimals = 2) {
  if (!rate) return "—";
  const num = Number(usdVal ?? 0) * rate;
  if (!Number.isFinite(num)) return "—";
  return `$${num.toFixed(decimals)}`;
}

function getEffectiveCostUsd(profile) {
  const actual = Number(profile?.stats?.actualCostUsd ?? 0);
  const est = Number(profile?.stats?.estimatedCostUsd ?? 0);
  return actual > 0 ? actual : est;
}

function ProfileBadges({ profile }) {
  return (
    <div className="d-flex flex-wrap align-items-center gap-1">
      {profile.isDefault && (
        <span className="badge rounded-1 border border-secondary-subtle text-secondary bg-transparent fw-normal px-2 py-1">
          predeterminado
        </span>
      )}
      {profile.isActive && (
        <span className="badge rounded-1 border border-success text-success bg-success bg-opacity-10 fw-normal px-2 py-1">
          active
        </span>
      )}
      {profile.hasEnv && (
        <span className="badge rounded-1 border border-secondary-subtle text-secondary bg-transparent fw-normal px-2 py-1">
          env
        </span>
      )}
    </div>
  );
}

function GatewayStatus({ status, version }) {
  const isRunning = status === "running";
  return (
    <div className="d-flex align-items-center justify-content-between gap-2">
      <div
        className={`d-inline-flex align-items-center gap-2 small fw-medium ${isRunning ? "text-success" : "text-warning"
          }`}
      >
        <span
          className="rounded-circle d-inline-block"
          style={{
            width: 8,
            height: 8,
            backgroundColor: isRunning ? "var(--bs-success)" : "var(--bs-warning)",
          }}
        />
        <span>{isRunning ? "Gateway running" : "Gateway stopped"}</span>
      </div>
      {version ? (
        <span className="badge bg-secondary bg-opacity-25 text-secondary fw-normal">
          v{version}
        </span>
      ) : null}
    </div>
  );
}

export default function AgentesConsulta() {
  const navigate = useNavigate();
  const { clients, selectedClientId, isAllClients } = useClient();
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState("cards"); // "cards" | "list"
  const [search, setSearch] = useState("");
  const [mxnRate, setMxnRate] = useState(null);
  const [showAllSensitive, setShowAllSensitive] = useState(false);
  const [revealedMap, setRevealedMap] = useState({});

  // Estado del modal de chat en vivo con el agente
  const [chatAgent, setChatAgent] = useState(null);
  const [chatSessionId, setChatSessionId] = useState("");
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatModel, setChatModel] = useState("");
  const [chatBaseModel, setChatBaseModel] = useState("");
  const [chatModelGroups, setChatModelGroups] = useState({
    economicos: [],
    intermedios: [],
    gama_alta: [],
  });
  const [loadingChatModels, setLoadingChatModels] = useState(false);
  const [agentModelsMap, setAgentModelsMap] = useState({});
  const [savingModelId, setSavingModelId] = useState(null);
  const [skillsModalAgent, setSkillsModalAgent] = useState(null);
  const [soulModalAgent, setSoulModalAgent] = useState(null);
  const [skillsList, setSkillsList] = useState([]);
  const [loadingSkills, setLoadingSkills] = useState(false);
  const [skillsSearch, setSkillsSearch] = useState("");
  const [togglingSkillName, setTogglingSkillName] = useState(null);
  const [thresholdDrafts, setThresholdDrafts] = useState({});
  const [savingThresholdId, setSavingThresholdId] = useState(null);
  const [logsModalAgent, setLogsModalAgent] = useState(null);
  const [logsFile, setLogsFile] = useState("agent.log");
  const [logsSearch, setLogsSearch] = useState("");
  const [logsData, setLogsData] = useState({
    lines: [],
    availableFiles: [],
    totalLines: 0,
    matchedLines: 0,
  });
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [restartTargetAgent, setRestartTargetAgent] = useState(null);
  const [restartingAgentId, setRestartingAgentId] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creatingAgent, setCreatingAgent] = useState(false);
  const [createStatusText, setCreateStatusText] = useState("");
  const [createdAgentInfo, setCreatedAgentInfo] = useState(null);
  const [showCreateAdvanced, setShowCreateAdvanced] = useState(false);
  const [deleteTargetAgent, setDeleteTargetAgent] = useState(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAgentId, setDeletingAgentId] = useState(null);
  const [createForm, setCreateForm] = useState({
    clientId: "",
    name: "",
    provider: "gemini",
    businessContext: "",
    model: "gemini-3.5-flash-lite",
    geminiApiKey: "",
  });
  const chatEndRef = useRef(null);

  const renderModelOptgroups = (groups, fallbackModel, isLoading) => {
    const hasGroups =
      groups?.economicos?.length > 0 ||
      groups?.intermedios?.length > 0 ||
      groups?.gama_alta?.length > 0;
    if (!hasGroups) {
      return (
        <option value={fallbackModel || "gemini-3.5-flash-lite"}>
          {isLoading ? "Cargando modelos..." : fallbackModel || "gemini-3.5-flash-lite"}
        </option>
      );
    }
    return (
      <>
        {groups.economicos?.length > 0 && (
          <optgroup label="Económicos / rápidos">
            {groups.economicos.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id}
              </option>
            ))}
          </optgroup>
        )}
        {groups.intermedios?.length > 0 && (
          <optgroup label="Intermedios / Pro">
            {groups.intermedios.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id}
              </option>
            ))}
          </optgroup>
        )}
        {groups.gama_alta?.length > 0 && (
          <optgroup label="Gama alta">
            {groups.gama_alta.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id}
              </option>
            ))}
          </optgroup>
        )}
      </>
    );
  };

  const canChatWithAgent = (profile) =>
    profile?.gatewayStatus === "running" &&
    Boolean(profile?.port) &&
    (Array.isArray(profile?.platforms)
      ? profile.platforms.some((pl) => pl.name === "api_server" && pl.state === "connected")
      : true);

  const openChatModal = async (profile) => {
    const initialModel = profile?.model || "gemini-3.5-flash-lite";
    setChatAgent(profile);
    setChatSessionId(`crm-chat-${Date.now()}`);
    setChatMessages([]);
    setChatInput("");
    setChatLoading(false);
    setChatModel(initialModel);
    setChatBaseModel(initialModel);
    setChatModelGroups(
      agentModelsMap[profile.id] || { economicos: [], intermedios: [], gama_alta: [] }
    );
    if (agentModelsMap[profile.id]) {
      setLoadingChatModels(false);
      return;
    }
    setLoadingChatModels(true);

    try {
      const { data } = await api.get(
        `/hermes-agentes-monitoring/hermes/agentes/${encodeURIComponent(profile.id)}/models`
      );
      if (data?.groups) {
        setChatModelGroups(data.groups);
        setAgentModelsMap((prev) => ({ ...prev, [profile.id]: data.groups }));
      }
      if (data?.defaultModel) {
        setChatModel(data.defaultModel);
        setChatBaseModel(data.defaultModel);
      }
    } catch {
      // Si falla el listado, mantenemos el modelo actual del perfil
    } finally {
      setLoadingChatModels(false);
    }
  };

  const closeChatModal = () => {
    if (chatLoading) return;
    setChatAgent(null);
  };

  const handleChatModelChange = (nextModel) => {
    setChatModel(nextModel);
  };

  const handleNewChatSession = () => {
    const resetModel = chatBaseModel || chatModel;
    setChatSessionId(`crm-chat-${Date.now()}`);
    setChatMessages([]);
    setChatInput("");
    if (resetModel) {
      setChatModel(resetModel);
    }
    toast.success("Nueva sesión iniciada");
  };

  const handleSendChatMessage = async (e) => {
    e?.preventDefault();
    const text = chatInput.trim();
    if (!text || !chatAgent || chatLoading) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }),
    };

    const historyForApi = chatMessages
      .filter((m) => m.role === "user" || m.role === "assistant")
      .map((m) => ({ role: m.role, content: m.content }));

    setChatMessages((prev) => [...prev, userMsg]);
    setChatInput("");
    setChatLoading(true);

    try {
      const { data } = await api.post(
        `/hermes-agentes-monitoring/hermes/agentes/${encodeURIComponent(chatAgent.id)}/chat`,
        {
          message: text,
          sessionId: chatSessionId,
          history: historyForApi,
          model: chatModel || undefined,
        }
      );

      if (data?.sessionId && data.sessionId !== chatSessionId) {
        setChatSessionId(data.sessionId);
      }

      const assistantMsg = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: data?.reply || "(Sin respuesta)",
        model: data?.model || chatAgent.model,
        tokens: data?.usage?.total_tokens ?? null,
        timestamp: new Date().toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }),
      };

      setChatMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      toast.error(`Error al hablar con ${chatAgent.name}: ${msg}`);
      setChatMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "error",
          content: `No se pudo obtener respuesta: ${msg}`,
          timestamp: new Date().toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, chatLoading]);

  const loadProfiles = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/hermes-agentes-monitoring/hermes/profiles");
      const list = Array.isArray(data?.profiles) ? data.profiles : [];
      setProfiles(list);

      const entries = await Promise.allSettled(
        list.map(async (p) => {
          const res = await api.get(
            `/hermes-agentes-monitoring/hermes/agentes/${encodeURIComponent(p.id)}/models`
          );
          return [p.id, res.data?.groups || null];
        })
      );
      const nextMap = {};
      for (const item of entries) {
        if (item.status === "fulfilled" && item.value[1]) {
          nextMap[item.value[0]] = item.value[1];
        }
      }
      if (Object.keys(nextMap).length > 0) {
        setAgentModelsMap((prev) => ({ ...prev, ...nextMap }));
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      toast.error(`Error cargando agentes: ${msg}`);
      setProfiles([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCardDefaultModelChange = async (agentId, nextModel) => {
    if (!agentId || !nextModel || savingModelId === agentId) return;
    setSavingModelId(agentId);
    try {
      await api.patch(
        `/hermes-agentes-monitoring/hermes/agentes/${encodeURIComponent(agentId)}/model`,
        { model: nextModel }
      );
      setProfiles((prev) =>
        prev.map((p) => (p.id === agentId ? { ...p, model: nextModel } : p))
      );
      toast.success(`Modelo default de ${agentId} guardado: ${nextModel}`);
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      toast.error(`No se pudo guardar el modelo: ${msg}`);
    } finally {
      setSavingModelId(null);
    }
  };

  const openSkillsModal = async (profile) => {
    setSkillsModalAgent(profile);
    setSkillsList([]);
    setSkillsSearch("");
    setLoadingSkills(true);
    try {
      const { data } = await api.get(
        `/hermes-agentes-monitoring/hermes/agentes/${encodeURIComponent(profile.id)}/skills`
      );
      setSkillsList(Array.isArray(data?.skills) ? data.skills : []);
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      toast.error(`Error cargando skills: ${msg}`);
    } finally {
      setLoadingSkills(false);
    }
  };

  const handleToggleSkill = async (skill) => {
    if (!skillsModalAgent?.id || skill.essential || togglingSkillName) return;
    const nextEnabled = !skill.enabled;
    setTogglingSkillName(skill.name);
    try {
      await api.patch(
        `/hermes-agentes-monitoring/hermes/agentes/${encodeURIComponent(skillsModalAgent.id)}/skills`,
        { skillName: skill.name, enabled: nextEnabled }
      );
      setSkillsList((prev) =>
        prev.map((s) => (s.name === skill.name ? { ...s, enabled: nextEnabled } : s))
      );
      toast.success(
        `Skill "${skill.name}" ${nextEnabled ? "activada" : "desactivada"}`
      );
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      toast.error(`No se pudo actualizar "${skill.name}": ${msg}`);
    } finally {
      setTogglingSkillName(null);
    }
  };

  const handleSaveThreshold = async (profile, clearToNull = false) => {
    if (!profile?.id || savingThresholdId === profile.id) return;
    const rawDraft =
      thresholdDrafts[profile.id] !== undefined
        ? String(thresholdDrafts[profile.id]).trim()
        : profile.compressionThresholdTokens != null
          ? String(profile.compressionThresholdTokens)
          : "";

    let nextValue = null;
    if (!clearToNull && rawDraft !== "") {
      const parsed = Number(rawDraft);
      if (!Number.isInteger(parsed) || parsed < 1000) {
        toast.error("Ingresa un número entero >= 1000 (o deja vacío para automático).");
        return;
      }
      nextValue = parsed;
    }

    setSavingThresholdId(profile.id);
    try {
      const { data } = await api.patch(
        `/hermes-agentes-monitoring/hermes/agentes/${encodeURIComponent(profile.id)}/compression`,
        { thresholdTokens: nextValue }
      );
      const saved = data?.thresholdTokens ?? nextValue;
      setProfiles((prev) =>
        prev.map((p) =>
          p.id === profile.id ? { ...p, compressionThresholdTokens: saved } : p
        )
      );
      setThresholdDrafts((prev) => ({
        ...prev,
        [profile.id]: saved != null ? String(saved) : "",
      }));
      toast.success(
        saved != null
          ? `Umbral de ${profile.id} guardado: ${saved.toLocaleString("es-MX")} tokens`
          : `Umbral de ${profile.id} en modo automático (null)`
      );
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      toast.error(`No se pudo guardar el umbral: ${msg}`);
    } finally {
      setSavingThresholdId(null);
    }
  };

  const fetchAgentLogs = async (agentId, file = "agent.log", search = "") => {
    if (!agentId) return;
    setLoadingLogs(true);
    try {
      const { data } = await api.get(
        `/hermes-agentes-monitoring/hermes/agentes/${encodeURIComponent(agentId)}/logs`,
        {
          params: {
            file,
            lines: 200,
            ...(search.trim() ? { search: search.trim() } : {}),
          },
        }
      );
      setLogsData({
        lines: Array.isArray(data?.lines) ? data.lines : [],
        availableFiles: Array.isArray(data?.availableFiles) ? data.availableFiles : [],
        totalLines: Number(data?.totalLines || 0),
        matchedLines: Number(data?.matchedLines || 0),
      });
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      toast.error(`Error cargando logs: ${msg}`);
    } finally {
      setLoadingLogs(false);
    }
  };

  const openLogsModal = (profile) => {
    setLogsModalAgent(profile);
    setLogsFile("agent.log");
    setLogsSearch("");
    setLogsData({ lines: [], availableFiles: [], totalLines: 0, matchedLines: 0 });
    fetchAgentLogs(profile.id, "agent.log", "");
  };

  const handleConfirmRestartGateway = async () => {
    if (!restartTargetAgent?.id || restartingAgentId) return;
    const target = restartTargetAgent;
    setRestartingAgentId(target.id);
    try {
      await api.post(
        `/hermes-agentes-monitoring/hermes/agentes/${encodeURIComponent(target.id)}/restart`
      );
      toast.success(`Gateway de ${target.name} reiniciado correctamente`);
      setRestartTargetAgent(null);
      await loadProfiles();
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      toast.error(`Error al reiniciar ${target.name}: ${msg}`);
    } finally {
      setRestartingAgentId(null);
    }
  };

  const getClientDisplayName = (c) =>
    c?.nombre_comercial || c?.nombre_contacto || `Cliente #${c?.id_cliente}`;

  const openCreateAgentModal = () => {
    const preselectedId =
      !isAllClients && selectedClientId
        ? String(selectedClientId)
        : clients[0]?.id_cliente
          ? String(clients[0].id_cliente)
          : "";
    const matchedClient = clients.find(
      (c) => String(c.id_cliente) === preselectedId
    );
    setCreateForm({
      clientId: preselectedId,
      name: matchedClient ? `Agente ${getClientDisplayName(matchedClient)}` : "",
      provider: "gemini",
      businessContext: "",
      model: "gemini-3.5-flash-lite",
      geminiApiKey: "",
    });
    setShowCreateAdvanced(false);
    setCreateStatusText("");
    setCreatedAgentInfo(null);
    setShowCreateModal(true);
  };

  const handleCreateClientSelect = (nextClientId) => {
    const matchedClient = clients.find(
      (c) => String(c.id_cliente) === String(nextClientId)
    );
    setCreateForm((prev) => ({
      ...prev,
      clientId: nextClientId,
      name: matchedClient
        ? `Agente ${getClientDisplayName(matchedClient)}`
        : prev.name,
    }));
  };

  const handleCreateAgentSubmit = async (e) => {
    e.preventDefault();
    if (!createForm.clientId || !createForm.name.trim() || creatingAgent) return;
    const matchedClient = clients.find(
      (c) => String(c.id_cliente) === String(createForm.clientId)
    );
    setCreatingAgent(true);
    setCreatedAgentInfo(null);
    setCreateStatusText("Creando perfil y configurando servicio gateway...");
    try {
      const { data } = await api.post("/hermes-agentes-monitoring/hermes/agentes", {
        clientId: Number(createForm.clientId),
        clientName: matchedClient ? getClientDisplayName(matchedClient) : undefined,
        name: createForm.name.trim(),
        businessContext: createForm.businessContext.trim() || undefined,
        model: createForm.model || "gemini-3.5-flash-lite",
        geminiApiKey: createForm.geminiApiKey.trim() || undefined,
      });

      setCreateStatusText("Esperando a que el gateway termine de arrancar...");
      let isReady = false;
      for (let attempt = 0; attempt < 10; attempt += 1) {
        await new Promise((r) => setTimeout(r, 1500));
        try {
          const res = await api.get("/hermes-agentes-monitoring/hermes/profiles");
          const list = Array.isArray(res.data?.profiles) ? res.data.profiles : [];
          const found = list.find((p) => p.id === data?.id);
          if (found?.isActive) {
            isReady = true;
            break;
          }
        } catch {
          // Seguir reintentando hasta que responda
        }
      }

      await loadProfiles();
      setShowCreateModal(false);
      setCreatedAgentInfo(null);
      setShowCreateModal(false);
      setCreatedAgentInfo(null);
      toast.success(
        `Agente "${data?.name || createForm.name}" creado y listo en puerto ${data?.port || ""}`
      );
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      toast.error(`No se pudo crear el agente: ${msg}`);
    } finally {
      setCreatingAgent(false);
      setCreateStatusText("");
    }
  };

  const openDeleteAgentModal = (profile) => {
    setDeleteTargetAgent(profile);
    setDeleteConfirmText("");
  };

  const handleConfirmDeleteAgent = async (e) => {
    e?.preventDefault();
    if (
      !deleteTargetAgent?.id ||
      deletingAgentId ||
      deleteConfirmText !== deleteTargetAgent.name
    ) {
      return;
    }
    const target = deleteTargetAgent;
    setDeletingAgentId(target.id);
    try {
      await api.delete(
        `/hermes-agentes-monitoring/hermes/agentes/${encodeURIComponent(target.id)}`
      );
      toast.success(`Agente "${target.name}" eliminado correctamente`);
      setDeleteTargetAgent(null);
      setDeleteConfirmText("");
      await loadProfiles();
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      toast.error(`No se pudo eliminar "${target.name}": ${msg}`);
    } finally {
      setDeletingAgentId(null);
    }
  };

  useEffect(() => {
    loadProfiles();
    fetchUsdToMxnRate()
      .then(setMxnRate)
      .catch(() => { });
  }, []);

  const isRevealed = (id) => showAllSensitive || Boolean(revealedMap[id]);

  const toggleRevealCard = (id) => {
    if (showAllSensitive) {
      setShowAllSensitive(false);
    }
    setRevealedMap((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const toggleAllSensitive = () => {
    const next = !showAllSensitive;
    setShowAllSensitive(next);
    if (!next) {
      setRevealedMap({});
    }
  };

  const copyEndpoint = async (profile) => {
    const url = profile.listenerBase || (profile.port ? `http://127.0.0.1:${profile.port}` : null);
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success(`Endpoint copiado: ${url}`);
    } catch {
      toast.error("No se pudo copiar al portapapeles");
    }
  };

  const activeProfile = useMemo(
    () => profiles.find((p) => p.isActive) || profiles[0] || null,
    [profiles]
  );

  const defaultProfile = useMemo(
    () => profiles.find((p) => p.isDefault) || null,
    [profiles]
  );

  const filteredProfiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return profiles;
    return profiles.filter(
      (p) =>
        String(p.name || "").toLowerCase().includes(q) ||
        String(p.id || "").toLowerCase().includes(q) ||
        String(p.model || "").toLowerCase().includes(q) ||
        String(p.provider || "").toLowerCase().includes(q) ||
        String(p.profilePath || p.dbPath || "").toLowerCase().includes(q)
    );
  }, [profiles, search]);

  const listColumns = [
    {
      key: "name",
      label: "Agente",
      sticky: true,
      headerClassName: "hot-session-col",
      cellClassName: "hot-session-col",
      render: (p) => (
        <div className="d-flex flex-column gap-1">
          <span className="fw-bold">{p.name}</span>
          <ProfileBadges profile={p} />
        </div>
      ),
    },
    {
      key: "gatewayStatus",
      label: "Estado",
      render: (p) => <GatewayStatus status={p.gatewayStatus} version={p.version} />,
    },
    {
      key: "port",
      label: "Puerto",
      align: "center",
      sortValue: (p) => p.port ?? 0,
      render: (p) => {
        const visible = isRevealed(p.id);
        return (
          <div className="d-inline-flex align-items-center gap-1">
            <code className={visible ? "text-info fw-semibold" : "text-secondary"}>
              {visible ? (p.port ? `:${p.port}` : "N/A") : "••••"}
            </code>
            <button
              type="button"
              className="btn btn-sm btn-link p-0 text-secondary"
              onClick={() => toggleRevealCard(p.id)}
              title={visible ? "Ocultar" : "Mostrar"}
            >
              <i className={`bi ${visible ? "bi-eye-slash" : "bi-eye"}`}></i>
            </button>
          </div>
        );
      },
    },
    {
      key: "model",
      label: "Modelo",
      render: (p) => (
        <span className="small">
          {p.model || "—"} {p.provider ? <span className="text-secondary">({p.provider})</span> : null}
        </span>
      ),
    },
    {
      key: "sessionsCount",
      label: "Sesiones",
      align: "end",
      sortValue: (p) => p.stats?.sessionsCount ?? 0,
      cellClassName: "fw-semibold",
      render: (p) => (p.stats?.sessionsCount ?? 0).toLocaleString("es-MX"),
    },
    {
      key: "messagesCount",
      label: "Mensajes",
      align: "end",
      sortValue: (p) => p.stats?.messagesCount ?? 0,
      cellClassName: "text-info fw-semibold",
      render: (p) => (p.stats?.messagesCount ?? 0).toLocaleString("es-MX"),
    },
    {
      key: "cost",
      label: "Consumo ($MXN / $USD)",
      align: "end",
      sortValue: (p) => getEffectiveCostUsd(p),
      render: (p) => {
        const visible = isRevealed(p.id);
        if (!visible) {
          return <span className="text-secondary font-monospace">••••••</span>;
        }
        const costUsd = getEffectiveCostUsd(p);
        return (
          <div className="text-nowrap">
            <span className="text-success fw-semibold">
              {mxnRate ? `${formatMxn(costUsd, mxnRate)} MXN` : "—"}
            </span>
            <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
              {formatUsd(costUsd)} USD
            </div>
          </div>
        );
      },
    },
    {
      key: "skillsCount",
      label: "Skills",
      align: "center",
      render: (p) => p.skillsCount ?? 0,
    },
    {
      key: "actions",
      label: "Acciones",
      align: "end",
      resizable: false,
      sortable: false,
      render: (p) => (
        <div className="d-inline-flex gap-1">
          <button
            type="button"
            className="btn btn-sm btn-primary py-0 px-2"
            disabled={!canChatWithAgent(p)}
            onClick={() => openChatModal(p)}
            title={canChatWithAgent(p) ? "Hablar con este agente" : "api_server no conectado"}
          >
            <i className="bi bi-chat-dots me-1"></i>
            Hablar
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-info py-0 px-2"
            onClick={() => navigate(`/crm/agentes-monitoring/sesiones?agentId=${encodeURIComponent(p.id)}`)}
          >
            Sesiones
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-success py-0 px-2"
            onClick={() => navigate(`/crm/agentes-monitoring/mensajes?agentId=${encodeURIComponent(p.id)}`)}
          >
            Mensajes
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      {/* Banner de perfil activo real */}
      <div
        className="hot-card px-3 py-2 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-2"
        style={{ borderColor: "rgba(34, 197, 94, 0.35)" }}
      >
        <div className="d-flex align-items-center gap-2 small">
          <i className="bi bi-check-circle-fill text-success"></i>
          <span className="text-secondary">Perfil activo en servidor:</span>
          <span className="fw-bold">{activeProfile?.name || "—"}</span>
          {defaultProfile ? (
            <span className="text-secondary font-monospace">
              (default: {defaultProfile.id})
            </span>
          ) : null}
        </div>
        <span className="badge bg-success bg-opacity-25 text-success fw-normal">
          Datos Reales (Hermes)
        </span>
      </div>

      {/* Cabecera: Agentes + controles */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
        <div className="d-flex align-items-center gap-2">
          <i className="bi bi-cpu fs-5 text-info"></i>
          <h5 className="fw-bold mb-0">
            Agentes Registrados ({filteredProfiles.length})
          </h5>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <button
            type="button"
            className="btn btn-primary btn-sm d-flex align-items-center gap-1"
            onClick={openCreateAgentModal}
            title="Crear un nuevo agente Hermes asociado a un cliente"
          >
            <i className="bi bi-plus-circle"></i>
            Nuevo agente
          </button>

          <button
            type="button"
            className={`btn btn-sm d-flex align-items-center gap-1 ${showAllSensitive ? "btn-warning" : "btn-outline-secondary"
              }`}
            onClick={toggleAllSensitive}
            title="Mostrar u ocultar datos extra (puerto, consumo y ruta)"
          >
            <i className={`bi ${showAllSensitive ? "bi-eye-slash" : "bi-eye"}`}></i>
            {showAllSensitive ? "Ocultar datos extra" : "Ver datos extra"}
          </button>

          <button
            type="button"
            className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
            onClick={loadProfiles}
            disabled={loading}
          >
            <i className={`bi bi-arrow-clockwise ${loading ? "spinner-border spinner-border-sm" : ""}`}></i>
            Actualizar
          </button>

          {viewMode === "cards" && (
            <div className="input-group input-group-sm" style={{ width: 230 }}>
              <span className="input-group-text bg-transparent border-secondary-subtle text-secondary">
                <i className="bi bi-search"></i>
              </span>
              <input
                type="text"
                className="form-control border-secondary-subtle"
                placeholder="Buscar agente o modelo..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          )}

          <div
            className="btn-group btn-group-sm"
            role="group"
            aria-label="Cambiar modo de vista"
          >
            <button
              type="button"
              className={`btn ${viewMode === "cards" ? "btn-primary" : "btn-outline-secondary"}`}
              onClick={() => setViewMode("cards")}
              title="Vista en tarjetas"
            >
              <i className="bi bi-grid-3x2-gap me-1"></i>
              Tarjetas
            </button>
            <button
              type="button"
              className={`btn ${viewMode === "list" ? "btn-primary" : "btn-outline-secondary"}`}
              onClick={() => setViewMode("list")}
              title="Vista en lista"
            >
              <i className="bi bi-list-ul me-1"></i>
              Lista
            </button>
          </div>
        </div>
      </div>

      {/* Estado de carga / vacío */}
      {loading && profiles.length === 0 ? (
        <div className="hot-card p-5 text-center text-secondary">
          <div className="spinner-border spinner-border-sm me-2"></div>
          Consultando agentes reales en el servidor...
        </div>
      ) : filteredProfiles.length === 0 && viewMode === "cards" ? (
        <div className="hot-card p-4 text-center text-secondary">
          <i className="bi bi-robot fs-2 d-block mb-2 opacity-50"></i>
          No se encontraron agentes que coincidan con &ldquo;{search}&rdquo;.
        </div>
      ) : viewMode === "cards" ? (
        /* MODO TARJETA */
        <div className="row g-3">
          {filteredProfiles.map((profile) => {
            const visible = isRevealed(profile.id);
            const costUsd = getEffectiveCostUsd(profile);
            const sessionsCount = profile.stats?.sessionsCount ?? 0;
            const messagesCount = profile.stats?.messagesCount ?? 0;
            const totalTokens = profile.stats?.totalTokens ?? 0;
            const platforms = Array.isArray(profile.platforms) ? profile.platforms : [];

            return (
              <div key={profile.id} className="col-12 col-md-6 col-xl-4">
                <div
                  className="hot-card p-3 h-100 d-flex flex-column justify-content-between gap-3"
                  style={
                    profile.isActive
                      ? { borderColor: "rgba(34, 197, 94, 0.45)" }
                      : undefined
                  }
                >
                  {/* 1. Cabecera del agente */}
                  <div>
                    <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                      <div className="d-flex flex-column gap-1">
                        <div className="d-flex flex-wrap align-items-center gap-2">
                          <span className="fw-bold fs-5">{profile.name}</span>
                          <ProfileBadges profile={profile} />
                          {profile.clientName && (
                            <span className="badge bg-primary bg-opacity-15 text-primary border border-primary border-opacity-25 fw-normal px-2 py-1">
                              <i className="bi bi-building me-1"></i>
                              {profile.clientName}
                            </span>
                          )}
                        </div>
                        <GatewayStatus status={profile.gatewayStatus} version={profile.version} />
                      </div>
                      <div className="d-flex align-items-center gap-1 flex-shrink-0">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary rounded-circle d-inline-flex align-items-center justify-content-center"
                          style={{ width: 32, height: 32 }}
                          onClick={() => setRestartTargetAgent(profile)}
                          disabled={restartingAgentId === profile.id}
                          title="Reiniciar gateway de este agente"
                          aria-label={`Reiniciar gateway de ${profile.name}`}
                        >
                          {restartingAgentId === profile.id ? (
                            <span
                              className="spinner-border spinner-border-sm"
                              role="status"
                              aria-hidden="true"
                            ></span>
                          ) : (
                            <i className="bi bi-arrow-repeat"></i>
                          )}
                        </button>
                        {!profile.isDefault && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger rounded-circle d-inline-flex align-items-center justify-content-center"
                            style={{ width: 32, height: 32 }}
                            onClick={() => openDeleteAgentModal(profile)}
                            disabled={deletingAgentId === profile.id}
                            title="Eliminar este agente"
                            aria-label={`Eliminar ${profile.name}`}
                          >
                            <i className="bi bi-trash3"></i>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 2. Modelo, Proveedor y Skills */}
                    <div className="d-flex flex-wrap align-items-center gap-2 small mt-2">
                      <div className="d-inline-flex align-items-center gap-1 bg-info bg-opacity-10 border border-info border-opacity-25 rounded px-2 py-1">
                        <i className="bi bi-cpu text-info"></i>
                        <select
                          className="form-select form-select-sm border-0 bg-transparent text-info fw-normal py-0 ps-1 pe-4"
                          style={{ width: "auto", maxWidth: 215, boxShadow: "none" }}
                          value={profile.model || ""}
                          onChange={(e) =>
                            handleCardDefaultModelChange(profile.id, e.target.value)
                          }
                          disabled={savingModelId === profile.id}
                          title="Modelo default fijo del agente (se guarda en config.yaml)"
                          aria-label={`Modelo default de ${profile.name}`}
                        >
                          {renderModelOptgroups(
                            agentModelsMap[profile.id],
                            profile.model,
                            false
                          )}
                        </select>
                        {savingModelId === profile.id && (
                          <span
                            className="spinner-border spinner-border-sm text-info"
                            role="status"
                            aria-hidden="true"
                          ></span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm bg-secondary bg-opacity-10 text-body border border-secondary-subtle fw-normal px-2 py-1"
                        style={{ fontSize: "0.75rem", lineHeight: 1.2 }}
                        onClick={() => openSkillsModal(profile)}
                        title="Ver y activar/desactivar skills de este agente"
                      >
                        <i className="bi bi-lightning-charge me-1 text-warning"></i>
                        {profile.skillsCount ?? 0} skills
                      </button>
                      <div
                        className="d-inline-flex align-items-center gap-1 bg-warning bg-opacity-10 border border-warning border-opacity-25 rounded px-2 py-1"
                        title="Umbral de compactación (compression.threshold_tokens en config.yaml). Vacío = automático."
                      >
                        <i className="bi bi-sliders2 text-warning"></i>
                        <span className="text-secondary" style={{ fontSize: "0.72rem" }}>
                          Umbral:
                        </span>
                        <input
                          type="number"
                          min={1000}
                          step={5000}
                          className="form-control form-control-sm border-0 bg-transparent text-body fw-semibold py-0 px-1"
                          style={{ width: 82, fontSize: "0.75rem", boxShadow: "none" }}
                          placeholder="Auto"
                          value={
                            thresholdDrafts[profile.id] !== undefined
                              ? thresholdDrafts[profile.id]
                              : profile.compressionThresholdTokens != null
                                ? String(profile.compressionThresholdTokens)
                                : ""
                          }
                          onChange={(e) =>
                            setThresholdDrafts((prev) => ({
                              ...prev,
                              [profile.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleSaveThreshold(profile);
                            }
                          }}
                          disabled={savingThresholdId === profile.id}
                          aria-label={`Umbral de tokens de ${profile.name}`}
                        />
                        <button
                          type="button"
                          className="btn btn-sm btn-link p-0 text-warning text-decoration-none"
                          onClick={() => handleSaveThreshold(profile)}
                          disabled={savingThresholdId === profile.id}
                          title="Guardar threshold_tokens en config.yaml"
                        >
                          {savingThresholdId === profile.id ? (
                            <span
                              className="spinner-border spinner-border-sm"
                              role="status"
                              aria-hidden="true"
                            ></span>
                          ) : (
                            <i className="bi bi-check-lg"></i>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* 3. Canales conectados */}
                    {platforms.length > 0 && (
                      <div className="d-flex flex-wrap align-items-center gap-1 mt-2">
                        {platforms.map((pl) => {
                          const connected = pl.state === "connected";
                          return (
                            <span
                              key={pl.name}
                              className={`badge rounded-pill fw-normal px-2 py-1 ${connected
                                ? "bg-success bg-opacity-25 text-success"
                                : "bg-secondary bg-opacity-10 text-secondary"
                                }`}
                              style={{ fontSize: "0.72rem" }}
                            >
                              <i
                                className={`bi ${connected ? "bi-plug-fill" : "bi-plug"
                                  } me-1`}
                              ></i>
                              {pl.name}: {pl.state}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* 3.5 Breve descripción / SOUL.md antes de datos extra */}
                    {(profile.description || profile.soulMd) && (
                      <div className="mt-2 p-2 rounded border border-secondary-subtle bg-secondary bg-opacity-10">
                        <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                          <span className="text-secondary fw-semibold" style={{ fontSize: "0.72rem" }}>
                            <i className="bi bi-file-earmark-text me-1 text-warning"></i>
                            Rol / Descripción (<code>SOUL.md</code>)
                          </span>
                          {profile.soulMd && (
                            <button
                              type="button"
                              className="btn btn-link btn-sm p-0 text-warning text-decoration-none"
                              style={{ fontSize: "0.72rem" }}
                              onClick={() => setSoulModalAgent(profile)}
                            >
                              Ver SOUL.md
                            </button>
                          )}
                        </div>
                        {profile.description && (
                          <div
                            className="small text-body"
                            style={{
                              fontSize: "0.78rem",
                              display: "-webkit-box",
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: "vertical",
                              overflow: "hidden",
                            }}
                            title={profile.description}
                          >
                            {profile.description}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 4. Bloque protegido con ojito (Puerto, Consumo y Ruta) */}
                    <div className="rounded-3 border border-secondary-subtle p-2 px-3 mt-3 bg-body-tertiary bg-opacity-25">
                      <div className="d-flex align-items-center justify-content-between mb-2">
                        <span className="text-secondary fw-semibold" style={{ fontSize: "0.72rem" }}>
                          <i className="bi bi-shield-lock me-1"></i>
                          DATOS EXTRA
                        </span>
                        <button
                          type="button"
                          className="btn btn-sm btn-link p-0 text-secondary text-decoration-none"
                          onClick={() => toggleRevealCard(profile.id)}
                          title={visible ? "Ocultar datos extra" : "Mostrar datos extra"}
                        >
                          <i className={`bi ${visible ? "bi-eye-slash text-warning" : "bi-eye"} fs-6`}></i>
                        </button>
                      </div>

                      <div className="row g-2 small">
                        <div className="col-5">
                          <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                            Puerto Gateway
                          </div>
                          {visible ? (
                            <div className="d-flex align-items-center gap-1">
                              <code className="fw-bold text-info fs-6">
                                {profile.port ? `:${profile.port}` : "N/A"}
                              </code>
                              {profile.port ? (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-link p-0 text-secondary"
                                  onClick={() => copyEndpoint(profile)}
                                  title={`Copiar ${profile.listenerBase || `http://127.0.0.1:${profile.port}`}`}
                                >
                                  <i className="bi bi-clipboard"></i>
                                </button>
                              ) : null}
                            </div>
                          ) : (
                            <div className="font-monospace text-secondary fw-semibold">••••</div>
                          )}
                        </div>

                        <div className="col-7 text-end">
                          <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                            Consumo acumulado
                          </div>
                          {visible ? (
                            <div>
                              <div className="fw-bold text-success">
                                {mxnRate ? `${formatMxn(costUsd, mxnRate)} MXN` : `${formatUsd(costUsd)} USD`}
                              </div>
                              <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                                {formatUsd(costUsd)} USD · {totalTokens.toLocaleString("es-MX")} tok
                              </div>
                            </div>
                          ) : (
                            <div className="font-monospace text-secondary fw-semibold">••••••</div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 5. Resumen de actividad */}
                    <div className="row g-2 text-center mt-2">
                      <div className="col-4">
                        <div className="rounded-2 border border-secondary-subtle py-2 px-1">
                          <div className="text-secondary" style={{ fontSize: "0.7rem" }}>
                            Sesiones
                          </div>
                          <div className="fw-bold">{sessionsCount.toLocaleString("es-MX")}</div>
                        </div>
                      </div>
                      <div className="col-4">
                        <div className="rounded-2 border border-secondary-subtle py-2 px-1">
                          <div className="text-secondary" style={{ fontSize: "0.7rem" }}>
                            Mensajes
                          </div>
                          <div className="fw-bold text-info">{messagesCount.toLocaleString("es-MX")}</div>
                        </div>
                      </div>
                      <div className="col-4">
                        <div className="rounded-2 border border-secondary-subtle py-2 px-1">
                          <div className="text-secondary" style={{ fontSize: "0.7rem" }}>
                            Hoy (req/msg)
                          </div>
                          <div className="fw-bold">
                            {profile.metricsToday
                              ? `${profile.metricsToday.requests}/${profile.metricsToday.messages}`
                              : "0/0"}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 6. Pie de tarjeta: última actividad, ruta y accesos rápidos */}
                  <div className="small pt-2 border-top border-secondary-subtle d-flex flex-column gap-2">
                    <div className="d-flex justify-content-between text-secondary" style={{ fontSize: "0.75rem" }}>
                      <span>Última actividad:</span>
                      <span className="text-body">{formatDate(profile.stats?.lastActivity)}</span>
                    </div>
                    <div
                      className="font-monospace text-secondary text-truncate"
                      style={{ fontSize: "0.73rem" }}
                      title={visible ? profile.profilePath || profile.dbPath : "Ruta oculta"}
                    >
                      {visible ? profile.profilePath || profile.dbPath : "••••••••••••"}
                    </div>
                    <div className="d-flex gap-2 mt-1">
                      <button
                        type="button"
                        className="btn btn-sm btn-primary flex-fill"
                        disabled={!canChatWithAgent(profile)}
                        onClick={() => openChatModal(profile)}
                        title={
                          canChatWithAgent(profile)
                            ? "Abrir ventana de diálogo con este agente"
                            : "api_server no disponible en este agente"
                        }
                      >
                        <i className="bi bi-chat-dots-fill me-1"></i>
                        Hablar
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-info flex-fill"
                        onClick={() => navigate(`/crm/agentes-monitoring/sesiones?agentId=${encodeURIComponent(profile.id)}`)}
                      >
                        <i className="bi bi-collection me-1"></i>
                        Sesiones
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-success flex-fill"
                        onClick={() => navigate(`/crm/agentes-monitoring/mensajes?agentId=${encodeURIComponent(profile.id)}`)}
                      >
                        <i className="bi bi-chat-left-text me-1"></i>
                        Mensajes
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-warning"
                        onClick={() => openLogsModal(profile)}
                        title="Ver logs recientes de este agente"
                      >
                        <i className="bi bi-terminal me-1"></i>
                        Logs
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* MODO LISTA con HotTable */
        <div className="hot-card p-3">
          <HotTable
            columns={listColumns}
            data={filteredProfiles}
            rowKey="id"
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Buscar agente, modelo o proveedor..."
            loading={loading}
            loadingText="Consultando agentes reales..."
            emptyText="No se encontraron agentes registrados."
          />
        </div>
      )}

      {/* Modal de chat en vivo con el agente */}
      {chatAgent && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          role="dialog"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.65)" }}
          onClick={closeChatModal}
        >
          <div
            className="modal-dialog modal-lg modal-dialog-scrollable"
            role="document"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header flex-wrap gap-2">
                <div>
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <i className="bi bi-robot text-primary fs-5"></i>
                    <h5 className="modal-title fw-bold mb-0">{chatAgent.name}</h5>
                    <span className="badge bg-success bg-opacity-25 text-success">
                      En línea
                    </span>
                  </div>
                  <div className="small text-secondary mt-1">
                    {chatModel || chatAgent.model || "hermes-agent"} · Sesión: <code>{chatSessionId}</code>
                  </div>
                </div>

                <div className="d-flex align-items-center gap-2 ms-auto flex-wrap">
                  <select
                    className="form-select form-select-sm"
                    style={{ minWidth: 210, maxWidth: 260 }}
                    value={chatModel}
                    onChange={(e) => handleChatModelChange(e.target.value)}
                    disabled={chatLoading || loadingChatModels}
                    title="Cambiar modelo para esta conversación"
                    aria-label="Modelo de la conversación"
                  >
                    {renderModelOptgroups(
                      chatModelGroups,
                      chatModel,
                      loadingChatModels
                    )}
                  </select>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={handleNewChatSession}
                    disabled={chatLoading}
                    title="Iniciar una nueva sesión de conversación"
                  >
                    <i className="bi bi-plus-circle me-1"></i>
                    Nueva conversación
                  </button>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Cerrar"
                    onClick={closeChatModal}
                  ></button>
                </div>
              </div>

              <div className="modal-body" style={{ minHeight: 340, maxHeight: "60vh" }}>
                {chatMessages.length === 0 ? (
                  <div className="text-center text-secondary py-5">
                    <i className="bi bi-chat-dots fs-1 d-block mb-2 opacity-50"></i>
                    <div>Escribe un mensaje para iniciar una nueva sesión con <strong>{chatAgent.name}</strong>.</div>
                    <div className="small mt-1 opacity-75">
                      La conversación se guardará automáticamente en Sesiones y Mensajes.
                    </div>
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {chatMessages.map((msg) => {
                      const isUser = msg.role === "user";
                      const isError = msg.role === "error";
                      return (
                        <div
                          key={msg.id}
                          className={`d-flex flex-column ${isUser ? "align-items-end" : "align-items-start"}`}
                        >
                          <div
                            className={`rounded-3 p-3 shadow-sm ${isUser
                              ? "bg-primary bg-opacity-25 border border-primary border-opacity-50"
                              : isError
                                ? "bg-danger bg-opacity-10 border border-danger border-opacity-50 text-danger"
                                : "hot-card border"
                              }`}
                            style={{ maxWidth: "85%", minWidth: 180 }}
                          >
                            <div className="d-flex justify-content-between align-items-center gap-3 mb-1 small text-secondary">
                              <span className="fw-semibold">
                                {isUser ? "Tú" : isError ? "Error" : chatAgent.name}
                              </span>
                              <span style={{ fontSize: "0.72rem" }}>{msg.timestamp}</span>
                            </div>
                            <div style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                              {msg.content}
                            </div>
                            {msg.tokens ? (
                              <div className="text-end text-secondary mt-1" style={{ fontSize: "0.7rem" }}>
                                {msg.tokens} tokens
                              </div>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                    {chatLoading && (
                      <div className="d-flex align-items-start">
                        <div className="hot-card border rounded-3 p-2 px-3 small text-secondary">
                          <span className="spinner-border spinner-border-sm me-2"></span>
                          {chatAgent.name} está escribiendo...
                        </div>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <form className="d-flex w-100 gap-2" onSubmit={handleSendChatMessage}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder={`Escribe un mensaje para ${chatAgent.name}...`}
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    disabled={chatLoading}
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="btn btn-primary px-3"
                    disabled={chatLoading || !chatInput.trim()}
                  >
                    <i className="bi bi-send-fill me-1"></i>
                    Enviar
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de logs del agente */}
      {logsModalAgent && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          role="dialog"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.65)" }}
          onClick={() => !loadingLogs && setLogsModalAgent(null)}
        >
          <div
            className="modal-dialog modal-xl modal-dialog-scrollable"
            role="document"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header flex-wrap gap-2">
                <div>
                  <div className="d-flex align-items-center gap-2">
                    <i className="bi bi-terminal-fill text-warning fs-5"></i>
                    <h5 className="modal-title fw-bold mb-0">
                      Logs · {logsModalAgent.name}
                    </h5>
                  </div>
                  <div className="small text-secondary mt-1">
                    Mostrando últimas {logsData.lines.length} líneas de{" "}
                    <code>{logsFile}</code> ({logsData.matchedLines} coincidencias de{" "}
                    {logsData.totalLines} totales)
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Cerrar"
                  onClick={() => !loadingLogs && setLogsModalAgent(null)}
                ></button>
              </div>

              <div className="modal-body d-flex flex-column gap-3" style={{ maxHeight: "72vh" }}>
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <div className="btn-group btn-group-sm" role="group" aria-label="Archivo de log">
                    {["agent.log", "errors.log", "gateway.log"].map((fileOption) => {
                      const active = logsFile === fileOption;
                      const exists =
                        logsData.availableFiles.length === 0 ||
                        logsData.availableFiles.includes(fileOption);
                      return (
                        <button
                          key={fileOption}
                          type="button"
                          className={`btn ${active ? "btn-warning" : "btn-outline-secondary"}`}
                          disabled={!exists && !active}
                          onClick={() => {
                            setLogsFile(fileOption);
                            fetchAgentLogs(logsModalAgent.id, fileOption, logsSearch);
                          }}
                        >
                          {fileOption}
                        </button>
                      );
                    })}
                  </div>

                  <form
                    className="d-flex align-items-center gap-2 flex-grow-1"
                    style={{ maxWidth: 420 }}
                    onSubmit={(e) => {
                      e.preventDefault();
                      fetchAgentLogs(logsModalAgent.id, logsFile, logsSearch);
                    }}
                  >
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Filtrar (ej. ERROR, WARNING, compression, model...)"
                      value={logsSearch}
                      onChange={(e) => setLogsSearch(e.target.value)}
                    />
                    <button
                      type="submit"
                      className="btn btn-sm btn-outline-primary text-nowrap"
                      disabled={loadingLogs}
                    >
                      <i className="bi bi-search me-1"></i>
                      Filtrar
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary text-nowrap"
                      disabled={loadingLogs}
                      onClick={() => fetchAgentLogs(logsModalAgent.id, logsFile, logsSearch)}
                      title="Recargar logs"
                    >
                      <i className="bi bi-arrow-clockwise"></i>
                    </button>
                  </form>
                </div>

                {loadingLogs ? (
                  <div className="text-center text-secondary py-5">
                    <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                    Leyendo logs de {logsModalAgent.id}...
                  </div>
                ) : logsData.lines.length === 0 ? (
                  <div className="text-center text-secondary py-5 small">
                    No hay líneas registradas en <code>{logsFile}</code> para este filtro.
                  </div>
                ) : (
                  <div
                    className="rounded-3 border border-secondary-subtle bg-dark text-light p-3 font-monospace small overflow-auto"
                    style={{ maxHeight: "52vh", whiteSpace: "pre-wrap", wordBreak: "break-word", fontSize: "0.75rem" }}
                  >
                    {logsData.lines.map((line, idx) => {
                      const isErr = /\b(ERROR|CRITICAL|TRACEBACK|EXCEPTION)\b/i.test(line);
                      const isWarn = /\bWARNING\b/i.test(line);
                      const isComp = /compression|compaction/i.test(line);
                      const cls = isErr
                        ? "text-danger"
                        : isWarn
                          ? "text-warning"
                          : isComp
                            ? "text-info"
                            : "text-light";
                      return (
                        <div key={idx} className={`${cls} py-0`}>
                          {line}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setLogsModalAgent(null)}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de gestión de skills del agente */}
      {skillsModalAgent && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          role="dialog"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.65)" }}
          onClick={() => !togglingSkillName && setSkillsModalAgent(null)}
        >
          <div
            className="modal-dialog modal-lg modal-dialog-scrollable"
            role="document"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header flex-wrap gap-2">
                <div>
                  <div className="d-flex align-items-center gap-2">
                    <i className="bi bi-lightning-charge-fill text-warning fs-5"></i>
                    <h5 className="modal-title fw-bold mb-0">
                      Skills · {skillsModalAgent.name}
                    </h5>
                  </div>
                  <div className="small text-secondary mt-1">
                    {skillsList.filter((s) => s.enabled).length} activas de{" "}
                    {skillsList.length} (los cambios se guardan en{" "}
                    <code>skills.disabled</code>)
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Cerrar"
                  onClick={() => !togglingSkillName && setSkillsModalAgent(null)}
                ></button>
              </div>

              <div className="modal-body" style={{ maxHeight: "65vh" }}>
                <div className="mb-3">
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Buscar skill por nombre, categoría o descripción..."
                    value={skillsSearch}
                    onChange={(e) => setSkillsSearch(e.target.value)}
                  />
                </div>

                {loadingSkills ? (
                  <div className="text-center text-secondary py-5">
                    <div className="spinner-border spinner-border-sm me-2"></div>
                    Cargando skills del agente...
                  </div>
                ) : skillsList.length === 0 ? (
                  <div className="text-center text-secondary py-4">
                    No se encontraron skills en este perfil.
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-2">
                    {skillsList
                      .filter((s) => {
                        const q = skillsSearch.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          s.name.toLowerCase().includes(q) ||
                          s.category.toLowerCase().includes(q) ||
                          (s.description || "").toLowerCase().includes(q)
                        );
                      })
                      .map((skill) => (
                        <div
                          key={`${skill.category}-${skill.name}`}
                          className="hot-card border rounded-3 p-2 px-3 d-flex align-items-center justify-content-between gap-3"
                        >
                          <div style={{ minWidth: 0 }}>
                            <div className="d-flex align-items-center gap-2 flex-wrap">
                              <span className="fw-semibold">{skill.name}</span>
                              <span className="badge bg-secondary bg-opacity-25 text-secondary fw-normal">
                                {skill.category}
                              </span>
                              {skill.essential && (
                                <span className="badge bg-info bg-opacity-25 text-info fw-normal">
                                  esencial
                                </span>
                              )}
                            </div>
                            {skill.description && (
                              <div className="small text-secondary mt-1">
                                {skill.description}
                              </div>
                            )}
                          </div>

                          <div className="form-check form-switch m-0 flex-shrink-0">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              role="switch"
                              style={{ cursor: skill.essential ? "not-allowed" : "pointer" }}
                              checked={Boolean(skill.enabled)}
                              disabled={
                                skill.essential || togglingSkillName === skill.name
                              }
                              onChange={() => handleToggleSkill(skill)}
                              aria-label={`Activar o desactivar ${skill.name}`}
                            />
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSkillsModalAgent(null)}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal para ver SOUL.md completo */}
      {soulModalAgent && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          role="dialog"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.65)" }}
          onClick={() => setSoulModalAgent(null)}
        >
          <div
            className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-file-earmark-text text-warning me-2"></i>
                  SOUL.md · {soulModalAgent.name}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Cerrar"
                  onClick={() => setSoulModalAgent(null)}
                ></button>
              </div>
              <div className="modal-body">
                <pre
                  className="mb-0 p-3 rounded border border-secondary-subtle bg-body-tertiary small"
                  style={{ whiteSpace: "pre-wrap", fontFamily: "inherit" }}
                >
                  {soulModalAgent.soulMd || "Sin contenido en SOUL.md"}
                </pre>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSoulModalAgent(null)}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de confirmación para reiniciar gateway */}
      {restartTargetAgent && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          role="dialog"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.65)" }}
          onClick={() => !restartingAgentId && setRestartTargetAgent(null)}
        >
          <div
            className="modal-dialog modal-dialog-centered"
            role="document"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header">
                <div className="d-flex align-items-center gap-2">
                  <i className="bi bi-arrow-repeat text-warning fs-5"></i>
                  <h5 className="modal-title fw-bold mb-0">
                    Reiniciar gateway
                  </h5>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Cerrar"
                  disabled={Boolean(restartingAgentId)}
                  onClick={() => setRestartTargetAgent(null)}
                ></button>
              </div>
              <div className="modal-body">
                <p className="mb-2">
                  ¿Seguro que quieres reiniciar el gateway de{" "}
                  <strong>{restartTargetAgent.name}</strong>?
                </p>
                <p className="small text-secondary mb-0">
                  No se pierde la configuración ni el historial; solo reinicia el
                  proceso de este agente para destrabarlo o aplicar cambios de{" "}
                  <code>config.yaml</code>.
                </p>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  disabled={Boolean(restartingAgentId)}
                  onClick={() => setRestartTargetAgent(null)}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn btn-warning btn-sm"
                  disabled={Boolean(restartingAgentId)}
                  onClick={handleConfirmRestartGateway}
                >
                  {restartingAgentId ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-1"
                        role="status"
                        aria-hidden="true"
                      ></span>
                      Reiniciando...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-arrow-repeat me-1"></i>
                      Sí, reiniciar
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal para crear un nuevo agente */}
      {showCreateModal && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          role="dialog"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.65)" }}
          onClick={() => !creatingAgent && setShowCreateModal(false)}
        >
          <div
            className="modal-dialog modal-dialog-centered modal-lg"
            role="document"
            onClick={(e) => e.stopPropagation()}
          >
            <form className="modal-content" onSubmit={handleCreateAgentSubmit}>
              <div className="modal-header">
                <div className="d-flex align-items-center gap-2">
                  <i className="bi bi-robot text-primary fs-5"></i>
                  <h5 className="modal-title fw-bold mb-0">Nuevo agente Hermes</h5>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Cerrar"
                  disabled={creatingAgent}
                  onClick={() => setShowCreateModal(false)}
                ></button>
              </div>

              <div className="modal-body d-flex flex-column gap-3">
                {creatingAgent && (
                  <div className="alert alert-info d-flex align-items-center gap-2 py-2 mb-0 small">
                    <span
                      className="spinner-border spinner-border-sm flex-shrink-0"
                      role="status"
                      aria-hidden="true"
                    ></span>
                    <span>
                      {createStatusText ||
                        "Creando perfil, iniciando servicio gateway y verificando arranque..."}
                    </span>
                  </div>
                )}
                {!creatingAgent && createdAgentInfo && (
                  <div className="alert alert-success d-flex align-items-start gap-2 py-2 mb-0 small">
                    <i className="bi bi-check-circle-fill fs-5 flex-shrink-0 mt-1"></i>
                    <div>
                      <div className="fw-semibold">
                        ¡Agente &ldquo;{createdAgentInfo.name}&rdquo; creado y listo!
                      </div>
                      <div>
                        ID: <code>{createdAgentInfo.id}</code>
                        {createdAgentInfo.port ? ` · Puerto ${createdAgentInfo.port}` : ""}
                        {" · "}
                        {createdAgentInfo.isActive
                          ? "Gateway en línea y actualizado en la lista."
                          : "Servicio iniciado y agregado a la lista."}
                      </div>
                    </div>
                  </div>
                )}
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label small fw-semibold">
                      Cliente asociado *
                    </label>
                    <select
                      className="form-select form-select-sm"
                      value={createForm.clientId}
                      onChange={(e) => handleCreateClientSelect(e.target.value)}
                      required
                      disabled={creatingAgent}
                    >
                      <option value="">Selecciona un cliente...</option>
                      {clients.map((c) => (
                        <option key={c.id_cliente} value={c.id_cliente}>
                          {getClientDisplayName(c)} (#{c.id_cliente})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="form-label small fw-semibold">
                      Nombre del agente *
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Ej. Agente Torre Brasil"
                      value={createForm.name}
                      onChange={(e) =>
                        setCreateForm((prev) => ({ ...prev, name: e.target.value }))
                      }
                      required
                      disabled={creatingAgent}
                    />
                  </div>
                </div>

                <div className="row g-3">
                  <div className="col-12 col-md-5">
                    <label className="form-label small fw-semibold">
                      Proveedor de IA
                    </label>
                    <select
                      className="form-select form-select-sm"
                      value={createForm.provider}
                      onChange={(e) =>
                        setCreateForm((prev) => ({
                          ...prev,
                          provider: e.target.value,
                        }))
                      }
                      disabled={creatingAgent}
                    >
                      <option value="gemini">Google Gemini (activo)</option>
                      <option value="anthropic" disabled>
                        Claude / Anthropic (próximamente)
                      </option>
                      <option value="deepseek" disabled>
                        DeepSeek (próximamente)
                      </option>
                    </select>
                  </div>

                  <div className="col-12 col-md-7">
                    <label className="form-label small fw-semibold">
                      Modelo inicial (recomendado económico)
                    </label>
                    <select
                      className="form-select form-select-sm"
                      value={createForm.model}
                      onChange={(e) =>
                        setCreateForm((prev) => ({ ...prev, model: e.target.value }))
                      }
                      disabled={creatingAgent}
                    >
                      {renderModelOptgroups(
                        Object.values(agentModelsMap)[0] || null,
                        createForm.model,
                        false
                      )}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="form-label small fw-semibold">
                    Giro / Contexto del negocio (opcional)
                  </label>
                  <textarea
                    className="form-control form-control-sm"
                    rows={3}
                    placeholder="Ej. Inmobiliaria en Mérida enfocada en departamentos; responde precios, ubicaciones y agenda citas."
                    value={createForm.businessContext}
                    onChange={(e) =>
                      setCreateForm((prev) => ({
                        ...prev,
                        businessContext: e.target.value,
                      }))
                    }
                    disabled={creatingAgent}
                  />
                  <div className="form-text small">
                    Se guarda en <code>SOUL.md</code> para que el agente conozca su rol desde el primer mensaje.
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none"
                    onClick={() => setShowCreateAdvanced((prev) => !prev)}
                  >
                    <i
                      className={`bi ${showCreateAdvanced ? "bi-chevron-up" : "bi-chevron-down"
                        } me-1`}
                    ></i>
                    Opciones avanzadas (API Key propia)
                  </button>

                  {showCreateAdvanced && (
                    <div className="mt-1 pt-2 border-top">
                      <label className="form-label small">
                        API Key de Gemini (opcional)
                      </label>
                      <input
                        type="password"
                        className="form-control form-control-sm"
                        placeholder="Si la dejas vacía hereda la del sistema"
                        value={createForm.geminiApiKey}
                        onChange={(e) =>
                          setCreateForm((prev) => ({
                            ...prev,
                            geminiApiKey: e.target.value,
                          }))
                        }
                        disabled={creatingAgent}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="modal-footer">
                {createdAgentInfo ? (
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    onClick={() => {
                      setCreatedAgentInfo(null);
                      setShowCreateModal(false);
                    }}
                  >
                    <i className="bi bi-check2 me-1"></i>
                    Listo, cerrar
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm"
                      disabled={creatingAgent}
                      onClick={() => setShowCreateModal(false)}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={
                        creatingAgent || !createForm.clientId || !createForm.name.trim()
                      }
                    >
                      {creatingAgent ? (
                        <>
                          <span
                            className="spinner-border spinner-border-sm me-1"
                            role="status"
                            aria-hidden="true"
                          ></span>
                          Creando y arrancando...
                        </>
                      ) : (
                        <>
                          <i className="bi bi-plus-circle me-1"></i>
                          Crear agente
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de confirmación estricta para eliminar agente */}
      {deleteTargetAgent && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          role="dialog"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.65)" }}
          onClick={() => !deletingAgentId && setDeleteTargetAgent(null)}
        >
          <div
            className="modal-dialog modal-dialog-centered"
            role="document"
            onClick={(e) => e.stopPropagation()}
          >
            <form className="modal-content" onSubmit={handleConfirmDeleteAgent}>
              <div className="modal-header">
                <div className="d-flex align-items-center gap-2">
                  <i className="bi bi-exclamation-triangle-fill text-danger fs-5"></i>
                  <h5 className="modal-title fw-bold mb-0">Eliminar agente</h5>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Cerrar"
                  disabled={Boolean(deletingAgentId)}
                  onClick={() => setDeleteTargetAgent(null)}
                ></button>
              </div>

              <div className="modal-body d-flex flex-column gap-3">
                <p className="mb-0">
                  ¿Estás seguro de eliminar a{" "}
                  <strong>{deleteTargetAgent.name}</strong>?
                </p>
                <div className="small text-secondary">
                  Esto detendrá su gateway y eliminará permanentemente su perfil,
                  configuración e historial en el servidor.
                </div>
                <div>
                  <label className="form-label small fw-semibold">
                    Escribe exactamente <code>{deleteTargetAgent.name}</code> para
                    confirmar:
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder={deleteTargetAgent.name}
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    disabled={Boolean(deletingAgentId)}
                    autoFocus
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  disabled={Boolean(deletingAgentId)}
                  onClick={() => setDeleteTargetAgent(null)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-danger btn-sm"
                  disabled={
                    Boolean(deletingAgentId) ||
                    deleteConfirmText !== deleteTargetAgent.name
                  }
                >
                  {deletingAgentId ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-1"
                        role="status"
                        aria-hidden="true"
                      ></span>
                      Eliminando...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-trash3 me-1"></i>
                      Sí, eliminar
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
