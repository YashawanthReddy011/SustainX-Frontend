"use client";

import { FormEvent, useEffect, useState, type ReactNode } from "react";
import { createProject, getApiError } from "../../services/platform.service";
import { getSDGs } from "../../services/sdg.service";
import type { Project } from "../../types";
import ModalShell from "./ModalShell";

const categories = ["Water Conservation", "Environment", "Education", "Energy", "Community", "Health", "Technology", "Agriculture", "Other"] as const;

export default function ProjectCreateModal({ onClose, onCreated, initialSdgId }: { onClose: () => void; onCreated: (project: Project) => void; initialSdgId?: number }) {
	const defaultSdg = initialSdgId && initialSdgId >= 1 && initialSdgId <= 17 ? initialSdgId : 6;
	const [sdgs, setSdgs] = useState<Array<{ id: number; title: string }>>([]);
	const [sdgLoading, setSdgLoading] = useState(true);
	const [form, setForm] = useState({
		title: "",
		sdgId: String(defaultSdg),
		category: "Water Conservation" as typeof categories[number],
		description: "",
		problem: "",
		objective: "",
		solution: "",
		location: "",
		teamSize: "",
		startDate: toLocalDateInput(new Date(Date.now() + 86_400_000)),
		endDate: toLocalDateInput(new Date(Date.now() + 90 * 86_400_000)),
		skillsRequired: "",
		expectedImpact: "",
	});
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	useEffect(() => {
		let active = true;
		getSDGs().then((items) => {
			if (!active) return;
			const options = items.map(({ id, title }) => ({ id, title }));
			setSdgs(options);
			setForm((current) => options.some((sdg) => String(sdg.id) === current.sdgId) ? current : { ...current, sdgId: String(options[0]?.id ?? "") });
		})
			.catch((cause) => { if (active) setError(getApiError(cause, "Published SDGs could not be loaded.")); })
			.finally(() => { if (active) setSdgLoading(false); });
		return () => { active = false; };
	}, []);

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setLoading(true);
		setError("");
		try {
			if (form.startDate >= form.endDate) throw new Error("The end date must be later than the start date.");
			const skillsRequired = [...new Set(form.skillsRequired.split(",").map((skill) => skill.trim()).filter(Boolean))];
			if (!skillsRequired.length) throw new Error("Add at least one required skill, separated by commas.");
			const objective = form.objective.trim();
			const project = await createProject({
				title: form.title.trim(),
				description: form.description.trim(),
				problem: form.problem.trim(),
				objective,
				solution: form.solution.trim(),
				teamSize: Number(form.teamSize),
				skillsRequired,
				expectedImpact: form.expectedImpact.trim(),
				objectives: [objective],
				category: form.category,
				sdgNumbers: [Number(form.sdgId)],
				location: form.location.trim(),
				startDate: new Date(`${form.startDate}T00:00:00`).toISOString(),
				endDate: new Date(`${form.endDate}T00:00:00`).toISOString(),
			});
			onCreated(project);
			onClose();
		} catch (cause) {
			setError(getApiError(cause, "Unable to submit the project. Sign in and try again."));
		} finally {
			setLoading(false);
		}
	}

	return <ModalShell title="Propose an impact project" onClose={onClose}>
		<form onSubmit={submit} className="max-h-[78vh] space-y-4 overflow-y-auto pr-1">
			<p className="rounded-xl bg-[#f1f8f3] p-3 text-xs leading-5 text-[#52655a]">New projects are saved as pending and appear publicly after admin review. The owner is added to the project team automatically.</p>
			<Field label="Project title"><input required minLength={3} maxLength={150} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className={inputClass} placeholder="Smart Water Conservation System" /></Field>
			<div className="grid gap-4 sm:grid-cols-2">
				<Field label="SDG"><select required disabled={sdgLoading || !sdgs.length} value={sdgs.some((sdg) => String(sdg.id) === form.sdgId) ? form.sdgId : String(sdgs[0]?.id ?? "")} onChange={(event) => setForm({ ...form, sdgId: event.target.value })} className={inputClass}>{sdgs.map((sdg) => <option key={sdg.id} value={sdg.id}>SDG {sdg.id} - {sdg.title}</option>)}</select></Field>
				<Field label="Category"><select required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value as typeof categories[number] })} className={inputClass}>{categories.map((category) => <option key={category}>{category}</option>)}</select></Field>
			</div>
			<Field label="Description"><textarea required minLength={10} maxLength={5000} rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className={`${inputClass} h-auto py-3`} placeholder="A project to identify and reduce water wastage in colleges." /></Field>
			<Field label="Problem"><textarea required minLength={10} maxLength={5000} rows={3} value={form.problem} onChange={(event) => setForm({ ...form, problem: event.target.value })} className={`${inputClass} h-auto py-3`} placeholder="Water is wasted because of leaking taps and improper usage." /></Field>
			<Field label="Objective"><textarea required minLength={3} maxLength={500} rows={2} value={form.objective} onChange={(event) => setForm({ ...form, objective: event.target.value })} className={`${inputClass} h-auto py-3`} placeholder="Reduce water wastage and promote awareness." /></Field>
			<Field label="Solution"><textarea required minLength={10} maxLength={5000} rows={3} value={form.solution} onChange={(event) => setForm({ ...form, solution: event.target.value })} className={`${inputClass} h-auto py-3`} placeholder="Identify leaks, report problems and track water usage." /></Field>
			<div className="grid gap-4 sm:grid-cols-2">
				<Field label="Location"><input required minLength={2} maxLength={200} value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} className={inputClass} placeholder="College campus" /></Field>
				<Field label="Team size (students)"><input required type="number" min={1} max={500} step={1} value={form.teamSize} onChange={(event) => setForm({ ...form, teamSize: event.target.value })} className={inputClass} placeholder="5" /></Field>
			</div>
			<div className="grid gap-4 sm:grid-cols-2">
				<Field label="Start date"><input required type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} className={inputClass} /></Field>
				<Field label="End date"><input required type="date" value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} className={inputClass} /></Field>
			</div>
			<Field label="Skills required"><input required maxLength={1000} value={form.skillsRequired} onChange={(event) => setForm({ ...form, skillsRequired: event.target.value })} className={inputClass} placeholder="React, Node.js, MongoDB" /><span className="mt-1 block text-xs font-normal text-[#78857d]">Separate skills with commas.</span></Field>
			<Field label="Expected impact"><textarea required minLength={3} maxLength={2000} rows={2} value={form.expectedImpact} onChange={(event) => setForm({ ...form, expectedImpact: event.target.value })} className={`${inputClass} h-auto py-3`} placeholder="Reduce water wastage" /></Field>
			{error && <p role="alert" className="rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}
			<div className="flex justify-end gap-3 border-t border-[#e7eee9] pt-4"><button type="button" onClick={onClose} className="btn-secondary">Cancel</button><button disabled={loading || sdgLoading || sdgs.length === 0} className="btn-primary">{loading ? "Submitting..." : sdgLoading ? "Loading SDGs..." : "Submit for review"}</button></div>
		</form>
	</ModalShell>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
	return <label className="block text-sm font-bold text-[#405349]"><span className="mb-2 block">{label}</span>{children}</label>;
}

const inputClass = "h-11 w-full rounded-xl border border-[#d9e5dc] bg-white px-3 text-sm outline-none focus:border-[#78ad84]";

function toLocalDateInput(date: Date) {
	const offset = date.getTimezoneOffset();
	return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
}
