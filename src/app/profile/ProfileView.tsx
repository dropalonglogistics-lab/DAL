'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/client';
import { updateProfile, updateAvatarUrl } from './actions';
import { signOut } from '../login/actions';
import styles from './profile.module.css';
import Spinner from '@/components/UI/Spinner';
import {
    Camera,
    MapPin,
    Award,
    Activity,
    LogOut,
    Settings,
    Zap,
    CheckCircle2,
    AlertCircle,
    Loader2,
    ArrowRight,
    Shield,
} from 'lucide-react';

interface ProfileClientProps {
    initialUser: any;
    initialProfile: any;
}

const TIERS = [
    { name: 'Community Member', min: 0, max: 499 },
    { name: 'Contributor', min: 500, max: 1499 },
    { name: 'Route Pioneer', min: 1500, max: 3999 },
    { name: 'Traffic Guardian', min: 4000, max: 9999 },
    { name: 'DAL Champion', min: 10000, max: Infinity },
];

function getTierInfo(points: number) {
    const idx = TIERS.findIndex((t) => points >= t.min && points <= t.max);
    const current = TIERS[idx >= 0 ? idx : 0];
    const next = TIERS[(idx >= 0 ? idx : 0) + 1] || null;
    const progress = next
        ? Math.min(100, Math.max(0, Math.round(((points - current.min) / (next.min - current.min)) * 100)))
        : 100;
    return { current, next, progress };
}

export default function ProfileClient({ initialUser, initialProfile }: ProfileClientProps) {
    const [profile, setProfile] = useState<any>(initialProfile);
    const [loading, setLoading] = useState(!initialProfile);
    const [saving, setSaving] = useState(false);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [avatarError, setAvatarError] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [counts, setCounts] = useState({ routes: 0, reports: 0 });

    const fileInputRef = useRef<HTMLInputElement>(null);
    const supabase = useState(() => createClient())[0];

    useEffect(() => {
        let isMounted = true;
        async function refreshData() {
            try {
                if (!profile && initialUser) {
                    setLoading(true);
                    const { data: profileData } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('id', initialUser.id)
                        .maybeSingle();

                    if (!profileData) {
                        const { data: newProfile } = await supabase
                            .from('profiles')
                            .upsert({
                                id: initialUser.id,
                                email: initialUser.email,
                                full_name: initialUser.user_metadata?.full_name || 'Member',
                                onboarding_completed: false,
                            })
                            .select()
                            .maybeSingle();
                        if (isMounted) {
                            setProfile(newProfile || { id: initialUser.id, email: initialUser.email, full_name: 'Member', points: 0 });
                        }
                    } else if (isMounted) {
                        setProfile(profileData);
                    }
                    if (isMounted) setLoading(false);
                }

                if (initialUser) {
                    const [routeRes, alertRes] = await Promise.all([
                        supabase.from('routes').select('*', { count: 'exact', head: true }).eq('submitted_by', initialUser.id),
                        supabase.from('alerts').select('*', { count: 'exact', head: true }).eq('reported_by', initialUser.id),
                    ]);

                    if (isMounted) {
                        setCounts({
                            routes: (routeRes as any).count || 0,
                            reports: (alertRes as any).count || 0,
                        });
                    }
                }
            } catch (error: any) {
                console.error('[Profile] Loading Error:', error.message);
            } finally {
                if (isMounted) setLoading(false);
            }
        }

        refreshData();
        return () => {
            isMounted = false;
        };
    }, [supabase, initialUser]);

    const handleAvatarClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 2 * 1024 * 1024) {
            setMessage({ type: 'error', text: 'Image must be smaller than 2 MB.' });
            return;
        }

        setUploadingAvatar(true);
        setMessage(null);

        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('Not authenticated');

            const fileExt = file.name.split('.').pop();
            const fileName = `avatar-${Date.now()}.${fileExt}`;
            const filePath = `${user.id}/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('profiles')
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from('profiles')
                .getPublicUrl(filePath);

            const res = await updateAvatarUrl(publicUrl);
            if (res.error) throw new Error(res.error);

            setAvatarError(false);
            setProfile((prev: any) => ({ ...prev, avatar_url: publicUrl }));
            setMessage({ type: 'success', text: 'Profile picture updated.' });
            setTimeout(() => setMessage(null), 3500);
        } catch (error: any) {
            console.error('[Upload] Error:', error.message);
            setMessage({ type: 'error', text: error.message || 'Failed to upload image.' });
        } finally {
            setUploadingAvatar(false);
        }
    };

    const handleUpdateProfile = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);

        const formData = new FormData(e.currentTarget);
        const result = await updateProfile(formData);

        if (result.success) {
            setMessage({ type: 'success', text: 'Profile details saved.' });
            setProfile({ ...profile, full_name: formData.get('full_name'), bio: formData.get('bio') });
            setTimeout(() => setMessage(null), 3500);
        } else {
            setMessage({ type: 'error', text: result.error || 'Failed to update profile.' });
        }
        setSaving(false);
    };

    if (loading && !profile) {
        return (
            <div className={styles.loadingWrap}>
                <Spinner size="large" />
            </div>
        );
    }

    if (!profile && !initialUser) return null;

    const displayName = profile?.full_name || initialUser?.user_metadata?.full_name || 'DAL Member';
    const displayEmail = profile?.email || initialUser?.email || '';
    const points = Number(profile?.points || 0);
    const { current: currentTier, next: nextTier, progress } = getTierInfo(points);

    const getInitials = (name: string) => {
        if (!name) return 'DL';
        return name
            .split(' ')
            .filter(Boolean)
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .substring(0, 2);
    };

    return (
        <div className={styles.page}>
            <div className={styles.shell}>
                {/* Profile Hero Card */}
                <section className={styles.heroCard}>
                    <div className={styles.cover}>
                        <img
                            src="https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1400&q=80"
                            alt=""
                            aria-hidden="true"
                            className={styles.coverImage}
                        />
                        <div className={styles.coverScrim} aria-hidden="true" />
                    </div>

                    <div className={styles.identityBar}>
                        <div className={styles.avatarWrapper}>
                            <div className={styles.avatar}>
                                {uploadingAvatar ? (
                                    <Loader2 className="animate-spin" size={28} color="var(--brand-gold)" aria-label="Uploading photo" />
                                ) : profile?.avatar_url && !avatarError ? (
                                    <img
                                        src={profile.avatar_url}
                                        alt={displayName}
                                        className={styles.avatarImg}
                                        onError={() => setAvatarError(true)}
                                    />
                                ) : (
                                    <span className={styles.avatarInitials}>{getInitials(displayName)}</span>
                                )}
                            </div>
                            <button
                                type="button"
                                className={styles.cameraBtn}
                                onClick={handleAvatarClick}
                                disabled={uploadingAvatar}
                                aria-label="Change profile picture"
                                title="Change profile picture"
                            >
                                <Camera size={16} aria-hidden="true" />
                            </button>
                            <input
                                type="file"
                                ref={fileInputRef}
                                style={{ display: 'none' }}
                                accept="image/*"
                                onChange={handleFileChange}
                            />
                        </div>

                        <div className={styles.userInfo}>
                            <div className={styles.nameRow}>
                                <h1 className={styles.userName}>{displayName}</h1>
                                <span className={styles.tierBadge}>
                                    <Award size={13} aria-hidden="true" />
                                    {currentTier.name}
                                </span>
                                {profile?.is_admin && (
                                    <span className={styles.adminBadge}>
                                        <Shield size={13} aria-hidden="true" />
                                        Admin
                                    </span>
                                )}
                            </div>
                            <p className={styles.userEmail}>{displayEmail}</p>
                        </div>
                    </div>

                    {/* Unified Single-Strip Stats Bar */}
                    <div className={styles.statsStrip}>
                        <div className={styles.statCell}>
                            <span className={styles.statLabel}>
                                <Zap size={14} aria-hidden="true" /> Journey Points
                            </span>
                            <span className={`${styles.statValue} tabular-nums`}>{points.toLocaleString()}</span>
                        </div>
                        <div className={styles.statCell}>
                            <span className={styles.statLabel}>
                                <MapPin size={14} aria-hidden="true" /> Routes Suggested
                            </span>
                            <span className={`${styles.statValue} tabular-nums`}>{counts.routes.toLocaleString()}</span>
                        </div>
                        <div className={styles.statCell}>
                            <span className={styles.statLabel}>
                                <Activity size={14} aria-hidden="true" /> Road Alerts Reported
                            </span>
                            <span className={`${styles.statValue} tabular-nums`}>{counts.reports.toLocaleString()}</span>
                        </div>
                    </div>
                </section>

                {/* Two-Column Content */}
                <div className={styles.contentGrid}>
                    <section className={styles.card}>
                        <h2 className={styles.cardTitle}>
                            <Settings size={18} aria-hidden="true" />
                            <span>Profile Details</span>
                        </h2>

                        <form onSubmit={handleUpdateProfile} className={styles.formGrid}>
                            <div className={styles.formField}>
                                <label htmlFor="profile-full-name">Full Name</label>
                                <input
                                    id="profile-full-name"
                                    name="full_name"
                                    defaultValue={displayName}
                                    placeholder="Your full name"
                                    required
                                />
                            </div>
                            <div className={styles.formField}>
                                <label htmlFor="profile-bio">Bio &amp; Commute Preferences</label>
                                <textarea
                                    id="profile-bio"
                                    name="bio"
                                    defaultValue={profile?.bio || ''}
                                    placeholder="Share the areas you commute through or how you help map Port Harcourt..."
                                />
                            </div>

                            {message && (
                                <div
                                    role="status"
                                    className={message.type === 'success' ? styles.successMessage : styles.errorMessage}
                                >
                                    {message.type === 'success' ? (
                                        <CheckCircle2 size={16} aria-hidden="true" />
                                    ) : (
                                        <AlertCircle size={16} aria-hidden="true" />
                                    )}
                                    <span>{message.text}</span>
                                </div>
                            )}

                            <div className={styles.formActions}>
                                <button
                                    type="button"
                                    className={styles.cancelBtn}
                                    onClick={() => window.location.reload()}
                                >
                                    Discard
                                </button>
                                <button type="submit" disabled={saving} className={styles.saveBtn}>
                                    {saving ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </section>

                    <aside className={styles.sideColumn}>
                        <div className={styles.card}>
                            <h2 className={styles.cardTitle}>
                                <Award size={18} aria-hidden="true" />
                                <span>Tier Progress</span>
                            </h2>

                            <div className={styles.tierSummary}>
                                <span className={styles.tierCurrent}>{currentTier.name}</span>
                                <span className={`${styles.tierMeta} tabular-nums`}>
                                    {nextTier
                                        ? `${(nextTier.min - points).toLocaleString()} pts to ${nextTier.name}`
                                        : 'Highest tier reached'}
                                </span>
                            </div>

                            <div className={styles.progressTrack} role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                                <div className={styles.progressFill} style={{ width: `${progress}%` }} />
                            </div>

                            <div className={styles.quickLinks}>
                                <Link href="/suggest-route" className={styles.quickLink}>
                                    <span>Suggest a route (+25 pts)</span>
                                    <ArrowRight size={15} aria-hidden="true" />
                                </Link>
                                <Link href="/alerts" className={styles.quickLink}>
                                    <span>Report a road alert (+15 pts)</span>
                                    <ArrowRight size={15} aria-hidden="true" />
                                </Link>
                            </div>
                        </div>

                        <div className={styles.accountFooter}>
                            <span className={`${styles.userId} tabular-nums`}>
                                Account ID: {profile?.id?.substring(0, 8)}
                            </span>
                            <button type="button" onClick={() => signOut()} className={styles.signOutBtn}>
                                <LogOut size={16} aria-hidden="true" />
                                <span>Sign Out</span>
                            </button>
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    );
}
