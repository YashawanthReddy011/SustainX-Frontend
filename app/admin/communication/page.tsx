"use client";

import DemoDataBadge from "../../../components/navigation/DemoDataBadge";
import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import {
	addAdminOfficialGroupMembers,
	adminError,
	createAdminChatRestriction,
	createAdminOfficialGroup,
	getAdminChatConversation,
	getAdminChatConversations,
	getAdminChatHistory,
	getAdminChatRestrictions,
	getAdminChatSettings,
	getAdminCommunicationOverview,
	getAdminOfficialGroups,
	getAdminReportedChatFiles,
	getAdminChatReports,
	moderateAdminChatReport,
	removeAdminOfficialGroupMember,
	reviewAdminChatRestriction,
	removeAdminChatConversationMember,
	saveAdminChatSettings,
	updateAdminChatConversation,
	updateAdminOfficialGroup,
	type AdminChatAuditEntry,
	type AdminChatConversation,
	type AdminChatConversationDetail,
	type AdminChatReport,
	type AdminChatRestriction,
	type AdminChatRestrictionType,
	type AdminChatSettings,
	type AdminCommunicationOverview,
	type AdminOfficialGroup,
	type AdminReportedChatFile,
} from "../../../lib/admin/admin.service";

const attachmentTypes = [
	["image/jpeg", "JPEG"], ["image/png", "PNG"], ["image/webp", "WebP"], ["image/gif", "GIF"],
	["application/pdf", "PDF"], ["text/plain", "TXT"],
	["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "DOCX"],
];
const restrictionTypes: AdminChatRestrictionType[] = ["WARNING", "TEMPORARY_MESSAGING_RESTRICTION", "GROUP_RESTRICTION", "COMMUNICATION_SUSPENSION", "PERMANENT_COMMUNICATION_BAN"];
const sections = ["overview", "conversations", "groups", "reports", "restrictions", "files", "history", "settings"] as const;
type Section = typeof sections[number];

const sectionTitles: Record<Section, string> = {
	overview: "Communication Overview",
	conversations: "All Conversations",
	groups: "Group Management",
	reports: "Message Reports",
	restrictions: "User Restrictions",
	files: "File and Media Review",
	history: "Moderation History",
	settings: "Chat Settings",
};

const cardClass = "rounded-2xl border border-[#dfe8e2] bg-white p-5 shadow-sm";
const inputClass = "w-full rounded-xl border border-[#dfe8e2] bg-white px-3 py-2.5 text-sm text-[#263b30]";
const buttonClass = "rounded-xl bg-[#14532d] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50";

export default function CommunicationAdminPage() {
	const searchParams = useSearchParams();
	const requestedSection = searchParams.get("section") as Section | null;
	const section = sections.includes(requestedSection as Section) ? requestedSection as Section : "overview";
	const [overview, setOverview] = useState<AdminCommunicationOverview | null>(null);
	const [conversations, setConversations] = useState<AdminChatConversation[]>([]);
	const [selectedConversation, setSelectedConversation] = useState<AdminChatConversationDetail | null>(null);
	const [groups, setGroups] = useState<AdminOfficialGroup[]>([]);
	const [reports, setReports] = useState<AdminChatReport[]>([]);
	const [restrictions, setRestrictions] = useState<AdminChatRestriction[]>([]);
	const [files, setFiles] = useState<AdminReportedChatFile[]>([]);
	const [history, setHistory] = useState<AdminChatAuditEntry[]>([]);
	const [settings, setSettings] = useState<AdminChatSettings | null>(null);
	const [loading, setLoading] = useState(true);
	const [working, setWorking] = useState(false);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");

	const refresh = useCallback(async () => {
		setLoading(true);
		setError("");
		try {
			if (section === "overview") setOverview(await getAdminCommunicationOverview());
			if (section === "conversations") setConversations(await getAdminChatConversations());
			if (section === "groups") setGroups(await getAdminOfficialGroups());
			if (section === "reports") setReports(await getAdminChatReports());
			if (section === "restrictions") setRestrictions(await getAdminChatRestrictions());
			if (section === "files") setFiles(await getAdminReportedChatFiles());
			if (section === "history") setHistory(await getAdminChatHistory());
			if (section === "settings") setSettings(await getAdminChatSettings());
		} catch (cause) {
			setError(adminError(cause, "Unable to load communication administration data."));
		} finally {
			setLoading(false);
		}
	}, [section]);

	useEffect(() => { void refresh(); }, [refresh]);

	async function perform(action: () => Promise<unknown>, success: string) {
		setWorking(true);
		setError("");
		setNotice("");
		try {
			await action();
			setNotice(success);
			await refresh();
		} catch (cause) {
			setError(adminError(cause, "Unable to complete this communication action."));
		} finally {
			setWorking(false);
		}
	}

	async function loadConversation(id: string) {
		setError("");
		try { setSelectedConversation(await getAdminChatConversation(id)); }
		catch (cause) { setError(adminError(cause, "Unable to load conversation metadata.")); }
	}

	async function submitGroup(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const formElement = event.currentTarget;
		const form = new FormData(formElement);
		const title = String(form.get("title") ?? "").trim();
		const description = String(form.get("description") ?? "").trim();
		const category = String(form.get("category") ?? "").trim();
		const memberIds = String(form.get("memberIds") ?? "").split(/[\s,]+/).filter(Boolean);
		await perform(() => createAdminOfficialGroup({
			title, description, category, memberIds,
			imageUrl: String(form.get("imageUrl") ?? "").trim(),
			visibility: String(form.get("visibility") ?? "PUBLIC") as "PUBLIC" | "PRIVATE",
			joinPermission: String(form.get("joinPermission") ?? "OPEN") as "OPEN" | "INVITE_ONLY" | "REQUEST",
			messagePermission: String(form.get("messagePermission") ?? "ALL_MEMBERS") as "ALL_MEMBERS" | "ADMINS_ONLY",
		}), "Official group created.");
		formElement.reset();
	}

	async function submitRestriction(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const formElement = event.currentTarget;
		const form = new FormData(formElement);
		const type = String(form.get("type")) as AdminChatRestrictionType;
		const hours = Number(form.get("hours"));
		const startsAt = new Date().toISOString();
		const permanent = type === "COMMUNICATION_SUSPENSION" || type === "PERMANENT_COMMUNICATION_BAN" || type === "WARNING";
		await perform(() => createAdminChatRestriction({
			userId: String(form.get("userId")).trim(), type, reason: String(form.get("reason")).trim(),
			startsAt, ...(!permanent && hours > 0 ? { expiresAt: new Date(Date.now() + hours * 3600000).toISOString() } : {}),
			...(type === "GROUP_RESTRICTION" ? { conversationId: String(form.get("conversationId")).trim() } : {}),
		}), "Restriction recorded.");
		formElement.reset();
	}

	async function submitSettings(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!settings) return;
		await perform(() => saveAdminChatSettings(settings), "Chat settings saved.");
	}

	return <section className="admin-content">
		<div className="mb-7 flex flex-wrap items-end justify-between gap-4">
			<div><p className="mb-2 text-xs font-black uppercase tracking-wider text-[#668171]">Platform communication and safety</p><h1 className="text-3xl font-black text-[#183529]">{sectionTitles[section]}</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-[#738178]">Manage platform policies and reported content. Private conversation messages are only exposed through an authorized report review and all such access is logged.</p></div>
			<button className={buttonClass} onClick={() => void refresh()} disabled={loading}>Refresh data</button>
		</div>
		{error && <p role="alert" className="mb-5 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}
		{notice && <p role="status" className="mb-5 rounded-xl bg-[#eaf7ed] p-3 text-sm text-[#22623a]">{notice}</p>}
		{loading && <p className="mb-4 text-sm text-[#738178]">Loading communication records...</p>}

		{section === "overview" && overview && <div className="space-y-5">
			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
				{[
					["Total Conversations", overview.stats.totalConversations],
					["Active Groups", overview.stats.activeGroups],
					["Messages Today", overview.stats.messagesToday],
					["Pending Reports", overview.stats.pendingReports],
				].map(([label, count]) => <article className={cardClass} key={label}><p className="text-sm font-bold text-[#738178]">{label}</p><p className="mt-2 text-3xl font-black text-[#183529]">{count}</p><p className="mt-1 text-xs text-[#87938c]">Counted from stored platform records</p></article>)}
			</div>
			<div className="grid gap-4 lg:grid-cols-2">
				<MetricList title="Messages per day" rows={overview.messagesPerDay.map((row) => [row.date, row.count])} />
				<MetricList title="Conversations by type" rows={overview.conversationsByType.map((row) => [row.type, row.count])} />
				<MetricList title="Reported messages by category" rows={overview.reportsByCategory.map((row) => [row.category, row.count])} />
				<MetricList title="Group participation trends" rows={overview.groupParticipationByDay.map((row) => [row.date, row.count])} />
				<MetricList title="File uploads by type" rows={overview.fileUploadsByType.map((row) => [row.type, row.count])} />
				<div className={cardClass}><h2 className="font-black text-[#183529]">Privacy-minimized activity</h2><p className="mt-3 text-sm text-[#56685d]">Active users (30 days): <strong>{overview.stats.activeUsersLast30Days}</strong></p><p className="mt-2 text-sm text-[#56685d]">Average moderation response: <strong>{overview.stats.averageModerationResponseMinutes.toFixed(1)} minutes</strong></p><p className="mt-3 text-xs leading-5 text-[#87938c]">Analytics report aggregate counts only; message content and conversation text are not included.</p></div>
			</div>
		</div>}

		{section === "conversations" && <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
			<div className={`${cardClass} overflow-x-auto`}><h2 className="mb-4 font-black text-[#183529]">Conversation metadata</h2><table className="w-full min-w-[700px] text-left text-sm"><thead className="text-xs uppercase text-[#738178]"><tr><th className="p-2">Name / ID</th><th className="p-2">Type</th><th className="p-2">Members</th><th className="p-2">Created by</th><th className="p-2">Status</th><th className="p-2">View</th></tr></thead><tbody>{conversations.map((conversation) => <tr key={conversation.id} className="border-t border-[#edf1ee]"><td className="p-2"><strong>{conversation.name}</strong>{conversation.isDemo && <DemoDataBadge className="ml-2" /> }<span className="block max-w-[190px] truncate text-xs text-[#87938c]">{conversation.id}</span></td><td className="p-2">{conversation.type}</td><td className="p-2">{conversation.members}</td><td className="p-2">{conversation.createdBy}</td><td className="p-2">{conversation.status}</td><td className="p-2"><button className="font-bold text-[#14532d]" onClick={() => void loadConversation(conversation.id)}>View details</button></td></tr>)}</tbody></table></div>
			<div className={cardClass}><h2 className="mb-4 font-black text-[#183529]">Authorized metadata review</h2>{selectedConversation ? <><p className="font-bold">{selectedConversation.conversation.name}</p><p className="mt-1 text-xs text-[#87938c]">{selectedConversation.conversation.id} · {selectedConversation.conversation.type} · {selectedConversation.conversation.status}</p><p className="mt-4 text-sm text-[#56685d]">{selectedConversation.conversation.description || "No description"}</p><h3 className="mt-5 font-bold text-[#183529]">Members ({selectedConversation.members.length})</h3><ul className="mt-2 max-h-52 space-y-2 overflow-auto text-sm">{selectedConversation.members.map((member) => <li key={member.id} className="flex flex-wrap items-center justify-between gap-2"><span>{member.name} <small className="text-[#87938c]">{member.role}</small><small className="ml-2 text-[#87938c]">{member.id}</small></span>{selectedConversation.conversation.type === "GROUP" && <button className="text-xs font-bold text-[#a52b36]" onClick={() => { const reason = window.prompt("Reason for removing this member:"); if (reason && reason.trim().length >= 5) void perform(() => removeAdminChatConversationMember(selectedConversation.conversation.id, member.id, reason.trim()), "Group member removed."); }}>Remove member</button>}</li>)}</ul><div className="mt-5 flex flex-wrap gap-2">{(["RESTRICTED", "ARCHIVED", "ACTIVE"] as const).map((status) => <button key={status} className="rounded-lg border border-[#dfe8e2] px-3 py-2 text-xs font-bold" onClick={() => { const reason = window.prompt(`Reason for setting conversation ${status.toLowerCase()}:`); if (reason && reason.trim().length >= 5) void perform(() => updateAdminChatConversation(selectedConversation.conversation.id, status, reason.trim()), `Conversation ${status.toLowerCase()}.`); }} disabled={working}>{status}</button>)}</div></> : <p className="text-sm text-[#738178]">Select a conversation to view its metadata and member list. Message contents are not available here.</p>}</div>
		</div>}

		{section === "groups" && <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
			<form className={`${cardClass} space-y-3`} onSubmit={(event) => void submitGroup(event)}><h2 className="font-black text-[#183529]">Create official group</h2><input name="title" className={inputClass} placeholder="Group name" required minLength={2} maxLength={100} /><textarea name="description" className={inputClass} placeholder="Description" maxLength={1000} /><input name="category" className={inputClass} placeholder="Category (e.g. announcements)" required minLength={2} /><input name="imageUrl" type="url" className={inputClass} placeholder="Group image URL (optional)" /><textarea name="memberIds" className={inputClass} placeholder="Member user IDs, separated by commas or spaces" /><div className="grid grid-cols-1 gap-3 sm:grid-cols-3"><select name="visibility" className={inputClass}><option>PUBLIC</option><option>PRIVATE</option></select><select name="joinPermission" className={inputClass}><option>OPEN</option><option>REQUEST</option><option>INVITE_ONLY</option></select><select name="messagePermission" className={inputClass}><option>ALL_MEMBERS</option><option>ADMINS_ONLY</option></select></div><button className={buttonClass} disabled={working}>Create group</button></form>
			<div className={`${cardClass} overflow-x-auto`}><h2 className="mb-4 font-black text-[#183529]">Official SustainX groups</h2><table className="w-full min-w-[700px] text-left text-sm"><thead className="text-xs uppercase text-[#738178]"><tr><th className="p-2">Name</th><th className="p-2">Category</th><th className="p-2">Members</th><th className="p-2">Visibility / join</th><th className="p-2">Status</th><th className="p-2">Manage</th></tr></thead><tbody>{groups.map((group) => <tr key={group.id} className="border-t border-[#edf1ee]"><td className="p-2"><strong>{group.title}</strong>{group.isDemo && <DemoDataBadge className="ml-2" /> }<p className="text-xs text-[#87938c]">{group.description}</p></td><td className="p-2">{group.category}</td><td className="p-2">{group.memberCount}</td><td className="p-2">{group.visibility} / {group.joinPermission}</td><td className="p-2">{group.status}</td><td className="p-2"><button className="font-bold text-[#14532d]" onClick={() => void loadConversation(group.id)}>Members / settings</button></td></tr>)}</tbody></table>
				{selectedConversation && groups.some((group) => group.id === selectedConversation.conversation.id) && <div className="mt-5 border-t border-[#edf1ee] pt-4"><h3 className="font-black text-[#183529]">{selectedConversation.conversation.name} members and admins</h3><div className="mt-3 space-y-2">{selectedConversation.members.map((member) => {
					const isGroupAdmin = selectedConversation.conversation.groupAdminIds?.includes(member.id) ?? false;
					return <div key={member.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#f7faf7] px-3 py-2 text-sm"><span>{member.name} {isGroupAdmin && <small className="font-bold text-[#14532d]">Group admin</small>}<small className="ml-2 text-[#87938c]">{member.id}</small></span><div className="flex gap-3"><button className="text-xs font-bold text-[#14532d]" onClick={() => { const reason = window.prompt(`Reason for ${isGroupAdmin ? "removing" : "making"} this group admin:`); if (reason && reason.trim().length >= 5) { const admins = new Set(selectedConversation.conversation.groupAdminIds ?? []); if (isGroupAdmin) admins.delete(member.id); else admins.add(member.id); void perform(() => updateAdminOfficialGroup(selectedConversation.conversation.id, { groupAdminIds: [...admins], reason: reason.trim() }), `Group admin ${isGroupAdmin ? "removed" : "added"}.`); } }}>{isGroupAdmin ? "Remove admin" : "Make admin"}</button><button className="text-xs font-bold text-[#a52b36]" onClick={() => { const reason = window.prompt("Reason for removing this member:"); if (reason && reason.trim().length >= 5) void perform(() => removeAdminOfficialGroupMember(selectedConversation.conversation.id, member.id, reason.trim()), "Group member removed."); }}>Remove member</button></div></div>;
				})}</div><div className="mt-4 flex flex-wrap gap-2"><button className="rounded-lg border border-[#dfe8e2] px-3 py-2 text-xs font-bold" onClick={() => { const memberIds = window.prompt("Enter active user IDs to add, separated by commas:"); const reason = memberIds ? window.prompt("Reason for adding these members:") : null; if (memberIds && reason && reason.trim().length >= 5) void perform(() => addAdminOfficialGroupMembers(selectedConversation.conversation.id, memberIds.split(/[\s,]+/).filter(Boolean), reason.trim()), "Group members added."); }}>Add members</button><button className="rounded-lg border border-[#dfe8e2] px-3 py-2 text-xs font-bold" onClick={() => { const title = window.prompt("Updated group name:", selectedConversation.conversation.name); const reason = title ? window.prompt("Reason for updating this group:") : null; if (title && reason && reason.trim().length >= 5) void perform(() => updateAdminOfficialGroup(selectedConversation.conversation.id, { title, reason: reason.trim() }), "Group settings updated."); }}>Rename group</button></div></div>}
				<p className="mt-4 text-xs leading-5 text-[#87938c]">Member IDs are validated against active, verified accounts. Changes are audit-logged; creator accounts cannot be removed.</p></div>
		</div>}

		{section === "reports" && <div className="space-y-4">{reports.length === 0 ? <div className={cardClass}>No open message reports.</div> : reports.map((report) => <ReportCard key={report.id} report={report} working={working} onAction={(action, note, hours) => void perform(() => moderateAdminChatReport(report.id, action, note, hours), `Report ${action.toLowerCase().replace(/_/g, " ")} action recorded.`)} />)}</div>}

		{section === "restrictions" && <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
			<form className={`${cardClass} space-y-3`} onSubmit={(event) => void submitRestriction(event)}><h2 className="font-black text-[#183529]">Apply chat-only restriction</h2><input name="userId" className={inputClass} placeholder="User ID" required /><select name="type" className={inputClass}>{restrictionTypes.map((type) => <option key={type} value={type}>{type.replace(/_/g, " ")}</option>)}</select><input name="conversationId" className={inputClass} placeholder="Conversation ID (required for group restriction)" /><input name="hours" type="number" min="1" max="720" defaultValue="24" className={inputClass} aria-label="Restriction duration in hours" /><textarea name="reason" className={inputClass} placeholder="Reason (at least 5 characters)" required minLength={5} maxLength={1000} /><p className="text-xs text-[#87938c]">Restrictions affect communication only; account status and other permissions are unchanged. Suspension/ban types are permanent until reviewed or revoked.</p><button className={buttonClass} disabled={working}>Apply restriction</button></form>
			<div className={`${cardClass} overflow-x-auto`}><h2 className="mb-4 font-black text-[#183529]">Restriction records and appeals</h2><table className="w-full min-w-[700px] text-left text-sm"><thead className="text-xs uppercase text-[#738178]"><tr><th className="p-2">User / type</th><th className="p-2">Reason</th><th className="p-2">Status / expiry</th><th className="p-2">Appeal</th><th className="p-2">Review</th></tr></thead><tbody>{restrictions.map((item) => <tr key={item.id} className="border-t border-[#edf1ee]"><td className="p-2"><strong>{item.userName}</strong><span className="block text-xs text-[#87938c]">{item.type.replace(/_/g, " ")}</span></td><td className="max-w-[240px] whitespace-pre-wrap p-2">{item.reason}</td><td className="p-2">{item.status}<span className="block text-xs text-[#87938c]">{item.expiresAt ? new Date(item.expiresAt).toLocaleString() : "No expiry"}</span></td><td className="p-2">{item.appealStatus}</td><td className="p-2"><div className="flex flex-wrap gap-1"><button className="rounded border px-2 py-1 text-xs" onClick={() => { const reason = window.prompt("Review reason:"); if (reason && reason.trim().length >= 5) void perform(() => reviewAdminChatRestriction(item.id, { appealStatus: "PENDING", reason: reason.trim() }), "Appeal marked pending."); }}>Appeal</button>{item.status === "ACTIVE" && <button className="rounded border px-2 py-1 text-xs" onClick={() => { const reason = window.prompt("Reason for revoking restriction:"); if (reason && reason.trim().length >= 5) void perform(() => reviewAdminChatRestriction(item.id, { status: "REVOKED", reason: reason.trim() }), "Restriction revoked."); }}>Revoke</button>}</div></td></tr>)}</tbody></table></div>
		</div>}

		{section === "files" && <div className={`${cardClass} overflow-x-auto`}><h2 className="mb-2 font-black text-[#183529]">Reported attachment metadata</h2><p className="mb-4 text-xs text-[#87938c]">Only files attached to open reports are listed. Access to this metadata is recorded in moderation history.</p><table className="w-full min-w-[700px] text-left text-sm"><thead className="text-xs uppercase text-[#738178]"><tr><th className="p-2">File</th><th className="p-2">Type / size</th><th className="p-2">Uploaded</th><th className="p-2">Report reason</th><th className="p-2">Review</th></tr></thead><tbody>{files.map((file) => <tr key={file.messageId} className="border-t border-[#edf1ee]"><td className="p-2">{file.fileName}<span className="block text-xs text-[#87938c]">Conversation {file.conversationId}</span></td><td className="p-2">{file.mimeType} · {(file.size / (1024 * 1024)).toFixed(2)} MB</td><td className="p-2">{new Date(file.uploadedAt).toLocaleString()}</td><td className="p-2">{file.reportReason}</td><td className="p-2">{file.attachmentUrl ? <a href={file.attachmentUrl} target="_blank" rel="noreferrer" className="font-bold text-[#14532d]">Open file</a> : "Unavailable"}</td></tr>)}</tbody></table>{files.length === 0 && <p className="py-5 text-sm text-[#738178]">No reported attachments need review.</p>}</div>}

		{section === "history" && <div className={`${cardClass} overflow-x-auto`}><h2 className="mb-4 font-black text-[#183529]">Access and moderation audit log</h2><table className="w-full min-w-[700px] text-left text-sm"><thead className="text-xs uppercase text-[#738178]"><tr><th className="p-2">When</th><th className="p-2">Administrator</th><th className="p-2">Action</th><th className="p-2">Target</th><th className="p-2">Reason</th></tr></thead><tbody>{history.map((entry) => <tr key={entry.id} className="border-t border-[#edf1ee]"><td className="p-2">{new Date(entry.createdAt).toLocaleString()}</td><td className="p-2">{entry.actor}</td><td className="p-2">{entry.action}</td><td className="p-2">{entry.targetType} · {entry.targetId}</td><td className="max-w-[280px] whitespace-pre-wrap p-2">{entry.reason || "—"}</td></tr>)}</tbody></table></div>}

		{section === "settings" && settings && <form className={`${cardClass} max-w-3xl space-y-5`} onSubmit={(event) => void submitSettings(event)}><div><h2 className="font-black text-[#183529]">Platform chat policies</h2><p className="mt-1 text-sm text-[#738178]">Settings are applied to new messages and file uploads, and changes are written to the moderation log.</p></div><div className="grid gap-4 sm:grid-cols-3"><label className="text-sm font-bold">Maximum message length<input className={`${inputClass} mt-2`} type="number" min="100" max="4000" value={settings.maxMessageLength} onChange={(event) => setSettings({ ...settings, maxMessageLength: Number(event.target.value) })} /></label><label className="text-sm font-bold">Messages per minute<input className={`${inputClass} mt-2`} type="number" min="1" max="300" value={settings.messagesPerMinute} onChange={(event) => setSettings({ ...settings, messagesPerMinute: Number(event.target.value) })} /></label><label className="text-sm font-bold">Maximum attachment size (MB)<input className={`${inputClass} mt-2`} type="number" min="1" max="10" value={settings.maxAttachmentSizeMb} onChange={(event) => setSettings({ ...settings, maxAttachmentSizeMb: Number(event.target.value) })} /></label></div><div className="grid gap-3 sm:grid-cols-2"><Toggle label="Allow direct messages" checked={settings.allowDirectMessages} onChange={(checked) => setSettings({ ...settings, allowDirectMessages: checked })} /><Toggle label="Allow group creation" checked={settings.allowGroupCreation} onChange={(checked) => setSettings({ ...settings, allowGroupCreation: checked })} /></div><div><h3 className="mb-2 text-sm font-black text-[#183529]">Allowed attachment types</h3><div className="grid gap-2 sm:grid-cols-3">{attachmentTypes.map(([mime, label]) => <Toggle key={mime} label={label} checked={settings.allowedAttachmentTypes.includes(mime)} onChange={(checked) => setSettings({ ...settings, allowedAttachmentTypes: checked ? [...settings.allowedAttachmentTypes, mime] : settings.allowedAttachmentTypes.filter((type) => type !== mime) })} />)}</div></div><p className="text-xs text-[#87938c]">Conversation retention and message edit/deletion policy controls are not yet represented by the chat data model.</p><button className={buttonClass} disabled={working}>Save settings</button></form>}
	</section>;
}

function MetricList({ title, rows }: { title: string; rows: Array<[string, number]> }) {
	return <article className={cardClass}><h2 className="mb-3 font-black text-[#183529]">{title}</h2>{rows.length ? <ul className="space-y-2">{rows.map(([label, count]) => <li key={label} className="flex justify-between gap-4 text-sm"><span className="text-[#56685d]">{label}</span><strong className="text-[#183529]">{count}</strong></li>)}</ul> : <p className="text-sm text-[#87938c]">No records for this period.</p>}</article>;
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
	return <label className="flex items-center gap-2 rounded-xl border border-[#edf1ee] px-3 py-2 text-sm text-[#405349]"><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />{label}</label>;
}

function ReportCard({ report, working, onAction }: { report: AdminChatReport; working: boolean; onAction: (action: "DISMISS" | "REMOVE_MESSAGE" | "WARN_USER" | "RESTRICT_USER" | "ESCALATE", note: string, hours?: number) => void }) {
	const [note, setNote] = useState("");
	const [hours, setHours] = useState(24);
	const actions: Array<{ label: string; action: "DISMISS" | "REMOVE_MESSAGE" | "WARN_USER" | "RESTRICT_USER" | "ESCALATE" }> = [
		{ label: "Dismiss", action: "DISMISS" }, { label: "Remove message", action: "REMOVE_MESSAGE" },
		{ label: "Warn sender", action: "WARN_USER" }, { label: "Restrict sender", action: "RESTRICT_USER" }, { label: "Escalate", action: "ESCALATE" },
	];
	return <article className={cardClass}>
		<div className="flex flex-wrap justify-between gap-3"><div><h2 className="font-black text-[#183529]">{report.category.replace(/_/g, " ")}</h2><p className="mt-1 text-xs text-[#87938c]">{report.conversation} · {new Date(report.createdAt).toLocaleString()}</p></div><span className="rounded-full bg-[#fff5df] px-3 py-1 text-xs font-bold text-[#946312]">Open</span></div>
		<div className="mt-4 grid gap-4 lg:grid-cols-[1fr_260px]"><div><blockquote className="whitespace-pre-wrap break-words rounded-xl bg-[#f5f8f5] p-4 text-sm leading-6 text-[#405349]">{report.content || "[message unavailable]"}</blockquote>{report.attachmentUrl && <a href={report.attachmentUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-bold text-[#14532d]">Open reported attachment</a>}<p className="mt-3 rounded-xl bg-[#fffcf5] p-3 text-sm text-[#66583f]"><strong>Report reason:</strong> {report.reason}</p></div><div className="text-sm"><p><strong>Sender:</strong> {report.author.name} ({report.author.id})</p><p className="mt-2"><strong>Reporter:</strong> {report.reporter.name} ({report.reporter.id})</p><p className="mt-2 break-all text-xs text-[#87938c]">Conversation: {report.conversationId}</p></div></div>
		<div className="mt-4 grid gap-3 border-t border-[#edf1ee] pt-4 sm:grid-cols-[1fr_160px]"><textarea className={inputClass} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Required action rationale (minimum 5 characters)" minLength={5} maxLength={1000} /><input className={inputClass} type="number" min={1} max={720} value={hours} onChange={(event) => setHours(Number(event.target.value))} aria-label="Restriction duration in hours" /></div>
		<div className="mt-3 flex flex-wrap justify-end gap-2">{actions.map(({ label, action }) => <button key={action} disabled={working || note.trim().length < 5} className={`rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-50 ${action === "REMOVE_MESSAGE" ? "bg-[#a52b36] text-white" : "border border-[#dfe8e2] text-[#405349]"}`} onClick={() => onAction(action, note.trim(), hours)}>{label}</button>)}</div>
	</article>;
}
