import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * Checks whether a route field matches a user search phrase using flexible
 * case-insensitive substring and token matching.
 */
function matchesQuery(fields: Array<unknown>, query: string): boolean {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return true;

    const haystack = fields
        .map((value) => {
            if (!value) return '';
            if (typeof value === 'string') return value;
            if (Array.isArray(value)) {
                return value.map((item) => (typeof item === 'string' ? item : item?.location || item?.description || '')).join(' ');
            }
            return String(value);
        })
        .join(' ')
        .toLowerCase();

    if (!haystack) return false;
    if (haystack.includes(normalized)) return true;

    // Fallback: match if all significant words (>= 2 chars) appear in the route text
    const tokens = normalized.split(/\s+/).filter((t) => t.length >= 2);
    return tokens.length > 0 && tokens.every((token) => haystack.includes(token));
}

// GET /api/routes/search?from=&to= — PUBLIC, resilient route search across v1 & v2 schemas
export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const from = (searchParams.get('from') || searchParams.get('start_location') || '').trim();
    const to = (searchParams.get('to') || searchParams.get('destination') || '').trim();

    const supabase = await createClient();

    // Fetch public routes using select('*') to stay resilient across v1/v2 column renames
    let { data: allRoutes, error: queryError } = await supabase
        .from('routes')
        .select('*')
        .limit(600);

    if (queryError) {
        return NextResponse.json({ error: queryError.message, routes: [] }, { status: 500 });
    }

    // Keep approved / verified / legacy-null-status routes, excluding explicitly rejected/pending ones
    const visibleRoutes = (allRoutes ?? []).filter((r: any) => {
        if (r.status) {
            return r.status === 'approved' || r.status === 'active' || r.status === 'verified';
        }
        return r.verified !== false;
    });

    const filtered = visibleRoutes.filter((route: any) => {
        const originFields = [
            route.origin,
            route.start_location,
            route.origin_area,
            route.name,
            route.route_title,
            route.stops_along_the_way,
        ];
        const destFields = [
            route.destination,
            route.destination_area,
            route.name,
            route.route_title,
            route.stops_along_the_way,
        ];

        if (from && to) {
            return matchesQuery(originFields, from) && matchesQuery(destFields, to);
        }
        if (from) {
            return matchesQuery(originFields, from);
        }
        if (to) {
            return matchesQuery(destFields, to);
        }
        return true;
    });

    // Sort alphabetically by route title/name
    filtered.sort((a: any, b: any) => {
        const nameA = (a.name || a.route_title || a.origin || a.start_location || '').toLowerCase();
        const nameB = (b.name || b.route_title || b.origin || b.start_location || '').toLowerCase();
        return nameA.localeCompare(nameB);
    });

    const limited = filtered.slice(0, 50);

    return NextResponse.json(
        { routes: limited, count: limited.length },
        { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=60' } }
    );
}
