"use client";

import axios from "axios";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, Leaf } from "lucide-react";
import api from "../../lib/api";
import { safeReturnPath } from "../../lib/return-path";
import { getAdminPortalLoginUrl, navigateToAdminPortalLogin } from "../../lib/admin-portal";

type AccountType = "STUDENT" | "COMMUNITY" | "ADMIN";
type RegisterErrorResponse = { details?: unknown; error?: unknown };

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null;
}

export default function RegisterPage() {
	const [accountType, setAccountType] = useState<AccountType>("STUDENT");
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);
	const [collegeName, setCollegeName] = useState("");
	const [department, setDepartment] = useState("");
	const [semester, setSemester] = useState("");
	const [studentId, setStudentId] = useState("");
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError("");
		if (accountType === "ADMIN") {
			setError("Admin accounts are provisioned through the authorized Admin Portal and cannot be self-registered.");
			return;
		}
		if (password !== confirmPassword) {
			setError("Passwords do not match.");
			return;
		}
		setLoading(true);
		try {
			const payload = {
				name,
				email,
				password,
				accountType,
				...(accountType === "STUDENT" ? {
					studentProfile: {
						collegeName,
						department,
						semester: Number(semester),
						studentId,
					},
				} : {}),
			};
			const { data } = await api.post<{ user?: Record<string, unknown> }>("/auth/register", payload);
			if (!data.user) throw new Error("Account created, but sign in could not be completed. Please sign in with your new account.");
			localStorage.setItem("sustainx_user", JSON.stringify(data.user));
			window.dispatchEvent(new Event("sustainx:auth-changed"));
			const requested = new URLSearchParams(window.location.search).get("next");
			window.location.href = safeReturnPath(requested);
		} catch (cause: unknown) {
			const response = axios.isAxiosError<RegisterErrorResponse>(cause) ? cause.response : undefined;
			const body = response?.data;
			const details = isRecord(body?.details) ? body.details : isRecord(body?.error) ? body.error : undefined;
			const fieldErrors = details?.fieldErrors;
			const firstFieldError = isRecord(fieldErrors)
				? Object.entries(fieldErrors).flatMap(([field, messages]) => {
					const message = Array.isArray(messages) ? messages.find((item) => typeof item === "string") : undefined;
					return typeof message === "string" ? [`${field}: ${message}`] : [];
				})[0]
				: undefined;
			const formErrors = details?.formErrors;
			const formError = Array.isArray(formErrors)
				? formErrors.find((item: unknown): item is string => typeof item === "string")
				: undefined;
			const apiError = typeof body?.error === "string" && body.error !== "Request failed."
				? body.error
				: undefined;
			const validationError = apiError || firstFieldError || formError;
			if (validationError) {
				setError(validationError);
			} else if (response && response.status >= 500) {
				const requestIdHeader = response.headers["x-request-id"];
				const requestId = typeof requestIdHeader === "string" ? requestIdHeader : undefined;
				setError(`The server could not create your account. Try again shortly.${requestId ? ` Reference: ${requestId}` : ""}`);
			} else if (!response) {
				setError("Could not reach the SustainX server. Check your connection and try again.");
			} else {
				setError("Unable to create your account. Check the form details and try again.");
			}
		} finally {
			setLoading(false);
		}
	}

	const inputClass = "mt-2 h-12 w-full rounded-xl border border-[#d8e4dc] bg-white px-4 text-sm";
	const labelClass = "block text-sm font-bold text-[#405349]";

	return (
		<main className="min-h-[calc(100vh-72px)] bg-[#f5f8f6] px-4 py-12">
			<section className="sustain-card mx-auto max-w-lg p-7 md:p-9">
				<div className="text-center">
					<div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0f5132] text-white"><Leaf size={26} /></div>
					<h1 className="mt-5 text-2xl font-black text-[#173526]">Create your account</h1>
					<p className="mt-2 text-sm text-[#748179]">Choose your account type to get the right sign-up form.</p>
				</div>

				<form onSubmit={submit} className="mt-7 space-y-4">
					<label className={labelClass}>Account type
						<select value={accountType} onChange={(event) => { setAccountType(event.target.value as AccountType); setError(""); }} className={inputClass}>
							<option value="STUDENT">Student</option>
							<option value="COMMUNITY">Public / Community</option>
							<option value="ADMIN">Admin</option>
						</select>
					</label>
						{accountType === "ADMIN" ? <div className="rounded-xl border border-[#d8e4dc] bg-[#f5f8f6] p-4"><p className="text-sm leading-6 text-[#52645a]">Admin accounts cannot be created through public registration.</p><a href={getAdminPortalLoginUrl()} onClick={(event) => { event.preventDefault(); navigateToAdminPortalLogin(); }} className="btn-primary mt-4 w-full justify-center">Continue to Admin Login<ArrowRight size={16} /></a></div> : <>
					<label className={labelClass}>Full name<input required minLength={2} maxLength={100} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className={inputClass} /></label>
					<label className={labelClass}>Email<input type="email" required maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} /></label>
					{accountType === "STUDENT" && <>
						<label className={labelClass}>College name<input required minLength={2} maxLength={150} autoComplete="organization" value={collegeName} onChange={(event) => setCollegeName(event.target.value)} placeholder="BNM Institute of Technology" className={inputClass} /></label>
						<label className={labelClass}>Department<input required minLength={2} maxLength={100} value={department} onChange={(event) => setDepartment(event.target.value)} placeholder="Computer Science" className={inputClass} /></label>
						<div className="grid gap-4 sm:grid-cols-2">
							<label className={labelClass}>Semester<input type="number" required min={1} max={12} step={1} value={semester} onChange={(event) => setSemester(event.target.value)} placeholder="3" className={inputClass} /></label>
							<label className={labelClass}>Student ID<input required minLength={2} maxLength={100} autoComplete="off" value={studentId} onChange={(event) => setStudentId(event.target.value)} placeholder="College-issued ID" className={inputClass} /></label>
						</div>
					</>}
					<label className={labelClass}>Password
						<div className="relative mt-2">
							<input type={showPassword ? "text" : "password"} required minLength={12} maxLength={128} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="h-12 w-full rounded-xl border border-[#d8e4dc] bg-white px-4 pr-12 text-sm" />
							<button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-[#748179] hover:text-[#0f5132] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#478253]">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
						</div>
						<span className="mt-1 block text-xs font-normal text-[#78857d]">Use at least 12 characters.</span>
					</label>
					<label className={labelClass}>Confirm password
						<div className="relative mt-2">
							<input type={showConfirmPassword ? "text" : "password"} required minLength={12} maxLength={128} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="h-12 w-full rounded-xl border border-[#d8e4dc] bg-white px-4 pr-12 text-sm" />
							<button type="button" onClick={() => setShowConfirmPassword((visible) => !visible)} aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"} aria-pressed={showConfirmPassword} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-[#748179] hover:text-[#0f5132] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#478253]">{showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
						</div>
					</label>
					{error && <p role="alert" className="rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}
					<button disabled={loading} className="btn-primary w-full justify-center">{loading ? "Creating account..." : "Create account"}<ArrowRight size={16} /></button>
					</>}
				</form>
				<p className="mt-6 text-center text-sm text-[#748179]">Already registered? <Link href="/login" className="font-bold text-[#0f5132]">Sign in</Link></p>
			</section>
		</main>
	);
}
