'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Package, Bike, Clock, CheckCircle, Share2, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import styles from './ComingSoonExpress.module.css';

export default function ComingSoonExpress() {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [count, setCount] = useState(0);
    const [registered, setRegistered] = useState(false);

    const fetchCount = () => {
        fetch('/api/waitlist?feature=f2')
            .then((res) => res.json())
            .then((data) => setCount(data.count || 0))
            .catch(() => {});
    };

    useEffect(() => {
        fetchCount();
        const interval = setInterval(fetchCount, 30000);
        return () => clearInterval(interval);
    }, []);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !phone.trim() || !email.trim()) return;
        setLoading(true);
        try {
            const res = await fetch('/api/waitlist', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: name.trim(), phone: phone.trim(), email: email.trim(), feature: 'f2' }),
            });
            const data = await res.json();
            if (data.success) {
                toast.success('You are on the DAL Express waitlist.');
                setRegistered(true);
                fetchCount();
            } else if (data.message === 'You are already on the list!') {
                toast.success('You are already on the waitlist.');
                setRegistered(true);
            } else {
                toast.error(data.message || 'Could not join the waitlist. Please try again.');
            }
        } catch {
            toast.error('Network error. Please check your connection and try again.');
        } finally {
            setLoading(false);
        }
    };

    const shareText = encodeURIComponent(
        'I just joined the waitlist for DAL Express — same-hour delivery across Port Harcourt. #DALExpress'
    );

    return (
        <div className={styles.page}>
            <Image
                src="/dal-logo-dark.png"
                alt="Drop Along Logistics"
                width={68}
                height={40}
                style={{ height: '40px', width: 'auto' }}
                className={`${styles.logo} logo-for-light`}
            />
            <Image
                src="/dal-logo-light.png"
                alt="Drop Along Logistics"
                width={68}
                height={40}
                style={{ height: '40px', width: 'auto' }}
                className={`${styles.logo} logo-for-dark`}
            />

            <h1 className={styles.heading}>Same-Hour Delivery Across Port Harcourt.</h1>

            <p className={styles.lead}>
                DAL Express is launching soon. Join the waitlist to get notified the moment dispatch opens in your area.
            </p>

            <div className={styles.highlights}>
                <div className={styles.highlightItem}>
                    <Bike size={18} className={styles.highlightIcon} aria-hidden="true" />
                    <span>Bike and Keke riders across Port Harcourt</span>
                </div>
                <div className={styles.highlightItem}>
                    <Package size={18} className={styles.highlightIcon} aria-hidden="true" />
                    <span>Envelopes to large parcels</span>
                </div>
                <div className={styles.highlightItem}>
                    <Clock size={18} className={styles.highlightIcon} aria-hidden="true" />
                    <span>Average delivery under 45 minutes</span>
                </div>
            </div>

            <div className={styles.card}>
                {registered ? (
                    <div className={styles.successState}>
                        <CheckCircle size={44} className={styles.successIcon} aria-hidden="true" />
                        <h2 className={styles.successTitle}>You are on the waitlist</h2>
                        <p className={styles.successCopy}>
                            We will notify you by email and SMS the moment DAL Express launches.
                        </p>
                    </div>
                ) : (
                    <form onSubmit={submit} className={styles.form}>
                        <div className={styles.field}>
                            <label htmlFor="express-name" className={styles.label}>Full Name</label>
                            <input
                                id="express-name"
                                type="text"
                                placeholder="e.g. Chinedu Okafor"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                disabled={loading}
                                className={styles.input}
                            />
                        </div>
                        <div className={styles.field}>
                            <label htmlFor="express-phone" className={styles.label}>Phone Number</label>
                            <input
                                id="express-phone"
                                type="tel"
                                placeholder="+234 800 000 0000"
                                required
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                disabled={loading}
                                className={styles.input}
                            />
                        </div>
                        <div className={styles.field}>
                            <label htmlFor="express-email" className={styles.label}>Email Address</label>
                            <input
                                id="express-email"
                                type="email"
                                placeholder="you@example.com"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                disabled={loading}
                                className={styles.input}
                            />
                        </div>

                        <button type="submit" disabled={loading} className={styles.submitBtn}>
                            {loading ? 'Joining waitlist...' : 'Notify Me at Launch'}
                        </button>
                    </form>
                )}

                <div className={`${styles.waitlistCount} tabular-nums`}>
                    Join <strong>{count.toLocaleString()}</strong> others already waiting
                </div>
            </div>

            <div className={styles.shareSection}>
                <p className={styles.shareLabel}>Share with friends in Port Harcourt</p>
                <div className={styles.shareActions}>
                    <a
                        href={`https://wa.me/?text=${shareText}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.shareBtn}
                    >
                        <MessageCircle size={16} aria-hidden="true" />
                        <span>WhatsApp</span>
                    </a>
                    <a
                        href={`https://twitter.com/intent/tweet?text=${shareText}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.shareBtn}
                    >
                        <Share2 size={16} aria-hidden="true" />
                        <span>Share on X</span>
                    </a>
                </div>
            </div>

            <p className={styles.footnote}>
                Already have a DAL account? Your profile upgrades automatically when DAL Express goes live.
            </p>
        </div>
    );
}
