"use client";

import type { ReactNode } from "react";
import "./admin.css";
import AdminFrame from "../../components/admin/AdminFrame";
import AdminGuard from "../../components/admin/AdminGuard";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminGuard><AdminFrame>{children}</AdminFrame></AdminGuard>;
}
