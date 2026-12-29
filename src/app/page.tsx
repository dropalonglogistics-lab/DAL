'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, MessageCircle, Bus, Car, Bike, Navigation } from 'lucide-react';
import CityGrid from '@/components/Visuals/CityGrid';
import { getWhatsAppLink } from '@/utils/whatsapp';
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
        const params = new URLSearchParams();
        if (from.trim()) params.set('from', from.trim());
        if (to.trim()) params.set('to', to.trim());
        const qs = params.toString();
        router.push(qs ? `/search?${qs}` : '/search');
    };

    return (
        <div className={styles.container}>
            {/* Section 1 — Hero & Route Search */}
            <section className={styles.heroSection}>
                <div className={styles.heroInner}>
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

                    {/* Framed Hero Visual Stage with CityGrid + Urban Transit Photo + Search Card */}
                    <div className={styles.heroStage}>
                        <img
                            src="https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&w=1200&q=80"
                            alt="Urban road network and city transit"
                            className={styles.heroStageImage}
                        />
                        <div className={styles.heroStageScrim} aria-hidden="true" />
                        <div className={styles.heroVisual} aria-hidden="true">
                            <CityGrid />
                        </div>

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
                            <ul className={styles.heroSearchVehicles} aria-label="Supported transit modes">
                                {TRANSIT_MODES.map(({ label, icon: Icon }) => (
                                    <li key={label} className={styles.vehicleModeItem}>
                                        <Icon size={13} aria-hidden="true" />
                                        <span>{label}</span>
                                    </li>
                                ))}
                            </ul>
                        </form>
                    </div>
                </div>
            </section>

            {/* Section 2 — For Businesses */}
            <section className={styles.splitSection}>
                <div className={styles.splitGrid}>
                    <div className={styles.splitCopy}>
                        <h2 className={styles.sectionTitle}>
                            Your Digital Storefront.
                            <br />
                            Port Harcourt-Wide Reach.
                        </h2>
                        <p className={styles.splitSubText}>
                            List your business on DAL and access our fleet for deliveries, logistics, and city-wide customer visibility.
                        </p>
                        <Link href="/list-your-business" className={styles.ctaGold}>
                            <span>List Your Business Free</span>
                            <ArrowRight size={18} aria-hidden="true" />
                        </Link>
                    </div>

                    <div className={styles.splitMedia}>
                        <img
                            src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1000&q=80"
                            alt="Modern logistics hub and packaged deliveries ready for dispatch"
                            className={styles.splitImage}
                        />
                    </div>
                </div>
            </section>

            {/* Section 3 — WhatsApp Strip */}
            <section className={styles.whatsappStrip}>
                <div className={styles.whatsappInner}>
                    <div>
                        <h2 className={styles.whatsappTitle}>DAL is also on WhatsApp</h2>
                        <p className={styles.whatsappSub}>
                            Search routes, check live road alerts, and track deliveries in one chat —{' '}
                            <strong className={styles.whatsappAccent}>instant bot access.</strong>
                        </p>
                    </div>
                    <a
                        href={getWhatsAppLink('Hi DAL')}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.whatsappBtn}
                    >
                        <MessageCircle size={20} aria-hidden="true" />
                        <span>Chat on WhatsApp</span>
                    </a>
                </div>
            </section>
        </div>
    );
}
