'use client';

import { useEffect, useState } from 'react';
import { Map, AlertTriangle, Users } from 'lucide-react';
import styles from '@/app/page.module.css';

interface Stats {
    verifiedCount: number;
    alertCount: number;
    memberCount: number;
}

export default function LiveStatsRow() {
    const [stats, setStats] = useState<Stats | null>(null);

    const fetchStats = async () => {
        try {
            const res = await fetch('/api/community/stats');
            if (res.ok) {
                const data = await res.json();
                setStats(data);
            }
        } catch (error) {
            console.error('Failed to fetch stats:', error);
        }
    };

    useEffect(() => {
        fetchStats();
        const interval = setInterval(fetchStats, 60000);
        return () => clearInterval(interval);
    }, []);

    if (!stats) {
        return <div className={styles.statsRowPlaceholder} aria-hidden="true" />;
    }

    return (
        <div className={styles.statsRow}>
            <div className={styles.statItem}>
                <Map size={15} className={styles.statIcon} aria-hidden="true" />
                <span className={`${styles.statText} tabular-nums`}>
                    <strong>{stats.verifiedCount.toLocaleString()}</strong> verified routes
                </span>
            </div>
            <span className={styles.statDot} aria-hidden="true">·</span>
            <div className={styles.statItem}>
                <AlertTriangle size={15} className={styles.statIcon} aria-hidden="true" />
                <span className={`${styles.statText} tabular-nums`}>
                    <strong>{stats.alertCount.toLocaleString()}</strong> alerts today
                </span>
            </div>
            {stats.memberCount > 0 && (
                <>
                    <span className={styles.statDot} aria-hidden="true">·</span>
                    <div className={styles.statItem}>
                        <Users size={15} className={styles.statIcon} aria-hidden="true" />
                        <span className={`${styles.statText} tabular-nums`}>
                            <strong>{stats.memberCount.toLocaleString()}</strong> members
                        </span>
                    </div>
                </>
            )}
        </div>
    );
}
