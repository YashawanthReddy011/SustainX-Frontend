"use client";

import axios from "axios";
import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import api from "../../lib/api";

export default function ResetPasswordPage() {
	const [email, setEmail] = useState("");
	const [code, setCode] = useState("");
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);
	const [message, setMessage] = useState("");
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	useEffect(() => setEmail(sessionStorage.getItem("sustainx_password_reset_email") || ""), []);

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError("");
		if (password !== confirmPassword) { setError("Passwords do not match."); return; }
		setLoading(true);
		try {
			const { data } = await api.post<{ message?: string }>("/auth/reset-password", { email, code, password });
			setMessage(data.message || "Password reset. You can sign in now.");
			sessionStorage.removeItem("sustainx_password_reset_email");
		} catch (cause: unknown) {
			const response = axios.isAxiosError<{ error?: string }>(cause) ? cause.response : undefined;
			setError(response?.data?.error || "The code is invalid or expired. Request a new code and try again.");
		} finally {
			setLoading(false);
		}
	}

	return (
		<main className="min-h-[calc(100vh-72px)] bg-[#f5f8f6] px-4 py-12">
			<section className="sustain-card mx-auto max-w-lg p-7 md:p-9">
				<p className="text-xs font-black uppercase tracking-widest text-[#478253]">ACCOUNT RECOVERY</p>
				<h1 className="mt-3 text-2xl font-black text-[#173526]">Choose a new password</h1>
				{message ? <p role="status" className="mt-6 rounded-xl bg-[#eaf7ed] p-4 text-sm text-[#245c35]">{message}</p> : (
					<form onSubmit={submit} className="mt-7 space-y-4">
						<label className="block text-sm font-bold text-[#405349]">
							Email address
							<input type="email" required maxLength={254} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[#d8e4dc] bg-white px-4 text-sm" />
						</label>
						<label className="block text-sm font-bold text-[#405349]">
							Six-digit code
							<input type="text" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} className="mt-2 h-12 w-full rounded-xl border border-[#d8e4dc] bg-white px-4 text-sm tracking-[0.3em]" />
						</label>
						<div>
							<label htmlFor="new-password" className="block text-sm font-bold text-[#405349]">New password</label>
							<div className="relative mt-2">
								<input id="new-password" type={showPassword ? "text" : "password"} required minLength={12} maxLength={128} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 w-full rounded-xl border border-[#d8e4dc] bg-white px-4 pr-12 text-sm" />
								<button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide new password" : "Show new password"} aria-pressed={showPassword} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-[#748179] hover:text-[#0f5132] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#478253]">
									{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
								</button>
							</div>
						</div>
						<div>
							<label htmlFor="confirm-password" className="block text-sm font-bold text-[#405349]">Confirm password</label>
							<div className="relative mt-2">
								<input id="confirm-password" type={showConfirmPassword ? "text" : "password"} required minLength={12} maxLength={128} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="h-12 w-full rounded-xl border border-[#d8e4dc] bg-white px-4 pr-12 text-sm" />
								<button type="button" onClick={() => setShowConfirmPassword((visible) => !visible)} aria-label={showConfirmPassword ? "Hide confirmed password" : "Show confirmed password"} aria-pressed={showConfirmPassword} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-[#748179] hover:text-[#0f5132] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#478253]">
									{showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
								</button>
							</div>
						</div>
						{error && <p role="alert" className="rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}
						<button disabled={loading} className="btn-primary w-full justify-center">{loading ? "Updating…" : "Verify code and update password"}</button>
					</form>
				)}
				<p className="mt-6 text-center text-sm text-[#748179]"><Link href="/forgot-password" className="font-bold text-[#0f5132]">Request a new code</Link><span className="mx-2">·</span><Link href="/login" className="font-bold text-[#0f5132]">Back to sign in</Link></p>
			</section>
		</main>
	);
}
