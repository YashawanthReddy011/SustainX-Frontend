"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Eye, EyeOff, Globe2 } from "lucide-react";
import {
	adminError,
	getAdminFrontendPages,
	setAdminFrontendPageVisibility,
	type AdminFrontendPage,
} from "../../../lib/admin/admin.service";

const frontendBaseUrl = (process.env.NEXT_PUBLIC_FRONTEND_URL || "http://localhost:3000").replace(/\/+$/, "");

export default function FrontendPagesPage() {
	const [pages, setPages] = useState<AdminFrontendPage[]>([]);
	const [loading, setLoading] = useState(true);
	const [savingId, setSavingId] = useState("");
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");

	useEffect(() => {
		let active = true;
		getAdminFrontendPages()
			.then((items) => { if (active) setPages(items); })
			.catch((cause) => { if (active) setError(adminError(cause, "Unable to load frontend pages.")); })
			.finally(() => { if (active) setLoading(false); });
		return () => { active = false; };
	}, []);

	async function toggle(page: AdminFrontendPage) {
		setSavingId(page.id);
		setError("");
		setNotice("");
		try {
			const updated = await setAdminFrontendPageVisibility(page.id, !page.visible);
			setPages((items) => items.map((item) => item.id === updated.id ? updated : item));
			setNotice(`${updated.label} is now ${updated.visible ? "visible" : "hidden"} on the frontend.`);
		} catch (cause) {
			setError(adminError(cause, "Unable to update page visibility."));
		} finally {
			setSavingId("");
		}
	}

	const visibleCount = pages.filter((page) => page.visible).length;

	return <main className="admin-content"><div className="page-container">
		<div className="mb-7"><p className="text-xs font-black uppercase tracking-wider text-[#789087]">WEBSITE CONTENT</p><h1 className="mt-2 text-3xl font-black text-[#183529]">Frontend Pages</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#77847d]">Choose which public pages appear in the site navigation and can be opened by visitors. Chat and account dashboards stay separate.</p></div>
		<div className="mb-5 flex items-center gap-3 rounded-2xl border border-[#dce7df] bg-white p-4"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e7f5ea] text-[#0f5132]"><Globe2 size={19} /></span><div><p className="text-sm font-black text-[#183529]">{visibleCount} of {pages.length} pages visible</p><p className="mt-1 text-xs text-[#77847d]">Changes take effect on the public site when it reloads.</p></div></div>
		{error && <p role="alert" className="mb-4 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}
		{notice && <p role="status" className="mb-4 rounded-xl bg-[#e8f5eb] p-3 text-sm text-[#28643a]">{notice}</p>}
		<section className="admin-card overflow-hidden">
			<div className="hidden grid-cols-[minmax(0,1fr)_140px_140px] gap-4 border-b border-[#e6ece7] bg-[#f8faf8] px-5 py-3 text-[10px] font-black uppercase tracking-wider text-[#819087] sm:grid"><span>Page</span><span>Visibility</span><span>Preview</span></div>
			{loading ? <p className="p-6 text-sm text-[#77847d]">Loading frontend pages…</p> : pages.map((page) => {
				const saving = savingId === page.id;
				const onlyVisiblePage = page.visible && visibleCount === 1;
				return <article key={page.id} className="grid gap-4 border-b border-[#edf1ee] p-5 last:border-0 sm:grid-cols-[minmax(0,1fr)_140px_140px] sm:items-center">
					<div className="min-w-0"><h2 className="font-black text-[#30483b]">{page.label}</h2><p className="mt-1 text-xs text-[#819087]">{page.path}</p><p className="mt-2 text-sm leading-6 text-[#64736a]">{page.description}</p></div>
					<div><button type="button" role="switch" aria-checked={page.visible} aria-label={`${page.visible ? "Hide" : "Show"} ${page.label} page`} disabled={saving || onlyVisiblePage} onClick={() => void toggle(page)} className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${page.visible ? "bg-[#e8f5eb] text-[#28643a]" : "bg-[#f0f2f0] text-[#66746c]"}`}><span className={`grid h-5 w-5 place-items-center rounded-full ${page.visible ? "bg-[#327742] text-white" : "bg-white text-[#7b8881]"}`}>{page.visible ? <Eye size={12} /> : <EyeOff size={12} />}</span>{page.visible ? "Visible" : "Hidden"}</button></div>
					<div><a href={`${frontendBaseUrl}${page.path}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-xs font-bold text-[#0f5132]"><ExternalLink size={14} />Preview page</a></div>
				</article>;
			})}
		</section>
		<p className="mt-4 text-xs leading-5 text-[#819087]">At least one public page must remain visible. The chat and signed-in dashboard are not included in this visibility list.</p>
	</div></main>;
}
