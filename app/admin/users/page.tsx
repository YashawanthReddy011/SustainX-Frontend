"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { MoreHorizontal, Search, Shield, UserCheck, Users, X } from "lucide-react";
import DemoDataBadge from "../../../components/navigation/DemoDataBadge";
import { adminError, createAdminUser, getAdminUsers, updateAdminUser, type AdminUser } from "../../../lib/admin/admin.service";

type NonAdminRole = Exclude<AdminUser["role"], "ADMIN">;

export default function UsersPage() {
	const [users, setUsers] = useState<AdminUser[]>([]);
	const [search, setSearch] = useState("");
	const [role, setRole] = useState("ALL");
	const [creating, setCreating] = useState(false);
	const [initialNewRole, setInitialNewRole] = useState<NonAdminRole>("STUDENT");
	const [selected, setSelected] = useState<AdminUser | null>(null);
	const [editRole, setEditRole] = useState<AdminUser["role"]>("STUDENT");
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");

	useEffect(() => {
		getAdminUsers().then(setUsers).catch((cause) => setError(adminError(cause, "Unable to load user accounts.")));
	}, []);

	const filtered = useMemo(() => users.filter((user) =>
		(role === "ALL" || user.role === role) && `${user.name} ${user.email}`.toLowerCase().includes(search.toLowerCase()),
	), [users, search, role]);
	const activeCount = users.filter((user) => user.status === "ACTIVE").length;
	const otherRoles = users.filter((user) => user.role !== "STUDENT").length;

	async function add(input: Pick<AdminUser, "name" | "email"> & { role: NonAdminRole } & Partial<Pick<AdminUser, "phoneNumber" | "department">> & { password: string }) {
		try {
			const user = await createAdminUser(input);
			setUsers((items) => [user, ...items]);
			setCreating(false);
			setError("");
		} catch (cause) {
			const message = adminError(cause, "Unable to add this user.");
			setError(message);
			throw new Error(message);
		}
	}

	async function updateSelected(input: Partial<Pick<AdminUser, "role" | "status">>) {
		if (!selected) return;
		setSaving(true);
		setError("");
		try {
			const updated = await updateAdminUser(selected.id, input);
			setUsers((items) => items.map((item) => item.id === updated.id ? updated : item));
			setSelected(updated);
			setEditRole(updated.role);
		} catch (cause) {
			setError(adminError(cause, "Unable to update this user."));
		} finally {
			setSaving(false);
		}
	}

	function openUser(user: AdminUser) {
		setSelected(user);
		setEditRole(user.role);
	}

	return <main className="admin-content"><div className="page-container">
		<header className="mb-7"><p className="text-xs font-black uppercase tracking-wider text-[#789087]">USER MANAGEMENT</p><h1 className="mt-2 text-3xl font-black text-[#183529]">Users</h1><p className="mt-2 text-sm text-[#77847d]">Review accounts, manage roles and suspend access.</p></header>
		{error && <p role="alert" className="mb-4 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}
		<div className="grid gap-4 sm:grid-cols-3"><UserStat icon={Users} value={users.length} label="Total users" /><UserStat icon={UserCheck} value={activeCount} label="Active users" /><UserStat icon={Shield} value={otherRoles} label="Community / admin" /></div>
		<section className="admin-card mt-5 overflow-hidden"><div className="flex flex-col gap-3 border-b border-[#e5ebe7] p-4 md:flex-row"><div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8a968f]" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search users..." aria-label="Search users" className="h-10 w-full rounded-xl border border-[#dce6df] pl-9 pr-3 text-sm outline-none focus:border-[#75a77f]" /></div><select value={role} onChange={(event) => setRole(event.target.value)} aria-label="Filter users by account type" className="h-10 rounded-xl border border-[#dce6df] bg-white px-3 text-sm"><option value="ALL">All account types</option><option value="STUDENT">Students</option><option value="COMMUNITY">Public / Community</option><option value="ADMIN">Admins</option></select><button onClick={() => { setInitialNewRole("STUDENT"); setCreating(true); }} className="admin-btn-secondary">+ Add user</button></div>
			<div className="admin-table-wrapper"><table className="admin-table"><thead><tr><th>User</th><th>Account type</th><th>Points</th><th>Activities</th><th>Status</th><th /></tr></thead><tbody>{filtered.map((user) => <tr key={user.id}><td><div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e4f2e7] text-xs font-black text-[#0f5132]">{user.name.charAt(0).toUpperCase()}</div><div><p className="font-black text-[#30483b]">{user.name}</p>{user.isDemo && <DemoDataBadge className="mt-1" /> }<p className="mt-1 text-[10px] text-[#87938c]">{user.email}</p></div></div></td><td><span className="rounded-lg bg-[#edf3ef] px-2 py-1 text-[10px] font-black text-[#53645a]">{user.role === "COMMUNITY" ? "Public / Community" : user.role === "ADMIN" ? "Admin" : "Student"}</span></td><td className="font-black">{user.points.toLocaleString()}</td><td>{user.activities}</td><td><span className={`admin-status ${user.status === "ACTIVE" ? "status-verified" : "status-pending"}`}>{user.status}</span></td><td><button aria-label={`Manage ${user.name}`} onClick={() => openUser(user)} className="rounded-lg p-2 text-[#78867e] hover:bg-[#f0f4f1]"><MoreHorizontal size={17} /></button></td></tr>)}</tbody></table></div>
			{filtered.length === 0 && <p className="p-6 text-center text-sm text-[#7b8881]">No users match the selected role and search.</p>}
		</section>
	</div>
	{creating && <AddUserModal initialRole={initialNewRole} onClose={() => setCreating(false)} onAdd={add} />}
	{selected && <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#082f1e]/60 p-4"><section role="dialog" aria-modal="true" aria-labelledby="user-dialog-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase text-[#829087]">ACCOUNT MANAGEMENT</p><h2 id="user-dialog-title" className="mt-1 text-xl font-black text-[#183529]">{selected.name}</h2></div><button aria-label="Close" onClick={() => setSelected(null)} className="rounded-lg bg-[#f1f4f2] p-2"><X size={18} /></button></div><dl className="mt-5 space-y-3 text-sm"><Detail label="Email" value={selected.email} />{selected.phoneNumber && <Detail label="Phone" value={selected.phoneNumber} />}{selected.department && <Detail label="Department" value={selected.department} />}{selected.role === "ADMIN" && <Detail label="Permissions" value={selected.permissions?.join(", ") || "Full admin access"} />}<Detail label="Impact points" value={selected.points.toLocaleString()} /><Detail label="Activities submitted" value={String(selected.activities)} /><Detail label="Status" value={selected.status} /></dl><label className="mt-5 block text-sm font-bold text-[#405349]">Account type<select value={editRole} onChange={(event) => setEditRole(event.target.value as AdminUser["role"])} className="mt-2 h-11 w-full rounded-xl border border-[#dce6df] bg-white px-3"><option value="STUDENT">Student</option><option value="COMMUNITY">Public / Community</option>{selected.role === "ADMIN" && <option value="ADMIN">Admin</option>}</select></label><button disabled={saving || editRole === selected.role} onClick={() => void updateSelected({ role: editRole })} className="admin-btn-primary mt-3 w-full justify-center">{saving ? "Saving..." : "Save role"}</button><button disabled={saving} onClick={() => void updateSelected({ status: selected.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" })} className="mt-3 w-full rounded-xl border border-[#ead4d5] px-4 py-2.5 text-sm font-bold text-[#8e3740] hover:bg-[#fff5f5] disabled:opacity-60">{selected.status === "ACTIVE" ? "Suspend account" : "Reactivate account"}</button><p className="mt-3 text-xs leading-5 text-[#87938c]">The API prevents self-suspension and protects the last active administrator account.</p></section></div>}
	</main>;
}

function AddUserModal({ initialRole, onClose, onAdd }: { initialRole: NonAdminRole; onClose: () => void; onAdd: (input: Pick<AdminUser, "name" | "email"> & { role: NonAdminRole } & Partial<Pick<AdminUser, "phoneNumber" | "department">> & { password: string }) => Promise<void> }) {
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [phoneNumber, setPhoneNumber] = useState("");
	const [department, setDepartment] = useState("");
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [role, setRole] = useState<NonAdminRole>(initialRole);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError("");
		if (password !== confirmPassword) {
			setError("Passwords do not match.");
			return;
		}
		setLoading(true);
		try {
			await onAdd({
				name,
				email,
				password,
				role,
				...(phoneNumber.trim() ? { phoneNumber: phoneNumber.trim() } : {}),
				...(department.trim() ? { department: department.trim() } : {}),
			});
		} catch (cause) {
			setError(cause instanceof Error ? cause.message : "Unable to create this account.");
		} finally {
			setLoading(false);
		}
	}

	return <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#082f1e]/60 p-4"><form onSubmit={submit} className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-center justify-between"><h2 className="text-xl font-black text-[#183529]">Add user</h2><button type="button" aria-label="Close" onClick={onClose} className="rounded-lg bg-[#f1f4f2] p-2"><X size={18} /></button></div>
		<label className="mt-5 block text-sm font-bold text-[#405349]">Full name<input required minLength={2} maxLength={100} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className="mt-2 h-11 w-full rounded-xl border px-3" /></label>
		<label className="mt-4 block text-sm font-bold text-[#405349]">Email address<input type="email" required maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 h-11 w-full rounded-xl border px-3" /></label>
		<label className="mt-4 block text-sm font-bold text-[#405349]">Phone number <span className="font-normal text-[#87938c]">(optional)</span><input type="tel" maxLength={40} autoComplete="tel" value={phoneNumber} onChange={(event) => setPhoneNumber(event.target.value)} className="mt-2 h-11 w-full rounded-xl border px-3" /></label>
		<label className="mt-4 block text-sm font-bold text-[#405349]">Department <span className="font-normal text-[#87938c]">(optional)</span><input maxLength={100} value={department} onChange={(event) => setDepartment(event.target.value)} className="mt-2 h-11 w-full rounded-xl border px-3" /></label>
		<label className="mt-4 block text-sm font-bold text-[#405349]">Password<input type="password" required minLength={12} maxLength={128} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 h-11 w-full rounded-xl border px-3" /><span className="mt-1 block text-xs font-normal text-[#87938c]">Use at least 12 characters.</span></label>
		<label className="mt-4 block text-sm font-bold text-[#405349]">Confirm password<input type="password" required minLength={12} maxLength={128} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="mt-2 h-11 w-full rounded-xl border px-3" /></label>
		<fieldset className="mt-4"><legend className="mb-2 text-sm font-bold text-[#405349]">Account type</legend><div className="grid gap-3 sm:grid-cols-2"><AccountTypeOption value="STUDENT" selected={role} onChange={setRole} title="Student" description="Student account" /><AccountTypeOption value="COMMUNITY" selected={role} onChange={setRole} title="Public / Community" description="Community account" /></div></fieldset>
		{error && <p role="alert" className="mt-4 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}
		<p className="mt-3 text-xs leading-5 text-[#87938c]">Passwords are hashed by the backend. Admin accounts are provisioned once through authorized setup. Only a signed-in administrator can create student or community accounts here.</p>
		<div className="mt-5 flex justify-end gap-3"><button type="button" onClick={onClose} className="admin-btn-secondary">Cancel</button><button disabled={loading} className="admin-btn-primary">{loading ? "Creating..." : "Add user"}</button></div>
	</form></div>;
}

function AccountTypeOption({ value, selected, onChange, title, description }: {
	value: NonAdminRole;
	selected: NonAdminRole;
	onChange: (role: NonAdminRole) => void;
	title: string;
	description: string;
}) {
	const active = selected === value;
	return <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${active ? "border-[#0f5132] bg-[#edf6ef] ring-2 ring-[#0f5132]/10" : "border-[#d8e4dc] bg-white hover:border-[#91b79a]"}`}>
		<input type="radio" name="adminAddAccountType" value={value} checked={active} onChange={() => onChange(value)} className="mt-1 h-4 w-4 accent-[#0f5132]" />
		<span><span className="block text-sm font-extrabold text-[#173526]">{title}</span><span className="mt-1 block text-xs leading-5 text-[#748179]">{description}</span></span>
	</label>;
}

function UserStat({ icon: Icon, value, label }: { icon: typeof Users; value: number; label: string }) { return <div className="admin-card p-5"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e7f5ea] text-[#0f5132]"><Icon size={19} /></div><div className="mt-4 text-2xl font-black text-[#183529]">{value.toLocaleString()}</div><p className="mt-1 text-xs font-bold text-[#7b8881]">{label}</p></div>; }
function Detail({ label, value }: { label: string; value: string }) { return <div className="flex justify-between gap-4 border-b border-[#edf1ee] pb-3"><dt className="text-[#7b8881]">{label}</dt><dd className="text-right font-bold text-[#30483b]">{value}</dd></div>; }
