'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import AuthLayout from '@/components/auth/AuthLayout';
import styles from '@/components/auth/Auth.module.css';

function getSafeNextPath(nextParam: string | null, fallback = '/profile'): string {
    if (!nextParam) return fallback;
    if (nextParam.startsWith('/') && !nextParam.startsWith('//') && !nextParam.startsWith('/\\')) {
        return nextParam;
    }
    return fallback;
}

function LoginPageContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const supabase = createClient();

    const nextPath = getSafeNextPath(searchParams.get('next'), '/profile');

    const [view, setView] = useState<'email' | 'otp'>('email');
    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [checkingAuth, setCheckingAuth] = useState(true);

    // Redirect if already authenticated
    useEffect(() => {
        async function checkUser() {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                router.replace(nextPath);
            } else {
                setCheckingAuth(false);
            }
        }
        checkUser();
    }, [supabase, router, nextPath]);

    const handleGoogleLogin = async () => {
        setLoading(true);
        setError(null);
        const callbackUrl = new URL('/auth/callback', window.location.origin);
        callbackUrl.searchParams.set('next', nextPath);

        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: callbackUrl.toString(),
            },
        });
        if (error) {
            setError(error.message);
            setLoading(false);
        }
    };

    const handleSendOtp = async () => {
        if (!email || !email.includes('@')) {
            setError('Please enter a valid email address.');
            return;
        }

        setLoading(true);
        setError(null);

        const { error } = await supabase.auth.signInWithOtp({
            email,
            options: {
                shouldCreateUser: false,
            },
        });

        if (error) {
            setError(error.message);
        } else {
            setView('otp');
        }
        setLoading(false);
    };

    const handleVerifyOtp = async () => {
        if (code.length < 6) {
            setError('Please enter the 6-digit code.');
            return;
        }

        setLoading(true);
        setError(null);

        const { error } = await supabase.auth.verifyOtp({
            email,
            token: code,
            type: 'email',
        });

        if (error) {
            setError('Invalid code. Please try again.');
            setLoading(false);
        } else {
            router.replace(nextPath);
            router.refresh();
        }
    };

    if (checkingAuth) return null;

    return (
        <AuthLayout brandHeadline="Port Harcourt moves smarter with DAL.">
            <div>
                <h2 className={styles.heading}>Welcome back</h2>
                <p className={styles.subheading}>Sign in to your DAL account</p>

                <button
                    type="button"
                    className={styles.googleBtn}
                    onClick={handleGoogleLogin}
                    disabled={loading}
                >
                    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                        <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z" fill="#4285F4" />
                        <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853" />
                        <path d="M3.964 10.705A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.705V4.963H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.037l3.007-2.332z" fill="#FBBC05" />
                        <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.443 2.117.957 4.963l3.007 2.332C4.672 5.164 6.656 3.58 9 3.58z" fill="#EA4335" />
                    </svg>
                    <span className={styles.googleLabel}>Continue with Google</span>
                </button>

                <div className={styles.divider}>
                    <div className={styles.line} />
                    <span className={styles.dividerText}>or sign in with email</span>
                    <div className={styles.line} />
                </div>

                {view === 'email' ? (
                    <div className={styles.formGroup}>
                        <label htmlFor="login-email" className={styles.label}>EMAIL ADDRESS</label>
                        <input
                            id="login-email"
                            type="email"
                            className={styles.input}
                            placeholder="yourname@email.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            onFocus={() => setError(null)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSendOtp()}
                        />
                        {error && <p className={styles.error}>{error}</p>}

                        <button
                            type="button"
                            className={styles.primaryBtn}
                            onClick={handleSendOtp}
                            disabled={loading}
                        >
                            {loading && <div className={styles.spinner} />}
                            Send OTP Code
                        </button>
                        <p className={styles.note}>
                            We&apos;ll send a one-time code to your email. No password needed.
                        </p>
                    </div>
                ) : (
                    <div className={styles.formGroup}>
                        <label htmlFor="login-otp" className={styles.label}>ENTER YOUR CODE</label>
                        <input
                            id="login-otp"
                            type="text"
                            maxLength={6}
                            className={styles.input}
                            placeholder="000000"
                            value={code}
                            onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ''))}
                            onFocus={() => setError(null)}
                            onKeyDown={(e) => e.key === 'Enter' && handleVerifyOtp()}
                        />
                        {error && <p className={styles.error}>{error}</p>}

                        <button
                            type="button"
                            className={styles.primaryBtn}
                            onClick={handleVerifyOtp}
                            disabled={loading}
                        >
                            {loading && <div className={styles.spinner} />}
                            Verify Code
                        </button>
                        <p className={styles.footerNote}>
                            Didn&apos;t receive a code?{' '}
                            <button type="button" className={styles.link} onClick={handleSendOtp} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
                                Resend
                            </button>
                        </p>
                    </div>
                )}

                <div className={styles.footerNote}>
                    Don&apos;t have an account?{' '}
                    <Link href="/signup" className={styles.link}>Sign up</Link>
                </div>
            </div>
        </AuthLayout>
    );
}

export default function LoginPage() {
    return (
        <Suspense fallback={null}>
            <LoginPageContent />
        </Suspense>
    );
}
