"use client";

import { FormEvent, KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, Ban, Bell, BellRing, Check, CheckCheck, FileImage, FileText, Flag, Leaf, MessageCircle, MoreVertical, Paperclip, Plus, Search, Send, Shield, Users, Volume2, VolumeX, X } from "lucide-react";
import type { ChatConversation, ChatMessage, ChatModerationReport, ChatUser } from "../../types";
import { useAuth } from "../../hooks/useAuth";
import { getChatSocket } from "../../lib/chat-socket";
import { createClientId } from "../../lib/client-id";
import { addChatGroupMembers, blockChatUser, getApiError, getBlockedChatUsers, getChatConversations, getChatMessages, getChatModerationReports, getChatUsers, markChatConversationRead, moderateChatReport, muteChatConversation, openChallengeChat, openCommunityChat, openProjectChat, openSdgChat, removeChatGroupMember, renameChatGroup, reportChatMessage, searchChatMessages, startDirectChat, startGroupChat, unblockChatUser, uploadChatAttachment } from "../../services/platform.service";

type BlockedUser = { id: string; name: string; email: string; blockedAt: string };

function ChatAvatar({ name, src, small = false }: { name: string; src?: string; small?: boolean }) {
	const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "SX";
	return src ? <img src={src} alt="" className={`${small ? "h-8 w-8" : "h-11 w-11"} shrink-0 rounded-2xl object-cover`} /> : <span aria-hidden="true" className={`${small ? "h-8 w-8 text-[10px]" : "h-11 w-11 text-sm"} grid shrink-0 place-items-center rounded-2xl bg-[#e7f3e9] font-extrabold text-[#0f5132]`}>{initials}</span>;
}

function mergeChatMessages(...groups: ChatMessage[][]) {
	const byId = new Map<string, ChatMessage>();
	for (const message of groups.flat()) byId.set(message.id, { ...byId.get(message.id), ...message });
	return [...byId.values()].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

function fileSize(size = 0) {
	return size < 1024 * 1024 ? `${Math.max(1, Math.round(size / 1024))} KB` : `${(size / 1024 / 1024).toFixed(1)} MB`;
}

export default function ChatWorkspace() {
	const { user, loading: authLoading, isAuthenticated } = useAuth();
	const [conversations, setConversations] = useState<ChatConversation[]>([]);
	const [activeId, setActiveId] = useState("");
	const [messages, setMessages] = useState<ChatMessage[]>([]);
	const [searchResults, setSearchResults] = useState<ChatMessage[] | null>(null);
	const [nextCursor, setNextCursor] = useState<string | null>(null);
	const [hasMore, setHasMore] = useState(false);
	const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
	const [typingUserId, setTypingUserId] = useState("");
	const [error, setError] = useState("");
	const [loadingList, setLoadingList] = useState(true);
	const [loadingMessages, setLoadingMessages] = useState(false);
	const [sending, setSending] = useState(false);
	const [draft, setDraft] = useState("");
	const [file, setFile] = useState<File | null>(null);
	const [messageQuery, setMessageQuery] = useState("");
	const [conversationQuery, setConversationQuery] = useState("");
	const [showNew, setShowNew] = useState(false);
	const [newMode, setNewMode] = useState<"DIRECT" | "GROUP">("DIRECT");
	const [userQuery, setUserQuery] = useState("");
	const [userResults, setUserResults] = useState<ChatUser[]>([]);
	const [groupTitle, setGroupTitle] = useState("");
	const [groupMembers, setGroupMembers] = useState<ChatUser[]>([]);
	const [showBlocked, setShowBlocked] = useState(false);
	const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
	const [showMembers, setShowMembers] = useState(false);
	const [mobileChatOpen, setMobileChatOpen] = useState(false);
	const [showOptions, setShowOptions] = useState(false);
	const [showGroupManager, setShowGroupManager] = useState(false);
	const [groupTitleDraft, setGroupTitleDraft] = useState("");
	const [groupMemberQuery, setGroupMemberQuery] = useState("");
	const [groupMemberResults, setGroupMemberResults] = useState<ChatUser[]>([]);
	const [groupMembersToAdd, setGroupMembersToAdd] = useState<ChatUser[]>([]);
	const [showAdminReports, setShowAdminReports] = useState(false);
	const [adminReports, setAdminReports] = useState<ChatModerationReport[]>([]);
	const [loadingAdminReports, setLoadingAdminReports] = useState(false);
	const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | "unsupported">("default");
	const tailRef = useRef<HTMLDivElement>(null);
	const fileRef = useRef<HTMLInputElement>(null);
	const lastLoadedMessageId = useRef<string | null>(null);
	const lastLoadedMessageAt = useRef(0);
	const pendingSend = useRef<{ conversationId: string; content: string; file: File | null; clientMessageId: string; attachmentId?: string } | null>(null);
	const joinedConversationId = useRef("");
	const typingTimer = useRef<number | null>(null);
	const typingStopTimer = useRef<number | null>(null);

	const reloadConversations = useCallback(async () => {
		const list = await getChatConversations();
		setConversations(list);
		return list;
	}, []);
	const active = conversations.find((item) => item.id === activeId) ?? null;
	const visibleMessages = searchResults ?? messages;
	const title = useCallback((conversation: ChatConversation) => conversation.title || conversation.members.find((item) => item.id !== user?.id)?.name || "Direct chat", [user?.id]);
	const otherUserId = active?.type === "DIRECT" ? active.otherUserId ?? active.members.find((item) => item.id !== user?.id)?.id : undefined;
	const canManageGroup = Boolean(active?.type === "GROUP" && (active.createdBy === user?.id || user?.role === "ADMIN"));
	const filteredConversations = useMemo(() => {
		const needle = conversationQuery.trim().toLowerCase();
		return conversations.filter((conversation) => !needle || title(conversation).toLowerCase().includes(needle) || (conversation.lastMessage?.content ?? "").toLowerCase().includes(needle));
	}, [conversationQuery, conversations, title]);

	useEffect(() => {
		if (typeof window !== "undefined") setNotificationPermission("Notification" in window ? Notification.permission : "unsupported");
	}, []);

	useEffect(() => {
		if (authLoading || !isAuthenticated) { setLoadingList(false); return; }
		let cancelled = false;
		(async () => {
			setLoadingList(true); setError("");
			try {
				const params = new URLSearchParams(window.location.search);
				let targetId = params.get("conversationId") || "";
				if (params.has("community")) targetId = (await openCommunityChat()).id;
				else if (params.get("sdgId")) targetId = (await openSdgChat(Number(params.get("sdgId")))).id;
				else if (params.get("projectId")) targetId = (await openProjectChat(params.get("projectId")!)).id;
				else if (params.get("challengeId")) targetId = (await openChallengeChat(params.get("challengeId")!)).id;
				const list = await reloadConversations();
				if (cancelled) return;
				setActiveId(targetId || list[0]?.id || "");
				setMobileChatOpen(Boolean(targetId));
			} catch (e) { if (!cancelled) setError(getApiError(e, "Unable to load conversations.")); }
			finally { if (!cancelled) setLoadingList(false); }
		})();
		return () => { cancelled = true; };
	}, [authLoading, isAuthenticated, reloadConversations]);

	useEffect(() => {
		if (!isAuthenticated) return;
		const socket = getChatSocket();
		if (!socket) return;
		const onPresenceList = (event: { userIds?: string[] }) => setOnlineUsers(new Set(event.userIds ?? []));
		const syncPresence = () => socket.emit("presence:sync");
		const onPresence = (event: { userId: string; online: boolean }) => setOnlineUsers((current) => {
			const next = new Set(current); if (event.online) next.add(event.userId); else next.delete(event.userId); return next;
		});
		const onVisibilityChange = () => {
			if (document.hidden || !activeId || !(mobileChatOpen || window.matchMedia("(min-width: 1024px)").matches)) return;
			const messageId = lastLoadedMessageId.current;
			if (!messageId) return;
			const socket = getChatSocket();
			if (socket?.connected && joinedConversationId.current === activeId) socket.emit("conversation:read", { conversationId: activeId, messageId });
			void markChatConversationRead(activeId, messageId).then(() => window.dispatchEvent(new Event("sustainx:chat-read"))).catch(() => undefined);
			setConversations((current) => current.map((item) => item.id === activeId ? { ...item, unreadCount: 0 } : item));
		};
		const onMessage = (message: ChatMessage) => {
			if (!message.conversationId) return;
			const activeIsVisible = activeId === message.conversationId && !document.hidden && (mobileChatOpen || window.matchMedia("(min-width: 1024px)").matches);
			setConversations((current) => current.map((item) => item.id === message.conversationId ? { ...item, lastMessage: message, lastActivityAt: message.createdAt, unreadCount: activeIsVisible ? 0 : item.unreadCount + (message.author.id === user?.id ? 0 : 1) } : item));
			if (message.conversationId === activeId) {
				setMessages((current) => mergeChatMessages(current, [message]));
				const messageAt = new Date(message.createdAt).getTime();
				if (messageAt >= lastLoadedMessageAt.current) { lastLoadedMessageAt.current = messageAt; lastLoadedMessageId.current = message.id; }
				if (activeIsVisible && message.author.id !== user?.id && socket.connected) {
					socket.emit("conversation:read", { conversationId: activeId, messageId: message.id });
					void markChatConversationRead(activeId, message.id).then(() => window.dispatchEvent(new Event("sustainx:chat-read"))).catch(() => undefined);
				}
			}
		};
		const onRead = (receipt: { conversationId: string; userId: string; readAt?: string }) => {
			if (receipt.conversationId !== activeId) return;
			const readAt = receipt.readAt ? new Date(receipt.readAt).getTime() : Date.now();
			setMessages((current) => current.map((item) => item.author.id !== receipt.userId && new Date(item.createdAt).getTime() <= readAt ? { ...item, readBy: [...new Set([...(item.readBy ?? []), receipt.userId])] } : item));
		};
		const onDelivery = (receipt: { conversationId: string; messageId: string; deliveredTo: string[] }) => setMessages((current) => current.map((item) => item.id === receipt.messageId && item.conversationId === receipt.conversationId ? { ...item, deliveredTo: [...new Set([...(item.deliveredTo ?? []), ...(receipt.deliveredTo ?? [])])] } : item));
		const onTyping = (event: { conversationId: string; userId: string; typing: boolean }) => {
			if (event.conversationId !== activeId || event.userId === user?.id) return;
			setTypingUserId(event.typing ? event.userId : "");
			if (typingTimer.current) window.clearTimeout(typingTimer.current);
			if (typingStopTimer.current) window.clearTimeout(typingStopTimer.current);
			if (event.typing) typingTimer.current = window.setTimeout(() => setTypingUserId(""), 2400);
		};
		const onConversationUpdated = async (event: { conversationId?: string }) => {
			const list = await reloadConversations().catch(() => null);
			if (list && event.conversationId === activeId && !list.some((item) => item.id === activeId)) { setActiveId(""); setMessages([]); setMobileChatOpen(false); }
		};
		const onMessageRemoved = (event: { conversationId: string; messageId: string }) => {
			setMessages((current) => current.filter((item) => item.id !== event.messageId));
			if (event.conversationId === activeId) setSearchResults((current) => current?.filter((item) => item.id !== event.messageId) ?? null);
			void reloadConversations();
		};
		const onNotification = (event: { title?: string; body?: string }) => {
			if (document.hidden && "Notification" in window && Notification.permission === "granted") new Notification(event.title || "New SustainX message", { body: event.body || "You have a new message." });
		};
		const onReportUpdated = () => {
			if (showAdminReports) void getChatModerationReports().then(setAdminReports).catch(() => setError("Unable to refresh moderation reports."));
		};
		socket.on("presence:list", onPresenceList);
		socket.on("presence:update", onPresence);
		document.addEventListener("visibilitychange", onVisibilityChange);
		socket.on("message:new", onMessage);
		socket.on("message:delivery", onDelivery);
		socket.on("conversation:read", onRead);
		socket.on("typing:update", onTyping);
		socket.on("conversation:updated", onConversationUpdated);
		socket.on("message:removed", onMessageRemoved);
		socket.on("notification:new", onNotification);
		socket.on("chat:report-updated", onReportUpdated);
		socket.on("chat:report-created", onReportUpdated);
		socket.on("connect", syncPresence);
		if (socket.connected) syncPresence();
		return () => {
			if (typingTimer.current) window.clearTimeout(typingTimer.current);
			document.removeEventListener("visibilitychange", onVisibilityChange);
			socket.off("presence:list", onPresenceList); socket.off("presence:update", onPresence); socket.off("message:new", onMessage);
			socket.off("message:delivery", onDelivery); socket.off("conversation:read", onRead); socket.off("typing:update", onTyping);
			socket.off("conversation:updated", onConversationUpdated); socket.off("message:removed", onMessageRemoved); socket.off("notification:new", onNotification); socket.off("chat:report-updated", onReportUpdated); socket.off("chat:report-created", onReportUpdated); socket.off("connect", syncPresence);
		};
	}, [activeId, isAuthenticated, mobileChatOpen, reloadConversations, showAdminReports, user?.id]);

	useEffect(() => {
		if (!activeId || !isAuthenticated) { setMessages([]); return; }
		if (window.innerWidth < 1024 && !mobileChatOpen) { setMessages([]); setLoadingMessages(false); return; }
		let cancelled = false;
		let joined = false;
		let joining = false;
		let loadingHistory = false;
		let reloadAfterCurrent = false;
		let fallbackTimer: number | null = null;
		setMessages([]); setSearchResults(null); setTypingUserId(""); setLoadingMessages(true); setError(""); lastLoadedMessageId.current = null; lastLoadedMessageAt.current = 0; joinedConversationId.current = "";
		const socket = getChatSocket();
		const loadMessages = async () => {
			if (loadingHistory) { reloadAfterCurrent = true; return; }
			loadingHistory = true;
			try {
				const page = await getChatMessages(activeId);
				if (cancelled) return;
				setMessages((current) => mergeChatMessages(page.messages, current)); setNextCursor(page.nextCursor); setHasMore(page.hasMore);
				const last = page.messages[page.messages.length - 1];
				if (last) {
					const messageAt = new Date(last.createdAt).getTime();
					if (messageAt >= lastLoadedMessageAt.current) { lastLoadedMessageAt.current = messageAt; lastLoadedMessageId.current = last.id; }
					const readMessageId = lastLoadedMessageId.current || last.id;
					await markChatConversationRead(activeId, readMessageId);
					window.dispatchEvent(new Event("sustainx:chat-read"));
					if (joined && socket?.connected) socket.emit("conversation:read", { conversationId: activeId, messageId: readMessageId });
				}
				setConversations((current) => current.map((item) => item.id === activeId ? { ...item, unreadCount: 0 } : item));
			} catch (e) { if (!cancelled) setError(getApiError(e, "Unable to load this conversation.")); }
			finally {
				loadingHistory = false;
				if (!cancelled && reloadAfterCurrent) { reloadAfterCurrent = false; void loadMessages(); }
				else if (!cancelled) setLoadingMessages(false);
			}
		};
		const joinAndLoad = () => {
			if (!socket?.connected || cancelled || joining) return;
			joining = true;
			socket.timeout(8000).emit("conversation:join", { conversationId: activeId }, (timeout: Error | null, result: { ok?: boolean; error?: string }) => {
				joining = false;
				if (cancelled) return;
				if (timeout || !result?.ok) { setError(result?.error || "Unable to join this conversation. Check your connection and try again."); setLoadingMessages(false); return; }
				joined = true;
				joinedConversationId.current = activeId;
				if (fallbackTimer) { window.clearTimeout(fallbackTimer); fallbackTimer = null; }
				void loadMessages();
			});
		};
		const onDisconnect = () => { joined = false; joining = false; if (joinedConversationId.current === activeId) joinedConversationId.current = ""; };
		if (!socket) void loadMessages();
		else {
			socket.on("connect", joinAndLoad);
			socket.on("disconnect", onDisconnect);
			if (socket.connected) joinAndLoad();
			else fallbackTimer = window.setTimeout(() => { if (!joined && !cancelled) void loadMessages(); }, 4000);
		}
		return () => { cancelled = true; if (fallbackTimer) window.clearTimeout(fallbackTimer); if (typingTimer.current) window.clearTimeout(typingTimer.current); if (typingStopTimer.current) window.clearTimeout(typingStopTimer.current); if (socket?.connected) socket.emit("typing:stop", { conversationId: activeId }); if (joinedConversationId.current === activeId) joinedConversationId.current = ""; socket?.off("connect", joinAndLoad); socket?.off("disconnect", onDisconnect); if (socket?.connected && joined) socket.emit("conversation:leave", { conversationId: activeId }); };
	}, [activeId, isAuthenticated, mobileChatOpen]);

	useEffect(() => { tailRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages.length]);

	useEffect(() => {
		if (!showNew || userQuery.trim().length < 2) { setUserResults([]); return; }
		let cancelled = false;
		const timer = window.setTimeout(() => getChatUsers(userQuery.trim()).then((rows) => { if (!cancelled) setUserResults(rows); }).catch(() => { if (!cancelled) setUserResults([]); }), 250);
		return () => { cancelled = true; window.clearTimeout(timer); };
	}, [showNew, userQuery]);

	useEffect(() => {
		if (!showGroupManager || groupMemberQuery.trim().length < 2) { setGroupMemberResults([]); return; }
		let cancelled = false;
		const timer = window.setTimeout(() => getChatUsers(groupMemberQuery.trim()).then((rows) => {
			if (!cancelled) setGroupMemberResults(rows.filter((person) => !active?.members.some((member) => member.id === person.id) && !groupMembersToAdd.some((member) => member.id === person.id)));
		}).catch(() => { if (!cancelled) setGroupMemberResults([]); }), 250);
		return () => { cancelled = true; window.clearTimeout(timer); };
	}, [active?.members, groupMemberQuery, groupMembersToAdd, showGroupManager]);


	async function loadOlder() {
		if (!activeId || !nextCursor || loadingMessages) return;
		setLoadingMessages(true);
		try {
			const page = await getChatMessages(activeId, nextCursor);
			setMessages((current) => [...page.messages, ...current]); setNextCursor(page.nextCursor); setHasMore(page.hasMore);
		} catch (e) { setError(getApiError(e, "Unable to load older messages.")); }
		finally { setLoadingMessages(false); }
	}

	function stopTyping(conversationId = activeId) {
			if (typingStopTimer.current) window.clearTimeout(typingStopTimer.current);
		getChatSocket()?.emit("typing:stop", { conversationId });
	}

	function onDraftChange(value: string) {
		setDraft(value);
		if (!activeId || !value.trim()) { stopTyping(); return; }
		getChatSocket()?.emit("typing:start", { conversationId: activeId });
		if (typingStopTimer.current) window.clearTimeout(typingStopTimer.current);
		typingStopTimer.current = window.setTimeout(() => stopTyping(), 900);
	}

	async function submitMessage(event?: FormEvent) {
		event?.preventDefault();
		const content = draft.trim();
		if ((!content && !file) || !activeId || sending) return;
		const socket = getChatSocket();
		if (!socket?.connected) { setError("Chat is disconnected. Wait for it to reconnect."); return; }
		setSending(true); setError(""); stopTyping();
		try {
			if (!pendingSend.current || pendingSend.current.conversationId !== activeId || pendingSend.current.content !== content || pendingSend.current.file !== file) {
				pendingSend.current = { conversationId: activeId, content, file, clientMessageId: createClientId() };
			}
			const pending = pendingSend.current!;
			const attachmentId = file ? pending.attachmentId ?? (await uploadChatAttachment(activeId, file)).id : undefined;
			if (attachmentId) pending.attachmentId = attachmentId;
			const clientMessageId = pending.clientMessageId;
			await new Promise<void>((resolve, reject) => {
				socket.timeout(12_000).emit("message:send", { conversationId: activeId, content, ...(attachmentId ? { attachmentId } : {}), clientMessageId }, (timeout: Error | null, result: { ok?: boolean; error?: string; message?: ChatMessage }) => {
					if (timeout) return reject(timeout);
					if (!result?.ok || !result.message) return reject(new Error(result?.error || "Unable to send this message."));
					pendingSend.current = null;
					setMessages((current) => mergeChatMessages(current, [result.message!]));
					setConversations((current) => current.map((item) => item.id === activeId ? { ...item, lastMessage: result.message!, lastActivityAt: result.message!.createdAt, unreadCount: 0 } : item));
					resolve();
				});
			});
			setDraft(""); setFile(null); if (fileRef.current) fileRef.current.value = "";
		} catch (e) { setError(getApiError(e, e instanceof Error ? e.message : "Unable to send this message.")); }
		finally { setSending(false); }
	}

	async function searchMessages(event: FormEvent) {
		event.preventDefault();
		if (!activeId || messageQuery.trim().length < 2) { setSearchResults(null); return; }
		try { setSearchResults(await searchChatMessages(activeId, messageQuery.trim())); }
		catch (e) { setError(getApiError(e, "Unable to search this conversation.")); }
	}

	async function openDirectChat(person: ChatUser) {
		try { const conversation = await startDirectChat(person.id); await reloadConversations(); setActiveId(conversation.id); setMobileChatOpen(true); setShowNew(false); setUserQuery(""); }
		catch (e) { setError(getApiError(e, "Unable to start a conversation.")); }
	}

	async function openCommunityRoom() {
		try {
			const conversation = await openCommunityChat();
			await reloadConversations();
			setActiveId(conversation.id);
			setMobileChatOpen(true);
		} catch (e) { setError(getApiError(e, "Unable to open the community conversation.")); }
	}

	async function createGroup(event?: FormEvent) {
		event?.preventDefault();
		try { const conversation = await startGroupChat(groupTitle, groupMembers.map((person) => person.id)); await reloadConversations(); setActiveId(conversation.id); setMobileChatOpen(true); setShowNew(false); setGroupTitle(""); setGroupMembers([]); setUserQuery(""); }
		catch (e) { setError(getApiError(e, "Unable to create this group.")); }
	}

	async function reportMessage(message: ChatMessage) {
		const reason = window.prompt("Why are you reporting this message? (at least 5 characters)")?.trim();
		if (!reason) return;
		const categoryChoices = ["HARASSMENT", "SPAM", "INAPPROPRIATE_CONTENT", "THREATS", "IMPERSONATION", "SUSPICIOUS_LINKS", "OTHER"] as const;
		const category = window.prompt(`Choose a report category:\n${categoryChoices.map((item, index) => `${index + 1}. ${item.replace(/_/g, " ")}`).join("\n")}`, "7");
		const categoryIndex = Number(category) - 1;
		if (category === null || !Number.isInteger(categoryIndex) || !categoryChoices[categoryIndex]) return;
		try { await reportChatMessage(message.id, reason, categoryChoices[categoryIndex]); setError("Message report sent to moderators."); }
		catch (e) { setError(getApiError(e, "Unable to report this message.")); }
	}

	async function blockOtherUser() {
		if (!otherUserId || !window.confirm("Block this person? Their messages will be hidden and direct messaging will stop.")) return;
		try { await blockChatUser(otherUserId); setActiveId(""); setMessages([]); setError("User blocked."); await reloadConversations(); }
		catch (e) { setError(getApiError(e, "Unable to block this user.")); }
	}

	async function toggleBlockedUsers() {
		if (!showBlocked) {
			try { setBlockedUsers(await getBlockedChatUsers()); }
			catch (e) { setError(getApiError(e, "Unable to load blocked users.")); }
		}
		setShowBlocked((value) => !value);
	}

	async function unblock(personId: string) {
		try { await unblockChatUser(personId); setBlockedUsers((current) => current.filter((item) => item.id !== personId)); await reloadConversations(); }
		catch (e) { setError(getApiError(e, "Unable to unblock this user.")); }
	}

	async function toggleMute() {
		if (!active) return;
		try {
			const muted = !active.muted;
			await muteChatConversation(active.id, muted);
			setConversations((current) => current.map((item) => item.id === active.id ? { ...item, muted } : item));
		} catch (e) { setError(getApiError(e, "Unable to update notifications for this conversation.")); }
	}

	function toggleGroupMember(person: ChatUser) {
		setGroupMembers((current) => current.some((item) => item.id === person.id) ? current.filter((item) => item.id !== person.id) : [...current, person]);
	}

	function openGroupManager() {
		if (!active) return;
		setGroupTitleDraft(active.title);
		setGroupMembersToAdd([]);
		setGroupMemberQuery("");
		setShowGroupManager(true);
	}

	async function saveGroupTitle(event: FormEvent) {
		event.preventDefault();
		if (!active) return;
		try { await renameChatGroup(active.id, groupTitleDraft); await reloadConversations(); }
		catch (e) { setError(getApiError(e, "Unable to rename this group.")); }
	}

	async function addGroupMembers(event: FormEvent) {
		event.preventDefault();
		if (!active || !groupMembersToAdd.length) return;
		try { await addChatGroupMembers(active.id, groupMembersToAdd.map((person) => person.id)); await reloadConversations(); setGroupMembersToAdd([]); setGroupMemberQuery(""); }
		catch (e) { setError(getApiError(e, "Unable to add these members.")); }
	}

	async function removeGroupMember(person: ChatConversation["members"][number]) {
		if (!active || !window.confirm(`Remove ${person.name} from this group?`)) return;
		try { await removeChatGroupMember(active.id, person.id); await reloadConversations(); }
		catch (e) { setError(getApiError(e, "Unable to remove this member.")); }
	}

	async function toggleAdminReports() {
		if (showAdminReports) { setShowAdminReports(false); return; }
		setShowAdminReports(true);
		setLoadingAdminReports(true);
		try { setAdminReports(await getChatModerationReports()); }
		catch (e) { setError(getApiError(e, "Unable to load moderation reports.")); }
		finally { setLoadingAdminReports(false); }
	}

	async function actOnReport(reportId: string, action: "DISMISS" | "REMOVE_MESSAGE") {
		const note = window.prompt("Enter the moderation reason (at least 5 characters).")?.trim();
		if (!note || note.length < 5) return;
		try { await moderateChatReport(reportId, action, note); setAdminReports((current) => current.filter((report) => report.id !== reportId)); }
		catch (e) { setError(getApiError(e, "Unable to update this report.")); }
	}

	async function enableNotifications() {
		if (!("Notification" in window)) { setNotificationPermission("unsupported"); return; }
		setNotificationPermission(await Notification.requestPermission());
	}

	function onComposerKey(event: KeyboardEvent<HTMLTextAreaElement>) {
		if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void submitMessage(); }
	}

	if (authLoading) return <section className="section bg-[#f7faf7]"><div className="page-container text-sm text-[#68776f]">Checking your account…</div></section>;
	if (!isAuthenticated) return <section className="section bg-[#f7faf7]"><div className="page-container"><div className="sustain-card mx-auto max-w-xl p-8 text-center"><MessageCircle size={34} className="mx-auto text-[#0f5132]" /><h1 className="mt-4 text-2xl font-black text-[#173526]">CivicConnect Chat</h1><p className="mt-3 text-sm text-[#68776f]">Student login is required to message SustainX members and join project discussions.</p><Link href={`/login?portal=STUDENT&next=${encodeURIComponent("/chat")}`} className="btn-primary mt-5">Student Login</Link></div></div></section>;

	return <section className="min-h-[calc(100vh-72px)] bg-[#f5f8f6] py-5 sm:py-7">
		<div className="page-container max-w-[1440px]">
			<header className="mb-5 flex flex-wrap items-end justify-between gap-4">
				<div><span className="section-label"><Leaf size={14} />CIVICCONNECT · COMMUNITY CHAT</span><h1 className="mt-3 text-3xl font-black tracking-tight text-[#173526] sm:text-4xl">Community Chat</h1><p className="mt-1 text-sm text-[#728078]">One-to-one messages, group chats and project collaboration.</p></div>
				<div className="flex flex-wrap items-center gap-2">
					{notificationPermission === "granted" ? <span className="flex h-10 items-center gap-2 rounded-xl border border-[#dce7df] bg-white px-3 text-xs font-bold text-[#0f5132]"><BellRing size={15} />Notifications on</span> : <button type="button" onClick={() => void enableNotifications()} disabled={notificationPermission === "unsupported" || notificationPermission === "denied"} className="btn-secondary h-10 px-3 text-xs disabled:opacity-50" title={notificationPermission === "denied" ? "Notifications are blocked in browser settings" : "Enable desktop message notifications"}><Bell size={15} />{notificationPermission === "denied" ? "Notifications blocked" : notificationPermission === "unsupported" ? "No desktop notifications" : "Enable notifications"}</button>}
					{user?.role === "ADMIN" && <button type="button" onClick={() => void toggleAdminReports()} className="btn-secondary h-10 px-3 text-xs"><Shield size={15} />Moderation</button>}
					<button type="button" onClick={() => void toggleBlockedUsers()} className="btn-secondary h-10 px-3 text-xs"><Ban size={15} />Blocked users</button>
				</div>
			</header>
			{error && <p role="status" className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-[#f2d5d8] bg-[#fff5f5] p-3 text-sm text-[#a52b36]"><span>{error}</span><button type="button" onClick={() => setError("")} className="shrink-0 font-bold underline">Dismiss</button></p>}
			{showAdminReports && <section className="mb-5 rounded-2xl border border-[#dce7df] bg-white p-4 shadow-sm sm:p-5" aria-label="Chat moderation reports"><div className="mb-4 flex items-center justify-between"><div><h2 className="font-extrabold text-[#173526]">Reported messages</h2><p className="mt-1 text-xs text-[#7c8a81]">Review reports and take moderation action.</p></div><button type="button" onClick={() => setShowAdminReports(false)} aria-label="Close reports"><X size={18} /></button></div>{loadingAdminReports ? <p className="py-6 text-center text-sm text-[#87938c]">Loading reports…</p> : adminReports.length ? <div className="grid gap-3 md:grid-cols-2">{adminReports.map((report) => <article key={report.id} className="rounded-xl border border-[#e4ece6] bg-[#fbfdfb] p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold text-[#0f5132]">{report.conversation}</p><p className="mt-1 text-sm font-extrabold text-[#30483b]">{report.author.name}</p></div><time className="text-[10px] text-[#87938c]">{new Date(report.createdAt).toLocaleDateString()}</time></div><p className="mt-3 rounded-lg bg-white p-3 text-sm leading-6 text-[#506357]">{report.content || "[attachment]"}</p><p className="mt-2 text-xs text-[#68776f]">Reported by {report.reporter.name}: {report.reason}</p><div className="mt-3 flex gap-2"><button type="button" onClick={() => void actOnReport(report.id, "DISMISS")} className="btn-secondary h-9 px-3 text-xs">Dismiss</button><button type="button" onClick={() => void actOnReport(report.id, "REMOVE_MESSAGE")} className="h-9 rounded-xl bg-[#a52b36] px-3 text-xs font-bold text-white">Remove message</button></div></article>)}</div> : <p className="py-5 text-center text-sm text-[#87938c]">There are no open reports.</p>}</section>}
			{showBlocked && <div className="mb-5 rounded-2xl border border-[#dce7df] bg-white p-4 shadow-sm"><div className="mb-3 flex items-center justify-between"><h2 className="font-bold text-[#173526]">Blocked users</h2><button type="button" onClick={() => setShowBlocked(false)} aria-label="Close blocked users"><X size={18} /></button></div>{blockedUsers.length ? <div className="grid gap-2 sm:grid-cols-2">{blockedUsers.map((person) => <div key={person.id} className="flex items-center justify-between gap-3 rounded-xl bg-[#f6f9f6] p-3"><div><p className="text-sm font-bold text-[#405349]">{person.name}</p><p className="text-xs text-[#87938c]">{person.email}</p></div><button type="button" onClick={() => void unblock(person.id)} className="text-xs font-bold text-[#0f5132]">Unblock</button></div>)}</div> : <p className="text-sm text-[#87938c]">You have not blocked anyone.</p>}</div>}
			<div className="grid min-h-[72vh] overflow-hidden rounded-[22px] border border-[#dce7df] bg-white shadow-[0_14px_40px_rgba(15,81,50,0.08)] lg:grid-cols-[330px_minmax(0,1fr)]">
				<aside className={(mobileChatOpen ? "hidden " : "flex ") + "min-h-[72vh] flex-col border-r border-[#e4ece6] lg:flex"}>
					<div className="border-b border-[#e4ece6] bg-[#fbfdfb] p-4 sm:p-5"><div className="mb-4 flex items-center justify-between"><div><h2 className="font-extrabold text-[#173526]">Conversations</h2><p className="mt-1 text-xs text-[#849087]">{conversations.length} chats</p></div><button type="button" onClick={() => { setNewMode("DIRECT"); setShowNew(true); }} className="grid h-10 w-10 place-items-center rounded-xl bg-[#0f5132] text-white shadow-sm" aria-label="New conversation"><Plus size={19} /></button></div><label className="relative block"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#849087]" /><input type="search" value={conversationQuery} onChange={(event) => setConversationQuery(event.target.value)} placeholder="Search conversations" aria-label="Search conversations" className="h-11 w-full rounded-xl border border-[#dce7df] bg-white pl-9 pr-3 text-sm outline-none focus:border-[#78a982]" /></label></div>
					<div className="flex-1 overflow-y-auto p-2">{loadingList ? <p className="p-4 text-sm text-[#87938c]">Loading conversations…</p> : filteredConversations.length ? filteredConversations.map((conversation) => { const person = conversation.members.find((member) => member.id !== user?.id); const name = title(conversation); return <button type="button" key={conversation.id} onClick={() => { setActiveId(conversation.id); setMobileChatOpen(true); setShowOptions(false); }} className={"mb-1 flex w-full items-center gap-3 rounded-2xl p-3 text-left transition " + (activeId === conversation.id ? "bg-[#eaf5ed]" : "hover:bg-[#f6faf7]")}><div className="relative"><ChatAvatar name={name} src={conversation.type === "DIRECT" ? person?.avatarUrl : undefined} /><span className={"absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white " + (conversation.type === "DIRECT" && person && onlineUsers.has(person.id) ? "bg-[#4caa5a]" : "bg-[#c5cec8]")} /></div><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><span className="truncate text-sm font-extrabold text-[#30483b]">{name}</span>{conversation.unreadCount > 0 && <span className="min-w-5 rounded-full bg-[#0f5132] px-1.5 py-0.5 text-center text-[10px] font-bold text-white">{conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}</span>}</div><p className="mt-1 truncate text-xs text-[#829087]">{conversation.lastMessage?.content || (conversation.lastMessage?.attachmentType ? "Shared a file" : conversation.type.toLowerCase())}</p><div className="mt-1 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-[#9aa69f]"><span>{conversation.type}</span>{conversation.muted && <VolumeX size={11} />}</div></div></button>; }) : <div className="px-5 py-10 text-center"><MessageCircle size={27} className="mx-auto text-[#9bb2a1]" /><p className="mt-3 text-sm font-bold text-[#405349]">No conversations found</p><p className="mt-1 text-xs leading-5 text-[#87938c]">Start a direct message or create a group chat.</p></div>}</div>
					<div className="border-t border-[#e4ece6] bg-[#fbfdfb] p-3"><button type="button" onClick={() => void openCommunityRoom()} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-[#0f5132] hover:bg-[#eaf5ed]"><Users size={17} />Open community room</button></div>
				</aside>
				<main className={(mobileChatOpen ? "flex " : "hidden ") + "relative min-h-[72vh] min-w-0 flex-col lg:flex"}>
					{active ? <><header className="flex min-h-[78px] items-center gap-3 border-b border-[#e4ece6] bg-white px-3 py-3 sm:px-5"><button type="button" onClick={() => setMobileChatOpen(false)} aria-label="Back to conversations" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[#0f5132] hover:bg-[#edf7f0] lg:hidden"><ArrowLeft size={19} /></button><ChatAvatar name={title(active)} src={active.type === "DIRECT" ? active.members.find((member) => member.id !== user?.id)?.avatarUrl : undefined} /><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h2 className="truncate font-extrabold text-[#173526]">{title(active)}</h2>{otherUserId && <span className={"h-2.5 w-2.5 rounded-full " + (onlineUsers.has(otherUserId) ? "bg-[#4caa5a]" : "bg-[#c2cbc5]")} />}</div><p className="mt-1 truncate text-xs text-[#849087]">{otherUserId ? onlineUsers.has(otherUserId) ? "Online now" : "Offline" : active.members.length + " members · " + active.type.toLowerCase()}</p></div><div className="flex items-center gap-1 sm:gap-2"><form onSubmit={searchMessages} className="hidden items-center gap-1 sm:flex"><input value={messageQuery} onChange={(event) => setMessageQuery(event.target.value)} placeholder="Search messages" aria-label="Search messages" className="h-9 w-32 rounded-lg border border-[#d9e5dc] px-2 text-xs md:w-44" /><button type="submit" className="rounded-lg bg-[#eef7f0] p-2 text-[#0f5132]" aria-label="Search"><Search size={15} /></button></form><button type="button" onClick={() => setShowMembers((value) => !value)} className="grid h-9 w-9 place-items-center rounded-lg border border-[#e1ebe4] text-[#53655a]" title="Member profiles" aria-label="Member profiles"><Users size={16} /></button><div className="relative"><button type="button" onClick={() => setShowOptions((value) => !value)} className="grid h-9 w-9 place-items-center rounded-lg border border-[#e1ebe4] text-[#53655a]" aria-label="Conversation options"><MoreVertical size={17} /></button>{showOptions && <div className="absolute right-0 top-11 z-20 w-52 rounded-xl border border-[#dce7df] bg-white p-1.5 shadow-xl"><button type="button" onClick={() => void toggleMute()} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-[#405349] hover:bg-[#f4f8f5]">{active.muted ? <Volume2 size={15} /> : <VolumeX size={15} />}{active.muted ? "Unmute conversation" : "Mute conversation"}</button>{otherUserId && <button type="button" onClick={() => void blockOtherUser()} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-[#a52b36] hover:bg-[#fff5f5]"><Ban size={15} />Block member</button>}{canManageGroup && <button type="button" onClick={openGroupManager} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-[#405349] hover:bg-[#f4f8f5]"><Users size={15} />Manage group</button>}</div>}</div></div></header>
						<form onSubmit={searchMessages} className="flex items-center gap-2 border-b border-[#e4ece6] bg-[#fbfdfb] px-3 py-2 sm:hidden"><Search size={15} className="text-[#849087]" /><input value={messageQuery} onChange={(event) => setMessageQuery(event.target.value)} placeholder="Search messages" className="h-8 min-w-0 flex-1 bg-transparent text-xs outline-none" /><button type="submit" className="text-xs font-bold text-[#0f5132]">Search</button></form>
						{searchResults && <div className="flex items-center justify-between border-b border-[#e4ece6] bg-[#f7faf7] px-4 py-2 text-xs"><span>{searchResults.length} matching messages</span><button type="button" onClick={() => { setSearchResults(null); setMessageQuery(""); }} className="font-bold text-[#0f5132]">Clear search</button></div>}
						<div className="flex min-h-0 flex-1 overflow-hidden"><div className="flex min-w-0 flex-1 flex-col"><div className="flex-1 space-y-4 overflow-y-auto bg-[#f8fbf8] px-3 py-4 sm:px-6 sm:py-6">
							{hasMore && !searchResults && <button type="button" onClick={() => void loadOlder()} disabled={loadingMessages} className="mx-auto flex items-center gap-1 rounded-lg border border-[#dce7df] bg-white px-3 py-2 text-xs font-bold text-[#506357] disabled:opacity-50"><ArrowDown size={13} />Load older messages</button>}
							{loadingMessages && messages.length === 0 ? <p className="py-8 text-center text-sm text-[#87938c]">Loading messages…</p> : visibleMessages.length ? visibleMessages.map((message) => { const own = message.author.id === user?.id; const readBy = (message.readBy ?? []).filter((id) => id !== message.author.id); const deliveredTo = (message.deliveredTo ?? []).filter((id) => id !== message.author.id); return <article key={message.id} className={"group flex items-end gap-2 " + (own ? "justify-end" : "justify-start")}>{!own && <ChatAvatar name={message.author.name} src={message.author.avatarUrl} small />}<div className={"max-w-[88%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[76%] " + (own ? "rounded-br-md bg-[#0f5132] text-white" : "rounded-bl-md border border-[#dce7df] bg-white text-[#173526]")}><div className="flex items-center gap-2"><p className={"text-[11px] font-bold " + (own ? "text-[#c4ddcb]" : "text-[#4f8060]")}>{message.author.name}</p>{!own && <button type="button" onClick={() => void reportMessage(message)} title="Report message" aria-label="Report message" className="rounded p-1 opacity-0 hover:bg-[#fff2f2] hover:text-[#a52b36] group-hover:opacity-100 focus:opacity-100"><Flag size={13} /></button>}</div>{message.content && <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">{message.content}</p>}{message.attachmentUrl && (message.attachmentType === "IMAGE" ? <a href={message.attachmentUrl} target="_blank" rel="noreferrer"><img src={message.attachmentUrl} alt={message.attachmentName || "Shared image"} className="mt-2 max-h-72 rounded-xl object-contain" /></a> : <a href={message.attachmentUrl} target="_blank" rel="noreferrer" download={message.attachmentName} className={"mt-2 flex items-center gap-3 rounded-xl p-3 " + (own ? "bg-white/10 text-white" : "bg-[#f2f8f3] text-[#173526]")}><FileText size={20} className="shrink-0" /><span className="min-w-0"><span className="block truncate text-xs font-bold">{message.attachmentName || "Download attachment"}</span><span className={"mt-0.5 block text-[10px] " + (own ? "text-[#c4ddcb]" : "text-[#829087]")}>{fileSize(message.attachmentSize)}{message.attachmentMimeType ? " · " + message.attachmentMimeType : ""}</span></span></a>)}<div className={"mt-2 flex items-center justify-end gap-1.5 text-[10px] " + (own ? "text-[#c4ddcb]" : "text-[#929e96]")}><time>{new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>{own && <><span>·</span><span>{readBy.length ? active.members.length > 2 ? "Read by " + readBy.length : "Read" : deliveredTo.length ? "Delivered" : "Sent"}</span>{readBy.length || deliveredTo.length ? <CheckCheck size={13} /> : <Check size={12} />}</>}</div></div></article>; }) : <div className="py-14 text-center"><MessageCircle size={30} className="mx-auto text-[#9bb2a1]" /><p className="mt-3 text-sm text-[#87938c]">{searchResults ? "No messages match your search." : "No messages yet. Start the conversation."}</p></div>}
							{typingUserId && <p className="px-1 text-xs italic text-[#718278]">{active.members.find((member) => member.id === typingUserId)?.name || "A member"} is typing…</p>}<div ref={tailRef} />
						</div>
						<form onSubmit={submitMessage} className="border-t border-[#e4ece6] bg-white p-3 sm:p-4"><div className="flex items-end gap-2"><button type="button" onClick={() => fileRef.current?.click()} disabled={sending} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[#dce7df] text-[#52655a] hover:bg-[#f4f8f5] disabled:opacity-50" title="Attach image or document" aria-label="Attach image or document"><Paperclip size={18} /></button><input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" className="hidden" disabled={sending} onChange={(event) => setFile(event.target.files?.[0] ?? null)} /><textarea disabled={sending} value={draft} onChange={(event) => onDraftChange(event.target.value)} onKeyDown={onComposerKey} maxLength={4000} rows={1} placeholder="Write a message…" aria-label="Write a message" className="max-h-32 min-h-11 min-w-0 flex-1 resize-y rounded-xl border border-[#d8e4dc] px-3 py-3 text-sm outline-none focus:border-[#74a980]" /><button disabled={sending || (!draft.trim() && !file)} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#0f5132] text-white disabled:opacity-50" aria-label="Send message">{sending ? <span className="animate-pulse">…</span> : <Send size={17} />}</button></div>{file && <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-[#f1f8f3] px-3 py-2 text-xs text-[#52655a]"><span className="flex min-w-0 items-center gap-2"><FileImage size={14} className="shrink-0" /><span className="truncate">{file.name} · {fileSize(file.size)}</span></span><button type="button" onClick={() => { setFile(null); if (fileRef.current) fileRef.current.value = ""; }} aria-label="Remove attachment"><X size={15} /></button></div>}<div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-[#9aa69f]"><span>Enter to send · Shift+Enter for a new line · Images and documents up to 10 MB</span><span>{draft.length}/4000</span></div></form></div>
						{showMembers && <aside className="absolute inset-y-0 right-0 z-10 w-64 border-l border-[#e4ece6] bg-white p-4 shadow-xl lg:static lg:shrink-0 lg:shadow-none"><div className="mb-4 flex items-center justify-between"><div><h3 className="text-sm font-extrabold text-[#30483b]">Member profiles</h3><p className="mt-1 text-[10px] text-[#87938c]">Names and availability</p></div><button type="button" onClick={() => setShowMembers(false)} aria-label="Close member list"><X size={16} /></button></div><div className="space-y-3">{active.members.map((member) => <div key={member.id} className="flex items-center gap-2.5"><div className="relative"><ChatAvatar name={member.name} src={member.avatarUrl} small /><span className={"absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white " + (onlineUsers.has(member.id) ? "bg-[#4caa5a]" : "bg-[#bdc6c0]")} /></div><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-[#405349]">{member.name}{member.id === user?.id ? " (you)" : ""}</p><p className="text-[10px] text-[#87938c]">{member.id === user?.id ? "Your profile" : onlineUsers.has(member.id) ? "Online" : "Offline"} · {member.role.toLowerCase()}</p></div>{canManageGroup && member.id !== user?.id && member.id !== active.createdBy && <button type="button" onClick={() => void removeGroupMember(member)} className="rounded p-1 text-[#a52b36] hover:bg-[#fff2f2]" aria-label={"Remove " + member.name}><X size={14} /></button>}</div>)}</div>{canManageGroup && <button type="button" onClick={openGroupManager} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[#dce7df] px-3 py-2 text-xs font-bold text-[#0f5132] hover:bg-[#f2f8f3]"><Plus size={14} />Manage group</button>}</aside>}
					</div></> : <div className="flex flex-1 flex-col items-center justify-center p-8 text-center"><div className="grid h-16 w-16 place-items-center rounded-2xl bg-[#eaf5ed] text-[#0f5132]"><MessageCircle size={30} /></div><h2 className="mt-4 text-xl font-black text-[#173526]">Your community, in conversation</h2><p className="mt-2 max-w-sm text-sm leading-6 text-[#87938c]">Select a conversation or start a direct message or group chat.</p><button type="button" onClick={() => { setNewMode("DIRECT"); setShowNew(true); }} className="btn-primary mt-5"><Plus size={16} />New conversation</button></div>}
				</main>
			</div>
			{showNew && <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#082f1e]/55 p-3 sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowNew(false); }}><section role="dialog" aria-modal="true" aria-labelledby="new-chat-title" className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7"><div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-black uppercase tracking-[.2em] text-[#4f8060]">CIVICCONNECT</p><h2 id="new-chat-title" className="mt-1 text-xl font-black text-[#173526]">Start a conversation</h2></div><button type="button" onClick={() => setShowNew(false)} aria-label="Close"><X size={19} /></button></div><div className="mt-5 grid grid-cols-2 gap-2"><button type="button" onClick={() => setNewMode("DIRECT")} className={"flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold " + (newMode === "DIRECT" ? "bg-[#0f5132] text-white" : "bg-[#eef4ef] text-[#53635a]")}><MessageCircle size={17} />Direct message</button><button type="button" onClick={() => setNewMode("GROUP")} className={"flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold " + (newMode === "GROUP" ? "bg-[#0f5132] text-white" : "bg-[#eef4ef] text-[#53635a]")}><Users size={17} />Group chat</button></div>{newMode === "GROUP" && <label className="mt-4 block text-xs font-bold text-[#66746c]">Group name<input required minLength={2} maxLength={100} value={groupTitle} onChange={(event) => setGroupTitle(event.target.value)} placeholder="Example: SDG 15 campus team" className="mt-2 h-11 w-full rounded-xl border border-[#d9e5dc] px-3 text-sm" /></label>}<label className="mt-4 block text-xs font-bold text-[#66746c]">Find SustainX members<input value={userQuery} onChange={(event) => setUserQuery(event.target.value)} placeholder="Search by name or email" className="mt-2 h-11 w-full rounded-xl border border-[#d9e5dc] px-3 text-sm" /></label>{newMode === "GROUP" && groupMembers.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{groupMembers.map((person) => <button key={person.id} type="button" onClick={() => toggleGroupMember(person)} className="flex items-center gap-1.5 rounded-full bg-[#eaf5ed] px-3 py-1.5 text-xs font-bold text-[#0f5132]">{person.name}<X size={12} /></button>)}</div>}<div className="mt-3 max-h-64 space-y-1 overflow-y-auto">{userResults.map((person) => <button key={person.id} type="button" onClick={() => newMode === "DIRECT" ? void openDirectChat(person) : toggleGroupMember(person)} className={"flex w-full items-center gap-3 rounded-xl p-3 text-left hover:bg-[#f2f8f4] " + (groupMembers.some((item) => item.id === person.id) ? "bg-[#edf7f0]" : "")}><ChatAvatar name={person.name} src={person.avatarUrl} small /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-[#405349]">{person.name}</span><span className="block truncate text-xs text-[#87938c]">{person.email}</span></span><span className="text-[10px] font-bold uppercase text-[#718078]">{person.role}</span></button>)}{userQuery.length < 2 && <p className="p-3 text-xs leading-5 text-[#87938c]">Enter at least two characters to find members.</p>}{userQuery.length >= 2 && userResults.length === 0 && <p className="p-3 text-sm text-[#87938c]">No available members found.</p>}</div>{newMode === "GROUP" && <button type="button" onClick={() => void createGroup()} disabled={groupTitle.trim().length < 2 || groupMembers.length === 0 || groupMembers.length > 49} className="btn-primary mt-4 w-full justify-center disabled:opacity-50"><Users size={16} />Create group ({groupMembers.length} selected)</button>}</section></div>}
			{showGroupManager && active && <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#082f1e]/55 p-3 sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowGroupManager(false); }}><section role="dialog" aria-modal="true" aria-labelledby="manage-group-title" className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7"><div className="flex items-center justify-between"><div><p className="text-[10px] font-black uppercase tracking-[.2em] text-[#4f8060]">GROUP SETTINGS</p><h2 id="manage-group-title" className="mt-1 text-xl font-black text-[#173526]">Manage {active.title}</h2></div><button type="button" onClick={() => setShowGroupManager(false)} aria-label="Close group settings"><X size={19} /></button></div><form onSubmit={saveGroupTitle} className="mt-5 flex items-end gap-2"><label className="min-w-0 flex-1 text-xs font-bold text-[#66746c]">Group name<input required minLength={2} maxLength={100} value={groupTitleDraft} onChange={(event) => setGroupTitleDraft(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-[#d9e5dc] px-3 text-sm" /></label><button className="btn-secondary h-11 px-4 text-xs">Save</button></form><div className="mt-6 border-t border-[#e8eee9] pt-5"><h3 className="text-sm font-extrabold text-[#30483b]">Current members ({active.members.length})</h3><div className="mt-3 space-y-2">{active.members.map((member) => <div key={member.id} className="flex items-center gap-3 rounded-xl bg-[#f7faf7] p-2.5"><ChatAvatar name={member.name} src={member.avatarUrl} small /><span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#405349]">{member.name}{member.id === user?.id ? " (you)" : ""}</span><span className="text-[10px] uppercase text-[#87938c]">{member.role.toLowerCase()}</span>{member.id !== user?.id && member.id !== active.createdBy && <button type="button" onClick={() => void removeGroupMember(member)} className="rounded-lg p-1.5 text-[#a52b36] hover:bg-[#fff0f1]" aria-label={"Remove " + member.name}><X size={15} /></button>}</div>)}</div></div><form onSubmit={addGroupMembers} className="mt-6 border-t border-[#e8eee9] pt-5"><h3 className="text-sm font-extrabold text-[#30483b]">Add members</h3><input value={groupMemberQuery} onChange={(event) => setGroupMemberQuery(event.target.value)} placeholder="Search by name or email" className="mt-3 h-11 w-full rounded-xl border border-[#d9e5dc] px-3 text-sm" /><div className="mt-2 max-h-40 space-y-1 overflow-y-auto">{groupMemberResults.map((person) => <button key={person.id} type="button" onClick={() => setGroupMembersToAdd((current) => [...current, person])} className="flex w-full items-center gap-2 rounded-lg p-2 text-left hover:bg-[#f2f8f4]"><ChatAvatar name={person.name} src={person.avatarUrl} small /><span className="flex-1 text-sm font-semibold text-[#405349]">{person.name}</span><Plus size={15} className="text-[#0f5132]" /></button>)}</div>{groupMembersToAdd.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{groupMembersToAdd.map((person) => <button key={person.id} type="button" onClick={() => setGroupMembersToAdd((current) => current.filter((item) => item.id !== person.id))} className="rounded-full bg-[#eaf5ed] px-2.5 py-1 text-[11px] font-bold text-[#0f5132]">{person.name} ×</button>)}</div>}<button disabled={!groupMembersToAdd.length || active.members.length + groupMembersToAdd.length > 50} className="btn-primary mt-3 w-full justify-center disabled:opacity-50"><Plus size={15} />Add selected members</button></form></section></div>}
		</div>
	</section>;
}
