"use client";

import { useEffect, useState } from "react";
import { Check, Plus, RefreshCw, Save, Tag } from "lucide-react";
import { adminError, createAdminReportCategory, getAdminReportCategories, updateAdminReportCategory, type AdminReportCategory } from "../../../../lib/admin/admin.service";

const blank: Omit<AdminReportCategory, "id"> = { name: "", description: "", icon: "Flag", relatedSdgNumbers: [], active: true };

export default function CommunityCategoriesPage() {
	const [items, setItems] = useState<AdminReportCategory[]>([]);
	const [form, setForm] = useState(blank);
	const [editingId, setEditingId] = useState("");
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");
	const [retryKey, setRetryKey] = useState(0);

	useEffect(() => { let active = true; setLoading(true); getAdminReportCategories(true).then((data) => { if (active) setItems(data); }).catch((cause) => { if (active) setError(adminError(cause, "Unable to load report categories.")); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [retryKey]);

	function beginEdit(item: AdminReportCategory) { setEditingId(item.id); setForm({ name: item.name, description: item.description, icon: item.icon, relatedSdgNumbers: item.relatedSdgNumbers ?? [], active: item.active }); setNotice(""); setError(""); }
	function toggleSdg(number: number) { setForm((current) => ({ ...current, relatedSdgNumbers: current.relatedSdgNumbers.includes(number) ? current.relatedSdgNumbers.filter((item) => item !== number) : [...current.relatedSdgNumbers, number].sort((a, b) => a - b) })); }
	async function save() {
		setSaving(true); setError(""); setNotice("");
		try {
			const item = editingId ? await updateAdminReportCategory(editingId, form) : await createAdminReportCategory(form);
			setItems((current) => editingId ? current.map((row) => row.id === item.id ? item : row) : [...current, item].sort((a, b) => a.name.localeCompare(b.name)));
			setForm(blank); setEditingId(""); setNotice("Report category saved.");
		} catch (cause) { setError(adminError(cause, "Unable to save this category.")); }
		finally { setSaving(false); }
	}
	async function toggleActive(item: AdminReportCategory) {
		setError("");
		try { const updated = await updateAdminReportCategory(item.id, { active: !item.active }); setItems((current) => current.map((row) => row.id === item.id ? updated : row)); }
		catch (cause) { setError(adminError(cause, "Unable to update this category.")); }
	}

	return <main className="admin-content"><div className="page-container"><header className="mb-7"><p className="text-xs font-black uppercase tracking-wider text-[#789087]">COMMUNITY / CONFIGURATION</p><h1 className="mt-2 text-3xl font-black text-[#183529]">Report Categories</h1><p className="mt-2 text-sm text-[#77847d]">Keep report topics and their related SDGs managed from the database.</p></header>
		{error && <p role="alert" className="mb-4 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error} <button type="button" onClick={() => setRetryKey((value) => value + 1)} className="font-bold underline"><RefreshCw size={13} className="inline" /> Retry</button></p>}{notice && <p role="status" className="mb-4 rounded-xl bg-[#e8f5eb] p-3 text-sm text-[#28643a]">{notice}</p>}
		<div className="grid gap-5 xl:grid-cols-[1.1fr_.9fr]"><section className="admin-card overflow-hidden"><div className="border-b border-[#e7eee9] px-5 py-4"><h2 className="font-black text-[#30483b]">Categories</h2></div>{loading ? <p className="p-5 text-sm text-[#7b8881]">Loading...</p> : <div className="divide-y divide-[#edf1ee]">{items.map((item) => <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div className="flex items-start gap-3"><span className="mt-0.5 grid h-9 w-9 place-items-center rounded-xl bg-[#edf7f0] text-[#0f5132]"><Tag size={16} /></span><div><h3 className="font-bold text-[#30483b]">{item.name}</h3><p className="mt-1 text-xs text-[#7b8881]">{item.description || "No description"}</p><p className="mt-1 text-[11px] font-bold text-[#6c8173]">{item.relatedSdgNumbers.length ? item.relatedSdgNumbers.map((n) => `SDG ${n}`).join(" · ") : "No SDGs linked"}</p></div></div><div className="flex items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-[10px] font-black ${item.active ? "bg-[#e7f5ea] text-[#28643a]" : "bg-[#f1f3f2] text-[#77847d]"}`}>{item.active ? "ACTIVE" : "INACTIVE"}</span><button type="button" onClick={() => beginEdit(item)} className="admin-btn-secondary">Edit</button><button type="button" onClick={() => void toggleActive(item)} className="admin-btn-secondary">{item.active ? "Deactivate" : "Activate"}</button></div></article>)}</div>}</section>
		<section className="admin-card p-5"><h2 className="flex items-center gap-2 font-black text-[#30483b]"><Plus size={17} />{editingId ? "Edit category" : "Add category"}</h2><div className="mt-4 space-y-4"><label className="block text-xs font-bold text-[#53645b]">Name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} maxLength={100} className="mt-1.5 h-11 w-full rounded-xl border border-[#d9e5dc] px-3 text-sm" /></label><label className="block text-xs font-bold text-[#53645b]">Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} maxLength={500} rows={3} className="mt-1.5 w-full rounded-xl border border-[#d9e5dc] p-3 text-sm" /></label><label className="block text-xs font-bold text-[#53645b]">Icon name<input value={form.icon} onChange={(event) => setForm({ ...form, icon: event.target.value })} maxLength={40} className="mt-1.5 h-11 w-full rounded-xl border border-[#d9e5dc] px-3 text-sm" /></label><fieldset><legend className="mb-2 text-xs font-bold text-[#53645b]">Related SDGs</legend><div className="grid grid-cols-6 gap-2">{Array.from({ length: 17 }, (_, i) => i + 1).map((number) => <label key={number} className="flex items-center gap-1 rounded-lg border border-[#e1e9e3] px-2 py-2 text-[11px]"><input type="checkbox" checked={form.relatedSdgNumbers.includes(number)} onChange={() => toggleSdg(number)} className="accent-[#0f5132]" />{number}</label>)}</div></fieldset><label className="flex items-center gap-2 text-xs font-bold text-[#53645b]"><input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} className="accent-[#0f5132]" />Available in report form</label><div className="flex gap-2"><button type="button" onClick={() => void save()} disabled={saving || form.name.trim().length < 2} className="admin-btn-primary"><Save size={14} />{saving ? "Saving..." : "Save category"}</button>{editingId && <button type="button" onClick={() => { setEditingId(""); setForm(blank); }} className="admin-btn-secondary">Cancel</button>}</div><p className="flex items-center gap-1 text-[11px] text-[#7b8881]"><Check size={13} />Inactive categories stay on historical reports but disappear from new reports.</p></div></section></div>
	</div></main>;
}
