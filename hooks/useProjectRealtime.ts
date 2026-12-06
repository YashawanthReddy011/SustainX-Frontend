"use client";

import { useEffect, useRef } from "react";
import { getChatSocket } from "../lib/chat-socket";

type ProjectEventPayload = { projectId?: string; [key: string]: unknown };
type ProjectEventHandler = (eventName: string, payload: ProjectEventPayload) => void;

const projectEvents = [
	"project:proposal-approved",
	"project:proposal-changes-requested",
	"project:proposal-rejected",
	"project:membership-requested",
	"project:membership-approved",
	"project:membership-rejected",
	"project:membership-removed",
	"project:evidence-reviewed",
] as const;

export function useProjectRealtime(enabled: boolean, onUpdate: ProjectEventHandler, projectId?: string) {
	const handlerRef = useRef(onUpdate);

	useEffect(() => { handlerRef.current = onUpdate; }, [onUpdate]);

	useEffect(() => {
		if (!enabled) return;
		const socket = getChatSocket();
		if (!socket) return;
		const refreshOnProjectEvent = (eventName: string) => (payload: ProjectEventPayload = {}) => {
			if (projectId && payload.projectId && payload.projectId !== projectId) return;
			handlerRef.current(eventName, payload);
		};
		const listeners = projectEvents.map((eventName) => {
			const listener = refreshOnProjectEvent(eventName);
			socket.on(eventName, listener);
			return [eventName, listener] as const;
		});
		const onConnect = () => handlerRef.current("connect", { ...(projectId ? { projectId } : {}) });
		socket.on("connect", onConnect);
		if (socket.connected) onConnect();

		return () => {
			for (const [eventName, listener] of listeners) socket.off(eventName, listener);
			socket.off("connect", onConnect);
		};
	}, [enabled, projectId]);
}
