"use client";

import { useAuth } from "../../hooks/useAuth";

export default function DemoDataBanner() {
	const { user, loading } = useAuth();
	if (loading || !user?.isDemo) return null;
	return <div role="status" className="border-b border-[#edcf82] bg-[#fff7dd] px-4 py-2 text-center text-xs font-bold text-[#77540a]">
		DEMO DATA — This account and its linked records are simulated. They do not count as verified real-world impact.
	</div>;
}
