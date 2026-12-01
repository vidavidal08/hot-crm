// leadsSocket.js - Servicio Socket.IO para gestión en tiempo real de Leads / Clientes
import { socket, connectSocket } from "./socket";
import toast from "react-hot-toast";

let socketConnectionPromise = null;
const pendingLeadsRequests = new Map();

const waitForSocketConnection = () => {
  if (socket.connected) return Promise.resolve();
  if (socketConnectionPromise) return socketConnectionPromise;

  socketConnectionPromise = new Promise((resolve, reject) => {
    const cleanup = () => {
      socket.off("connect", handleConnect);
      socket.off("connect_error", handleConnectError);
    };
    const handleConnect = () => {
      cleanup();
      socketConnectionPromise = null;
      resolve();
    };
    const handleConnectError = (error) => {
      cleanup();
      socketConnectionPromise = null;
      reject(error);
    };

    socket.once("connect", handleConnect);
    socket.once("connect_error", handleConnectError);
    connectSocket();
  });

  return socketConnectionPromise;
};

const emitWithDeduplication = (event, payload = {}, { t, silent = false } = {}) => {
  const requestKey = `${event}:${JSON.stringify(payload)}`;
  if (pendingLeadsRequests.has(requestKey)) {
    return pendingLeadsRequests.get(requestKey);
  }

  const requestPromise = (async () => {
    if (!socket.connected) {
      await waitForSocketConnection();
    }

    return new Promise((resolve, reject) => {
      socket.emit(event, payload, (response) => {
        if (!response) {
          if (!silent) {
            toast.error(t?.noResponseFromServer || "No se recibió respuesta del servidor.");
          }
          reject(new Error("No se recibió respuesta del servidor."));
          return;
        }
        if (response.error) {
          if (!silent) toast.error(response.error);
          reject(new Error(response.error));
          return;
        }
        resolve(response);
      });
    });
  })().finally(() => {
    pendingLeadsRequests.delete(requestKey);
  });

  pendingLeadsRequests.set(requestKey, requestPromise);
  return requestPromise;
};

export const getLeads = (opts) => emitWithDeduplication("leads:getAll", {}, opts);
export const createLead = (leadData, opts) => emitWithDeduplication("leads:create", leadData, opts);
export const updateLeadStage = (leadId, stage, opts) =>
  emitWithDeduplication("leads:updateStage", { id: leadId, stage }, opts);

export const subscribeToLeadsUpdates = (callback) => {
  if (typeof callback !== "function") return () => {};
  socket.on("leads:updated", callback);
  return () => socket.off("leads:updated", callback);
};
