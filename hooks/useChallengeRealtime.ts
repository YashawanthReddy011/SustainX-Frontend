"use client";

import { useEffect, useRef } from "react";
import { getChatSocket } from "../lib/chat-socket";

type ChallengeEvent = { challengeId?: string; id?: string; [key: string]: unknown };

export function useChallengeRealtime(enabled: boolean, onUpdate: () => void, challengeId?: string) {
	const callbackRef = useRef(onUpdate);
	useEffect(() => { callbackRef.current = onUpdate; }, [onUpdate]);

	useEffect(() => {
		if (!enabled) return;
		const socket = getChatSocket();
		if (!socket) return;
		const events = ["challenge:submission-approved", "challenge:submission-changes-requested", "challenge:submission-rejected", "challenge:completed", "challenge:updated", "challenge:published", "challenge:paused", "challenge:closed"];
		const listeners = events.map((eventName) => {
			const listener = (payload: ChallengeEvent = {}) => {
				const eventChallengeId = payload.challengeId ?? payload.id;
				if (challengeId && eventChallengeId && eventChallengeId !== challengeId) return;
				callbackRef.current();
			};
			socket.on(eventName, listener);
			return [eventName, listener] as const;
		});
		const onConnect = () => callbackRef.current();
		socket.on("connect", onConnect);
		if (socket.connected) onConnect();
		return () => {
			for (const [eventName, listener] of listeners) socket.off(eventName, listener);
			socket.off("connect", onConnect);
		};
	}, [enabled, challengeId]);
}
