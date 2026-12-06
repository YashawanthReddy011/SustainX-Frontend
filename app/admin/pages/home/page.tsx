"use client";

import { useEffect, useState } from "react";
import {
	adminError,
	getAdminHomePage,
	publishAdminHomePage,
	saveAdminHomePageDraft,
	type AdminHomePageChoices,
} from "../../../../lib/admin/admin.service";
import type { HomePageContent, HomePageHighlight } from "../../../../lib/home-page";

const emptyChoices: AdminHomePageChoices = { sdgs: [], projects: [], challenges: [] };

export default function ManageHomePage() {
	const [content, setContent] = useState<HomePageContent | null>(null);
	const [choices, setChoices] = useState(emptyChoices);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");
	const [publishedAt, setPublishedAt] = useState<string | null>(null);

	useEffect(() => {
		let active = true;
		getAdminHomePage().then((result) => {
			if (!active) return;
			setContent(result.draft);
			setChoices(result.choices);
			setPublishedAt(result.publishedAt);
		}).catch((cause) => {
			if (active) setError(adminError(cause, "Unable to load homepage content."));
		}).finally(() => { if (active) setLoading(false); });
		return () => { active = false; };
	}, []);

	function updateHighlight(
		field: "communityHighlights" | "ecoGuardHighlights",
		index: number,
		patch: Partial<HomePageHighlight>,
	) {
		setContent((current) => current ? {
			...current,
			[field]: current[field].map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item),
		} : current);
	}

	async function saveDraft() {
		if (!content) return;
		setSaving(true); setError(""); setNotice("");
		try {
			await saveAdminHomePageDraft(content);
			setNotice("Homepage draft saved. Public visitors still see the published version.");
		} catch (cause) {
			setError(adminError(cause, "Unable to save homepage draft."));
		} finally { setSaving(false); }
	}

	async function publish() {
		if (!content) return;
		setSaving(true); setError(""); setNotice("");
		try {
			await saveAdminHomePageDraft(content);
			const result = await publishAdminHomePage();
			setPublishedAt(result.publishedAt);
			setNotice("Homepage changes published.");
		} catch (cause) {
			setError(adminError(cause, "Unable to publish homepage changes."));
		} finally { setSaving(false); }
	}

	function toggleSelection(field: "featuredSdgNumbers" | "featuredProjectIds" | "featuredChallengeIds", id: number | string) {
		setContent((current) => {
			if (!current) return current;
			const selected = current[field] as Array<number | string>;
			const next = selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id];
			return { ...current, [field]: next };
		});
	}

	function updateSection(index: number, direction: -1 | 1) {
		setContent((current) => {
			if (!current) return current;
			const sections = [...current.sections].sort((a, b) => a.order - b.order);
			const nextIndex = index + direction;
			if (nextIndex < 0 || nextIndex >= sections.length) return current;
			[sections[index], sections[nextIndex]] = [sections[nextIndex], sections[index]];
			return { ...current, sections: sections.map((section, order) => ({ ...section, order })) };
		});
	}

	if (loading) return <main className="admin-content"><div className="page-container py-8 text-sm text-[#738178]">Loading homepage editor…</div></main>;
	if (!content) return <main className="admin-content"><div className="page-container py-8"><p role="alert" className="rounded-xl bg-[#fff0f1] p-4 text-sm text-[#a52b36]">{error || "Homepage content is unavailable."}</p></div></main>;

	const sections = [...content.sections].sort((a, b) => a.order - b.order);
	return <main className="admin-content"><div className="page-container max-w-5xl">
		<div className="mb-6 flex flex-wrap items-end justify-between gap-4">
			<div><p className="text-xs font-black uppercase tracking-wider text-[#789087]">WEBSITE CONTENT</p><h1 className="mt-2 text-3xl font-black text-[#183529]">Manage Home</h1><p className="mt-2 text-sm text-[#77847d]">Edit a draft, preview its fields here, then publish it to the public homepage.</p></div>
			<div className="flex gap-2"><button type="button" disabled={saving} onClick={() => void saveDraft()} className="admin-btn-secondary">{saving ? "Saving…" : "Save draft"}</button><button type="button" disabled={saving} onClick={() => void publish()} className="admin-btn-primary">{saving ? "Publishing…" : "Publish changes"}</button></div>
		</div>
		{publishedAt && <p className="mb-4 text-xs text-[#77847d]">Last published: {new Date(publishedAt).toLocaleString()}</p>}
		{error && <p role="alert" className="mb-4 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}
		{notice && <p role="status" className="mb-4 rounded-xl bg-[#eaf7ed] p-3 text-sm text-[#22623a]">{notice}</p>}

		<div className="space-y-5">
			<Panel title="Hero">
				<Field label="Title"><input value={content.hero.title} onChange={(event) => setContent({ ...content, hero: { ...content.hero, title: event.target.value } })} className="cms-input" /></Field>
				<Field label="Subtitle"><textarea rows={3} value={content.hero.subtitle} onChange={(event) => setContent({ ...content, hero: { ...content.hero, subtitle: event.target.value } })} className="cms-input" /></Field>
				<Field label="Background image URL"><input type="url" value={content.hero.backgroundImageUrl} onChange={(event) => setContent({ ...content, hero: { ...content.hero, backgroundImageUrl: event.target.value } })} className="cms-input" /></Field>
			</Panel>

			<Panel title="Featured SDGs">
				<ChoiceList choices={choices.sdgs} selected={content.featuredSdgNumbers} onToggle={(id) => toggleSelection("featuredSdgNumbers", id)} />
			</Panel>
			<Panel title="Featured projects">
				<ChoiceList choices={choices.projects} selected={content.featuredProjectIds} onToggle={(id) => toggleSelection("featuredProjectIds", id)} />
			</Panel>
			<Panel title="Featured challenges">
				<ChoiceList choices={choices.challenges} selected={content.featuredChallengeIds} onToggle={(id) => toggleSelection("featuredChallengeIds", id)} />
			</Panel>

			<HighlightsPanel title="Community highlights" items={content.communityHighlights} onChange={(items) => setContent({ ...content, communityHighlights: items })} />
			<HighlightsPanel title="EcoGuard highlights" items={content.ecoGuardHighlights} onChange={(items) => setContent({ ...content, ecoGuardHighlights: items })} />

			<Panel title="Announcements">
				{content.announcements.map((item, index) => <div key={index} className="grid gap-3 rounded-xl border border-[#e6ece7] p-4">
					<Field label="Title"><input value={item.title} onChange={(event) => setContent({ ...content, announcements: content.announcements.map((row, i) => i === index ? { ...row, title: event.target.value } : row) })} className="cms-input" /></Field>
					<Field label="Message"><textarea rows={2} value={item.body} onChange={(event) => setContent({ ...content, announcements: content.announcements.map((row, i) => i === index ? { ...row, body: event.target.value } : row) })} className="cms-input" /></Field>
					<div className="flex justify-between"><label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={item.published} onChange={(event) => setContent({ ...content, announcements: content.announcements.map((row, i) => i === index ? { ...row, published: event.target.checked } : row) })} />Visible when homepage is published</label><button type="button" onClick={() => setContent({ ...content, announcements: content.announcements.filter((_, i) => i !== index) })} className="text-xs font-bold text-[#a52b36]">Remove</button></div>
				</div>)}
				<button type="button" disabled={content.announcements.length >= 12} onClick={() => setContent({ ...content, announcements: [...content.announcements, { title: "", body: "", published: false }] })} className="admin-btn-secondary">Add announcement</button>
			</Panel>

			<Panel title="Impact statistics">
				<div className="space-y-2">{content.impactStatistics.map((item, index) => <div key={item.key} className="grid gap-3 rounded-xl border border-[#e6ece7] p-3 sm:grid-cols-[24px_1fr_80px] sm:items-center">
					<input type="checkbox" aria-label={`Show ${item.key}`} checked={item.visible} onChange={(event) => setContent({ ...content, impactStatistics: content.impactStatistics.map((row, i) => i === index ? { ...row, visible: event.target.checked } : row) })} />
					<input aria-label={`${item.key} label`} value={item.label} onChange={(event) => setContent({ ...content, impactStatistics: content.impactStatistics.map((row, i) => i === index ? { ...row, label: event.target.value } : row) })} className="cms-input" />
					<input aria-label={`${item.key} order`} type="number" min={0} max={30} value={item.order} onChange={(event) => setContent({ ...content, impactStatistics: content.impactStatistics.map((row, i) => i === index ? { ...row, order: Number(event.target.value) } : row) })} className="cms-input" />
				</div>)}</div>
			</Panel>

			<Panel title="Section visibility and order">
				<ol className="space-y-2">{sections.map((section, index) => <li key={section.key} className="flex items-center gap-3 rounded-xl border border-[#e6ece7] p-3">
					<input type="checkbox" checked={section.visible} aria-label={`Show ${section.key}`} onChange={(event) => setContent({ ...content, sections: content.sections.map((item) => item.key === section.key ? { ...item, visible: event.target.checked } : item) })} />
					<span className="flex-1 text-sm font-bold capitalize text-[#405349]">{section.key.replaceAll(/([A-Z])/g, " $1")}</span>
					<button type="button" disabled={index === 0} onClick={() => updateSection(index, -1)} className="admin-btn-secondary" aria-label={`Move ${section.key} up`}>↑</button>
					<button type="button" disabled={index === sections.length - 1} onClick={() => updateSection(index, 1)} className="admin-btn-secondary" aria-label={`Move ${section.key} down`}>↓</button>
				</li>)}</ol>
			</Panel>

			<Panel title="SEO">
				<Field label="SEO title"><input value={content.seo.title} onChange={(event) => setContent({ ...content, seo: { ...content.seo, title: event.target.value } })} className="cms-input" /></Field>
				<Field label="SEO description"><textarea rows={2} value={content.seo.description} onChange={(event) => setContent({ ...content, seo: { ...content.seo, description: event.target.value } })} className="cms-input" /></Field>
				<Field label="Social preview image URL"><input type="url" value={content.seo.socialImageUrl} onChange={(event) => setContent({ ...content, seo: { ...content.seo, socialImageUrl: event.target.value } })} className="cms-input" /></Field>
			</Panel>
		</div>
	</div></main>;
}

function ChoiceList({ choices, selected, onToggle }: { choices: Array<{ id: number | string; title: string }>; selected: Array<number | string>; onToggle: (id: number | string) => void }) {
	if (!choices.length) return <p className="text-sm text-[#77847d]">No published items are available to feature.</p>;
	return <div className="grid gap-2 sm:grid-cols-2">{choices.map((choice) => <label key={choice.id} className="flex items-center gap-2 rounded-lg border border-[#edf1ee] p-3 text-sm"><input type="checkbox" checked={selected.includes(choice.id)} onChange={() => onToggle(choice.id)} /><span>{choice.title}</span></label>)}</div>;
}

function HighlightsPanel({ title, items, onChange }: { title: string; items: HomePageHighlight[]; onChange: (items: HomePageHighlight[]) => void }) {
	return <Panel title={title}>
		{items.map((item, index) => <div key={index} className="grid gap-3 rounded-xl border border-[#e6ece7] p-4">
			<Field label="Title"><input value={item.title} onChange={(event) => onChange(items.map((row, i) => i === index ? { ...row, title: event.target.value } : row))} className="cms-input" /></Field>
			<Field label="Description"><textarea rows={2} value={item.description} onChange={(event) => onChange(items.map((row, i) => i === index ? { ...row, description: event.target.value } : row))} className="cms-input" /></Field>
			<Field label="Image URL"><input type="url" value={item.imageUrl ?? ""} onChange={(event) => onChange(items.map((row, i) => i === index ? { ...row, imageUrl: event.target.value } : row))} className="cms-input" /></Field>
			<Field label="Internal link (optional)"><input value={item.href ?? ""} onChange={(event) => onChange(items.map((row, i) => i === index ? { ...row, href: event.target.value } : row))} className="cms-input" /></Field>
			<button type="button" onClick={() => onChange(items.filter((_, i) => i !== index))} className="justify-self-end text-xs font-bold text-[#a52b36]">Remove highlight</button>
		</div>)}
		<button type="button" disabled={items.length >= 8} onClick={() => onChange([...items, { title: "", description: "" }])} className="admin-btn-secondary">Add highlight</button>
	</Panel>;
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
	return <section className="admin-card space-y-4 p-5"><h2 className="font-black text-[#183529]">{title}</h2>{children}</section>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
	return <label className="block space-y-1.5 text-xs font-bold text-[#52645a]"><span>{label}</span>{children}</label>;
}
