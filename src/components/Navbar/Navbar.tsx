'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import {
    Menu,
    X,
    LogOut,
    Shield,
    User,
    ChevronDown,
    Sun,
    Moon,
} from 'lucide-react';
import styles from './Navbar.module.css';

const NAV_LINKS = [
    { href: '/search', label: 'Route Search' },
    { href: '/alerts', label: 'Alerts' },
    { href: '/community', label: 'Community' },
    { href: '/suggest-route', label: 'Suggest Route' },
];

export default function Navbar() {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isAvatarDropdownOpen, setIsAvatarDropdownOpen] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);
    const [theme, setTheme] = useState<'light' | 'dark'>('light');
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);
    const [avatarFailed, setAvatarFailed] = useState(false);

    const router = useRouter();
    const pathname = usePathname();
    const supabase = createClient();
    const dropdownRef = useRef<HTMLDivElement>(null);
    const navbarRef = useRef<HTMLElement>(null);

    useEffect(() => {
        setIsMobileMenuOpen(false);
        setIsAvatarDropdownOpen(false);
    }, [pathname]);

    useEffect(() => {
        const currentTheme = document.documentElement.classList.contains('dark-mode') ? 'dark' : 'light';
        setTheme(currentTheme);

        const handleScroll = () => setIsScrolled(window.scrollY > 8);
        window.addEventListener('scroll', handleScroll, { passive: true });

        const loadInitialData = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            const currentUser = session?.user ?? null;
            if (currentUser) {
                setUser(currentUser);
                const { data: userProfile } = await supabase
                    .from('profiles')
                    .select('is_admin, role, full_name, is_premium, avatar_url')
                    .eq('id', currentUser.id)
                    .maybeSingle();
                if (userProfile) {
                    setProfile(userProfile);
                    setAvatarFailed(false);
                }

                const { data: { user: authUser } } = await supabase.auth.getUser();
                if (authUser) setUser(authUser);
            }
        };
        loadInitialData();

        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event: any, session: any) => {
            const currentUser = session?.user ?? null;
            setUser(currentUser);

            if (currentUser) {
                const { data: userProfile } = await supabase
                    .from('profiles')
                    .select('is_admin, role, full_name, is_premium, avatar_url')
                    .eq('id', currentUser.id)
                    .maybeSingle();
                setProfile(userProfile);
                setAvatarFailed(false);
                if (_event === 'SIGNED_IN') router.refresh();
            } else {
                setProfile(null);
                if (_event === 'SIGNED_OUT') {
                    router.push('/');
                    router.refresh();
                }
            }
        });

        const handleClickOutside = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setIsAvatarDropdownOpen(false);
            }
            if (navbarRef.current && !navbarRef.current.contains(e.target as Node)) {
                setIsMobileMenuOpen(false);
            }
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsAvatarDropdownOpen(false);
                setIsMobileMenuOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('scroll', handleScroll);
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
            subscription.unsubscribe();
        };
    }, []);

    const handleSignOut = async () => {
        setUser(null);
        setProfile(null);
        setIsAvatarDropdownOpen(false);
        setIsMobileMenuOpen(false);
        await supabase.auth.signOut();
        router.push('/');
        router.refresh();
    };

    const toggleTheme = () => {
        const newTheme = theme === 'dark' ? 'light' : 'dark';
        setTheme(newTheme);

        if (newTheme === 'dark') {
            document.documentElement.classList.add('dark-mode');
            document.documentElement.classList.remove('light-mode');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.add('light-mode');
            document.documentElement.classList.remove('dark-mode');
            localStorage.setItem('theme', 'light');
        }
    };

    const isActive = (href: string) => pathname === href || pathname?.startsWith(href + '/');
    const isAdminUser = !!profile?.is_admin || profile?.role === 'admin' || profile?.role === 'superadmin';

    const getInitials = () => {
        if (profile?.full_name) {
            return profile.full_name
                .split(' ')
                .filter(Boolean)
                .map((w: string) => w[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();
        }
        return user?.email?.charAt(0).toUpperCase() ?? 'U';
    };

    return (
        <header className={`${styles.navbar} ${isScrolled ? styles.scrolled : ''}`} ref={navbarRef}>
            <div className={styles.navContainer}>
                {/* Left: Brand Logo */}
                <Link href="/" className={styles.logo} aria-label="Drop Along Logistics home">
                    <img
                        src="/dal-logo-dark.png"
                        alt="Drop Along Logistics"
                        height={30}
                        className="logo-for-light"
                    />
                    <img
                        src="/dal-logo-light.png"
                        alt="Drop Along Logistics"
                        height={30}
                        className="logo-for-dark"
                    />
                </Link>

                {/* Center: Desktop Navigation */}
                <nav className={styles.desktopNav} aria-label="Primary navigation">
                    {NAV_LINKS.map(({ href, label }) => (
                        <Link
                            key={href}
                            href={href}
                            className={`${styles.navLink} ${isActive(href) ? styles.navLinkActive : ''}`}
                            aria-current={isActive(href) ? 'page' : undefined}
                        >
                            {label}
                        </Link>
                    ))}
                    {isAdminUser && (
                        <Link
                            href="/admin"
                            className={`${styles.navLink} ${styles.adminLink} ${isActive('/admin') ? styles.navLinkActive : ''}`}
                        >
                            <Shield size={14} aria-hidden="true" />
                            <span>Admin</span>
                        </Link>
                    )}
                </nav>

                {/* Right: Actions */}
                <div className={styles.actions}>
                    <Link href="/premium" className={`${styles.goPremiumBtn} ${styles.desktopOnly}`}>
                        Go Premium
                    </Link>

                    <button
                        type="button"
                        className={styles.themeToggleBtn}
                        onClick={toggleTheme}
                        aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                        title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                    >
                        {theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
                    </button>

                    {user ? (
                        <div className={`${styles.avatarWrap} ${styles.desktopOnly}`} ref={dropdownRef}>
                            <button
                                type="button"
                                className={styles.avatarBtn}
                                onClick={() => setIsAvatarDropdownOpen((p) => !p)}
                                aria-label="Account menu"
                                aria-expanded={isAvatarDropdownOpen}
                            >
                                <span className={styles.avatarCircle}>
                                    {profile?.avatar_url && !avatarFailed ? (
                                        <img
                                            src={profile.avatar_url}
                                            alt={profile?.full_name || 'User'}
                                            className={styles.avatarImg}
                                            onError={() => setAvatarFailed(true)}
                                        />
                                    ) : (
                                        <span className={styles.avatarInitials}>{getInitials()}</span>
                                    )}
                                </span>
                                <ChevronDown
                                    size={14}
                                    aria-hidden="true"
                                    className={`${styles.chevron} ${isAvatarDropdownOpen ? styles.chevronOpen : ''}`}
                                />
                            </button>

                            {isAvatarDropdownOpen && (
                                <div className={styles.dropdown} role="menu">
                                    <div className={styles.dropdownHeader}>
                                        <span className={styles.dropdownName}>
                                            {profile?.full_name || user.email?.split('@')[0]}
                                        </span>
                                        <span className={styles.dropdownEmail}>{user.email}</span>
                                    </div>
                                    <div className={styles.dropdownDivider} />
                                    <Link
                                        href="/profile"
                                        className={styles.dropdownItem}
                                        role="menuitem"
                                        onClick={() => setIsAvatarDropdownOpen(false)}
                                    >
                                        <User size={15} aria-hidden="true" /> Profile
                                    </Link>
                                    {isAdminUser && (
                                        <Link
                                            href="/admin"
                                            className={styles.dropdownItem}
                                            role="menuitem"
                                            onClick={() => setIsAvatarDropdownOpen(false)}
                                        >
                                            <Shield size={15} aria-hidden="true" /> Admin Console
                                        </Link>
                                    )}
                                    <div className={styles.dropdownDivider} />
                                    <button
                                        type="button"
                                        className={`${styles.dropdownItem} ${styles.dropdownSignOut}`}
                                        role="menuitem"
                                        onClick={handleSignOut}
                                    >
                                        <LogOut size={15} aria-hidden="true" /> Sign Out
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <Link href="/login" className={`${styles.signInBtn} ${styles.desktopOnly}`}>
                            Sign In
                        </Link>
                    )}

                    {/* Mobile Menu Trigger */}
                    <button
                        type="button"
                        className={`${styles.mobileMenuBtn} ${styles.mobileOnly}`}
                        onClick={() => setIsMobileMenuOpen((p) => !p)}
                        aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                        aria-expanded={isMobileMenuOpen}
                    >
                        {isMobileMenuOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
                    </button>
                </div>
            </div>

            {/* Mobile & Tablet Drawer Panel */}
            <div className={`${styles.mobileDropdown} ${isMobileMenuOpen ? styles.mobileDropdownOpen : ''}`}>
                <nav className={styles.dropdownLinksGroup} aria-label="Mobile navigation">
                    {NAV_LINKS.map(({ href, label }) => (
                        <Link
                            key={href}
                            href={href}
                            className={`${styles.mobileNavLink} ${isActive(href) ? styles.mobileNavLinkActive : ''}`}
                            onClick={() => setIsMobileMenuOpen(false)}
                        >
                            {label}
                        </Link>
                    ))}
                    {isAdminUser && (
                        <Link
                            href="/admin"
                            className={`${styles.mobileNavLink} ${isActive('/admin') ? styles.mobileNavLinkActive : ''}`}
                            onClick={() => setIsMobileMenuOpen(false)}
                        >
                            <Shield size={16} aria-hidden="true" /> Admin Console
                        </Link>
                    )}

                    <div className={styles.dividerLine} />

                    {user ? (
                        <>
                            <Link href="/profile" className={styles.mobileNavLink} onClick={() => setIsMobileMenuOpen(false)}>
                                My Profile
                            </Link>
                            <Link href="/premium" className={styles.mobileNavLink} onClick={() => setIsMobileMenuOpen(false)}>
                                Go Premium
                            </Link>
                            <button
                                type="button"
                                className={`${styles.mobileNavLink} ${styles.mobileSignOutLink}`}
                                onClick={handleSignOut}
                            >
                                Sign Out
                            </button>
                        </>
                    ) : (
                        <div className={styles.mobileAuthRow}>
                            <Link href="/login" className={styles.signInBtn} onClick={() => setIsMobileMenuOpen(false)}>
                                Sign In
                            </Link>
                            <Link href="/premium" className={styles.goPremiumBtn} onClick={() => setIsMobileMenuOpen(false)}>
                                Go Premium
                            </Link>
                        </div>
                    )}
                </nav>
            </div>
        </header>
    );
}
