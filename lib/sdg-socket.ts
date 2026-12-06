import { io, type Socket } from "socket.io-client";

let socket: Socket | null = null;

function isLoopback(hostname: string) {
	return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
}

function getApiOrigin() {
	const configured = new URL(process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1");
	if (typeof window !== "undefined" && process.env.NODE_ENV === "development" && isLoopback(configured.hostname) && configured.hostname !== window.location.hostname) {
		configured.hostname = window.location.hostname;
	}
	return configured.origin;
}

export function getPublicSdgSocket() {
	if (typeof window === "undefined") return null;
	if (!socket) socket = io(`${getApiOrigin()}/public`, { withCredentials: true, transports: ["websocket", "polling"] });
	return socket;
}
