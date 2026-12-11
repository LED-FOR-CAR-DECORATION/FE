import SystemMonitoringPage from "@/features/monitoring/components/SystemMonitoringPage";

// Client-only page (live polling, charts); same opt-out as the other admin pages.
export const instant = false;

export default function AdminMonitoringPage() {
  return <SystemMonitoringPage />;
}
