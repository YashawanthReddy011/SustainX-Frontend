"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Archive, BookOpen, Check, Clock3, Eye, FileText, Globe2, Heart, Leaf, Lightbulb, Plus, RotateCcw, Search, Send, ShieldCheck, Target, Users, X } from "lucide-react";
import { adminError, archiveAdminSdg, createAdminSdg, getAdminSdgs, reviewAdminSdg, restoreAdminSdg, saveAdminSdgDraft, submitAdminSdg, type AdminSdg, type AdminSdgContent, type AdminSdgList, type AdminSdgStatus, type AdminSdgTranslationContent } from "../../../lib/admin/admin.service";

const sdgColors = ["#E5243B", "#DDA63A", "#4C9F38", "#C5192D", "#FF3A21", "#26BDE2", "#FCC30B", "#A21942", "#FD6925", "#DD1367", "#FD9D24", "#BF8B2E", "#3F7E44", "#0A97D9", "#56C02B", "#00689D", "#19486A"];
const emptyTranslationContent: AdminSdgTranslationContent = { title: "", shortDescription: "", overview: "", problems: [], examples: [], causes: [], affectedGroups: [], consequences: [], whyItMatters: "", solutions: [], projectIdeas: [], targets: [], references: [] };
const emptyContent: AdminSdgContent = { ...emptyTranslationContent, bannerImageUrl: "", language: "en", kannadaContent: { ...emptyTranslationContent } };
const statusLabels: Record<AdminSdgStatus, string> = { DRAFT: "Draft", PENDING: "Pending review", PUBLISHED: "Published", REJECTED: "Rejected", ARCHIVED: "Archived" };

export default function SDGsAdminPage() {
	const [data, setData] = useState<AdminSdgList | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");
	const [search, setSearch] = useState("");
	const [statusFilter, setStatusFilter] = useState("ALL");
	const [showOnlyAdded, setShowOnlyAdded] = useState(false);
	const [editing, setEditing] = useState<AdminSdg | null>(null);
	const [addingGoal, setAddingGoal] = useState<number | null>(null);
	const [previewing, setPreviewing] = useState<AdminSdg | null>(null);
	const [busy, setBusy] = useState(false);

	const load = useCallback(async () => {
		setError("");
		try { setData(await getAdminSdgs()); }
		catch (cause) { setError(adminError(cause, "Unable to load SDG records.")); }
		finally { setLoading(false); }
	}, []);

	useEffect(() => { void load(); }, [load]);

	const visibleSdgs = useMemo(() => (data?.sdgs ?? []).filter((sdg) => {
		const query = search.trim().toLowerCase();
		const matchesSearch = !query || `${sdg.id} ${sdg.title} ${sdg.category ?? ""}`.toLowerCase().includes(query);
		const matchesStatus = statusFilter === "ALL" || sdg.status === statusFilter;
		return matchesSearch && matchesStatus;
	}), [data, search, statusFilter]);

	async function runAction(action: () => Promise<unknown>, success: string) {
		setBusy(true); setError(""); setNotice("");
		try { await action(); await load(); setNotice(success); }
		catch (cause) { setError(adminError(cause, "The SDG change could not be saved.")); }
		finally { setBusy(false); }
	}

	async function saveDraft(content: AdminSdgContent) {
		if (!editing) return;
		setBusy(true); setError("");
		try {
			const saved = await saveAdminSdgDraft(editing.id, content);
			setEditing(null); setNotice(`SDG ${saved.id} draft saved.`); await load();
		} catch (cause) { setError(adminError(cause, "Unable to save this SDG draft.")); }
		finally { setBusy(false); }
	}

	async function saveAndSubmit(content: AdminSdgContent) {
		if (!editing) return;
		if (content.projectIdeas.length < 4) { setError("Add at least four student project ideas before submitting for review."); return; }
		setBusy(true); setError("");
		try {
			await saveAdminSdgDraft(editing.id, content);
			await submitAdminSdg(editing.id);
			setEditing(null); setNotice(`SDG ${editing.id} was submitted for review.`); await load();
		} catch (cause) { setError(adminError(cause, "Unable to submit this SDG for review.")); }
		finally { setBusy(false); }
	}

	async function addGoal(content: AdminSdgContent, goalNumber?: number) {
		if (!goalNumber) return;
		setBusy(true); setError("");
		try {
			await createAdminSdg(goalNumber, content);
			setAddingGoal(null); setNotice(`SDG ${goalNumber} draft record created.`); await load();
		} catch (cause) { setError(adminError(cause, "Unable to create this SDG record.")); }
		finally { setBusy(false); }
	}

	return <main className="admin-content"><div className="page-container">
		<header className="mb-7 flex flex-wrap items-end justify-between gap-4">
			<div><p className="text-xs font-black uppercase tracking-[.16em] text-[#789087]">Management / SDGs</p><h1 className="mt-2 text-3xl font-black text-[#183529]">Sustainable development goals (SDGs)</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-[#77847d]">Manage the official 17 goals from one shared MongoDB collection. Approved content appears in student and public views.</p></div>
			<button type="button" disabled={!data?.availableGoals.length || busy} onClick={() => setAddingGoal(data?.availableGoals[0]?.id ?? null)} className="admin-btn-primary inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"><Plus size={16} />Add SDG</button>
		</header>

		{error && <p role="alert" className="mb-4 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}
		{notice && <p role="status" className="mb-4 rounded-xl bg-[#eaf6ed] p-3 text-sm font-semibold text-[#28713c]">{notice}</p>}

		<div className="mb-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
			<StatCard icon={Target} label="Total SDGs" value={loading ? "…" : "17"} detail={`${data?.stats.total ?? 0} official records managed`} />
			<StatCard icon={Globe2} label="Published" value={loading ? "…" : String(data?.stats.published ?? 0)} detail="Visible publicly" />
			<StatCard icon={FileText} label="Drafts" value={loading ? "…" : String(data?.stats.drafts ?? 0)} detail="Not submitted" />
			<StatCard icon={Clock3} label="Pending review" value={loading ? "…" : String(data?.stats.pendingReview ?? 0)} detail="Awaiting approval" />
			<StatCard icon={ShieldCheck} label="Last updated" value={loading ? "…" : formatDate(data?.stats.lastUpdated)} detail="Most recent change" />
		</div>

		<div className="mb-6 rounded-2xl border border-[#dce5df] bg-white p-4 shadow-sm">
			<div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
				<label className="flex items-center gap-3 text-sm font-semibold text-[#415248]"><input type="checkbox" checked={showOnlyAdded} onChange={(event) => setShowOnlyAdded(event.target.checked)} className="h-4 w-4 accent-[#0f5132]" />Show only added</label>
				<div className="flex flex-col gap-3 sm:flex-row">
					<label className="relative"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#839087]" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search goals" aria-label="Search SDGs" className="h-11 w-full rounded-xl border border-[#d8e2dc] bg-[#fbfdfb] pl-10 pr-4 text-sm outline-none focus:border-[#75a982] sm:w-56" /></label>
					<label className="flex h-11 items-center gap-2 rounded-xl border border-[#d8e2dc] px-3 text-xs font-bold text-[#718278]">Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="bg-transparent text-sm font-semibold text-[#34483b] outline-none"><option value="ALL">All</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
					<div className="flex h-11 items-center gap-2 rounded-xl border border-[#d8e2dc] px-3 text-xs font-bold text-[#718278]">Content language <span className="text-sm text-[#34483b]">English</span></div>
				</div>
			</div>
		</div>

		<div className="mb-4 flex items-end justify-between gap-3"><div><h2 className="text-xl font-black text-[#183529]">SDGs – SustainX</h2><p className="mt-1 text-sm text-[#77847d]">{loading ? "Loading goals…" : `${visibleSdgs.length} goal${visibleSdgs.length === 1 ? "" : "s"} in the shared catalog`}</p></div></div>
		{loading ? <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className="h-60 animate-pulse rounded-2xl border bg-white" />)}</div> : visibleSdgs.length ? <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{visibleSdgs.map((sdg) => <SdgCard key={sdg.id} sdg={sdg} onEdit={() => setEditing(sdg)} onPreview={() => setPreviewing(sdg)} onSubmit={() => void runAction(() => submitAdminSdg(sdg.id), `SDG ${sdg.id} submitted for review.`)} onReview={(decision) => void runAction(() => reviewAdminSdg(sdg.id, decision), decision === "APPROVE" ? `SDG ${sdg.id} published successfully.` : `SDG ${sdg.id} was rejected.`)} onArchive={() => void runAction(() => archiveAdminSdg(sdg.id), `SDG ${sdg.id} archived.`)} onRestore={() => void runAction(() => restoreAdminSdg(sdg.id), `SDG ${sdg.id} restored as a draft.`)} busy={busy} />)}</div> : <div className="rounded-2xl border border-dashed border-[#cbd9ce] bg-white p-10 text-center text-sm text-[#718278]">{showOnlyAdded && data?.availableGoals.length ? "No SDG records have been added yet." : "No goals match the current search and status filters."}</div>}
		{!showOnlyAdded && data?.availableGoals.length ? <section className="mt-9"><h2 className="mb-3 text-lg font-black text-[#183529]">Available official goals</h2><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{data.availableGoals.map((goal) => <button key={goal.id} type="button" onClick={() => setAddingGoal(goal.id)} className="rounded-xl border border-dashed border-[#cbd9ce] bg-white p-4 text-left hover:border-[#75a982]"><span className="text-xs font-black uppercase text-[#789087]">Goal {goal.id}</span><span className="mt-1 block font-bold text-[#34483b]">{goal.title}</span><span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#0f5132]"><Plus size={13} />Create official record</span></button>)}</div></section> : null}
	</div>
	{editing && <SdgEditor sdg={editing} busy={busy} error={error} onClose={() => setEditing(null)} onSave={saveDraft} onSubmit={saveAndSubmit} />}
	{addingGoal !== null && <SdgEditor sdg={makeAvailableSdg(data?.availableGoals.find((goal) => goal.id === addingGoal))} busy={busy} error={error} isNew onClose={() => setAddingGoal(null)} onSave={addGoal} onSubmit={addGoal} />}
	{previewing && <PreviewModal sdg={previewing} onClose={() => setPreviewing(null)} />}
	</main>;
}

function SdgCard({ sdg, onEdit, onPreview, onSubmit, onReview, onArchive, onRestore, busy }: { sdg: AdminSdg; onEdit: () => void; onPreview: () => void; onSubmit: () => void; onReview: (decision: "APPROVE" | "REJECT") => void; onArchive: () => void; onRestore: () => void; busy: boolean }) {
	const color = sdg.color ?? sdgColors[sdg.id - 1];
	const status = sdg.status ?? "PUBLISHED";
	return <article className="overflow-hidden rounded-2xl border border-[#cfd4d1] bg-white shadow-sm transition hover:shadow-md">
		<div className="flex min-h-[55px] items-center justify-between gap-3 border-b border-[#d9ddda] px-4 py-3"><div><p className="text-sm font-bold text-[#252c28]">{sdg.id}: {sdg.title}</p><p className="mt-0.5 text-[11px] text-[#77847d]">{sdg.category ?? "SDG"} · {sdg.targetCount ?? 0} UN targets</p></div><StatusPill status={status} /></div>
		<div className="flex min-h-[180px] flex-col items-center justify-center px-4 py-5">
			<div className="relative flex h-[76px] w-[76px] flex-col items-center justify-center rounded-[20px] text-white shadow-sm" style={{ backgroundColor: color }} aria-label={`SDG ${sdg.id} icon`}><span className="absolute left-2 top-1.5 text-xs font-black">{sdg.id}</span><GoalGlyph goal={sdg.id} /><span className="mt-0.5 max-w-[66px] text-center text-[8px] font-extrabold uppercase leading-[9px]">{shortGoalTitle(sdg.title)}</span></div>
			<p className="mt-3 line-clamp-2 max-w-sm text-center text-xs leading-5 text-[#65736b]">{sdg.shortDescription}</p>
			{sdg.hasPublishedContent && status !== "PUBLISHED" && status !== "ARCHIVED" && <p className="mt-1 text-[10px] font-semibold text-[#28713c]">Current published version remains public</p>}
			<div className="mt-3 flex gap-2"><button type="button" onClick={onEdit} disabled={busy || status === "PENDING" || status === "ARCHIVED"} className="rounded-full border border-[#cbd1cd] px-4 py-1.5 text-xs font-bold text-[#34483b] hover:bg-[#f5f8f6] disabled:opacity-40">Edit</button><button type="button" onClick={onPreview} className="rounded-full border border-[#cbd1cd] px-4 py-1.5 text-xs font-bold text-[#34483b] hover:bg-[#f5f8f6]"><Eye size={13} className="mr-1 inline" />Preview</button></div>
		</div>
		<div className="flex flex-wrap gap-2 border-t border-[#edf0ee] bg-[#fbfcfb] p-3">
			{status === "PENDING" ? <><ActionButton onClick={() => onReview("APPROVE")} disabled={busy} icon={Check} primary>Approve &amp; publish</ActionButton><ActionButton onClick={() => onReview("REJECT")} disabled={busy} icon={X}>Reject</ActionButton></> : null}
			{["DRAFT", "REJECTED"].includes(status) ? <ActionButton onClick={onSubmit} disabled={busy} icon={Send}>Submit for review</ActionButton> : null}
			{status !== "ARCHIVED" && status !== "PENDING" ? <ActionButton onClick={onArchive} disabled={busy} icon={Archive}>Archive</ActionButton> : null}
			{status === "ARCHIVED" ? <ActionButton onClick={onRestore} disabled={busy} icon={RotateCcw}>Restore</ActionButton> : null}
			{status === "PUBLISHED" ? <span className="ml-auto self-center text-[10px] font-semibold text-[#849087]">Updated {formatDate(sdg.updatedAt)}</span> : null}
		</div>
	</article>;
}

function SdgEditor({ sdg, busy, error, isNew = false, onClose, onSave, onSubmit }: { sdg: AdminSdg; busy: boolean; error: string; isNew?: boolean; onClose: () => void; onSave: (content: AdminSdgContent, goalNumber?: number) => void; onSubmit: (content: AdminSdgContent, goalNumber?: number) => void }) {
	const source = sdg.draftContent ?? sdg;
	const [content, setContent] = useState<AdminSdgContent>({ ...emptyContent, ...source, language: "en" });
	const [language, setLanguage] = useState<"en" | "kn">("en");
	const [localError, setLocalError] = useState("");
	const current: AdminSdgTranslationContent = language === "en" ? content : { ...emptyTranslationContent, ...content.kannadaContent };
	function update<K extends keyof AdminSdgTranslationContent>(key: K, value: AdminSdgTranslationContent[K]) {
		if (language === "en") setContent((currentContent) => ({ ...currentContent, [key]: value }));
		else setContent((currentContent) => ({ ...currentContent, kannadaContent: { ...emptyTranslationContent, ...currentContent.kannadaContent, [key]: value } }));
	}
	function submit(event: FormEvent<HTMLFormElement>, action: "save" | "submit") {
		event.preventDefault(); setLocalError("");
		if (action === "submit" && content.projectIdeas.filter(Boolean).length < 4) { setLocalError("Add at least four student project ideas in English before submitting for review."); return; }
		(action === "submit" ? onSubmit : onSave)(content, isNew ? sdg.id : undefined);
	}
	return <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#082f1e]/60 p-3 sm:p-5"><form onSubmit={(event) => submit(event, "save")} className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
		<div className="flex items-center justify-between border-b border-[#e4eae6] p-5"><div><p className="text-xs font-bold uppercase tracking-wide text-[#829087]">{isNew ? "Add official goal" : `SDG ${sdg.id}`} · {language === "en" ? "English" : "Kannada"}</p><h2 className="mt-1 text-xl font-black text-[#183529]">{isNew ? "Create SDG record" : "Edit SDG content"}</h2></div><button type="button" onClick={onClose} aria-label="Close editor" className="rounded-lg bg-[#f1f4f2] p-2"><X size={18} /></button></div>
		<div className="overflow-y-auto p-5"><div className="grid gap-x-4 gap-y-4 md:grid-cols-2">
			<div className="md:col-span-2 flex gap-2" role="tablist" aria-label="SDG content language"><button type="button" role="tab" aria-selected={language === "en"} onClick={() => setLanguage("en")} className={`rounded-full px-4 py-2 text-xs font-bold ${language === "en" ? "bg-[#0f5132] text-white" : "bg-[#f0f5f1] text-[#506157]"}`}>English</button><button type="button" role="tab" aria-selected={language === "kn"} onClick={() => setLanguage("kn")} className={`rounded-full px-4 py-2 text-xs font-bold ${language === "kn" ? "bg-[#0f5132] text-white" : "bg-[#f0f5f1] text-[#506157]"}`}>ಕನ್ನಡ</button></div>
			<Field label="Goal number"><div className="rounded-xl border border-[#d9e5dc] bg-[#f7faf7] px-3 py-2 text-sm font-bold text-[#405349]">{sdg.id} · {sdg.category}</div></Field>
			<Field label="Goal title"><input required={language === "en"} minLength={language === "en" ? 3 : undefined} maxLength={180} value={current.title} onChange={(event) => update("title", event.target.value)} className={inputClass} /></Field>
			<Field label="Short description"><textarea required={language === "en"} minLength={language === "en" ? 5 : undefined} maxLength={600} rows={3} value={current.shortDescription} onChange={(event) => update("shortDescription", event.target.value)} className={inputClass} /></Field>
			{language === "en" && <Field label="Banner image URL (optional)"><input type="url" value={content.bannerImageUrl} onChange={(event) => setContent((currentContent) => ({ ...currentContent, bannerImageUrl: event.target.value }))} placeholder="https://…" className={inputClass} /></Field>}
			<div className="md:col-span-2"><Field label="Overview"><textarea required={language === "en"} minLength={language === "en" ? 5 : undefined} maxLength={8000} rows={4} value={current.overview} onChange={(event) => update("overview", event.target.value)} className={inputClass} /></Field></div>
			<Field label="Problems (one per line)"><ListTextarea value={current.problems} onChange={(value) => update("problems", value)} /></Field>
			<Field label="Real-world examples (one per line)"><ListTextarea value={current.examples} onChange={(value) => update("examples", value)} /></Field>
			<Field label="Causes (one per line)"><ListTextarea value={current.causes} onChange={(value) => update("causes", value)} /></Field>
			<Field label="Affected groups (one per line)"><ListTextarea value={current.affectedGroups} onChange={(value) => update("affectedGroups", value)} /></Field>
			<Field label="Consequences (one per line)"><ListTextarea value={current.consequences} onChange={(value) => update("consequences", value)} /></Field>
			<Field label="Solutions (one per line)"><ListTextarea value={current.solutions} onChange={(value) => update("solutions", value)} /></Field>
			<div className="md:col-span-2"><Field label="Why this goal matters"><textarea required={language === "en"} minLength={language === "en" ? 5 : undefined} maxLength={4000} rows={3} value={current.whyItMatters} onChange={(event) => update("whyItMatters", event.target.value)} className={inputClass} /></Field></div>
			<div className="md:col-span-2"><Field label={`Student project ideas (one per line${language === "en" ? `, minimum 4 · ${content.projectIdeas.length}/4` : ""})`}><ListTextarea value={current.projectIdeas} onChange={(value) => update("projectIdeas", value)} rows={5} /></Field></div>
			<Field label="UN targets (one per line)"><ListTextarea value={current.targets} onChange={(value) => update("targets", value)} /></Field>
			<Field label="UN reference URLs (one per line)"><ListTextarea value={current.references} onChange={(value) => update("references", value)} placeholder="https://sdgs.un.org/goals/…" /></Field>
			<div className="md:col-span-2 rounded-xl bg-[#f4f8f5] p-3 text-xs leading-5 text-[#65736b]">{language === "en" ? "English content is required. Draft edits stay private until approved." : "Kannada translation is optional. Add translated fields; blank fields fall back to English on the public and student pages."} Student and public pages use the published version.</div>
		</div>{(localError || error) && <p role="alert" className="mt-4 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{localError || error}</p>}</div>
		<div className="flex flex-wrap justify-end gap-2 border-t border-[#e4eae6] bg-white p-4"><button type="button" onClick={onClose} className="admin-btn-secondary">Cancel</button><button type="submit" disabled={busy} className="admin-btn-secondary disabled:opacity-50">{busy ? "Saving…" : isNew ? "Create draft" : "Save draft"}</button>{!isNew && <button type="button" disabled={busy} onClick={() => { if (content.projectIdeas.length < 4) { setLocalError("Add at least four student project ideas in English before submitting for review."); return; } onSubmit(content); }} className="admin-btn-primary inline-flex items-center gap-2 disabled:opacity-50"><Send size={15} />Submit for review</button>}</div>
	</form></div>;
}

function PreviewModal({ sdg, onClose }: { sdg: AdminSdg; onClose: () => void }) {
	const content = sdg.draftContent ?? sdg;
	return <div className="fixed inset-0 z-[210] flex items-center justify-center bg-[#082f1e]/60 p-4"><div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b p-5"><div><p className="text-xs font-bold uppercase text-[#829087]">Public preview · SDG {sdg.id}</p><h2 className="mt-1 text-xl font-black text-[#183529]">{content.title}</h2></div><button type="button" onClick={onClose} aria-label="Close preview" className="rounded-lg bg-[#f1f4f2] p-2"><X size={18} /></button></div>{content.bannerImageUrl && <img src={content.bannerImageUrl} alt="" className="h-48 w-full object-cover" />}<div className="space-y-5 p-5"><p className="text-sm leading-6 text-[#506157]">{content.shortDescription}</p><PreviewSection title="Overview" body={content.overview} /><PreviewSection title="Why it matters" body={content.whyItMatters} />{([["Problems", content.problems], ["Examples", content.examples], ["Causes", content.causes], ["Affected groups", content.affectedGroups], ["Consequences", content.consequences], ["Solutions", content.solutions], ["Student project ideas", content.projectIdeas], ["UN targets", content.targets]] as Array<[string, string[]]>).map(([title, items]) => items.length ? <PreviewSection key={title} title={title} items={items} /> : null)}{content.references.length > 0 && <section><h3 className="font-bold text-[#294236]">UN references</h3><ul className="mt-2 list-inside list-disc space-y-1 text-sm text-[#0f5132]">{content.references.map((url) => <li key={url}><a href={url} target="_blank" rel="noreferrer" className="break-all underline">{url}</a></li>)}</ul></section>}</div></div></div>;
}

function PreviewSection({ title, body, items }: { title: string; body?: string; items?: string[] }) { return <section><h3 className="font-bold text-[#294236]">{title}</h3>{body && <p className="mt-2 whitespace-pre-line text-sm leading-6 text-[#65736b]">{body}</p>}{items && <ul className="mt-2 list-inside list-disc space-y-1 text-sm leading-6 text-[#65736b]">{items.map((item) => <li key={item}>{item}</li>)}</ul>}</section>; }

function makeAvailableSdg(goal?: { id: number; title: string; shortDescription: string; color?: string; category?: string; targetCount?: number }): AdminSdg {
	return { ...emptyContent, id: goal?.id ?? 1, code: `SDG ${goal?.id ?? 1}`, title: goal?.title ?? "", shortDescription: goal?.shortDescription ?? "", overview: goal?.shortDescription ?? "", whyItMatters: goal?.shortDescription ?? "", color: goal?.color ?? sdgColors[(goal?.id ?? 1) - 1], category: goal?.category, targetCount: goal?.targetCount, status: "DRAFT", isActive: false, hasPublishedContent: false };
}

function StatCard({ icon: Icon, label, value, detail }: { icon: typeof Target; label: string; value: string; detail: string }) { return <article className="rounded-2xl border border-[#dce5df] bg-white p-4 shadow-sm"><div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-[#718278]">{label}</span><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#edf6ef] text-[#0f5132]"><Icon size={16} /></span></div><p className="mt-3 truncate text-2xl font-black text-[#183529]">{value}</p><p className="mt-1 text-[11px] text-[#849087]">{detail}</p></article>; }
function StatusPill({ status }: { status: AdminSdgStatus }) { const style = status === "PUBLISHED" ? "bg-[#e7f5e9] text-[#28713c]" : status === "PENDING" ? "bg-[#fff4da] text-[#926514]" : status === "REJECTED" ? "bg-[#fff0f1] text-[#a52b36]" : status === "ARCHIVED" ? "bg-[#eef0ef] text-[#65736b]" : "bg-[#edf1ff] text-[#4b5e9a]"; return <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${style}`}>{statusLabels[status]}</span>; }
function ActionButton({ onClick, disabled, icon: Icon, primary = false, children }: { onClick: () => void; disabled: boolean; icon: typeof Check; primary?: boolean; children: React.ReactNode }) { return <button type="button" onClick={onClick} disabled={disabled} className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold disabled:opacity-50 ${primary ? "bg-[#0f5132] text-white" : "border border-[#d9e2dc] bg-white text-[#405349] hover:bg-[#f3f8f4]"}`}><Icon size={13} />{children}</button>; }
function GoalGlyph({ goal }: { goal: number }) { const icons = [Users, Leaf, Heart, BookOpen, Users, Globe2, Lightbulb, ShieldCheck, Target, Users, Globe2, Leaf, Globe2, Globe2, Leaf, ShieldCheck, Users]; const Icon = icons[goal - 1] ?? Target; return <Icon size={31} strokeWidth={2.2} aria-hidden="true" />; }
function shortGoalTitle(title: string) { return title.split(/\s+/).slice(0, 3).join(" "); }
function formatDate(value?: string | null) { if (!value) return "—"; const date = new Date(value); return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }); }
const inputClass = "w-full rounded-xl border border-[#d9e5dc] bg-white px-3 py-2.5 text-sm leading-5 text-[#34483b] outline-none focus:border-[#78ad84] focus:ring-2 focus:ring-[#78ad84]/10";
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block text-sm font-bold text-[#405349]"><span className="mb-2 block">{label}</span>{children}</label>; }
function ListTextarea({ value, onChange, rows = 4, placeholder }: { value: string[]; onChange: (value: string[]) => void; rows?: number; placeholder?: string }) { return <textarea rows={rows} value={value.join("\n")} placeholder={placeholder ?? "Enter one item per line"} onChange={(event) => onChange(event.target.value.split("\n").map((item) => item.trim()).filter(Boolean))} className={inputClass} />; }
