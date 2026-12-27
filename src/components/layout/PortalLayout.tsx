'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, Menu, X, ArrowLeft } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import styles from './PortalLayout.module.css';

export interface PortalNavItem {
    label: string;
    href: string;
    icon: LucideIcon;
}

interface PortalLayoutProps {
    portalTitle: string;
    navItems: PortalNavItem[];
    children: React.ReactNode;
}

/**
 * Shared responsive shell for DAL partner portals (Rider, Driver, Errand).
 * Provides a persistent desktop sidebar and an accessible slide-over drawer on tablet/mobile.
 */
export default function PortalLayout({ portalTitle, navItems, children }: PortalLayoutProps) {
    const pathname = usePathname();
    const router = useRouter();
    const supabase = createClient();
    const [drawerOpen, setDrawerOpen] = useState(false);

    useEffect(() => {
        setDrawerOpen(false);
    }, [pathname]);

    useEffect(() => {
        if (!drawerOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setDrawerOpen(false);
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [drawerOpen]);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push('/login');
    };

    return (
        <div className={styles.shell}>
            {drawerOpen && (
                <div
                    className={styles.backdrop}
                    onClick={() => setDrawerOpen(false)}
                    aria-hidden="true"
                />
            )}

            <aside
                className={`${styles.sidebar} ${drawerOpen ? styles.sidebarOpen : ''}`}
                aria-label={`${portalTitle} navigation`}
            >
                <div className={styles.sidebarHeader}>
                    <Link href={navItems[0]?.href || '/'} className={styles.brandLink}>
                        <span>DAL</span>
                        <span className={styles.brandAccent}>{portalTitle}</span>
                    </Link>
                    <button
                        type="button"
                        className={styles.closeDrawerBtn}
                        onClick={() => setDrawerOpen(false)}
                        aria-label="Close navigation menu"
                    >
                        <X size={18} aria-hidden="true" />
                    </button>
                </div>

                <nav className={styles.nav}>
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                                aria-current={isActive ? 'page' : undefined}
                            >
                                <Icon size={19} aria-hidden="true" />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>

                <div className={styles.sidebarFooter}>
                    <Link href="/" className={styles.homeLink}>
                        <ArrowLeft size={16} aria-hidden="true" />
                        <span>Back to DAL</span>
                    </Link>
                    <button type="button" onClick={handleLogout} className={styles.logoutBtn}>
                        <LogOut size={18} aria-hidden="true" />
                        <span>Log out</span>
                    </button>
                </div>
            </aside>

            <div className={styles.mainWrap}>
                <header className={styles.mobileHeader}>
                    <button
                        type="button"
                        className={styles.menuBtn}
                        onClick={() => setDrawerOpen(true)}
                        aria-label="Open navigation menu"
                        aria-expanded={drawerOpen}
                    >
                        <Menu size={20} aria-hidden="true" />
                    </button>
                    <span className={styles.brandLink}>
                        <span>DAL</span>
                        <span className={styles.brandAccent}>{portalTitle}</span>
                    </span>
                    <div style={{ width: 40 }} aria-hidden="true" />
                </header>

                <main id="main-content" className={styles.content}>
                    {children}
                </main>
            </div>
        </div>
    );
}
