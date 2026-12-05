"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Save, UserRound } from "lucide-react";
import api from "../../lib/api";
import { useAuth } from "../../hooks/useAuth";
import { getApiError } from "../../services/platform.service";

type Profile = { name: string; email: string; role: string; avatarUrl?: string };

export default function SettingsPage() {
	const { isAuthenticated, loading: authLoading, refresh } = useAuth();
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [avatarUrl, setAvatarUrl] = useState("");
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");

	useEffect(() => {
		if (authLoading) return;
		if (!isAuthenticated) { setLoading(false); return; }
		api.get<Profile>("/users/me").then(({ data }) => { setName(data.name); setEmail(data.email); setAvatarUrl(data.avatarUrl ?? ""); })
			.catch((cause) => setError(getApiError(cause, "Unable to load your profile.")))
			.finally(() => setLoading(false));
	}, [authLoading, isAuthenticated]);

	async function save(event: FormEvent<HTMLFormElement>) {
		event.preventDefault(); setSaving(true); setError(""); setNotice("");
		try {
			await api.patch("/users/me", { name, avatarUrl });
			await refresh(); setNotice("Profile settings saved.");
		} catch (cause) { setError(getApiError(cause, "Unable to save your settings.")); }
		finally { setSaving(false); }
	}

	return <section className="section bg-[#f7faf7]"><div className="page-container max-w-3xl"><Link href="/dashboard" className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[#0f5132]"><ArrowLeft size={16} />Back to dashboard</Link><header className="mb-6"><div className="section-label"><UserRound size={14} />ACCOUNT SETTINGS</div><h1 className="mt-4 text-3xl font-black text-[#153426] sm:text-4xl">My profile</h1><p className="mt-2 text-sm leading-6 text-[#68776f]">Update the profile details shown on your SustainX account.</p></header>
		{!isAuthenticated && !authLoading ? <div className="sustain-card p-6 text-sm text-[#68776f]">Log in from the top navigation to manage your profile.</div> : loading ? <div className="sustain-card animate-pulse p-8 text-sm text-[#68776f]">Loading your account...</div> : <form onSubmit={save} className="sustain-card space-y-5 p-6 sm:p-8"><label className="block text-sm font-bold text-[#405349]">Display name<input required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[#d8e4dc] bg-white px-4 text-sm font-normal" /></label><label className="block text-sm font-bold text-[#405349]">Email address<input disabled value={email} readOnly className="mt-2 h-12 w-full rounded-xl border border-[#d8e4dc] bg-[#f4f7f5] px-4 text-sm font-normal text-[#829087]" /><span className="mt-1 block text-xs font-normal text-[#829087]">Your email is managed as your account sign-in and cannot be changed here.</span></label><label className="block text-sm font-bold text-[#405349]">Profile image URL (optional)<input type="url" maxLength={2000} value={avatarUrl} onChange={(event) => setAvatarUrl(event.target.value)} placeholder="https://..." className="mt-2 h-12 w-full rounded-xl border border-[#d8e4dc] bg-white px-4 text-sm font-normal" /></label>{error && <p role="alert" className="rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}{notice && <p role="status" className="rounded-xl bg-[#e8f5eb] p-3 text-sm text-[#28643a]">{notice}</p>}<div className="flex justify-end"><button disabled={saving} className="btn-primary"><Save size={16} />{saving ? "Saving..." : "Save profile"}</button></div></form>}</div></section>;
}
