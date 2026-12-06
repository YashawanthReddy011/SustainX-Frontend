import { redirect } from "next/navigation";

export default function StudentCommunityChatRoute() {
	redirect("/chat?community=1");
}
