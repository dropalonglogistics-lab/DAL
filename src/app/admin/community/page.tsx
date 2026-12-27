'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import AdminLivePill from '@/components/Admin/AdminLivePill';
import { Trophy, Calendar, Plus, ArrowUpRight, ArrowDownRight, X, Gift, Award } from 'lucide-react';
import toast from 'react-hot-toast';
import styles from './AdminCommunity.module.css';

export default function AdminCommunityPage() {
    const [competitions, setCompetitions] = useState<any[]>([]);
    const [leaderboard, setLeaderboard] = useState<any[]>([]);
    const [history, setHistory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [compForm, setCompForm] = useState({ title: '', prize: '', start_date: '', end_date: '' });

    const supabase = createClient();

    const fetchCommunityData = useCallback(async () => {
        setLoading(true);
        try {
            const [compRes, lbRes, histRes] = await Promise.all([
                supabase.from('competitions').select('*').order('created_at', { ascending: false }).limit(10),
                supabase.from('profiles').select('id, full_name, email, points').order('points', { ascending: false }).limit(10),
                supabase.from('points_history').select('*, profiles(full_name, email)').order('created_at', { ascending: false }).limit(20),
            ]);

            setCompetitions(compRes.data || []);
            setLeaderboard(lbRes.data || []);
            setHistory(histRes.data || []);
            setLastUpdated(new Date());
        } catch (err: any) {
            console.error('[AdminCommunity] Fetch error:', err.message);
        } finally {
            setLoading(false);
        }
    }, [supabase]);

    useEffect(() => {
        fetchCommunityData();
    }, [fetchCommunityData]);

    const realtimeStatus = useSupabaseRealtime({
        channelName: 'admin-community-live',
        tables: ['competitions', 'profiles', 'points_history'],
        onEvent: fetchCommunityData,
    });

    const handleCreateCompetition = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!compForm.title.trim()) return;
        setSaving(true);
        const { error } = await supabase.from('competitions').insert({
            title: compForm.title.trim(),
            prize_description: compForm.prize.trim() || 'DAL Community Reward',
            start_date: compForm.start_date || new Date().toISOString(),
            end_date: compForm.end_date || new Date(Date.now() + 14 * 86400000).toISOString(),
            status: 'active',
        });
        setSaving(false);
        if (error) {
            toast.error(error.message);
        } else {
            toast.success('Competition created.');
            setCompForm({ title: '', prize: '', start_date: '', end_date: '' });
            setIsCreateModalOpen(false);
            fetchCommunityData();
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <div className={styles.headerLeft}>
                    <h1 className={styles.title}>Community &amp; Points</h1>
                    <p className={styles.subtitle}>
                        Live competitions, leaderboard standings, and points audit synced with Supabase.
                    </p>
                </div>
                <div className={styles.headerActions}>
                    <AdminLivePill
                        status={realtimeStatus}
                        loading={loading}
                        lastUpdated={lastUpdated}
                        onRefresh={fetchCommunityData}
                    />
                    <button type="button" className={styles.btnPrimary} onClick={() => setIsCreateModalOpen(true)}>
                        <Plus size={16} aria-hidden="true" /> New Competition
                    </button>
                </div>
            </div>

            <div className={styles.mainLayout}>
                {/* Left: Competitions & Leaderboard */}
                <div className={styles.leftCol}>
                    <div className={styles.sectionHeader}>
                        <h2>Competitions ({competitions.length})</h2>
                    </div>

                    {competitions.length === 0 ? (
                        <div className={styles.compCard}>
                            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                                No competitions created yet. Click &ldquo;New Competition&rdquo; to launch one.
                            </p>
                        </div>
                    ) : (
                        competitions.map((comp) => (
                            <div key={comp.id} className={styles.compCard}>
                                <div className={styles.compHeader}>
                                    <div className={styles.compTitleWrap}>
                                        <Trophy size={18} className={styles.compIcon} aria-hidden="true" />
                                        <h3>{comp.title}</h3>
                                    </div>
                                    <span className={styles.badgeActive}>{comp.status || 'active'}</span>
                                </div>
                                <div className={styles.compMeta}>
                                    <div className={styles.metaBox}>
                                        <span>Prize</span>
                                        <strong>
                                            <Gift size={14} className={styles.inlineIcon} aria-hidden="true" />{' '}
                                            {comp.prize_description || comp.prize || 'Community Prize'}
                                        </strong>
                                    </div>
                                    <div className={styles.metaBox}>
                                        <span>Ends</span>
                                        <strong className="tabular-nums">
                                            <Calendar size={14} className={styles.inlineIcon} aria-hidden="true" />{' '}
                                            {comp.end_date ? new Date(comp.end_date).toLocaleDateString() : 'TBD'}
                                        </strong>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}

                    <div className={styles.sectionHeader} style={{ marginTop: '24px' }}>
                        <h2>Live Top 10 Leaderboard</h2>
                    </div>
                    <div className={styles.compCard} style={{ padding: 0, overflow: 'hidden' }}>
                        {leaderboard.length === 0 ? (
                            <p style={{ padding: '24px', margin: 0, color: 'var(--text-secondary)' }}>No members ranked yet.</p>
                        ) : (
                            leaderboard.map((u, idx) => (
                                <div
                                    key={u.id}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        padding: '12px 18px',
                                        borderBottom: '1px solid var(--border)',
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <span className="tabular-nums" style={{ fontWeight: 800, color: idx < 3 ? 'var(--color-gold)' : 'var(--text-muted)', width: '24px' }}>
                                            #{idx + 1}
                                        </span>
                                        <div>
                                            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{u.full_name || 'DAL Member'}</div>
                                            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{u.email}</div>
                                        </div>
                                    </div>
                                    <span className="tabular-nums" style={{ fontWeight: 700, color: 'var(--color-gold)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                        <Award size={14} aria-hidden="true" /> {(u.points || 0).toLocaleString()} pts
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Right: Live Points History */}
                <div className={styles.rightCol}>
                    <div className={styles.sectionHeader}>
                        <h2>Recent Points Log</h2>
                    </div>
                    <div className={styles.compCard} style={{ padding: 0, overflow: 'hidden' }}>
                        {history.length === 0 ? (
                            <p style={{ padding: '24px', margin: 0, color: 'var(--text-secondary)' }}>No point transactions recorded yet.</p>
                        ) : (
                            history.map((item) => {
                                const delta = Number(item.points_change ?? item.points ?? 0);
                                const isPositive = delta >= 0;
                                return (
                                    <div
                                        key={item.id}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            gap: '12px',
                                            padding: '12px 16px',
                                            borderBottom: '1px solid var(--border)',
                                        }}
                                    >
                                        <div style={{ minWidth: 0 }}>
                                            <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                                                {item.profiles?.full_name || item.profiles?.email || 'Member'}
                                            </div>
                                            <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                                                {(item.action || item.description || 'Points update').replace(/_/g, ' ')} ·{' '}
                                                {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </div>
                                        </div>
                                        <span
                                            className="tabular-nums"
                                            style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '3px',
                                                fontWeight: 700,
                                                fontSize: '0.85rem',
                                                color: isPositive ? 'var(--success)' : 'var(--error)',
                                                whiteSpace: 'nowrap',
                                            }}
                                        >
                                            {isPositive ? <ArrowUpRight size={14} aria-hidden="true" /> : <ArrowDownRight size={14} aria-hidden="true" />}
                                            {isPositive ? `+${delta}` : delta}
                                        </span>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>

            {isCreateModalOpen && (
                <div className={styles.modalOverlay} onClick={() => setIsCreateModalOpen(false)}>
                    <div className={styles.modal} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Create competition">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <h3 style={{ margin: 0 }}>Create Competition</h3>
                            <button type="button" onClick={() => setIsCreateModalOpen(false)} aria-label="Close modal" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                                <X size={18} aria-hidden="true" />
                            </button>
                        </div>
                        <form onSubmit={handleCreateCompetition} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>Title</label>
                                <input
                                    required
                                    value={compForm.title}
                                    onChange={(e) => setCompForm({ ...compForm, title: e.target.value })}
                                    placeholder="e.g. Port Harcourt Route Sprint"
                                    style={{ width: '100%', padding: '10px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--input-border)', background: 'var(--input-bg)' }}
                                />
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>Prize Description</label>
                                <input
                                    value={compForm.prize}
                                    onChange={(e) => setCompForm({ ...compForm, prize: e.target.value })}
                                    placeholder="e.g. ₦50,000 + DAL Premium"
                                    style={{ width: '100%', padding: '10px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--input-border)', background: 'var(--input-bg)' }}
                                />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>Start Date</label>
                                    <input
                                        type="date"
                                        value={compForm.start_date}
                                        onChange={(e) => setCompForm({ ...compForm, start_date: e.target.value })}
                                        style={{ width: '100%', padding: '10px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--input-border)', background: 'var(--input-bg)' }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>End Date</label>
                                    <input
                                        type="date"
                                        value={compForm.end_date}
                                        onChange={(e) => setCompForm({ ...compForm, end_date: e.target.value })}
                                        style={{ width: '100%', padding: '10px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--input-border)', background: 'var(--input-bg)' }}
                                    />
                                </div>
                            </div>
                            <button type="submit" disabled={saving} className="btn-premium" style={{ marginTop: '6px' }}>
                                {saving ? 'Creating...' : 'Launch Competition'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
