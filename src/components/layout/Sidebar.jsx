'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import {
    Home, Map, Package, Star, Settings, LayoutDashboard,
    Briefcase, DollarSign, Clock, CheckSquare, TrendingUp,
    Users, AlertTriangle, Shield, Building, ShoppingCart,
    BarChart2, Megaphone, Coins, UserCheck, Globe,
    Navigation, LogOut, Zap, SlidersHorizontal, FileText, X
} from 'lucide-react';
import Badge from '@/components/UI/Badge';
import styles from './Sidebar.module.css';

const NAV_BY_ROLE = {
    user: [
        { href: '/dashboard', label: 'Home', icon: Home },
        { href: '/dashboard/routes', label: 'My Routes', icon: Map },
        { href: '/dashboard/orders', label: 'My Orders', icon: Package },
        { href: '/dashboard/points', label: 'Points', icon: Star },
        { href: '/dashboard/settings', label: 'Settings', icon: Settings },
    ],
    rider: [
        { href: '/rider', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/rider/active', label: 'Active Job', icon: Zap },
        { href: '/rider/earnings', label: 'Earnings', icon: DollarSign },
        { href: '/rider/settings', label: 'Settings', icon: Settings },
    ],
    errand_worker: [
        { href: '/errand', label: 'Home', icon: Home },
        { href: '/errand/tasks', label: 'My Tasks', icon: Briefcase },
        { href: '/errand/earnings', label: 'Earnings', icon: DollarSign },
        { href: '/dashboard/settings', label: 'Settings', icon: Settings },
    ],
    driver: [
        { href: '/driver', label: 'Road Intel', icon: Map },
        { href: '/driver/errands', label: 'Errand Jobs', icon: Briefcase },
        { href: '/driver/earnings', label: 'Earnings', icon: DollarSign },
        { href: '/driver/settings', label: 'Settings', icon: Settings },
    ],
    business: [
        { href: '/business', label: 'Overview', icon: TrendingUp },
        { href: '/business/products', label: 'Products', icon: ShoppingCart },
        { href: '/business/orders', label: 'Orders', icon: Package },
        { href: '/business/analytics', label: 'Analytics', icon: BarChart2 },
        { href: '/dashboard/settings', label: 'Settings', icon: Settings },
    ],
    admin: [
        { href: '/admin', label: 'Overview', icon: LayoutDashboard },
        { href: '/admin/routes', label: 'Routes', icon: Map },
        { href: '/admin/alerts', label: 'Alerts', icon: AlertTriangle },
        { href: '/admin/users', label: 'Users', icon: Users },
        { href: '/admin/businesses', label: 'Businesses', icon: Building },
        { href: '/admin/riders', label: 'Riders', icon: UserCheck },
        { href: '/admin/community', label: 'Community', icon: Globe },
    ],
    superadmin: [
        { href: '/admin', label: 'Overview', icon: LayoutDashboard },
        { href: '/admin/routes', label: 'Routes', icon: Map },
        { href: '/admin/alerts', label: 'Alerts', icon: AlertTriangle },
        { href: '/admin/users', label: 'Users', icon: Users },
        { href: '/admin/businesses', label: 'Businesses', icon: Building },
        { href: '/admin/riders', label: 'Riders', icon: UserCheck },
        { href: '/admin/community', label: 'Community', icon: Globe },
        { href: '/superadmin/roles', label: 'Roles', icon: Shield },
        { href: '/superadmin/settings', label: 'Platform Settings', icon: SlidersHorizontal },
        { href: '/superadmin/financials', label: 'Financials', icon: DollarSign },
        { href: '/superadmin/broadcast', label: 'Broadcast', icon: Megaphone },
        { href: '/superadmin/points-log', label: 'Points Log', icon: FileText },
    ],
};

const ROLE_BADGE_VARIANT = {
    user: 'grey',
    rider: 'green',
    errand_worker: 'amber',
    driver: 'amber',
    business: 'gold',
    admin: 'red',
    superadmin: 'red',
};

const ROLE_LABELS = {
    user: 'User',
    rider: 'Rider',
    errand_worker: 'Errand Worker',
    driver: 'Driver',
    business: 'Business',
    admin: 'Admin',
    superadmin: 'Super Admin',
};

export default function Sidebar({ isOpen, onClose }) {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const pathname = usePathname();
    const router = useRouter();
    const supabase = createClient();

    useEffect(() => {
        const load = async () => {
            const { data: { user: u } } = await supabase.auth.getUser();
            setUser(u);
            if (u) {
                const { data: p } = await supabase
                    .from('profiles')
                    .select('full_name, role, is_admin, points, avatar_url')
                    .eq('id', u.id)
                    .single();
                setProfile(p);
            }
        };
        load();
    }, []);

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        router.push('/');
        router.refresh();
    };

    // Determine effective role
    const role = profile?.is_admin
        ? (profile?.role === 'superadmin' ? 'superadmin' : 'admin')
        : (profile?.role || 'user');

    const navItems = NAV_BY_ROLE[role] || NAV_BY_ROLE.user;

    const isActive = (href) => pathname === href || (href !== '/admin' && href !== '/dashboard' && href !== '/business' && pathname?.startsWith(href));

    const getInitials = () => {
        if (profile?.full_name) return profile.full_name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
        return user?.email?.charAt(0).toUpperCase() ?? 'U';
    };

    return (
        <>
            {isOpen && <div className={styles.overlay} onClick={onClose} />}
            <aside className={`${styles.sidebar} ${isOpen ? styles.sidebarOpen : ''}`}>
                {/* Logo */}
                <div className={styles.sidebarLogo}>
                    <Link href="/">
                        <Image
                            src="/dal-logo-dark.png"
                            alt="DAL"
                            height={36}
                            width={36}
                            className="logo-for-light"
                            style={{ objectFit: 'contain', paddingBottom: '16px' }}
                        />
                        <Image
                            src="/dal-logo-light.png"
                            alt="DAL"
                            height={36}
                            width={36}
                            className="logo-for-dark"
                            style={{ objectFit: 'contain', paddingBottom: '16px' }}
                        />
                    </Link>
                    <button className={styles.mobileCloseBtn} onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>

            {/* Navigation */}
            <nav className={styles.sidebarNav}>
                {navItems.map(({ href, label, icon: Icon }) => (
                    <Link
                        key={href}
                        href={href}
                        className={`${styles.sidebarItem} ${isActive(href) ? styles.sidebarItemActive : ''}`}
                    >
                        <Icon size={18} className={styles.sidebarIcon} />
                        <span>{label}</span>
                    </Link>
                ))}
            </nav>

            {/* User info card */}
            <div className={styles.userCard}>
                <div className={styles.userAvatar}>
                    {profile?.avatar_url ? (
                        <img src={profile.avatar_url} alt="Avatar" className={styles.userAvatarImg} />
                    ) : (
                        <span className={styles.userAvatarInitials}>{getInitials()}</span>
                    )}
                </div>
                <div className={styles.userInfo}>
                    <span className={styles.userName}>
                        {profile?.full_name || user?.email?.split('@')[0] || 'User'}
                    </span>
                    <Badge variant={ROLE_BADGE_VARIANT[role] || 'grey'}>
                        {ROLE_LABELS[role] || role}
                    </Badge>
                </div>
                <button className={styles.logoutBtn} onClick={handleSignOut} aria-label="Sign out">
                    <LogOut size={16} />
                </button>
            </div>
        </aside>
    </>
    );
}
