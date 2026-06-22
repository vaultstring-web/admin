import { redirect } from 'next/navigation';
import { ROUTES } from '@/lib/constants';

/** Legacy route — consolidated into /activity */
export default function AuditPage() {
  redirect(ROUTES.ACTIVITY);
}
