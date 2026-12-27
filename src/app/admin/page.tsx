'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
    Users,
    Package,
    AlertTriangle,
    CheckSquare,
    Eye,
    Navigation,
    ShieldAlert,
    Activity,
    Upload,
} from 'lucide-react';
import styles from './Admin.module.css';
import { getAdminDashboardData } from './actions';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import AdminLivePill from '@/components/Admin/AdminLivePill';

export default function AdminOverviewPage() {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

    const refreshData = useCallback(async () => {
        setLoading(true);
        try {
            const result = await getAdminDashboardData();
            if (result) {
                setData(result);
                setLastUpdated(new Date());
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        refreshData();
    }, [refreshData]);

    // Real-time sync with Supabase across all operational tables
    const realtimeStatus = useSupabaseRealtime({
        channelName: 'admin-overview-live',
        tables: ['profiles', 'routes', 'alerts', 'orders', 'points_history'],
        onEvent: refreshData,
    });

    if (!data && loading) {
        return (
            <div className={styles.container} aria-busy="true" aria-label="Loading admin overview">
                <div className={styles.header}>
                    <div className={styles.headerLeft}>
                        <h1 className={styles.title}>Admin Overview</h1>
                        <p className={styles.subtitle}>Real-time platform operations synced with Supabase.</p>
                    </div>
                </div>
                <div className={styles.metricsGrid}>
                    {[0, 1, 2, 3].map((i) => (
                        <div key={i} className={styles.skeletonCard} />
                    ))}
                </div>
                <div className={styles.dashboardGrid}>
                    <div className={styles.skeletonBlock} />
                    <div className={styles.skeletonBlock} />
                </div>
            </div>
        );
    }

    const { metrics, recentAlerts, pendingRoutes, activityLog, recentVisits } = data || {
        metrics: { userCount: 0, pendingRoutes: 0, activeAlerts: 0, openDeliveries: 0 },
        recentAlerts: [],
        pendingRoutes: [],
        activityLog: [],
        recentVisits: [],
    };

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <div className={styles.headerLeft}>
                    <h1 className={styles.title}>Admin Overview</h1>
                    <p className={styles.subtitle}>Real-time platform operations synced with Supabase.</p>
                </div>
                <div className={styles.headerActions}>
                    <Link href="/admin/import" className={styles.outlineBtn}>
                        <Upload size={14} aria-hidden="true" />
                        <span>Import Routes</span>
                    </Link>
                    <AdminLivePill
                        status={realtimeStatus}
                        loading={loading}
                        lastUpdated={lastUpdated}
                        onRefresh={refreshData}
                    />
                </div>
            </div>

            {/* Metrics Row */}
            <div className={styles.metricsGrid}>
                <Link href="/admin/users" className={styles.metricCard}>
                    <div className={styles.metricHeader}>
                        <span className={styles.metricLabel}>Total Users</span>
                        <div className={styles.metricIconWrap} aria-hidden="true"><Users size={18} /></div>
                    </div>
                    <div className={styles.metricBody}>
                        <span className={styles.metricValue}>{(metrics.userCount || 0).toLocaleString()}</span>
                        <span className={styles.metricStatus}>Synced</span>
                    </div>
                </Link>

                <Link href="/admin/businesses" className={styles.metricCard}>
                    <div className={styles.metricHeader}>
                        <span className={styles.metricLabel}>Active Orders</span>
                        <div className={styles.metricIconWrap} aria-hidden="true"><Package size={18} /></div>
                    </div>
                    <div className={styles.metricBody}>
                        <span className={styles.metricValue}>{(metrics.openDeliveries || 0).toLocaleString()}</span>
                        <span className={styles.metricStatus}>Real-time</span>
                    </div>
                </Link>

                <Link href="/admin/alerts" className={styles.metricCard}>
                    <div className={styles.metricHeader}>
                        <span className={styles.metricLabel}>Active Alerts</span>
                        <div className={styles.metricIconWrap} aria-hidden="true"><AlertTriangle size={18} /></div>
                    </div>
                    <div className={styles.metricBody}>
                        <span className={styles.metricValue}>{(metrics.activeAlerts || 0).toLocaleString()}</span>
                        <span className={styles.metricStatus}>Live feed</span>
                    </div>
                </Link>

                <Link href="/admin/routes" className={styles.metricCard}>
                    <div className={styles.metricHeader}>
                        <span className={styles.metricLabel}>Pending Routes</span>
                        <div className={styles.metricIconWrap} aria-hidden="true"><CheckSquare size={18} /></div>
                    </div>
                    <div className={styles.metricBody}>
                        <span className={styles.metricValue}>{(metrics.pendingRoutes || 0).toLocaleString()}</span>
                        <span className={styles.metricStatus}>Awaiting review</span>
                    </div>
                </Link>
            </div>

            {/* 2x2 Operational Grid */}
            <div className={styles.dashboardGrid}>
                {/* Recent Alerts Feed */}
                <section className={styles.feedCard}>
                    <div className={styles.cardHeader}>
                        <div className={styles.headerIcon} aria-hidden="true"><ShieldAlert size={16} /></div>
                        <h3>Recent Road Alerts</h3>
                        <Link href="/admin/alerts" className={styles.viewAll}>View all</Link>
                    </div>
                    <div className={styles.activityList}>
                        {recentAlerts?.length === 0 ? (
                            <p className={styles.emptyList}>No active alerts right now.</p>
                        ) : (
                            recentAlerts?.map((alert: any) => (
                                <div key={alert.id} className={styles.activityItem}>
                                    <div className={`${styles.statusDot} ${styles[alert.severity] || ''}`} aria-hidden="true" />
                                    <div className={styles.activityInfo}>
                                        <p className={styles.activityTitle}>{alert.title || alert.type || 'Road Alert'}</p>
                                        <p className={styles.activityMeta}>
                                            {new Date(alert.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {alert.area || 'Port Harcourt'}
                                        </p>
                                    </div>
                                    <span className={`${styles.badge} ${styles[alert.status] || ''}`}>
                                        {alert.status || 'active'}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </section>

                {/* Pending Routes Feed */}
                <section className={styles.feedCard}>
                    <div className={styles.cardHeader}>
                        <div className={styles.headerIcon} aria-hidden="true"><Navigation size={16} /></div>
                        <h3>Route Approvals Required</h3>
                        <Link href="/admin/routes" className={styles.viewAll}>Manage all</Link>
                    </div>
                    <div className={styles.activityList}>
                        {pendingRoutes?.length === 0 ? (
                            <p className={styles.emptyList}>All suggested routes have been reviewed.</p>
                        ) : (
                            pendingRoutes?.map((route: any) => (
                                <div key={route.id} className={styles.activityItem}>
                                    <div className={styles.avatarMini} aria-hidden="true">
                                        {route.profiles?.full_name?.charAt(0)?.toUpperCase() || 'U'}
                                    </div>
                                    <div className={styles.activityInfo}>
                                        <p className={styles.activityTitle}>
                                            {route.name || route.route_title || `${route.origin || route.start_location} to ${route.destination}`}
                                        </p>
                                        <p className={styles.activityMeta}>
                                            by {route.profiles?.full_name || 'Member'} · {route.origin || route.start_location || 'Origin'} → {route.destination || 'Destination'}
                                        </p>
                                    </div>
                                    <Link
                                        href={`/admin/routes/${route.id}/edit`}
                                        className={styles.miniActionBtn}
                                        aria-label="Inspect route"
                                        title="Inspect route"
                                    >
                                        <Eye size={14} aria-hidden="true" />
                                    </Link>
                                </div>
                            ))
                        )}
                    </div>
                </section>

                {/* Activity Log Feed */}
                <section className={styles.feedCard}>
                    <div className={styles.cardHeader}>
                        <div className={styles.headerIcon} aria-hidden="true"><Activity size={16} /></div>
                        <h3>Global Points Activity</h3>
                        <Link href="/admin/community" className={styles.viewAll}>Community</Link>
                    </div>
                    <div className={styles.activityList}>
                        {activityLog?.length === 0 ? (
                            <p className={styles.emptyList}>No recent activity logged.</p>
                        ) : (
                            activityLog?.map((action: any) => (
                                <div key={action.id} className={styles.activityItem}>
                                    <div className={styles.activityInfo}>
                                        <p className={styles.activityTitle}>
                                            <strong>{action.profiles?.full_name || 'Member'}</strong>{' '}
                                            {action.points_change >= 0 ? 'earned' : 'spent'}{' '}
                                            <span className="tabular-nums">{Math.abs(action.points_change || 0)}</span> pts
                                        </p>
                                        <p className={styles.activityMeta}>
                                            {(action.action || 'activity').replace(/_/g, ' ')} · {new Date(action.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </section>

                {/* Recent Visitors Feed */}
                <section className={styles.actionCard}>
                    <div className={styles.cardHeader}>
                        <div className={styles.headerIcon} aria-hidden="true"><Users size={16} /></div>
                        <h3>Recent Platform Visitors</h3>
                        <Link href="/admin/users" className={styles.viewAll}>Directory</Link>
                    </div>
                    <div className={styles.activityList}>
                        {recentVisits?.length === 0 ? (
                            <p className={styles.emptyList}>No recent visits tracked yet.</p>
                        ) : (
                            recentVisits?.map((visit: any) => (
                                <div key={visit.id} className={styles.activityItem}>
                                    <div className={styles.avatarMini} aria-hidden="true">
                                        {visit.full_name?.charAt(0)?.toUpperCase() || 'M'}
                                    </div>
                                    <div className={styles.activityInfo}>
                                        <p className={styles.activityTitle}>{visit.full_name || 'DAL Member'}</p>
                                        <p className={styles.activityMeta}>
                                            Last seen {new Date(visit.last_visited_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </p>
                                    </div>
                                    <div className={styles.onlineStatus} title="Recently active" aria-hidden="true" />
                                </div>
                            ))
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
}
