import {
	Users,
	Target,
	CheckCircle2,
} from "lucide-react";
import Link from "next/link";

import type { Project } from "../../types";
import DemoDataBadge from "../navigation/DemoDataBadge";

export default function ProjectCard({
	project,
	joined = false,
	joining = false,
	isAuthenticated = false,
	sdgNames = {},
	onJoin = () => undefined,
}: {
	project: Project;
	joined?: boolean;
	joining?: boolean;
	isAuthenticated?: boolean;
	sdgNames?: Record<number, string>;
	onJoin?: () => void;
}) {
	const goalNumbers = project.sdgNumbers?.length ? project.sdgNumbers : [project.sdgId];
	const primaryGoal = goalNumbers[0];
	const loginPath = `/login?portal=STUDENT&next=${encodeURIComponent(`/projects/${encodeURIComponent(project.id)}?join=1`)}`;
	return (
		<div className="sustain-card sustain-card-hover overflow-hidden">
			<div className="relative h-48 overflow-hidden bg-[#dcefe2]">
				{project.isDemo && <DemoDataBadge className="absolute right-4 top-4 z-10" />}
				{project.imageUrl ? (
					<img
						src={project.imageUrl}
						alt={project.title}
						className="h-full w-full object-cover transition duration-500 hover:scale-105"
					/>
				) : (
					<div className="flex h-full items-center justify-center bg-gradient-to-br from-[#0f5132] to-[#5b9f55] text-white">
						<Target size={48} strokeWidth={1.4} />
					</div>
				)}

				<Link href={`/sdgs/${primaryGoal}`} className="absolute left-4 top-4 max-w-[90%] truncate rounded-full bg-white/90 px-3 py-1.5 text-xs font-bold text-[#0f5132] backdrop-blur hover:underline">
					SDG {primaryGoal}{sdgNames?.[primaryGoal] ? ` · ${sdgNames[primaryGoal]}` : ""}{goalNumbers.length > 1 ? ` +${goalNumbers.length - 1}` : ""}
				</Link>
			</div>

			<div className="p-5">
				<Link href={`/projects/${project.id}`} className="group/title">
					<h3 className="text-lg font-extrabold text-[#173526] group-hover/title:text-[#0f5132]">
						{project.title}
					</h3>
				</Link>

				<p className="mt-2 line-clamp-3 text-sm leading-6 text-[#69776f]">
					{project.description}
				</p>

				<div className="mt-4 flex flex-wrap items-center gap-2">
					<span className="rounded-full bg-[#edf6ef] px-2.5 py-1 text-[11px] font-bold text-[#316143]">{project.computedStatus ?? project.status ?? "PENDING"}</span>
					{project.category && <span className="rounded-full bg-[#f2f4f2] px-2.5 py-1 text-[11px] font-bold text-[#68776f]">{project.category}</span>}
				</div>

				<div className="mt-5 flex items-center justify-between gap-3 border-t border-[#e8eee9] pt-4">
					<div className="flex items-center gap-3 text-xs font-semibold text-[#78867e]">
						{(project.participantCount ?? project.members) !== undefined && (
							<span className="flex items-center gap-1">
								<Users size={14} />
								{project.participantCount ?? project.members} approved participants
							</span>
						)}

						{project.progress !== undefined && (
							<span className="flex items-center gap-1">
								<CheckCircle2 size={14} />
								{project.progress}%
							</span>
						)}
					</div>

					<Link href={`/projects/${encodeURIComponent(project.id)}`} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0f5132] px-3 py-2 text-xs font-bold text-white hover:bg-[#0b4229]">View project <span aria-hidden="true">→</span></Link>
				</div>
				{isAuthenticated && project.computedStatus === "ACTIVE" && (!joined || project.membershipStatus === "INVITED") ? <button type="button" disabled={joining} onClick={onJoin} className="mt-3 w-full rounded-lg border border-[#c8dccd] px-3 py-2.5 text-sm font-bold text-[#0f5132] hover:bg-[#edf7f0] disabled:cursor-default">{joining ? "Saving..." : project.membershipStatus === "INVITED" ? "Accept invitation" : "Request to join"}</button> : isAuthenticated && joined ? <p className="mt-3 rounded-lg bg-[#f3f7f4] px-3 py-2.5 text-center text-xs font-bold text-[#738178]">{project.membershipStatus === "PENDING" ? "Join request awaiting approval" : "You are an approved participant"}</p> : !isAuthenticated && project.computedStatus === "ACTIVE" ? <Link href={loginPath} className="mt-3 block rounded-lg border border-[#c8dccd] px-3 py-2.5 text-center text-sm font-bold text-[#0f5132] hover:bg-[#edf7f0]">Log in to join this project</Link> : null}

				{project.progress !== undefined && (
					<div className="mt-4">
						<div className="mb-1 flex justify-between text-xs font-bold text-[#7a8980]">
							<span>Progress</span>
							<span>{project.progress}%</span>
						</div>

						<div className="h-2 overflow-hidden rounded-full bg-[#e7eee9]">
							<div
								className="h-full rounded-full bg-[#4e9a52]"
								style={{ width: `${project.progress}%` }}
							/>
						</div>
					</div>
				)}
			</div>
		</div>
	);
}
