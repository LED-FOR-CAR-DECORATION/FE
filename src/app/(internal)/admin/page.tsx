import { redirect } from "next/navigation";
import { ROUTES } from "@/config/routes";

// This page only redirects, so it has no UI to validate for instant navigation; same opt-out as the other admin pages.
export const instant = false;

/** The admin overview was removed; old links and bookmarks to /admin open system monitoring. */
export default function AdminPage() {
  redirect(ROUTES.admin.monitoring);
}
