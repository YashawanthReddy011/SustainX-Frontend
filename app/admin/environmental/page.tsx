"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock3, Eye, ExternalLink, Search, X, XCircle } from "lucide-react";
import { adminError, getEnvironmentalStats, getEnvironmentalSubmissions, reviewEnvironmentalSubmission, type AdminEnvironmentalStats, type AdminEnvironmentalSubmission } from "../../../lib/admin/admin.service";

const typeNames: Record<AdminEnvironmentalSubmission["type"], string> = {
	TREE_PLANTATION: "Tree Plantation", TREE_SURVIVAL: "Tree Survival", WATER_CONSERVATION: "Water Conservation", RENEWABLE_ENERGY: "Renewable Energy",
	WASTE_REDUCTION: "Waste Reduction", CLIMATE_ACTION: "Climate Action", MARINE_PROTECTION: "Marine Protection", BIODIVERSITY: "Biodiversity",
};

const rules: Record<AdminEnvironmentalSubmission["type"], string[]> = {
	TREE_PLANTATION: ["Confirm the images show newly planted trees at the stated site.", "Count only newly planted trees.", "Compare same-location submissions for duplicate evidence."],
	TREE_SURVIVAL: ["Confirm the follow-up image shows trees at the stated site.", "Count only trees confirmed alive in this survey.", "Check that this follow-up was not already counted."],
	WATER_CONSERVATION: ["Check the measurement method and reporting period.", "Assess whether the litres saved are plausible and supported.", "Reject quantities that repeat a reported period."],
	RENEWABLE_ENERGY: ["Check the meter or reporting period and calculation method.", "Verify the kWh value against the evidence.", "Reject generation already included in another report."],
	WASTE_REDUCTION: ["Confirm the before-and-after images represent this event.", "Check the measurement method and event-only weight.", "Reject reused photos or previously counted waste."],
	CLIMATE_ACTION: ["Confirm evidence supports the stated climate action.", "Count only distinct actions completed on the activity date.", "Check for duplicate reports of the same activity."],
	MARINE_PROTECTION: ["Confirm the activity is relevant to marine or coastal protection.", "Check the location and evidence for the stated actions.", "Check for duplicate reports of the same event."],
	BIODIVERSITY: ["Confirm each observation is a distinct species name.", "Check that quantity matches the unique species names.", "Review the photo and location for credibility and duplicates."],
};

export default function EnvironmentalReviewPage() {
	const [items, setItems] = useState<AdminEnvironmentalSubmission[]>([]);
	const [stats, setStats] = useState<AdminEnvironmentalStats | null>(null);
	const [status, setStatus] = useState("PENDING");
	const [query, setQuery] = useState("");
	const [selected, setSelected] = useState<AdminEnvironmentalSubmission | null>(null);
	const [note, setNote] = useState("");
	const [saving, setSaving] = useState(false);
	const [loading, setLoading] = useState(true);
	const [statsLoading, setStatsLoading] = useState(true);
	const [error, setError] = useState("");
	const [statsError, setStatsError] = useState("");
	const [notice, setNotice] = useState("");

	const load = useCallback(async () => {
		setLoading(true); setStatsLoading(true); setError(""); setStatsError("");
		const [submissionResult, statsResult] = await Promise.allSettled([getEnvironmentalSubmissions(status), getEnvironmentalStats()]);
		if (submissionResult.status === "fulfilled") setItems(submissionResult.value);
		else { setItems([]); setError(adminError(submissionResult.reason, "Could not load environmental submissions.")); }
		if (statsResult.status === "fulfilled") setStats(statsResult.value);
		else { setStats(null); setStatsError(adminError(statsResult.reason, "Environmental totals are unavailable.")); }
		setLoading(false); setStatsLoading(false);
	}, [status]);

	useEffect(() => { void load(); }, [load]);
	const visible = useMemo(() => items.filter((item) => `${item.title} ${item.type} ${item.location} ${item.student} ${item.email}`.toLowerCase().includes(query.toLowerCase())), [items, query]);
	const statValue = (value: number | undefined) => statsLoading ? "..." : statsError || typeof value !== "number" ? "Unavailable" : value.toLocaleString();

	async function decide(nextStatus: "VERIFIED" | "REJECTED") {
		if (!selected || note.trim().length < 5) { setError("Add a review note with at least five characters."); return; }
		setSaving(true); setError(""); setNotice("");
		try {
			const reviewed = await reviewEnvironmentalSubmission(selected.id, nextStatus, note.trim());
			setSelected({ ...selected, ...reviewed }); setNotice(nextStatus === "VERIFIED" ? "Submission verified and counted once." : "Submission rejected and the contributor was notified.");
			await load();
		} catch (cause) { setError(adminError(cause, "Unable to save environmental review.")); }
		finally { setSaving(false); }
	}

	return <main className="admin-content"><div className="page-container">
		<header className="mb-7"><p className="text-xs font-black uppercase tracking-wider text-[#789087]">ECOGUARD</p><h1 className="mt-2 text-3xl font-black text-[#183529]">Environmental Verification</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-[#77847d]">Review evidence, record a reason and approve each eligible submission once. Reviewers cannot review their own activities.</p></header>
		<div className="grid gap-4 sm:grid-cols-3"><Summary value={statValue(stats?.pendingActivities)} label="Pending review" icon={Clock3} /><Summary value={statValue(stats?.verifiedActivities)} label="Verified" icon={CheckCircle2} /><Summary value={statValue(stats?.rejectedActivities)} label="Rejected" icon={XCircle} /></div>
		{statsError && <p role="status" className="mt-3 text-xs text-[#a52b36]">{statsError}</p>}
		<div className="admin-card mt-5 flex flex-col gap-3 p-4 md:flex-row"><label className="relative block flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#89958e]" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title, location or contributor..." aria-label="Search environmental submissions" className="h-11 w-full rounded-xl border border-[#dce6df] pl-10 pr-4 text-sm" /></label><select value={status} onChange={(event) => setStatus(event.target.value)} className="h-11 rounded-xl border border-[#dce6df] bg-white px-3 text-sm" aria-label="Filter submissions by status"><option value="PENDING">Pending</option><option value="VERIFIED">Verified</option><option value="REJECTED">Rejected</option><option value="ALL">All statuses</option></select></div>
		{error && <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]"><span>{error}</span><button type="button" onClick={() => void load()} className="font-bold underline">Retry</button></div>}
		{notice && <p role="status" className="mt-4 rounded-xl bg-[#e8f5eb] p-3 text-sm text-[#28643a]">{notice}</p>}
		<div className="admin-card mt-5 overflow-hidden"><div className="admin-table-wrapper"><table className="admin-table"><thead><tr><th>Activity</th><th>Type / unit</th><th>Contributor</th><th>Location</th><th>Activity date</th><th>Status</th><th>Review</th></tr></thead><tbody>
			{loading ? <tr><td colSpan={7}>Loading submissions...</td></tr> : visible.map((item) => <tr key={item.id}><td><strong>{item.title}</strong><small className="block text-[#8a968f]">{item.id}</small></td><td>{typeNames[item.type]}<small className="block text-[#8a968f]">{item.quantity} {item.unit}</small></td><td>{item.student}<small className="block text-[#8a968f]">{item.email}</small></td><td>{item.location}</td><td>{formatDate(item.activityDate ?? item.submittedAt)}</td><td><Status status={item.status} /></td><td><button type="button" onClick={() => { setSelected(item); setNote(item.reviewNote ?? ""); setError(""); setNotice(""); }} className="admin-btn-secondary"><Eye size={14} />Review</button></td></tr>)}
		</tbody></table></div>{!loading && !error && !visible.length && <p className="p-6 text-center text-sm text-[#7b8881]">No submissions match this filter.</p>}</div>
	</div>
	{selected && <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#082f1e]/60 p-4"><section role="dialog" aria-modal="true" aria-labelledby="environmental-review-title" className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
		<div className="sticky top-0 flex items-center justify-between border-b border-[#e2e9e4] bg-white p-5"><div><p className="text-[10px] font-black uppercase tracking-wider text-[#819087]">ECOGUARD SUBMISSION</p><h2 id="environmental-review-title" className="mt-1 text-xl font-black text-[#183529]">{selected.title}</h2></div><button type="button" onClick={() => setSelected(null)} aria-label="Close" className="rounded-lg bg-[#f1f4f2] p-2"><X size={18} /></button></div>
		<div className="grid gap-6 p-5 lg:grid-cols-2"><div className="space-y-5"><div className="rounded-xl border border-[#e1e9e3] p-5"><p className="text-xs font-black uppercase text-[#819087]">Submission details</p><p className="mt-4 text-sm leading-6 text-[#65736c]">{selected.description}</p><div className="mt-4 grid grid-cols-2 gap-3"><Info label="Type" value={typeNames[selected.type]} /><Info label="Quantity" value={`${selected.quantity} ${selected.unit}`} /><Info label="Activity date" value={formatDate(selected.activityDate ?? selected.submittedAt)} /><Info label="Contributor" value={selected.student} /><Info label="Location" value={selected.location} /><Info label="Species" value={selected.speciesName ?? "Not applicable"} /><Info label="Related SDGs" value={sdgsFor(selected.type)} /></div></div>
			<div className="rounded-xl border border-[#e1e9e3] p-5"><h3 className="font-black text-[#30483b]">Evidence images</h3><div className="mt-3 grid grid-cols-2 gap-3">{selected.evidenceUrls.map((url, index) => <a key={`${url}-${index}`} href={url} target="_blank" rel="noreferrer" className="relative"><img src={url} alt={`${selected.title} evidence ${index + 1}`} className="h-40 w-full rounded-xl object-cover" /><span className="absolute bottom-2 right-2 rounded-lg bg-white/90 p-1 text-[#0f5132]"><ExternalLink size={14} /></span></a>)}</div></div></div>
			<div className="rounded-xl bg-[#f6f9f6] p-5"><p className="text-xs font-black uppercase tracking-wider text-[#819087]">Verification checklist</p><h3 className="mt-2 text-lg font-black text-[#183529]">{typeNames[selected.type]}</h3><ul className="mt-4 space-y-3">{rules[selected.type].map((rule) => <li key={rule} className="flex gap-2 text-xs leading-5 text-[#65736c]"><CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[#4c9656]" />{rule}</li>)}</ul>{selected.measurementMethod && <div className="mt-4 rounded-lg border border-[#dce7df] bg-white p-3"><p className="text-[10px] font-bold uppercase text-[#89958e]">Measurement method</p><p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-[#405349]">{selected.measurementMethod}</p></div>}{selected.status === "PENDING" ? <><label className="mt-5 block text-sm font-bold text-[#405349]">Review note (required)<textarea required minLength={5} maxLength={1000} rows={4} value={note} onChange={(event) => setNote(event.target.value)} className="mt-2 w-full rounded-xl border border-[#d7e2da] bg-white p-3 text-sm" placeholder="State the verification basis, or explain why it is rejected." /></label><div className="mt-4 grid gap-3"><button type="button" disabled={saving} onClick={() => void decide("VERIFIED")} className="admin-btn-primary"><CheckCircle2 size={16} />{saving ? "Saving..." : "Approve and count once"}</button><button type="button" disabled={saving} onClick={() => void decide("REJECTED")} className="admin-btn-danger"><XCircle size={16} />Reject submission</button></div></> : <div className="mt-5 rounded-xl border border-[#dce7df] bg-white p-4"><Status status={selected.status} />{selected.reviewNote && <p className="mt-3 text-sm text-[#65736c]">{selected.reviewNote}</p>}</div>}{error && <p role="alert" className="mt-4 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}</div></div>
	</section></div>}
	</main>;
}

function formatDate(value: string) {
	const date = value.length === 10 ? new Date(`${value}T00:00:00`) : new Date(value);
	return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleDateString();
}

function sdgsFor(type: AdminEnvironmentalSubmission["type"]) {
	return ({ TREE_PLANTATION: "15", TREE_SURVIVAL: "15", WATER_CONSERVATION: "6", RENEWABLE_ENERGY: "7", WASTE_REDUCTION: "12", CLIMATE_ACTION: "13", MARINE_PROTECTION: "14", BIODIVERSITY: "15" })[type];
}

function Summary({ value, label, icon: Icon }: { value: string; label: string; icon: typeof Clock3 }) {
	return <div className="admin-card p-5"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e7f5ea] text-[#0f5132]"><Icon size={19} /></div><div className="mt-4 text-2xl font-black text-[#183529]">{value}</div><p className="mt-1 text-xs font-bold text-[#7b8881]">{label}</p></div>;
}

function Info({ label, value }: { label: string; value: string }) {
	return <div className="rounded-lg bg-[#f6f9f6] p-3"><p className="text-[10px] font-bold uppercase text-[#89958e]">{label}</p><p className="mt-1 break-words text-xs font-bold text-[#405349]">{value}</p></div>;
}

function Status({ status }: { status: AdminEnvironmentalSubmission["status"] }) {
	const classes = status === "VERIFIED" ? "status-resolved" : status === "REJECTED" ? "status-pending" : "status-review";
	return <span className={`admin-status ${classes}`}>{status}</span>;
}
