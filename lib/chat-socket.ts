import { io, type Socket } from "socket.io-client";

const configuredApiUrl = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");
const apiUrl = configuredApiUrl.endsWith("/api") ? `${configuredApiUrl}/v1` : configuredApiUrl;
const socketUrl = apiUrl.replace(/\/api(?:\/v1)?\/?$/, "");
let socket: Socket | null = null;

export function getChatSocket() {
	if (typeof window === "undefined") return null;
	if (!localStorage.getItem("sustainx_user")) return null;
	if (socket) return socket;
	socket = io(socketUrl, { withCredentials: true, transports: ["websocket", "polling"] });
	return socket;
}

export function disconnectChatSocket() {
	socket?.disconnect();
	socket = null;
}
