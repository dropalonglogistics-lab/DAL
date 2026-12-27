import { createClient } from '@/utils/supabase/server';
import SearchPageClient from './SearchPageClient';

export const dynamic = 'force-dynamic';

export default async function SearchPage() {
    const supabase = await createClient();

    // Fetch featured routes using select('*') so v1/v2 column renames never break the query
    const { data: featured } = await supabase
        .from('routes')
        .select('*')
        .eq('is_featured', true)
        .limit(6);

    let initialRoutes = featured ?? [];

    // Fallback to the first 6 approved routes if none are marked is_featured
    if (initialRoutes.length === 0) {
        const { data: fallback } = await supabase
            .from('routes')
            .select('*')
            .limit(6);
        initialRoutes = fallback ?? [];
    }

    return <SearchPageClient featuredRoutes={initialRoutes} />;
}
