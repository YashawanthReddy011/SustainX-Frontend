"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Award, Plus, Save } from "lucide-react";
import { adminError, getAdminRewardSettings, updateAdminRewardSettings, type AdminRewardSettings } from "../../../lib/admin/admin.service";

const ruleLabels: Array<{ key: keyof AdminRewardSettings["rules"]; label: string }> = [
	{ key: "ecoGuardVerification", label: "Verified EcoGuard submission" },
	{ key: "challengeCompletion", label: "Completed challenge fallback" },
	{ key: "projectParticipation", label: "Approved project participation" },
	{ key: "communityReportResolved", label: "Resolved community report" },
	{ key: "sdgLearningCompletion", label: "Completed SDG learning activity" },
];

export default function RewardsPage() {
	const [data, setData] = useState<AdminRewardSettings | null>(null);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");

	useEffect(() => {
		void getAdminRewardSettings().then(setData).catch((cause) => setError(adminError(cause, "Unable to load reward settings."))).finally(() => setLoading(false));
	}, []);

	function setRule(key: keyof AdminRewardSettings["rules"], value: number) {
		if (!data) return;
		setData({ ...data, rules: { ...data.rules, [key]: value } });
	}

	function updateBadge(index: number, patch: Partial<AdminRewardSettings["badges"][number]>) {
		if (!data) return;
		setData({ ...data, badges: data.badges.map((badge, current) => current === index ? { ...badge, ...patch } : badge) });
	}

	function addBadge() {
		if (!data) return;
		setData({ ...data, badges: [...data.badges, { id: "", slug: "", name: "New badge", description: "Describe the verified achievement.", icon: "award", pointsRequired: 100, isActive: true }] });
	}

	async function save(event: FormEvent<HTMLFormElement>) {
		event.preventDefault(); if (!data) return;
		setSaving(true); setError(""); setNotice("");
		try { setData(await updateAdminRewardSettings(data)); setNotice("Reward rules and badge criteria were saved."); }
		catch (cause) { setError(adminError(cause, "Unable to save reward settings.")); }
		finally { setSaving(false); }
	}

	return <main className="admin-content"><div className="page-container"><header className="mb-7"><p className="text-xs font-black uppercase tracking-wider text-[#789087]">REWARDS</p><h1 className="mt-2 text-3xl font-black text-[#183529]">Points & badges</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#77847d]">Configure points granted after verified actions and the point thresholds for achievement badges.</p></header>
		{error && <p role="alert" className="mb-4 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}{notice && <p role="status" className="mb-4 rounded-xl bg-[#e8f5eb] p-3 text-sm text-[#28643a]">{notice}</p>}
		{loading ? <div className="admin-card p-6 text-sm text-[#7b8881]">Loading saved reward settings...</div> : !data ? null : <form onSubmit={save} className="space-y-6">
			<section className="admin-card p-5 sm:p-6"><h2 className="font-black text-[#183529]">Verified activity points</h2><p className="mt-1 text-xs text-[#7b8881]">The final reward is quantity × points per unit, bounded by the minimum and maximum.</p><div className="mt-5 grid gap-4 sm:grid-cols-3"><NumberField label="Points per unit" value={data.rules.activityVerification.pointsPerUnit} onChange={(value) => setData({ ...data, rules: { ...data.rules, activityVerification: { ...data.rules.activityVerification, pointsPerUnit: value } } })} /><NumberField label="Minimum reward" value={data.rules.activityVerification.minimum} onChange={(value) => setData({ ...data, rules: { ...data.rules, activityVerification: { ...data.rules.activityVerification, minimum: value } } })} /><NumberField label="Maximum reward" value={data.rules.activityVerification.maximum} onChange={(value) => setData({ ...data, rules: { ...data.rules, activityVerification: { ...data.rules.activityVerification, maximum: value } } })} /></div></section>
			<section className="admin-card p-5 sm:p-6"><h2 className="font-black text-[#183529]">Other reward rules</h2><p className="mt-1 text-xs text-[#7b8881]">Rules are stored in MongoDB and read by the API when an eligible action is verified.</p><div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{ruleLabels.map(({ key, label }) => <NumberField key={key} label={label} value={data.rules[key] as number} onChange={(value) => setRule(key, value)} />)}</div></section>
			<section className="admin-card p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-black text-[#183529]">Badge criteria</h2><p className="mt-1 text-xs text-[#7b8881]">Earned badges are recorded once in each student’s achievement history.</p></div><button type="button" onClick={addBadge} className="admin-btn-secondary"><Plus size={15} />Add badge</button></div><div className="mt-5 space-y-4">{data.badges.map((badge, index) => <article key={badge.id || `new-${index}`} className="rounded-xl border border-[#e1e9e3] p-4"><div className="mb-4 flex items-center justify-between gap-3"><div className="flex items-center gap-2 text-[#0f5132]"><Award size={18} /><span className="text-xs font-black uppercase tracking-wide">{badge.slug || "New badge"}</span></div><label className="flex items-center gap-2 text-xs font-bold text-[#55675d]"><input type="checkbox" checked={badge.isActive} onChange={(event) => updateBadge(index, { isActive: event.target.checked })} className="accent-[#0f5132]" />Active</label></div><div className="grid gap-3 md:grid-cols-2"><Field label="Name"><input required minLength={2} maxLength={100} value={badge.name} onChange={(event) => updateBadge(index, { name: event.target.value })} className={inputClass} /></Field><Field label="Icon key"><input required maxLength={40} value={badge.icon} onChange={(event) => updateBadge(index, { icon: event.target.value })} className={inputClass} /></Field><Field label="Points required"><input required type="number" min={0} max={1000000} value={badge.pointsRequired} onChange={(event) => updateBadge(index, { pointsRequired: Number(event.target.value) })} className={inputClass} /></Field><Field label="Description"><input required minLength={5} maxLength={500} value={badge.description} onChange={(event) => updateBadge(index, { description: event.target.value })} className={inputClass} /></Field></div></article>)}</div></section>
			<div className="flex justify-end"><button disabled={saving} className="admin-btn-primary"><Save size={16} />{saving ? "Saving..." : "Save reward settings"}</button></div>
		</form>}</div></main>;
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
	return <Field label={label}><input type="number" min={0} max={10000} value={value} onChange={(event) => onChange(Number(event.target.value))} className={inputClass} /></Field>;
}
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block text-xs font-bold text-[#52645a]">{label}{children}</label>; }
const inputClass = "mt-2 h-10 w-full rounded-lg border border-[#d9e5dc] bg-white px-3 text-sm font-medium text-[#30483b] outline-none focus:border-[#74a980] focus:ring-4 focus:ring-[#74a980]/10";
