"use client";

import axios from "axios";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import api from "../../../lib/admin/api";
import { normalizeReturnPath } from "../../../lib/admin/return-path";

type AdminUser = { id: string; name: string; email: string; role: "ADMIN" };

export default function AdminLoginPage() {
	const router = useRouter();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [accessKey, setAccessKey] = useState("");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	async function submitLogin(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setLoading(true);
		setError("");
		try {
			const { data } = await api.post<{ user?: AdminUser }>("/auth/login", { email, password, portal: "ADMIN", accessKey });
			if (data?.user?.role !== "ADMIN") {
				setError("Admin sign-in could not be completed. Check your details and try again.");
				return;
			}
			const user = data.user;
			localStorage.removeItem("sustainx_token");
			localStorage.setItem("sustainx_user", JSON.stringify(user));
			window.dispatchEvent(new Event("sustainx:auth-changed"));
			const requestedPath = normalizeReturnPath(new URLSearchParams(window.location.search).get("next"));
			const destination = requestedPath?.startsWith("/admin/") && requestedPath !== "/admin/login"
				? requestedPath
				: "/admin/dashboard";
			router.replace(destination);
		} catch (cause: unknown) {
			const response = axios.isAxiosError<{ retryAfterSeconds?: number; error?: string }>(cause) ? cause.response : undefined;
			if (response?.status === 429) {
				const seconds = Number(response.data?.retryAfterSeconds);
				const wait = seconds >= 60 ? `${Math.ceil(seconds / 60)} minute(s)` : `${Math.max(1, seconds)} seconds`;
				setError(`Too many attempts. Please try again in ${wait}.`);
				return;
			}
			setError(response?.data?.error || "Admin sign-in failed. Check your email, password and access key.");
		} finally {
			setLoading(false);
		}
	}

	return <main className="admin-content flex min-h-screen items-center justify-center px-4 py-10">
		<section className="admin-card w-full max-w-md p-7">
			<div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#e7f5ea] text-[#0f5132]"><ShieldCheck size={23} /></div>
			<p className="mt-5 text-xs font-black uppercase tracking-wider text-[#789087]">SUSTAINX ADMIN</p>
			<h1 className="mt-2 text-2xl font-black text-[#183529]">SustainX Admin Login</h1>
			<p className="mt-2 text-sm text-[#77847d]">Authorized administrators only.</p>
			<form onSubmit={submitLogin} className="mt-5 space-y-4">
				<label className="block text-sm font-bold text-[#405349]">Email address<input type="email" required autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-[#dce6df] px-3 text-sm" /></label>
				<label className="block text-sm font-bold text-[#405349]">Password<input type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-[#dce6df] px-3 text-sm" /></label>
				<label className="block text-sm font-bold text-[#405349]">Admin access key<input type="password" required maxLength={200} autoComplete="off" value={accessKey} onChange={(event) => setAccessKey(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-[#dce6df] px-3 text-sm" /></label>
				{error && <p role="alert" className="rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}
				<button disabled={loading} className="admin-btn-primary w-full justify-center">{loading ? "Signing in…" : "Sign in to Admin Dashboard"}<ArrowRight size={16} /></button>
			</form>
		</section>
	</main>;
}
