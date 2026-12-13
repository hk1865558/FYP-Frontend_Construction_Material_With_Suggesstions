
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowRight, Loader2 } from 'lucide-react';

import PublicLayout from '../../../layouts/PublicLayout';
import HeroShowcase from '../../../components/common/HeroShowcase';
import customerHero from '../../../assets/ahero.png';
import api from '../../../services/api';

export default function CustomerForgotPassword() {
    const [email, setEmail] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (isLoading) return;

        const normalizedEmail = email.trim().toLowerCase();

        if (!normalizedEmail) {
            setErrorMessage('Please enter your email address.');
            return;
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(normalizedEmail)) {
            setErrorMessage('Please enter a valid email address.');
            return;
        }

        setIsLoading(true);
        setErrorMessage('');
        setSuccessMessage('');

        try {
            const response = await api.post('/auth/forgot-password', {
                email: normalizedEmail,
            });

            if (response.data?.success) {
                setSuccessMessage(
                    response.data.message ||
                    'If an active Customer account exists for this email, a password reset link will be sent.'
                );
            } else {
                setErrorMessage(
                    response.data?.message ||
                    'Unable to process your request. Please try again.'
                );
            }
        } catch (error) {
            console.error('Forgot password error:', error);

            setErrorMessage(
                error.response?.data?.message ||
                'Unable to connect to the server. Please try again.'
            );
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <PublicLayout
            actionLabel="Login"
            actionTo="/customer/login"
            actionState={{ role: 'customer' }}
        >
            <div className="grid w-full grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-6">

                <section className="flex min-w-0 flex-col justify-center">
                    <div className="max-w-2xl">
                        <h1 className="text-[clamp(1.85rem,4.5vw,3.75rem)] font-extrabold leading-[1.08] tracking-tight text-[#0b1d39]">
                            Forgot <span className="text-amber-400">Password?</span>
                        </h1>

                        <p className="mt-2 text-[clamp(1.05rem,1.9vw,1.6rem)] font-bold leading-snug text-[#0b1d39]">
                            Recover Your Account
                        </p>

                        <p className="mt-2 max-w-xl text-[clamp(0.875rem,1.15vw,1.0625rem)] leading-relaxed text-slate-600">
                            Enter the email address associated with your BuildMate Customer account. We will send you a password reset link if an active account exists.
                        </p>
                    </div>

                    <div className="mt-5 w-full max-w-[540px] rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-[0_14px_34px_rgba(11,29,57,0.08)] backdrop-blur-xs sm:mt-6 sm:p-7">

                        <form onSubmit={handleSubmit} noValidate className="space-y-4">

                            <div className="relative">
                                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value);
                                        setErrorMessage('');
                                        setSuccessMessage('');
                                    }}
                                    placeholder="Email Address"
                                    aria-label="Email Address"
                                    autoComplete="email"
                                    disabled={isLoading}
                                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25 disabled:cursor-not-allowed disabled:opacity-60"
                                />
                            </div>

                            {errorMessage && (
                                <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs font-medium text-rose-600">
                                    {errorMessage}
                                </p>
                            )}

                            {successMessage && (
                                <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-center text-xs font-medium leading-relaxed text-emerald-700">
                                    {successMessage}
                                </p>
                            )}

                            <button
                                type="submit"
                                disabled={isLoading}
                                className="mx-auto flex h-11 w-full max-w-[280px] cursor-pointer items-center justify-center gap-2 rounded-full bg-amber-400 text-sm font-bold text-[#0b1d39] shadow-sm transition hover:bg-amber-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Sending...
                                    </>
                                ) : (
                                    <>
                                        <ArrowRight className="h-4 w-4" />
                                        Send Reset Link
                                    </>
                                )}
                            </button>

                            <p className="pt-1 text-center text-xs text-slate-500 sm:text-sm">
                                Remember your password?{' '}
                                <Link
                                    to="/customer/login"
                                    className="font-bold text-amber-500 hover:text-amber-600 hover:underline"
                                >
                                    Back to Login
                                </Link>
                            </p>
                        </form>
                    </div>
                </section>

                <HeroShowcase
                    image={customerHero}
                    alt="BuildMate house design and blueprint showcase"
                />
            </div>
        </PublicLayout>
    );
}
