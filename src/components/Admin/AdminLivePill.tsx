'use client';

import { RefreshCw } from 'lucide-react';
import type { RealtimeStatus } from '@/hooks/useSupabaseRealtime';
import styles from './AdminLivePill.module.css';

interface AdminLivePillProps {
    status: RealtimeStatus;
    loading: boolean;
    lastUpdated: Date | null;
    onRefresh: () => void;
}

export default function AdminLivePill({ status, loading, lastUpdated, onRefresh }: AdminLivePillProps) {
    const label =
        status === 'connected'
            ? 'Live'
            : status === 'reconnecting'
              ? 'Reconnecting'
              : 'Connecting';

    return (
        <div className={styles.pill} role="status" aria-live="polite">
            <span className={styles.statusGroup}>
                <span className={`${styles.dot} ${styles[status]}`} aria-hidden="true" />
                <span>{label}</span>
            </span>
            {lastUpdated && (
                <span className={styles.timestamp}>
                    {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
            )}
            <button
                type="button"
                className={styles.refreshBtn}
                onClick={onRefresh}
                disabled={loading}
                aria-label="Refresh data"
                title="Refresh now"
            >
                <RefreshCw size={13} className={loading ? styles.spinning : ''} aria-hidden="true" />
            </button>
        </div>
    );
}
