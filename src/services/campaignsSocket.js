// campaignsSocket.js - Servicio Socket.IO para Campañas (Meta, Instagram, WhatsApp, Web)
import { socket, connectSocket } from "./socket";

export const getCampaigns = () =>
  new Promise((resolve, reject) => {
    if (!socket.connected) {
      connectSocket();
      return reject(new Error("Socket desconectado"));
    }
    socket.emit("campaigns:getAll", {}, (response) => {
      if (!response || response.error) {
        return reject(new Error(response?.error || "Sin respuesta del servidor"));
      }
      resolve(response);
    });
  });

export const subscribeToCampaignUpdates = (callback) => {
  if (typeof callback !== "function") return () => {};
  socket.on("campaigns:updated", callback);
  return () => socket.off("campaigns:updated", callback);
};
