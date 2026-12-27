'use client';

import React from 'react';
import { Home, Navigation, DollarSign, Settings } from 'lucide-react';
import PortalLayout, { PortalNavItem } from '@/components/layout/PortalLayout';

const RIDER_NAV_ITEMS: PortalNavItem[] = [
    { label: 'Overview', href: '/rider', icon: Home },
    { label: 'Active Job', href: '/rider/active', icon: Navigation },
    { label: 'Earnings', href: '/rider/earnings', icon: DollarSign },
    { label: 'Settings', href: '/rider/settings', icon: Settings },
];

export default function RiderLayout({ children }: { children: React.ReactNode }) {
    return (
        <PortalLayout portalTitle="Rider" navItems={RIDER_NAV_ITEMS}>
            {children}
        </PortalLayout>
    );
}
