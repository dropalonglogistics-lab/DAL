import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

const ALLOWED_PUBLIC_ROLES = new Set(['user', 'rider', 'errand_worker', 'driver']);

function sanitizePublicRole(rawRole: string | null): string {
    if (rawRole && ALLOWED_PUBLIC_ROLES.has(rawRole)) {
        return rawRole;
    }
    return 'user';
}

function getSafeNextPath(nextParam: string | null, fallback = '/profile'): string {
    if (!nextParam) return fallback;
    if (nextParam.startsWith('/') && !nextParam.startsWith('//') && !nextParam.startsWith('/\\')) {
        return nextParam;
    }
    return fallback;
}

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const requestedRole = sanitizePublicRole(searchParams.get('role'));
    const nextPath = getSafeNextPath(searchParams.get('next'), '/profile');
    const origin = request.nextUrl.origin;

    if (code) {
        const supabase = await createClient();
        const { error } = await supabase.auth.exchangeCodeForSession(code);

        if (!error) {
            const { data: { user } } = await supabase.auth.getUser();

            if (user) {
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('id')
                    .eq('id', user.id)
                    .maybeSingle();

                if (!profile) {
                    await supabase.from('profiles').upsert({
                        id: user.id,
                        full_name: user.user_metadata?.full_name || 'Member',
                        email: user.email,
                        role: requestedRole,
                        is_admin: false,
                        avatar_url: user.user_metadata?.avatar_url || '',
                        onboarding_completed: false,
                    });

                    if (user.email && process.env.NEXT_PUBLIC_SITE_URL) {
                        try {
                            fetch(`${process.env.NEXT_PUBLIC_SITE_URL}/api/notifications/email`, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                    to: user.email,
                                    template: 'welcome',
                                    userId: user.id,
                                    data: { name: user.user_metadata?.full_name || 'Member' },
                                }),
                            }).catch(console.error);
                        } catch (e) {
                            console.error('Failed to trigger welcome email:', e);
                        }
                    }
                }

                return NextResponse.redirect(`${origin}${nextPath}`);
            }
        }
    }

    return NextResponse.redirect(`${origin}/auth/auth-error`);
}
