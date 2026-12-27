'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, MessageCircle, Bus, Car, Bike, Navigation } from 'lucide-react';
import CityGrid from '@/components/Visuals/CityGrid';
import styles from './page.module.css';

const TRANSIT_MODES = [
    { label: 'Keke', icon: Navigation },
    { label: 'Keke Bus', icon: Bus },
    { label: 'Bus', icon: Bus },
    { label: 'Taxi', icon: Car },
    { label: 'Bike', icon: Bike },
];

export default function HomePage() {
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const router = useRouter();

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (!from.trim() && !to.trim()) return;
        router.push(`/search?from=${encodeURIComponent(from.trim())}&to=${encodeURIComponent(to.trim())}`);
    };

    return (
        <div className={styles.container}>
            {/* Hero + Route Search */}
            <section className={styles.heroSection}>
                <div className={styles.heroVisual} aria-hidden="true">
                    <CityGrid />
                </div>
                <div className={styles.heroContent}>
                    <h1 className={styles.h1}>
                        Move Smarter.
                        <br />
                        Deliver Faster.
                        <br />
                        Stress Less.
                    </h1>
                    <p className={styles.subText}>
                        Intelligent road transit routing for Port Harcourt. Verified fare estimates, live road alerts, and step-by-step navigation — free for every commuter.
                    </p>
                </div>

                {/* Route Search Card */}
                <form className={styles.heroSearchCard} onSubmit={handleSearch} aria-label="Search transit routes">
                    <h2 className={styles.heroSearchTitle}>Where to?</h2>
                    <div className={styles.inputGroup}>
                        <label htmlFor="hero-from">Starting point</label>
                        <input
                            id="hero-from"
                            className={styles.darkInput}
                            placeholder="e.g. Mile 1 Market"
                            value={from}
                            onChange={(e) => setFrom(e.target.value)}
                            autoComplete="off"
                        />
                    </div>
                    <div className={styles.inputGroup}>
                        <label htmlFor="hero-to">Destination</label>
                        <input
                            id="hero-to"
                            className={styles.darkInput}
                            placeholder="e.g. Garrison Junction"
                            value={to}
                            onChange={(e) => setTo(e.target.value)}
                            autoComplete="off"
                        />
                    </div>
                    <button type="submit" className={styles.findBtn}>
                        Find Route
                    </button>
                    <ul className={styles.heroSearchVehicles} aria-label="Supported transit modes" style={{ listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center', margin: 0, padding: 0 }}>
                        {TRANSIT_MODES.map(({ label, icon: Icon }) => (
                            <li key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                <Icon size={14} aria-hidden="true" />
                                <span>{label}</span>
                            </li>
                        ))}
                    </ul>
                </form>
            </section>

            {/* For Businesses */}
            <section className={styles.splitSection}>
                <div className={styles.splitGrid}>
                    <div>
                        <h2 className={styles.sectionTitle}>
                            Your Digital Storefront.
                            <br />
                            Port Harcourt-Wide Reach.
                        </h2>
                        <p className={styles.subText} style={{ marginBottom: '28px' }}>
                            List your business on DAL and access our fleet for deliveries, logistics, and local visibility.
                        </p>
                        <Link
                            href="/list-your-business"
                            className={styles.ctaGold}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}
                        >
                            <span>List Your Business Free</span>
                            <ArrowRight size={18} aria-hidden="true" />
                        </Link>
                    </div>
                </div>
            </section>

            {/* WhatsApp Strip */}
            <section className={styles.whatsappStrip}>
                <div>
                    <h2 className={styles.sectionTitle} style={{ fontSize: 'var(--text-xl)', marginBottom: '6px' }}>
                        DAL is also on WhatsApp
                    </h2>
                    <p style={{ fontSize: 'var(--text-base)', color: 'var(--text-secondary)', margin: 0 }}>
                        Access routes and road alerts in one chat.{' '}
                        <strong style={{ color: 'var(--color-gold)' }}>Full access — Premium feature.</strong>
                    </p>
                </div>
                <a
                    href="https://wa.me/2348000000000"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.whatsappBtn}
                >
                    <MessageCircle size={20} aria-hidden="true" />
                    <span>Chat Now</span>
                </a>
            </section>
        </div>
    );
}
