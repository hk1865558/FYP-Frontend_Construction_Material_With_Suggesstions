
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    Loader2,
} from 'lucide-react';

import PublicLayout from '../../../layouts/PublicLayout';
import HeroShowcase from '../../../components/common/HeroShowcase';
import customerHero from '../../../assets/ahero.png';
import api from '../../../services/api';

export default function CustomerResetPassword() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const token = searchParams.get('token') || '';

    const [formData, setFormData] = useState({
        newPassword: '',
        confirmPassword: '',
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const [isSuccess, setIsSuccess] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

        setErrorMessage('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (isLoading) return;

        if (!token) {
            setErrorMessage(
                'The password reset link is missing its token. Please request a new reset link.'
            );
            return;
        }

        const { newPassword, confirmPassword } = formData;

        if (!newPassword || !confirmPassword) {
            setErrorMessage('Please enter and confirm your new password.');
            return;
        }

        if (newPassword.length < 8) {
            setErrorMessage('Password must contain at least 8 characters.');
            return;
        }

        const passwordPattern =
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/;

        if (!passwordPattern.test(newPassword)) {
            setErrorMessage(
                'Password must contain uppercase, lowercase, a number, and a special character.'
            );
            return;
        }

        if (newPassword !== confirmPassword) {
            setErrorMessage('Passwords do not match.');
            return;
        }

        setIsLoading(true);
        setErrorMessage('');

        try {
            const response = await api.post('/auth/reset-password', {
                token,
                newPassword,
                confirmPassword,
            });

            if (response.data?.success) {
                setIsSuccess(true);
            } else {
                setErrorMessage(
                    response.data?.message ||
                    'Unable to reset your password. Please try again.'
                );
            }
        } catch (error) {
            console.error('Reset password error:', error);

            setErrorMessage(
                error.response?.data?.message ||
                'Unable to reset your password. The link may have expired.'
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
                            Reset <span className="text-amber-400">Password</span>
                        </h1>

                        <p className="mt-2 text-[clamp(1.05rem,1.9vw,1.6rem)] font-bold leading-snug text-[#0b1d39]">
                            Create a New Password
                        </p>

                        <p className="mt-2 max-w-xl text-[clamp(0.875rem,1.15vw,1.0625rem)] leading-relaxed text-slate-600">
                            Choose a strong password to secure your BuildMate Customer account.
                        </p>
                    </div>

                    <div className="mt-5 w-full max-w-[540px] rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-[0_14px_34px_rgba(11,29,57,0.08)] backdrop-blur-xs sm:mt-6 sm:p-7">

                        {isSuccess ? (
                            <div className="space-y-4 text-center">
                                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                                    <Lock className="h-6 w-6" />
                                </div>

                                <h2 className="text-lg font-bold text-[#0b1d39]">
                                    Password Reset Successful!
                                </h2>

                                <p className="text-sm leading-relaxed text-slate-600">
                                    Your password has been updated. You can now log in using your new password.
                                </p>

                                <button
                                    type="button"
                                    onClick={() => navigate('/customer/login', { replace: true })}
                                    className="mx-auto flex h-11 w-full max-w-[260px] items-center justify-center gap-2 rounded-full bg-amber-400 text-sm font-bold text-[#0b1d39] shadow-sm transition hover:bg-amber-300"
                                >
                                    <ArrowRight className="h-4 w-4" />
                                    Go to Login
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} noValidate className="space-y-4">

                                {!token && (
                                    <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs font-medium text-rose-600">
                                        Reset token is missing. Please request a new password reset link.
                                    </p>
                                )}

                                <div className="relative">
                                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        name="newPassword"
                                        value={formData.newPassword}
                                        onChange={handleChange}
                                        placeholder="New Password"
                                        aria-label="New Password"
                                        autoComplete="new-password"
                                        disabled={isLoading || !token}
                                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25 disabled:cursor-not-allowed disabled:opacity-60"
                                    />

                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0b1d39]"
                                    >
                                        {showPassword
                                            ? <EyeOff className="h-4 w-4" />
                                            : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>

                                <div className="relative">
                                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                                    <input
                                        type={showConfirmPassword ? 'text' : 'password'}
                                        name="confirmPassword"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        placeholder="Confirm New Password"
                                        aria-label="Confirm New Password"
                                        autoComplete="new-password"
                                        disabled={isLoading || !token}
                                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25 disabled:cursor-not-allowed disabled:opacity-60"
                                    />

                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                                        aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0b1d39]"
                                    >
                                        {showConfirmPassword
                                            ? <EyeOff className="h-4 w-4" />
                                            : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>

                                <p className="px-1 text-[11px] leading-relaxed text-slate-500">
                                    Password must contain at least 8 characters, including uppercase, lowercase, a number, and a special character.
                                </p>

                                {errorMessage && (
                                    <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs font-medium text-rose-600">
                                        {errorMessage}
                                    </p>
                                )}

                                <button
                                    type="submit"
                                    disabled={isLoading || !token}
                                    className="mx-auto flex h-11 w-full max-w-[280px] cursor-pointer items-center justify-center gap-2 rounded-full bg-amber-400 text-sm font-bold text-[#0b1d39] shadow-sm transition hover:bg-amber-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Updating Password...
                                        </>
                                    ) : (
                                        <>
                                            <ArrowRight className="h-4 w-4" />
                                            Reset Password
                                        </>
                                    )}
                                </button>

                                <p className="text-center text-xs text-slate-500 sm:text-sm">
                                    <Link
                                        to="/customer/forgot-password"
                                        className="font-bold text-amber-500 hover:text-amber-600 hover:underline"
                                    >
                                        Request a new reset link
                                    </Link>
                                </p>
                            </form>
                        )}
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
