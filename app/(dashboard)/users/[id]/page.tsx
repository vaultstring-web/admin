import { redirect } from 'next/navigation';
import { ROUTES } from '@/lib/constants';

/** Deep-link support for dashboard and cross-page user references. */
export default async function UserDetailRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`${ROUTES.USERS}?userId=${encodeURIComponent(id)}`);
}
