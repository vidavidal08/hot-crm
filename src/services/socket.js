// socket.js - Hot CRM (Hot Marketing Digital)
import { io } from "socket.io-client";
import API_SOCKET_URL from "../config/api";

const SOCKET_URL = API_SOCKET_URL;

const socket = io(SOCKET_URL, {
  transports: ["websocket"],
  autoConnect: false,
  auth: (cb) => {
    const token = localStorage.getItem("hot_crm_token");
    cb({ token });
  },
});

const getStoredUser = () => {
  try {
    const raw = localStorage.getItem("hot_crm_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const identifySocket = (customUser = null) => {
  const user = customUser || getStoredUser();
  if (socket.connected) {
    socket.emit("identify", {
      app: "hot_crm",
      user: user
        ? {
            email: user.email,
            name: user.name,
            role: user.role,
          }
        : null,
    });
  }
};

socket.on("connect", () => {
  identifySocket();
});

const connectSocket = () => {
  if (socket.connected || !SOCKET_URL) return;
  socket.connect();
};

const disconnectSocket = () => {
  if (!socket.connected) return;
  socket.disconnect();
};

const getSocketStatus = () => ({
  connected: socket.connected,
  id: socket.id || null,
});

const isSocketConnected = () => socket.connected;

const onSocketConnect = (cb) => typeof cb === "function" && socket.on("connect", cb);
const offSocketConnect = (cb) => typeof cb === "function" && socket.off("connect", cb);
const onSocketDisconnect = (cb) => typeof cb === "function" && socket.on("disconnect", cb);
const offSocketDisconnect = (cb) => typeof cb === "function" && socket.off("disconnect", cb);
const onSocketConnectError = (cb) => typeof cb === "function" && socket.on("connect_error", cb);
const offSocketConnectError = (cb) => typeof cb === "function" && socket.off("connect_error", cb);

export {
  socket,
  connectSocket,
  disconnectSocket,
  identifySocket,
  getSocketStatus,
  isSocketConnected,
  onSocketConnect,
  offSocketConnect,
  onSocketDisconnect,
  offSocketDisconnect,
  onSocketConnectError,
  offSocketConnectError,
};
