'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

/**
 * HELPER: Safe Admin Guard (Step 4)
 * Uses maybeSingle() and checks both is_admin flag and role field.
 * This is 100% non-recursive when the profiles RLS is set to auth.uid() = id.
 */
async function verifyAdminStatus() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { isAdmin: false, user: null }

    const { data: profile } = await supabase
        .from('profiles')
        .select('id, is_admin, role')
        .eq('id', user.id)
        .maybeSingle()

    const isAdmin = !!(profile?.is_admin || profile?.role === 'admin' || profile?.role === 'superadmin')
    return { isAdmin, user, profile }
}

export async function promoteToAdmin(formData: FormData) {
    try {
        const userId = formData.get('userId') as string
        const { isAdmin } = await verifyAdminStatus()
        if (!isAdmin) return { error: 'Unauthorized: Access denied.' }

        const supabase = await createClient()
        const { error } = await supabase
            .from('profiles')
            .update({ is_admin: true, role: 'admin' })
            .eq('id', userId)

        if (error) return { error: error.message }
        revalidatePath('/admin/users')
        return { success: true }
    } catch (err: any) {
        return { error: err.message || 'An unexpected error occurred.' }
    }
}

export async function demoteToUser(formData: FormData) {
    try {
        const userId = formData.get('userId') as string
        const { isAdmin } = await verifyAdminStatus()
        if (!isAdmin) return { error: 'Unauthorized: Access denied.' }

        const supabase = await createClient()
        const { error } = await supabase
            .from('profiles')
            .update({ is_admin: false, role: 'user' })
            .eq('id', userId)

        if (error) return { error: error.message }
        revalidatePath('/admin/users')
        return { success: true }
    } catch (err: any) {
        return { error: err.message || 'An unexpected error occurred.' }
    }
}

export async function approveRoute(formData: FormData) {
    try {
        const routeId = formData.get('routeId') as string
        const { isAdmin, user } = await verifyAdminStatus()
        if (!isAdmin) return { error: 'Unauthorized' }

        const supabase = await createClient()
        const { data: route } = await supabase.from('routes').select('submitted_by, name').eq('id', routeId).single()
        
        const { error } = await supabase.from('routes').update({ 
            status: 'approved',
            approved_by: user?.id 
        }).eq('id', routeId)
        
        if (error) return { error: error.message }

        // 1. Award Achievement Points (Bonus for Approval)
        if (route?.submitted_by) {
            await supabase.from('points_history').insert({
                user_id: route.submitted_by,
                action: 'route_approved',
                points_change: 100,
                balance_after: 0,
                reference_id: routeId,
                description: `Route Matched: Your suggestion "${route.name}" was approved by an admin!`,
            });
            
            // 2. Send Notification
            await supabase.from('notifications').insert({
                user_id: route.submitted_by,
                type: 'achievement',
                title: 'Route Approved!',
                body: `Your suggested route "${route.name}" is now live on the DAG map. +100 EXP!`,
                link: `/search?q=${encodeURIComponent(route.name)}`
            });
        }

        revalidatePath('/admin/routes')
        revalidatePath('/search')
        return { success: true }
    } catch (err: any) {
        return { error: err.message }
    }
}

export async function rejectRoute(formData: FormData) {
    try {
        const routeId = formData.get('routeId') as string
        const { isAdmin } = await verifyAdminStatus()
        if (!isAdmin) return { error: 'Unauthorized' }

        const supabase = await createClient()
        const { error } = await supabase.from('routes').update({ status: 'rejected' }).eq('id', routeId)
        if (error) return { error: error.message }

        revalidatePath('/admin/routes')
        return { success: true }
    } catch (err: any) {
        return { error: err.message }
    }
}

export async function deleteRoute(formData: FormData) {
    try {
        const routeId = formData.get('routeId') as string
        const { isAdmin } = await verifyAdminStatus()
        if (!isAdmin) return { error: 'Unauthorized' }

        const supabase = await createClient()
        const { error } = await supabase.from('routes').delete().eq('id', routeId)
        if (error) return { error: error.message }

        revalidatePath('/admin/all-routes')
        revalidatePath('/admin/routes')
        revalidatePath('/route-suggest')
        return { success: true }
    } catch (err: any) {
        return { error: err.message }
    }
}

export async function updateRouteStatus(formData: FormData) {
    try {
        const routeId = formData.get('routeId') as string
        const newStatus = formData.get('status') as string
        const { isAdmin } = await verifyAdminStatus()
        if (!isAdmin) return { error: 'Unauthorized' }

        if (!['pending', 'approved', 'rejected'].includes(newStatus)) {
            return { error: 'Invalid status' }
        }

        const supabase = await createClient()
        const { error } = await supabase.from('routes').update({ status: newStatus }).eq('id', routeId)
        if (error) return { error: error.message }

        revalidatePath('/admin/all-routes')
        revalidatePath('/admin/routes')
        revalidatePath('/route-suggest')
        return { success: true }
    } catch (err: any) {
        return { error: err.message }
    }
}

export async function updateRouteDetails(formData: FormData) {
    try {
        const routeId = formData.get('routeId') as string
        const { isAdmin } = await verifyAdminStatus()
        if (!isAdmin) return { error: 'Unauthorized' }

        if (!routeId) return { error: 'Missing route ID' }

        const name = ((formData.get('name') as string) || '').trim()
        const origin = ((formData.get('origin') as string) || (formData.get('start_location') as string) || '').trim()
        const destination = ((formData.get('destination') as string) || '').trim()
        const status = ((formData.get('status') as string) || 'approved').trim()
        const description = ((formData.get('description') as string) || '').trim()
        const vehicleType = ((formData.get('vehicle_type_used') as string) || '').trim()
        const difficulty = ((formData.get('difficulty_level') as string) || '').trim()
        const roadCondition = ((formData.get('road_condition') as string) || '').trim()
        const detailedDirections = ((formData.get('detailed_directions') as string) || '').trim()
        const tipsAndWarnings = ((formData.get('tips_and_warnings') as string) || '').trim()

        const fareMinRaw = formData.get('fare_min') ?? formData.get('fare_price_range_min')
        const fareMaxRaw = formData.get('fare_max') ?? formData.get('fare_price_range_max')
        const durationMinRaw = formData.get('duration_minutes') ?? formData.get('estimated_travel_time_min')
        const durationMaxRaw = formData.get('estimated_travel_time_max')

        const fareMin = fareMinRaw !== null && fareMinRaw !== '' ? Number(fareMinRaw) : null
        const fareMax = fareMaxRaw !== null && fareMaxRaw !== '' ? Number(fareMaxRaw) : null
        const durationMin = durationMinRaw !== null && durationMinRaw !== '' ? Number(durationMinRaw) : null
        const durationMax = durationMaxRaw !== null && durationMaxRaw !== '' ? Number(durationMaxRaw) : null

        const itineraryStr = formData.get('stopsJSON') as string
        let legs: any[] = []
        if (itineraryStr) {
            try {
                const parsed = JSON.parse(itineraryStr)
                if (Array.isArray(parsed)) legs = parsed
            } catch { /* ignore invalid JSON */ }
        }

        const supabase = await createClient()

        // Inspect existing row keys so we only write columns that exist in the live schema
        const { data: existingRow, error: fetchErr } = await supabase
            .from('routes')
            .select('*')
            .eq('id', routeId)
            .maybeSingle()

        if (fetchErr || !existingRow) {
            return { error: fetchErr?.message || 'Route not found' }
        }

        const existingKeys = new Set(Object.keys(existingRow))
        const candidateUpdates: Record<string, any> = {
            name: name || `${origin} to ${destination}`,
            route_title: name || `${origin} to ${destination}`,
            origin,
            start_location: origin,
            destination,
            status,
            description,
            vehicle_type_used: vehicleType,
            vehicle_type: vehicleType,
            fare_min: fareMin,
            fare_max: fareMax,
            fare_price_range_min: fareMin,
            fare_price_range_max: fareMax,
            duration_minutes: durationMin,
            estimated_travel_time_min: durationMin,
            estimated_travel_time_max: durationMax,
            difficulty_level: difficulty || null,
            road_condition: roadCondition || null,
            detailed_directions: detailedDirections || null,
            tips_and_warnings: tipsAndWarnings || null,
            legs,
            stops_along_the_way: legs.map((l: any) => l.location).filter(Boolean).join(' → '),
        }

        const updates: Record<string, any> = {}
        for (const [key, value] of Object.entries(candidateUpdates)) {
            if (existingKeys.has(key) && value !== undefined) {
                updates[key] = value
            }
        }

        const { error } = await supabase.from('routes').update(updates).eq('id', routeId)
        if (error) return { error: error.message }

        revalidatePath('/admin')
        revalidatePath('/admin/routes')
        revalidatePath('/admin/all-routes')
        revalidatePath('/search')
        return { success: true }
    } catch (err: any) {
        return { error: err.message }
    }
}

export async function getAdminDashboardData() {
    try {
        const { isAdmin } = await verifyAdminStatus()
        if (!isAdmin) return null

        const supabase = await createClient()
        const [
            { count: userCount },
            { count: pendingRoutesCount },
            { count: activeAlertsCount },
            { count: openDeliveriesCount },
            { data: recentAlerts },
            { data: pendingRouteList },
            { data: activityLog },
            { data: recentVisits }
        ] = await Promise.all([
            supabase.from('profiles').select('*', { count: 'exact', head: true }),
            supabase.from('routes').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
            supabase.from('alerts').select('*', { count: 'exact', head: true }).eq('status', 'active'),
            supabase.from('orders').select('*', { count: 'exact', head: true }).neq('status', 'completed'),
            supabase.from('alerts').select('*').order('created_at', { ascending: false }).limit(5),
            supabase.from('routes').select('*, profiles(full_name)').eq('status', 'pending').order('created_at', { ascending: false }).limit(3),
            supabase.from('points_history').select('*, profiles(full_name)').order('created_at', { ascending: false }).limit(5),
            supabase.from('profiles').select('id, full_name, last_visited_at').not('last_visited_at', 'is', null).order('last_visited_at', { ascending: false }).limit(5)
        ]);

        return {
            metrics: {
                userCount: userCount || 0,
                pendingRoutes: pendingRoutesCount || 0,
                activeAlerts: activeAlertsCount || 0,
                openDeliveries: openDeliveriesCount || 0
            },
            recentAlerts: recentAlerts || [],
            pendingRoutes: pendingRouteList || [],
            activityLog: activityLog || [],
            recentVisits: recentVisits || []
        }
    } catch (err: any) {
        console.error('Error fetching admin dashboard data:', err)
        return null
    }
}

export async function getAdminUsers() {
    try {
        const { isAdmin } = await verifyAdminStatus()
        if (!isAdmin) return { error: 'Unauthorized' }

        const supabase = await createClient()
        const { data: profiles, error } = await supabase
            .from('profiles')
            .select('*')
            .order('created_at', { ascending: false })
        
        if (error) throw error
        return { success: true, data: profiles }
    } catch (err: any) {
        return { error: err.message }
    }
}

export async function getAdminAlerts() {
    try {
        const { isAdmin } = await verifyAdminStatus()
        if (!isAdmin) return { error: 'Unauthorized' }

        const supabase = await createClient()
        const { data: alerts, error } = await supabase
            .from('alerts')
            .select('*, profiles:reported_by(full_name)')
            .order('created_at', { ascending: false })
        
        if (error) throw error
        return { success: true, data: alerts }
    } catch (err: any) {
        return { error: err.message }
    }
}

export async function getAdminBusinesses() {
    try {
        const { isAdmin } = await verifyAdminStatus()
        if (!isAdmin) return { error: 'Unauthorized' }

        const supabase = await createClient()
        const { data: businesses, error } = await supabase
            .from('businesses')
            .select('*, profiles:owner_id(full_name)')
            .order('created_at', { ascending: false })
        
        if (error) throw error
        return { success: true, data: businesses }
    } catch (err: any) {
        return { error: err.message }
    }
}

export async function updateUserStatus(formData: FormData) {
    try {
        const userId = formData.get('userId') as string
        const status = formData.get('status') as string
        const { isAdmin } = await verifyAdminStatus()
        if (!isAdmin) return { error: 'Unauthorized' }

        const supabase = await createClient()
        const { error } = await supabase
            .from('profiles')
            .update({ status })
            .eq('id', userId)

        if (error) throw error
        if (status === 'suspended') {
            await supabase.from('admin_roles').delete().eq('user_id', userId)
        }

        revalidatePath('/admin/users')
        return { success: true }
    } catch (err: any) {
        return { error: err.message }
    }
}

export async function recordVisit() {
    try {
        const supabase = await createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        const { error } = await supabase
            .from('profiles')
            .update({ 
                last_visited_at: new Date().toISOString() 
            })
            .eq('id', user.id)

        if (error && !error.message.includes('column "last_visited_at" does not exist')) {
            console.error('[Analytics] Failed to record visit:', error.message)
        }
    } catch (err) {}
}

export async function updateAlertStatus(formData: FormData) {
    try {
        const alertId = formData.get('alertId') as string
        const status = formData.get('status') as string
        const { isAdmin } = await verifyAdminStatus()
        if (!isAdmin) return { error: 'Unauthorized' }

        const supabase = await createClient()
        const { error } = await supabase
            .from('alerts')
            .update({ status })
            .eq('id', alertId)

        if (error) throw error
        revalidatePath('/admin/alerts')
        return { success: true }
    } catch (err: any) {
        return { error: err.message }
    }
}

export async function updateBusinessStatus(formData: FormData) {
    try {
        const businessId = formData.get('businessId') as string
        const status = formData.get('status') as string
        const { isAdmin } = await verifyAdminStatus()
        if (!isAdmin) return { error: 'Unauthorized' }

        const supabase = await createClient()
        const { error } = await supabase
            .from('businesses')
            .update({ status })
            .eq('id', businessId)

        if (error) throw error
        revalidatePath('/admin/businesses')
        return { success: true }
    } catch (err: any) {
        return { error: err.message }
    }
}
