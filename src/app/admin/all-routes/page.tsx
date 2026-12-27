'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/client';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import AdminLivePill from '@/components/Admin/AdminLivePill';
import styles from '../Admin.module.css';
import { MapPin, Clock, Edit, Trash2, CheckCircle, XCircle, Search, Upload } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AllRoutesPage() {
    const [routes, setRoutes] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [busyId, setBusyId] = useState<string | null>(null);
    const supabase = createClient();

    const fetchRoutes = useCallback(async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('routes')
                .select('*')
                .order('created_at', { ascending: false })
                .limit(200);
            if (error) throw error;
            setRoutes(data || []);
            setLastUpdated(new Date());
        } catch (err: any) {
            console.error('[AllRoutes] Fetch error:', err.message);
        } finally {
            setLoading(false);
        }
    }, [supabase]);

    useEffect(() => {
        fetchRoutes();
    }, [fetchRoutes]);

    const realtimeStatus = useSupabaseRealtime({
        channelName: 'admin-all-routes-live',
        tables: ['routes'],
        onEvent: fetchRoutes,
    });

    const handleStatus = async (id: string, status: 'approved' | 'rejected') => {
        setBusyId(id);
        const { error } = await supabase.from('routes').update({ status }).eq('id', id);
        if (error) {
            toast.error(error.message);
        } else {
            toast.success(`Route ${status}.`);
            setRoutes((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
        }
        setBusyId(null);
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Delete this route permanently?')) return;
        setBusyId(id);
        const { error } = await supabase.from('routes').delete().eq('id', id);
        if (error) {
            toast.error(error.message);
        } else {
            toast.success('Route deleted.');
            setRoutes((prev) => prev.filter((r) => r.id !== id));
        }
        setBusyId(null);
    };

    const filtered = routes.filter((r) => {
        const status = r.status || 'approved';
        if (statusFilter !== 'all' && status !== statusFilter) return false;
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        const hay = `${r.name || r.route_title || ''} ${r.origin || r.start_location || ''} ${r.destination || ''}`.toLowerCase();
        return hay.includes(q);
    });

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <div className={styles.headerLeft}>
                    <h1 className={styles.title}>All Routes Directory</h1>
                    <p className={styles.subtitle}>
                        Live view of all transit routes across approved, pending, and rejected statuses.
                    </p>
                </div>
                <div className={styles.headerActions}>
                    <Link href="/admin/import" className={styles.outlineBtn}>
                        <Upload size={14} aria-hidden="true" />
                        <span>Bulk Import</span>
                    </Link>
                    <AdminLivePill
                        status={realtimeStatus}
                        loading={loading}
                        lastUpdated={lastUpdated}
                        onRefresh={fetchRoutes}
                    />
                </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: '420px' }}>
                    <Search size={15} aria-hidden="true" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by route name, origin, or destination..."
                        style={{
                            width: '100%',
                            padding: '10px 14px 10px 36px',
                            borderRadius: 'var(--radius-md)',
                            border: '1px solid var(--input-border)',
                            background: 'var(--input-bg)',
                            color: 'var(--text-primary)',
                            fontSize: '0.9rem',
                        }}
                    />
                </div>
                <select
                    aria-label="Filter routes by status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                >
                    <option value="all">All Statuses ({routes.length})</option>
                    <option value="approved">Approved</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                </select>
            </div>

            {loading && routes.length === 0 ? (
                <div className={styles.grid}>
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className={styles.skeletonBlock} style={{ height: '190px' }} />
                    ))}
                </div>
            ) : filtered.length === 0 ? (
                <div className={styles.card}>
                    <p className={styles.emptyState}>No routes match your current filter.</p>
                </div>
            ) : (
                <div className={styles.grid}>
                    {filtered.map((route) => {
                        const origin = route.origin || route.start_location || 'Origin';
                        const dest = route.destination || 'Destination';
                        const title = route.name || route.route_title || `${origin} to ${dest}`;
                        const fareMin = route.fare_min ?? route.fare_price_range_min;
                        const duration = route.duration_minutes ?? route.estimated_travel_time_min;
                        const status = route.status || 'approved';

                        return (
                            <article key={route.id} className={styles.card} style={{ padding: '20px', gap: '14px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                                    <div style={{ minWidth: 0 }}>
                                        <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>{title}</h3>
                                        <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                                            {origin} → {dest}
                                        </p>
                                    </div>
                                    <span className={`${styles.badge} ${styles[status] || ''}`}>{status}</span>
                                </div>

                                <div className="tabular-nums" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '0.82rem', color: 'var(--text-secondary)', background: 'var(--surface-subtle)', padding: '10px 12px', borderRadius: 'var(--radius-md)' }}>
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                        <MapPin size={13} aria-hidden="true" /> {route.vehicle_type_used || route.vehicle_type || 'Transit'}
                                    </span>
                                    {duration ? (
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                            <Clock size={13} aria-hidden="true" /> {duration} min
                                        </span>
                                    ) : null}
                                    {fareMin ? <span>₦{Number(fareMin).toLocaleString()}</span> : null}
                                </div>

                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: 'auto', paddingTop: '10px', borderTop: '1px solid var(--border)' }}>
                                    <Link href={`/admin/routes/${route.id}/edit`} className={styles.outlineBtn}>
                                        <Edit size={13} aria-hidden="true" /> Edit
                                    </Link>
                                    {status !== 'approved' && (
                                        <button
                                            type="button"
                                            disabled={busyId === route.id}
                                            onClick={() => handleStatus(route.id, 'approved')}
                                            className={styles.solidBtnSuccess}
                                        >
                                            <CheckCircle size={13} aria-hidden="true" /> Approve
                                        </button>
                                    )}
                                    {status === 'pending' && (
                                        <button
                                            type="button"
                                            disabled={busyId === route.id}
                                            onClick={() => handleStatus(route.id, 'rejected')}
                                            className={styles.outlineBtn}
                                            style={{ color: 'var(--error)' }}
                                        >
                                            <XCircle size={13} aria-hidden="true" /> Reject
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        disabled={busyId === route.id}
                                        onClick={() => handleDelete(route.id)}
                                        className={styles.outlineBtn}
                                        style={{ marginLeft: 'auto', color: 'var(--error)' }}
                                        aria-label={`Delete ${title}`}
                                    >
                                        <Trash2 size={13} aria-hidden="true" />
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
