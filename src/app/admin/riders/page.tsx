'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import AdminLivePill from '@/components/Admin/AdminLivePill';
import {
    Search,
    Bike,
    User,
    X,
    MapPin,
    ShieldOff,
    CheckCircle,
    Phone,
    Mail,
} from 'lucide-react';
import toast from 'react-hot-toast';
import styles from './AdminRiders.module.css';

interface RiderProfile {
    id: string;
    full_name: string | null;
    email: string | null;
    phone: string | null;
    role: string;
    city?: string | null;
    vehicle_type?: string | null;
    rider_status?: string | null;
    is_verified?: boolean | null;
    created_at: string;
}

export default function AdminRidersPage() {
    const [riders, setRiders] = useState<RiderProfile[]>([]);
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [selectedRider, setSelectedRider] = useState<RiderProfile | null>(null);
    const [updating, setUpdating] = useState(false);

    const supabase = createClient();

    const fetchRiders = useCallback(async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .in('role', ['rider', 'driver', 'errand_worker'])
                .order('created_at', { ascending: false });

            if (error) throw error;
            const list = (data || []) as RiderProfile[];
            setRiders(list);
            setLastUpdated(new Date());

            // Keep selected rider drawer synced if open
            setSelectedRider((prev) => (prev ? list.find((r) => r.id === prev.id) || null : null));
        } catch (err: any) {
            console.error('[AdminRiders] Fetch error:', err.message);
        } finally {
            setLoading(false);
        }
    }, [supabase]);

    useEffect(() => {
        fetchRiders();
    }, [fetchRiders]);

    const realtimeStatus = useSupabaseRealtime({
        channelName: 'admin-riders-live',
        tables: ['profiles'],
        onEvent: fetchRiders,
    });

    const handleStatusAction = async (riderId: string, newStatus: 'approved' | 'suspended') => {
        setUpdating(true);
        try {
            const res = await fetch(`/api/admin/riders/${riderId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus }),
            });
            if (!res.ok) {
                // Fallback direct profile update if endpoint expects different payload
                const { error } = await supabase
                    .from('profiles')
                    .update({ rider_status: newStatus, is_verified: newStatus === 'approved' })
                    .eq('id', riderId);
                if (error) throw error;
            }
            toast.success(`Partner ${newStatus === 'approved' ? 'approved' : 'suspended'}.`);
            fetchRiders();
        } catch (err: any) {
            toast.error(err.message || 'Could not update partner status.');
        } finally {
            setUpdating(false);
        }
    };

    const filteredRiders = riders.filter((rider) => {
        const status = (rider.rider_status || (rider.is_verified ? 'approved' : 'pending')).toLowerCase();
        const matchesStatus = filterStatus === 'all' || status === filterStatus || rider.role === filterStatus;
        const q = searchTerm.trim().toLowerCase();
        const matchesSearch =
            !q ||
            (rider.full_name || '').toLowerCase().includes(q) ||
            (rider.email || '').toLowerCase().includes(q) ||
            (rider.phone || '').toLowerCase().includes(q);
        return matchesStatus && matchesSearch;
    });

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <div className={styles.headerLeft}>
                    <h1 className={styles.title}>Fleet &amp; Delivery Partners</h1>
                    <p className={styles.subtitle}>
                        Live directory of Riders, Drivers, and Errand Workers synced with Supabase.
                    </p>
                </div>
                <AdminLivePill
                    status={realtimeStatus}
                    loading={loading}
                    lastUpdated={lastUpdated}
                    onRefresh={fetchRiders}
                />
            </div>

            <div className={styles.toolbar}>
                <div className={styles.filterWrap}>
                    <select
                        aria-label="Filter partners by role or status"
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className={styles.selectInput}
                    >
                        <option value="all">All Partners ({riders.length})</option>
                        <option value="rider">Riders</option>
                        <option value="driver">Drivers</option>
                        <option value="errand_worker">Errand Workers</option>
                        <option value="approved">Verified</option>
                        <option value="pending">Pending Verification</option>
                    </select>
                </div>

                <div className={styles.searchBox}>
                    <Search size={16} className={styles.searchIcon} aria-hidden="true" />
                    <input
                        type="search"
                        placeholder="Search partner name, email, or phone..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className={styles.searchInput}
                    />
                </div>
            </div>

            <div className={styles.mainLayout}>
                <div className={`${styles.tableWrap} ${selectedRider ? styles.shrinkTable : ''}`}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Partner</th>
                                <th>Role</th>
                                <th>Contact</th>
                                <th>Location</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading && riders.length === 0 ? (
                                <tr>
                                    <td colSpan={5} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                                        Loading fleet directory...
                                    </td>
                                </tr>
                            ) : filteredRiders.length === 0 ? (
                                <tr>
                                    <td colSpan={5} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                                        No delivery partners match your filter.
                                    </td>
                                </tr>
                            ) : (
                                filteredRiders.map((rider) => {
                                    const isSelected = selectedRider?.id === rider.id;
                                    const status = rider.rider_status || (rider.is_verified ? 'approved' : 'pending');
                                    return (
                                        <tr
                                            key={rider.id}
                                            onClick={() => setSelectedRider(rider)}
                                            className={isSelected ? styles.selectedRow : ''}
                                            style={{ cursor: 'pointer' }}
                                        >
                                            <td>
                                                <div className={styles.riderCell}>
                                                    <div className={styles.avatar}>
                                                        <User size={16} aria-hidden="true" />
                                                    </div>
                                                    <div>
                                                        <div className={styles.riderName}>{rider.full_name || 'Unnamed Partner'}</div>
                                                        <div className={styles.riderId}>Joined {new Date(rider.created_at).toLocaleDateString()}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td style={{ textTransform: 'capitalize', fontWeight: 600 }}>
                                                {rider.role.replace('_', ' ')}
                                            </td>
                                            <td>
                                                <div className={styles.contactCol}>
                                                    <span>{rider.phone || 'No phone'}</span>
                                                    <span className={styles.vehicleSub}>
                                                        <Bike size={12} aria-hidden="true" /> {rider.vehicle_type || rider.email || '—'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td>
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--text-secondary)' }}>
                                                    <MapPin size={13} aria-hidden="true" /> {rider.city || 'Port Harcourt'}
                                                </span>
                                            </td>
                                            <td>
                                                <span
                                                    style={{
                                                        display: 'inline-flex',
                                                        padding: '4px 10px',
                                                        borderRadius: 'var(--radius-full)',
                                                        fontSize: '0.75rem',
                                                        fontWeight: 700,
                                                        textTransform: 'capitalize',
                                                        background: status === 'approved' ? 'var(--success-bg)' : status === 'suspended' ? 'var(--error-bg)' : 'var(--warning-bg)',
                                                        color: status === 'approved' ? 'var(--success)' : status === 'suspended' ? 'var(--error)' : 'var(--warning)',
                                                    }}
                                                >
                                                    {status}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {selectedRider && (
                    <aside className={styles.drawer}>
                        <div className={styles.drawerHeader}>
                            <h3>{selectedRider.full_name || 'Partner Details'}</h3>
                            <button
                                type="button"
                                className={styles.closeBtn}
                                onClick={() => setSelectedRider(null)}
                                aria-label="Close partner details"
                            >
                                <X size={18} aria-hidden="true" />
                            </button>
                        </div>

                        <div className={styles.drawerBody}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <Mail size={15} aria-hidden="true" /> {selectedRider.email || 'No email'}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <Phone size={15} aria-hidden="true" /> {selectedRider.phone || 'No phone'}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <MapPin size={15} aria-hidden="true" /> {selectedRider.city || 'Port Harcourt'}
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                <button
                                    type="button"
                                    disabled={updating}
                                    onClick={() => handleStatusAction(selectedRider.id, 'approved')}
                                    className="btn-premium"
                                    style={{ flex: 1, padding: '10px 14px', fontSize: '0.85rem' }}
                                >
                                    <CheckCircle size={15} aria-hidden="true" /> Approve Partner
                                </button>
                                <button
                                    type="button"
                                    disabled={updating}
                                    onClick={() => handleStatusAction(selectedRider.id, 'suspended')}
                                    style={{
                                        flex: 1,
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '6px',
                                        padding: '10px 14px',
                                        borderRadius: 'var(--radius-md)',
                                        border: '1px solid var(--error)',
                                        background: 'var(--error-bg)',
                                        color: 'var(--error)',
                                        fontWeight: 700,
                                        fontSize: '0.85rem',
                                        cursor: 'pointer',
                                    }}
                                >
                                    <ShieldOff size={15} aria-hidden="true" /> Suspend
                                </button>
                            </div>
                        </div>
                    </aside>
                )}
            </div>
        </div>
    );
}
