"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, MapPin, RefreshCw } from "lucide-react";
import { adminError, getAdminReports, type AdminReport } from "../../../../lib/admin/admin.service";

const frontendBaseUrl = (process.env.NEXT_PUBLIC_FRONTEND_URL || "http://localhost:3000").replace(/\/+$/, "");

export default function AdminCommunityImpactMapPage() {
	const [reports, setReports] = useState<AdminReport[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [retry, setRetry] = useState(0);
	useEffect(() => { let active = true; setLoading(true); getAdminReports({ page: 1, limit: 100 }).then((result) => { if (active) setReports(result.items); }).catch((cause) => { if (active) setError(adminError(cause, "Unable to load community locations.")); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [retry]);
	const mapped = reports.filter((item) => typeof item.latitude === "number" && typeof item.longitude === "number");
	return <main className="admin-content"><div className="page-container"><header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-wider text-[#789087]">COMMUNITY / LOCATION DATA</p><h1 className="mt-2 text-3xl font-black text-[#183529]">Community Impact Map</h1><p className="mt-2 max-w-2xl text-sm text-[#77847d]">Review report locations and privacy-safe public area labels. Exact coordinates are only available to authorized administrators.</p></div><Link href={`${frontendBaseUrl}/community/impact-map`} target="_blank" rel="noreferrer" className="admin-btn-secondary"><ExternalLink size={14} />Open public map</Link></header>{error && <p role="alert" className="mb-4 flex items-center justify-between rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}<button type="button" onClick={() => setRetry((value) => value + 1)} className="font-bold underline"><RefreshCw size={13} /> Retry</button></p>}
		<div className="admin-card mb-5 grid gap-4 p-5 sm:grid-cols-3"><div><p className="text-2xl font-black text-[#183529]">{loading ? "…" : reports.length}</p><p className="text-xs font-bold text-[#7b8881]">Reports visible to admins</p></div><div><p className="text-2xl font-black text-[#183529]">{loading ? "…" : mapped.length}</p><p className="text-xs font-bold text-[#7b8881]">Reports with map coordinates</p></div><div><p className="text-2xl font-black text-[#183529]">{loading ? "…" : reports.filter((item) => item.status === "RESOLVED").length}</p><p className="text-xs font-bold text-[#7b8881]">Verified resolutions</p></div></div>
		<section className="admin-card overflow-hidden"><header className="flex items-center gap-2 border-b border-[#e8eee9] p-5"><MapPin size={18} className="text-[#0f5132]" /><h2 className="font-black text-[#30483b]">Mapped report locations</h2></header>{loading ? <p className="p-5 text-sm text-[#7b8881]">Loading locations...</p> : mapped.length ? <div className="divide-y divide-[#edf1ee]">{mapped.map((item) => <article key={item.id} className="grid gap-2 p-4 md:grid-cols-[1fr_220px_160px]"><div><Link href={`/reports`} className="font-bold text-[#30483b] hover:underline">{item.title}</Link><p className="mt-1 text-xs text-[#7b8881]">{item.category} · {item.status.replaceAll("_", " ")}</p><p className="mt-1 text-xs text-[#7b8881]">Public area: {item.publicLocation || "Not assigned; public page uses a generic area label"}</p></div><p className="text-xs text-[#68776f]">Exact admin coordinates<br /><strong>{item.latitude}, {item.longitude}</strong></p><Link href={`/reports`} className="text-xs font-bold text-[#0f5132] underline">Open report review</Link></article>)}</div> : <p className="p-6 text-sm text-[#7b8881]">No report coordinates have been submitted.</p>}</section>
	</div></main>;
}
