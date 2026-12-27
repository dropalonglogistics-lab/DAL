'use client';

import React from 'react';
import { Home, CheckSquare, DollarSign } from 'lucide-react';
import PortalLayout, { PortalNavItem } from '@/components/layout/PortalLayout';

const ERRAND_NAV_ITEMS: PortalNavItem[] = [
    { label: 'Overview', href: '/errand', icon: Home },
    { label: 'My Tasks', href: '/errand/tasks', icon: CheckSquare },
    { label: 'Earnings', href: '/errand/earnings', icon: DollarSign },
];

export default function ErrandLayout({ children }: { children: React.ReactNode }) {
    return (
        <PortalLayout portalTitle="Errand" navItems={ERRAND_NAV_ITEMS}>
            {children}
        </PortalLayout>
    );
}
