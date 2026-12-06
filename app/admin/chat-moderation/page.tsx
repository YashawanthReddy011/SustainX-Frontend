import { redirect } from "next/navigation";

export default function LegacyChatModerationPage() {
	redirect("/admin/communication?section=reports");
}
