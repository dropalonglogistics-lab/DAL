'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import {
    Home,
    Map,
    Package,
    Star,
    Settings,
    LayoutDashboard,
    Briefcase,
    DollarSign,
    TrendingUp,
    Users,
    AlertTriangle,
    Shield,
    Building,
    ShoppingCart,
    BarChart2,
    Megaphone,
    UserCheck,
    Globe,
    LogOut,
    Zap,
    SlidersHorizontal,
    FileText,
    X,
    Upload,
    List,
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
        { href: '/admin/routes', label: 'Route Approvals', icon: Map },
        { href: '/admin/all-routes', label: 'All Routes', icon: List },
        { href: '/admin/alerts', label: 'Alerts', icon: AlertTriangle },
        { href: '/admin/users', label: 'Users', icon: Users },
        { href: '/admin/businesses', label: 'Businesses', icon: Building },
        { href: '/admin/riders', label: 'Fleet & Riders', icon: UserCheck },
        { href: '/admin/community', label: 'Community', icon: Globe },
        { href: '/admin/import', label: 'Import Data', icon: Upload },
    ],
    superadmin: [
        { href: '/admin', label: 'Overview', icon: LayoutDashboard },
        { href: '/admin/routes', label: 'Route Approvals', icon: Map },
        { href: '/admin/all-routes', label: 'All Routes', icon: List },
        { href: '/admin/alerts', label: 'Alerts', icon: AlertTriangle },
        { href: '/admin/users', label: 'Users', icon: Users },
        { href: '/admin/businesses', label: 'Businesses', icon: Building },
        { href: '/admin/riders', label: 'Fleet & Riders', icon: UserCheck },
        { href: '/admin/community', label: 'Community', icon: Globe },
        { href: '/admin/import', label: 'Import Data', icon: Upload },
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
    const [avatarFailed, setAvatarFailed] = useState(false);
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
                    .maybeSingle();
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

    const role = profile?.is_admin
        ? profile?.role === 'superadmin'
            ? 'superadmin'
            : 'admin'
        : profile?.role || 'user';

    const navItems = NAV_BY_ROLE[role] || NAV_BY_ROLE.user;

    const isActive = (href) => {
        if (href === '/admin' || href === '/dashboard' || href === '/business' || href === '/rider' || href === '/driver' || href === '/errand') {
            return pathname === href;
        }
        return pathname === href || pathname?.startsWith(`${href}/`);
    };

    const getInitials = () => {
        if (profile?.full_name) {
            return profile.full_name
                .split(' ')
                .filter(Boolean)
                .map((w) => w[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();
        }
        return user?.email?.charAt(0).toUpperCase() ?? 'U';
    };

    return (
        <>
            {isOpen && <div className={styles.overlay} onClick={onClose} aria-hidden="true" />}

            <aside
                className={`${styles.sidebar} ${isOpen ? styles.sidebarOpen : ''}`}
                aria-label="Workspace navigation"
            >
                {/* Brand Header */}
                <div className={styles.sidebarLogo}>
                    <Link href={navItems[0]?.href || '/'} className={styles.brandLink}>
                        <Image
                            src="/dal-logo-dark.png"
                            alt="Drop Along Logistics"
                            height={26}
                            width={44}
                            style={{ height: '26px', width: 'auto' }}
                            className="logo-for-light"
                        />
                        <Image
                            src="/dal-logo-light.png"
                            alt="Drop Along Logistics"
                            height={26}
                            width={44}
                            style={{ height: '26px', width: 'auto' }}
                            className="logo-for-dark"
                        />
                        <span className={styles.workspaceTag}>{ROLE_LABELS[role] || 'Portal'}</span>
                    </Link>
                    <button
                        type="button"
                        className={styles.mobileCloseBtn}
                        onClick={onClose}
                        aria-label="Close navigation menu"
                    >
                        <X size={18} aria-hidden="true" />
                    </button>
                </div>

                {/* Navigation Links */}
                <nav className={styles.sidebarNav}>
                    {navItems.map(({ href, label, icon: Icon }) => {
                        const active = isActive(href);
                        return (
                            <Link
                                key={href}
                                href={href}
                                className={`${styles.sidebarItem} ${active ? styles.sidebarItemActive : ''}`}
                                aria-current={active ? 'page' : undefined}
                            >
                                <Icon size={17} className={styles.sidebarIcon} aria-hidden="true" />
                                <span>{label}</span>
                            </Link>
                        );
                    })}
                </nav>

                {/* User Footer Card */}
                <div className={styles.userCard}>
                    <Link href="/profile" className={styles.userLink}>
                        <div className={styles.userAvatar}>
                            {profile?.avatar_url && !avatarFailed ? (
                                <img
                                    src={profile.avatar_url}
                                    alt={profile?.full_name || 'User'}
                                    className={styles.userAvatarImg}
                                    onError={() => setAvatarFailed(true)}
                                />
                            ) : (
                                <span className={styles.userAvatarInitials}>{getInitials()}</span>
                            )}
                        </div>
                        <div className={styles.userInfo}>
                            <span className={styles.userName}>
                                {profile?.full_name || user?.email?.split('@')[0] || 'Member'}
                            </span>
                            <Badge variant={ROLE_BADGE_VARIANT[role] || 'grey'}>
                                {ROLE_LABELS[role] || role}
                            </Badge>
                        </div>
                    </Link>
                    <button
                        type="button"
                        className={styles.logoutBtn}
                        onClick={handleSignOut}
                        aria-label="Sign out"
                        title="Sign out"
                    >
                        <LogOut size={16} aria-hidden="true" />
                    </button>
                </div>
            </aside>
        </>
    );
}
