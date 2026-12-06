"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  Activity,
  Users,
  Flag,
  FolderKanban,
  Target,
  BarChart3,
  LogOut,
  Leaf,
  TreePine,
  MessageSquare,
  Trophy,
  BadgeCheck,
  Globe2,
  Award,
  Map,
  Tags,
  ShieldAlert,
} from "lucide-react";
import api from "../../lib/admin/api";

const menuGroups = [
  {
    title: "MAIN",
    items: [
      { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
      { name: "Activities", href: "/admin/activities", icon: Activity },
      { name: "EcoGuard Review", href: "/admin/environmental", icon: TreePine },
      { name: "Users", href: "/admin/users", icon: Users },
    ],
  },
  {
    title: "COMMUNITY",
    items: [
      { name: "Community Overview", href: "/admin/community", icon: Globe2 },
      { name: "Community Reports", href: "/admin/reports", icon: Flag },
      { name: "Report Categories", href: "/admin/community/categories", icon: Tags },
      { name: "Community Activities", href: "/admin/community/activities", icon: Activity },
      { name: "Volunteer Management", href: "/admin/community/volunteers", icon: Users },
      { name: "Community Impact Map", href: "/admin/community/impact-map", icon: Map },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      { name: "Challenges", href: "/admin/challenges", icon: Trophy },
      { name: "Projects", href: "/admin/projects", icon: FolderKanban },
      { name: "Project Evidence", href: "/admin/project-evidence", icon: BadgeCheck },
      { name: "Points & Badges", href: "/admin/rewards", icon: Award },
      { name: "SDGs", href: "/admin/sdgs", icon: Target },
      { name: "Certificates", href: "/admin/certificates", icon: Award },
      { name: "Frontend Pages", href: "/admin/pages", icon: Globe2 },
      { name: "Manage Home", href: "/admin/pages/home", icon: Globe2 },
    ],
  },
  {
    title: "COMMUNICATION",
    items: [
      { name: "Communication Overview", href: "/admin/communication?section=overview", icon: MessageSquare },
      { name: "All Conversations", href: "/admin/communication?section=conversations", icon: MessageSquare },
      { name: "Group Management", href: "/admin/communication?section=groups", icon: Users },
      { name: "Message Reports", href: "/admin/communication?section=reports", icon: Flag },
      { name: "User Restrictions", href: "/admin/communication?section=restrictions", icon: ShieldAlert },
      { name: "File and Media Review", href: "/admin/communication?section=files", icon: FolderKanban },
      { name: "Moderation History", href: "/admin/communication?section=history", icon: BadgeCheck },
      { name: "Chat Settings", href: "/admin/communication?section=settings", icon: Tags },
    ],
  },
  {
    title: "INSIGHTS",
    items: [{ name: "Analytics", href: "/admin/analytics", icon: BarChart3 }],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  async function logout() {
    try { await api.post("/auth/logout"); } catch { /* Always clear the local session. */ }
    localStorage.removeItem("sustainx_user");
    localStorage.removeItem("sustainx_token");
    router.replace("/admin/login");
  }

  return (
    <aside className="admin-sidebar">
      <div className="sidebar-scroll">
        <div className="flex min-h-[70px] items-center gap-3 border-b border-white/10 px-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
            <Leaf size={21} />
          </div>

          <div>
            <div className="text-lg font-black">SustainX</div>
            <div className="text-[9px] font-bold tracking-[0.16em] text-[#a7c9b2]">
              ADMIN CONSOLE
            </div>
          </div>
        </div>

        <div className="p-4">
          {menuGroups.map((group) => (
            <div key={group.title} className="mb-7">
              <p className="mb-2 px-3 text-[10px] font-black tracking-[0.16em] text-[#789c85]">
                {group.title}
              </p>

              <nav className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const communicationSection = item.href.startsWith("/admin/communication?section=")
                    ? item.href.split("=")[1]
                    : null;
                  const active = communicationSection
                    ? pathname === "/admin/communication" && searchParams.get("section") === communicationSection
                    : pathname === item.href || (item.href !== "/community" && pathname.startsWith(`${item.href}/`));

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-bold transition ${
                        active
                          ? "bg-white/10 text-white shadow-inner"
                          : "text-[#bad2c2] hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <Icon
                        size={17}
                        className={active ? "text-[#8dcc94]" : "text-[#87a995]"}
                      />
                      <span className="flex-1">{item.name}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}

          <div className="border-t border-white/10 pt-5">
            <button
              onClick={() => void logout()}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-bold text-[#bad2c2] hover:bg-white/5 hover:text-white"
            >
              <LogOut size={17} />
              Logout
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
