import CustomerProfilePageClient from "@/features/profile/components/CustomerProfilePageClient";

// Protected client-gated route (CustomerRouteGuard drops children while checking session); opt out of Next.js instant-navigation validation.
export const instant = false;

export default function ProfilePage() {
  return <CustomerProfilePageClient />;
}
