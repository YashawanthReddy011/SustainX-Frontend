export default function DemoDataBadge({ className = "" }: { className?: string }) {
	return <span className={`inline-flex items-center rounded-full border border-[#edcf82] bg-[#fff7dd] px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-[#77540a] ${className}`.trim()}>DEMO DATA</span>;
}
