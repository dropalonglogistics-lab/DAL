'use client';

import { useEffect, useRef, useState } from 'react';
import { createClient } from '@/utils/supabase/client';

export type RealtimeStatus = 'connecting' | 'connected' | 'reconnecting';

interface UseSupabaseRealtimeOptions {
    /** Unique channel name for this subscription */
    channelName: string;
    /** List of public schema tables to listen for INSERT/UPDATE/DELETE events */
    tables: string[];
    /** Callback invoked (debounced) whenever any watched table changes */
    onEvent: () => void;
    /** Debounce delay in ms to coalesce burst updates (default 350ms) */
    debounceMs?: number;
    /** Toggle subscription on/off */
    enabled?: boolean;
}

/**
 * Shared Supabase Realtime subscription hook for DAL Admin pages.
 * Automatically debounces burst changes, tracks connection status, and cleans up on unmount.
 */
export function useSupabaseRealtime({
    channelName,
    tables,
    onEvent,
    debounceMs = 350,
    enabled = true,
}: UseSupabaseRealtimeOptions): RealtimeStatus {
    const [status, setStatus] = useState<RealtimeStatus>('connecting');
    const onEventRef = useRef(onEvent);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const tablesKey = tables.join(',');

    useEffect(() => {
        onEventRef.current = onEvent;
    }, [onEvent]);

    useEffect(() => {
        if (!enabled || tables.length === 0) return;

        const supabase = createClient();
        setStatus('connecting');

        const scheduleRefresh = () => {
            if (timerRef.current) clearTimeout(timerRef.current);
            timerRef.current = setTimeout(() => {
                onEventRef.current();
            }, debounceMs);
        };

        let channel = supabase.channel(channelName);
        for (const table of tables) {
            channel = channel.on(
                'postgres_changes',
                { event: '*', schema: 'public', table },
                scheduleRefresh
            );
        }

        channel.subscribe((channelStatus: string) => {
            if (channelStatus === 'SUBSCRIBED') {
                setStatus('connected');
            } else if (channelStatus === 'TIMED_OUT' || channelStatus === 'CHANNEL_ERROR' || channelStatus === 'CLOSED') {
                setStatus('reconnecting');
            }
        });

        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
            supabase.removeChannel(channel);
        };
    }, [channelName, tablesKey, debounceMs, enabled]);

    return status;
}
