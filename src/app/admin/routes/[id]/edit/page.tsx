import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import { isAdmin } from '@/utils/supabase/admin-check';
import EditRouteClient from './EditRouteClient';

export const dynamic = 'force-dynamic';

export default async function EditRoutePage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const admin = await isAdmin();
    if (!admin) {
        redirect('/profile');
    }

    const { id } = await params;
    const supabase = await createClient();

    const { data: route } = await supabase
        .from('routes')
        .select('*')
        .eq('id', id)
        .maybeSingle();

    if (!route) {
        return (
            <div style={{ maxWidth: '560px', margin: '64px auto', padding: '32px', background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', textAlign: 'center' }}>
                <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', margin: '0 0 8px' }}>Route Not Found</h1>
                <p style={{ color: 'var(--text-secondary)', margin: '0 0 20px' }}>
                    This route may have been deleted or the link is invalid.
                </p>
                <Link href="/admin/all-routes" className="btn-premium">
                    Back to All Routes
                </Link>
            </div>
        );
    }

    return <EditRouteClient routeData={route} />;
}
