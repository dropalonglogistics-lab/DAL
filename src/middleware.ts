import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Validates that a redirect path is a safe relative internal URL (prevents open redirects).
 */
function getSafeNextPath(nextParam: string | null, fallback = '/profile'): string {
    if (!nextParam) return fallback;
    if (nextParam.startsWith('/') && !nextParam.startsWith('//') && !nextParam.startsWith('/\\')) {
        return nextParam;
    }
    return fallback;
}

export async function middleware(request: NextRequest) {
    let supabaseResponse = NextResponse.next({
        request,
    });

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll();
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
                    supabaseResponse = NextResponse.next({
                        request,
                    });
                    cookiesToSet.forEach(({ name, value, options }) =>
                        supabaseResponse.cookies.set(name, value, options)
                    );
                },
            },
        }
    );

    // IMPORTANT: Refresh session cookies
    const { data: { user } } = await supabase.auth.getUser();

    const { pathname, searchParams } = request.nextUrl;

    // 1. Temporarily hide Premium pages (keep code intact for later launch)
    if (
        pathname === '/premium' ||
        pathname.startsWith('/premium/') ||
        pathname === '/driver-premium' ||
        pathname.startsWith('/driver-premium/')
    ) {
        return NextResponse.redirect(new URL('/', request.url));
    }

    // 2. Disable /setup-admin unless explicitly enabled via environment variable
    if (pathname === '/setup-admin' || pathname.startsWith('/setup-admin/')) {
        if (process.env.ENABLE_ADMIN_SETUP !== 'true') {
            return NextResponse.redirect(new URL('/profile', request.url));
        }
    }

    // 2. Redirect logged-in users away from auth pages to safe ?next or /profile
    const authPages = ['/login', '/signup', '/auth/login', '/auth/register'];
    if (user && authPages.some((page) => pathname === page || pathname.startsWith(page + '/'))) {
        const destination = getSafeNextPath(searchParams.get('next'), '/profile');
        return NextResponse.redirect(new URL(destination, request.url));
    }

    // 3. Require authentication for protected routes
    const protectedPrefixes = ['/dashboard', '/profile', '/rider', '/errand', '/driver', '/business', '/admin', '/superadmin'];
    const isProtected = protectedPrefixes.some(
        (prefix) => pathname === prefix || pathname.startsWith(prefix + '/')
    );

    if (isProtected && !user) {
        const loginUrl = new URL('/login', request.url);
        loginUrl.searchParams.set('next', pathname);
        return NextResponse.redirect(loginUrl);
    }

    // 4. Enforce Admin & Superadmin role checks at the edge (defense-in-depth with layouts)
    const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
    const isSuperAdminRoute = pathname === '/superadmin' || pathname.startsWith('/superadmin/');

    if (user && (isAdminRoute || isSuperAdminRoute)) {
        const { data: profile } = await supabase
            .from('profiles')
            .select('is_admin, role')
            .eq('id', user.id)
            .maybeSingle();

        const isUserSuperAdmin = profile?.role === 'superadmin';
        const isUserAdmin = !!profile?.is_admin || profile?.role === 'admin' || isUserSuperAdmin;

        if (isSuperAdminRoute && !isUserSuperAdmin) {
            return NextResponse.redirect(new URL('/profile', request.url));
        }

        if (isAdminRoute && !isUserAdmin) {
            return NextResponse.redirect(new URL('/profile', request.url));
        }
    }

    return supabaseResponse;
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         * - public assets (svg, png, etc)
         */
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
};
