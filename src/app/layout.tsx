import type { Metadata, Viewport } from 'next';
import './globals.css';
import PublicLayout from '@/components/layout/PublicLayout';
import OneSignalInit from '@/components/OneSignalInit';
import PostHogProvider from '@/components/Providers/PostHogProvider';
import CookieBanner from '@/components/legal/CookieBanner';
import AnalyticsTracker from '@/components/analytics/AnalyticsTracker';

export const metadata: Metadata = {
    title: 'Drop Along Logistics (DAL)',
    description: 'Intelligent Urban Routing & Mobility Platform for Port Harcourt and beyond.',
    icons: {
        icon: [
            { url: '/favicon.ico', sizes: 'any' },
            { url: '/icon.png', type: 'image/png', sizes: '192x192' },
        ],
        shortcut: '/favicon.ico',
        apple: '/apple-icon.png',
    },
};

/**
 * Viewport configuration preserving pinch-to-zoom accessibility (WCAG 1.4.4).
 */
export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                <script
                    dangerouslySetInnerHTML={{
                        __html: `
                            (function() {
                                try {
                                    var theme = localStorage.getItem('theme');
                                    if (theme === 'dark') {
                                        document.documentElement.classList.add('dark-mode');
                                    } else {
                                        document.documentElement.classList.add('light-mode');
                                    }
                                } catch (e) {}
                            })();
                        `,
                    }}
                />
            </head>
            <body className="antialiased">
                <a href="#main-content" className="skip-link">
                    Skip to main content
                </a>
                <PostHogProvider />
                <OneSignalInit />
                <AnalyticsTracker />
                <PublicLayout>
                    {children}
                </PublicLayout>
                <CookieBanner />
            </body>
        </html>
    );
}
