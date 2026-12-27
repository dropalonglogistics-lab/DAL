'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Menu, Sun, Moon, ArrowUpRight } from 'lucide-react';
import Sidebar from '@/components/layout/Sidebar';
import NotificationBell from '@/components/Notifications/NotificationBell';
import styles from './DashboardLayout.module.css';

function Breadcrumb({ pathname }) {
    const segments = (pathname || '').split('/').filter(Boolean);
    const crumbs = segments.map((seg, i) => ({
        label: seg.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        href: '/' + segments.slice(0, i + 1).join('/'),
    }));

    return (
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
            {crumbs.map(({ label, href }, i) => (
                <span key={href} className={styles.breadcrumbGroup}>
                    {i > 0 && <ChevronRight size={13} className={styles.breadcrumbSep} aria-hidden="true" />}
                    {i === crumbs.length - 1 ? (
                        <span className={styles.breadcrumbCurrent}>{label}</span>
                    ) : (
                        <Link href={href} className={styles.breadcrumbItem}>
                            {label}
                        </Link>
                    )}
                </span>
            ))}
        </nav>
    );
}

/**
 * Single unified application shell for Admin, Superadmin, User Dashboard, and Business portals.
 * Eliminates duplicate top navigation bars by combining one persistent/drawer Sidebar
 * with one slim 60px top utility bar.
 */
export default function DashboardLayout({ children }) {
    const pathname = usePathname();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [theme, setTheme] = useState('light');

    useEffect(() => {
        setIsSidebarOpen(false);
    }, [pathname]);

    useEffect(() => {
        const isDark = document.documentElement.classList.contains('dark-mode');
        setTheme(isDark ? 'dark' : 'light');
    }, []);

    useEffect(() => {
        if (!isSidebarOpen) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setIsSidebarOpen(false);
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [isSidebarOpen]);

    const toggleTheme = () => {
        const next = theme === 'dark' ? 'light' : 'dark';
        setTheme(next);
        if (next === 'dark') {
            document.documentElement.classList.add('dark-mode');
            document.documentElement.classList.remove('light-mode');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.add('light-mode');
            document.documentElement.classList.remove('dark-mode');
            localStorage.setItem('theme', 'light');
        }
    };

    return (
        <div className={styles.dashboardRoot}>
            <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

            <div className={styles.dashboardMain}>
                <header className={styles.topBar}>
                    <div className={styles.topBarLeft}>
                        <button
                            type="button"
                            className={styles.mobileMenuBtn}
                            onClick={() => setIsSidebarOpen(true)}
                            aria-label="Open navigation menu"
                            aria-expanded={isSidebarOpen}
                        >
                            <Menu size={19} aria-hidden="true" />
                        </button>
                        <Breadcrumb pathname={pathname} />
                    </div>

                    <div className={styles.topBarActions}>
                        <Link href="/" className={styles.viewSiteBtn}>
                            <span>View Site</span>
                            <ArrowUpRight size={14} aria-hidden="true" />
                        </Link>
                        <button
                            type="button"
                            className={styles.iconBtn}
                            onClick={toggleTheme}
                            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                        >
                            {theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
                        </button>
                        <NotificationBell />
                    </div>
                </header>

                <main id="main-content" className={styles.dashboardContent}>
                    {children}
                </main>
            </div>
        </div>
    );
}
