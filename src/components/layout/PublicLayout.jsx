'use client';

import { usePathname } from 'next/navigation';
import Navbar from '@/components/Navbar/Navbar';
import Footer from '@/components/layout/Footer';

/**
 * Routes that manage their own dedicated application shell (sidebar / full-bleed onboarding)
 * and should not be wrapped in duplicate public Navbar + Footer chrome.
 */
const APP_SHELL_PREFIXES = [
    '/welcome',
    '/dashboard',
    '/admin',
    '/superadmin',
    '/business',
    '/rider',
    '/driver',
    '/errand',
];

export default function PublicLayout({ children }) {
    const pathname = usePathname() || '';
    const isAppShell = APP_SHELL_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );

    if (isAppShell) {
        return <>{children}</>;
    }

    return (
        <>
            <Navbar />
            <main id="main-content">{children}</main>
            <Footer />
        </>
    );
}
