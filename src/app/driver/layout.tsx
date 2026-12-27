'use client';

import React from 'react';
import { Map, ShoppingCart, DollarSign, Settings } from 'lucide-react';
import PortalLayout, { PortalNavItem } from '@/components/layout/PortalLayout';

const DRIVER_NAV_ITEMS: PortalNavItem[] = [
    { label: 'Road Intel', href: '/driver', icon: Map },
    { label: 'Errand Jobs', href: '/driver/errands', icon: ShoppingCart },
    { label: 'Earnings', href: '/driver/earnings', icon: DollarSign },
    { label: 'Settings', href: '/driver/settings', icon: Settings },
];

export default function DriverLayout({ children }: { children: React.ReactNode }) {
    return (
        <PortalLayout portalTitle="Driver" navItems={DRIVER_NAV_ITEMS}>
            {children}
        </PortalLayout>
    );
}
