import crypto from 'crypto';
import { serviceRoleClient } from '@/utils/api-helpers';

const GRAPH_API_VERSION = 'v21.0';

const TIERS = [
    { name: 'Community Member', min: 0, max: 499 },
    { name: 'Contributor', min: 500, max: 1499 },
    { name: 'Route Pioneer', min: 1500, max: 3999 },
    { name: 'Traffic Guardian', min: 4000, max: 9999 },
    { name: 'DAL Champion', min: 10000, max: Infinity },
];

function getTierName(points: number): string {
    return TIERS.find((t) => points >= t.min && points <= t.max)?.name || 'Community Member';
}

/**
 * Generates Nigerian phone number format variants (+234..., 234..., 0...)
 * so a WhatsApp sender (23480...) matches profiles stored in any format.
 */
function getPhoneVariants(rawPhone: string): string[] {
    const digits = rawPhone.replace(/[^0-9]/g, '');
    const variants = new Set<string>([digits, `+${digits}`]);
    if (digits.startsWith('234') && digits.length >= 13) {
        variants.add(`0${digits.slice(3)}`);
    } else if (digits.startsWith('0') && digits.length >= 11) {
        variants.add(`234${digits.slice(1)}`);
        variants.add(`+234${digits.slice(1)}`);
    }
    return Array.from(variants);
}

/**
 * Verifies Meta's X-Hub-Signature-256 HMAC header when WHATSAPP_APP_SECRET is set.
 */
export function verifyMetaSignature(rawBody: string, signatureHeader: string | null): boolean {
    const appSecret = process.env.WHATSAPP_APP_SECRET;
    if (!appSecret) return true; // Skip verification only if secret is not configured
    if (!signatureHeader || !signatureHeader.startsWith('sha256=')) return false;

    const expected = 'sha256=' + crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');
    const a = Buffer.from(signatureHeader);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
}

/**
 * Sends a text message back to a WhatsApp user via Meta WhatsApp Cloud API.
 */
export async function sendWhatsAppText(to: string, body: string): Promise<void> {
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

    if (!phoneNumberId || !accessToken) {
        console.warn('[WhatsApp Bot] Missing WHATSAPP_PHONE_NUMBER_ID or WHATSAPP_ACCESS_TOKEN. Reply not sent:', { to, body });
        return;
    }

    const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`;
    const res = await fetch(url, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to,
            type: 'text',
            text: { preview_url: false, body: body.slice(0, 4096) },
        }),
    });

    if (!res.ok) {
        const errText = await res.text();
        console.error('[WhatsApp Bot] Meta API send failed:', res.status, errText);
    }
}

function getHelpMenu(): string {
    return [
        '*Drop Along Logistics (DAL) Bot*',
        'Port Harcourt Transit & Delivery Assistant',
        '',
        '*Commands:*',
        '1. *Route Search:* Send `[Origin] to [Destination]`',
        '   Example: `Mile 1 to Garrison`',
        '2. *Live Road Alerts:* Send `alerts` or `alerts [area]`',
        '   Example: `alerts Aba Road`',
        '3. *Report Road Alert:* Send `report [area] - [details]`',
        '   Example: `report Rumuola - heavy traffic at flyover`',
        '4. *Track Order:* Send `track [reference]`',
        '   Example: `track EXP-1042`',
        '5. *Points & Tier:* Send `points` or `account`',
        '',
        'Reply *help* anytime to view this menu.',
    ].join('\n');
}

function matchesRouteText(fields: Array<unknown>, query: string): boolean {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const hay = fields
        .map((f) => {
            if (!f) return '';
            if (typeof f === 'string') return f;
            if (Array.isArray(f)) return f.map((x) => (typeof x === 'string' ? x : x?.location || '')).join(' ');
            return String(f);
        })
        .join(' ')
        .toLowerCase();
    if (hay.includes(q)) return true;
    const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
    return tokens.length > 0 && tokens.every((t) => hay.includes(t));
}

async function handleRouteSearch(from: string, to: string): Promise<string> {
    const supabase = serviceRoleClient();
    const { data: routes, error } = await supabase.from('routes').select('*').limit(500);
    if (error) {
        return 'Sorry, I could not search routes right now. Please try again shortly.';
    }

    const visible = (routes ?? []).filter((r: any) => !r.status || r.status === 'approved' || r.status === 'active');
    const matched = visible.filter((r: any) => {
        const originFields = [r.origin, r.start_location, r.origin_area, r.name, r.route_title, r.stops_along_the_way];
        const destFields = [r.destination, r.destination_area, r.name, r.route_title, r.stops_along_the_way];
        return matchesRouteText(originFields, from) && matchesRouteText(destFields, to);
    });

    if (matched.length === 0) {
        return [
            `No verified routes found from *${from}* to *${to}* yet.`,
            'Try shorter landmark names (e.g. `Mile 1 to Garrison`) or suggest this route on DAL.',
        ].join('\n');
    }

    const top = matched.slice(0, 3);
    const lines = [`*Routes: ${from} to ${to}* (${matched.length} found)`];

    top.forEach((r: any, idx: number) => {
        const title = r.name || r.route_title || `${r.origin || r.start_location} to ${r.destination}`;
        const fareMin = r.fare_min ?? r.fare_price_range_min;
        const fareMax = r.fare_max ?? r.fare_price_range_max;
        const timeMin = r.duration_minutes ?? r.estimated_travel_time_min;
        const vehicles = r.vehicle_type_used || r.vehicle_type || 'Keke / Bus';
        const fareStr = fareMin
            ? fareMax && fareMax !== fareMin
                ? `NGN ${Number(fareMin).toLocaleString()} - ${Number(fareMax).toLocaleString()}`
                : `NGN ${Number(fareMin).toLocaleString()}`
            : 'Varies';

        lines.push('');
        lines.push(`*${idx + 1}. ${title}*`);
        lines.push(`- Transport: ${vehicles}`);
        lines.push(`- Est. Fare: ${fareStr}`);
        if (timeMin) lines.push(`- Est. Time: ~${timeMin} mins`);
        if (r.detailed_directions) {
            lines.push(`- Directions: ${String(r.detailed_directions).slice(0, 160)}`);
        }
    });

    return lines.join('\n');
}

async function handleGetAlerts(areaFilter: string): Promise<string> {
    const supabase = serviceRoleClient();
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    let query = supabase
        .from('alerts')
        .select('type, area, severity, description, created_at')
        .gte('created_at', since)
        .order('created_at', { ascending: false })
        .limit(5);

    if (areaFilter) {
        query = query.ilike('area', `%${areaFilter}%`);
    }

    const { data: alerts, error } = await query;
    if (error) {
        return 'Could not load road alerts right now. Please try again shortly.';
    }

    if (!alerts || alerts.length === 0) {
        return areaFilter
            ? `No road alerts reported in *${areaFilter}* in the last 24 hours. Roads look clear.`
            : 'No active road alerts reported in the last 24 hours. Roads look clear.';
    }

    const header = areaFilter ? `*Road Alerts — ${areaFilter}*` : '*Latest Port Harcourt Road Alerts*';
    const lines = [header];
    alerts.forEach((a: any, idx: number) => {
        const sev = (a.severity || 'info').toUpperCase();
        const type = (a.type || 'Report').toUpperCase();
        lines.push('');
        lines.push(`${idx + 1}. *[${sev}] ${a.area || 'Port Harcourt'} (${type})*`);
        lines.push(String(a.description || 'No details provided.').slice(0, 180));
    });
    return lines.join('\n');
}

async function handleReportAlert(fromPhone: string, payload: string): Promise<string> {
    const sepMatch = payload.match(/^([^-:]+)[-:]\s*(.+)$/);
    if (!sepMatch) {
        return 'To report a road alert, use:\n`report [Area] - [Description]`\nExample: `report Aba Road - heavy traffic near Garrison`';
    }

    const area = sepMatch[1].trim();
    const description = sepMatch[2].trim();
    if (area.length < 2 || description.length < 5) {
        return 'Please include both an area name and a brief description of the road condition.';
    }

    const supabase = serviceRoleClient();
    const phoneVariants = getPhoneVariants(fromPhone);
    const { data: userProfile } = await supabase
        .from('profiles')
        .select('id')
        .in('phone', phoneVariants)
        .maybeSingle();

    const lowerDesc = description.toLowerCase();
    const type = lowerDesc.includes('accident')
        ? 'accident'
        : lowerDesc.includes('flood') || lowerDesc.includes('water')
          ? 'flooding'
          : lowerDesc.includes('police') || lowerDesc.includes('checkpoint')
            ? 'police'
            : 'traffic';
    const severity = type === 'accident' || type === 'police' ? 'critical' : 'warning';

    const { error } = await supabase.from('alerts').insert({
        area,
        description,
        type,
        severity,
        status: 'active',
        reported_by: userProfile?.id || null,
    });

    if (error) {
        console.error('[WhatsApp Bot] Alert insert error:', error.message);
        return 'Could not submit your road alert right now. Please try again shortly.';
    }

    return `Thank you. Your road alert for *${area}* has been posted live on DAL.`;
}

async function handleTrackOrder(reference: string): Promise<string> {
    const cleanRef = reference.trim();
    if (!cleanRef) {
        return 'Please provide your order reference.\nExample: `track EXP-1042`';
    }

    const supabase = serviceRoleClient();
    const { data: order, error } = await supabase
        .from('orders')
        .select('*')
        .or(`reference.ilike.%${cleanRef}%,id.eq.${cleanRef}`)
        .limit(1)
        .maybeSingle();

    if (error || !order) {
        return `No order found matching reference *${cleanRef}*. Please double-check the code and try again.`;
    }

    const status = String(order.status || 'pending').replace(/_/g, ' ').toUpperCase();
    const lines = [
        `*Order Tracking: ${order.reference || order.id}*`,
        `- Status: *${status}*`,
    ];
    if (order.pickup_address) lines.push(`- Pickup: ${order.pickup_address}`);
    if (order.dropoff_address || order.delivery_address) {
        lines.push(`- Drop-off: ${order.dropoff_address || order.delivery_address}`);
    }
    if (order.total_fee) {
        lines.push(`- Total Fee: NGN ${Number(order.total_fee).toLocaleString()}`);
    }
    return lines.join('\n');
}

async function handlePointsLookup(fromPhone: string): Promise<string> {
    const supabase = serviceRoleClient();
    const phoneVariants = getPhoneVariants(fromPhone);

    const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, points, city')
        .in('phone', phoneVariants)
        .maybeSingle();

    if (!profile) {
        return [
            'I could not find a DAL account linked to this WhatsApp number.',
            'Sign in on DAL and add your phone number in Profile/Settings to check your points here.',
        ].join('\n');
    }

    const pts = Number(profile.points || 0);
    const tier = getTierName(pts);
    return [
        `*DAL Account Summary*`,
        `- Name: ${profile.full_name || 'DAL Member'}`,
        `- Tier: *${tier}*`,
        `- Journey Points: *${pts.toLocaleString()} pts*`,
    ].join('\n');
}

/**
 * Main command router for incoming WhatsApp messages.
 */
export async function handleIncomingWhatsAppMessage(fromPhone: string, rawText: string): Promise<string> {
    const text = rawText.trim();
    const lower = text.toLowerCase();

    if (!text || /^(hi|hello|hey|start|menu|help|hi dal)$/i.test(lower)) {
        return getHelpMenu();
    }

    // 1. Points / Account lookup
    if (/^(points|balance|account|me|my points)$/i.test(lower)) {
        return handlePointsLookup(fromPhone);
    }

    // 2. Order tracking: "track EXP-123" or "status EXP-123"
    const trackMatch = text.match(/^(?:track|status|order)\s+(.+)$/i);
    if (trackMatch) {
        return handleTrackOrder(trackMatch[1]);
    }

    // 3. Submit road alert: "report Area - Description"
    const reportMatch = text.match(/^report\s+(.+)$/i);
    if (reportMatch) {
        return handleReportAlert(fromPhone, reportMatch[1]);
    }

    // 4. View live road alerts: "alerts" or "alerts Mile 1"
    const alertsMatch = text.match(/^(?:alerts?|traffic)(?:\s+(.+))?$/i);
    if (alertsMatch) {
        return handleGetAlerts((alertsMatch[1] || '').trim());
    }

    // 5. Route search: "Mile 1 to Garrison" or "route Mile 1 to Garrison" or "from Mile 1 to Garrison"
    const routeMatch = text.match(/^(?:route\s+|from\s+)?(.+?)\s+(?:to|->)\s+(.+)$/i);
    if (routeMatch) {
        return handleRouteSearch(routeMatch[1].trim(), routeMatch[2].trim());
    }

    // Fallback help prompt
    return [
        `I didn't recognize that command.`,
        '',
        getHelpMenu(),
    ].join('\n');
}
