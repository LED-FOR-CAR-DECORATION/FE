import UserDetailPage from "@/features/managed-users/components/UserDetailPage";

export const instant = false;

export default async function UserDetailRoute({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  return <UserDetailPage userId={userId} />;
}

