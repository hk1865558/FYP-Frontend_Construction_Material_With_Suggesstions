
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    User,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
} from 'lucide-react';

import PublicLayout from '../../../layouts/PublicLayout';
import HeroShowcase from '../../../components/common/HeroShowcase';
import customerHero from '../../../assets/ahero.png';
import api from '../../../services/api';

export default function CustomerLogin() {
    const navigate = useNavigate();
    const location = useLocation();

    const [formData, setFormData] = useState({
        identifier: location.state?.email || '',
        password: '',
    });

    const [showPassword, setShowPassword] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState(
        location.state?.registrationSuccess
            ? location.state.message || 'Registration successful. Please log in.'
            : ''
    );
    const [isLoading, setIsLoading] = useState(false);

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

        if (!formData.identifier.trim() || !formData.password) {
            setErrorMessage('Please enter your email address and password.');
            return;
        }

        setIsLoading(true);
        setErrorMessage('');

        try {
            const response = await api.post('/auth/login', {
                email: formData.identifier.trim().toLowerCase(),
                password: formData.password,
            });

            const data = response.data;

            if (!data?.success || !data.token || !data.user) {
                throw new Error(data?.message || 'Unable to login.');
            }

            if (data.user.role?.toLowerCase() !== 'customer') {
                setErrorMessage(
                    'This account is not registered as a Customer account.'
                );
                return;
            }

            localStorage.setItem('buildmate_token', data.token);
            localStorage.setItem(
                'buildmate_user',
                JSON.stringify(data.user)
            );

            navigate('/customer/dashboard', { replace: true });

        } catch (error) {
            console.error('Customer login error:', error);

            setErrorMessage(
                error.response?.data?.message ||
                error.message ||
                'Unable to connect to the server. Please try again.'
            );
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <PublicLayout
            actionLabel="Signup"
            actionTo="/customer/register"
            actionState={{ role: 'customer' }}
        >
            <div className="grid w-full grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-6">

                <section className="flex min-w-0 flex-col justify-center">
                    <div className="max-w-2xl">
                        <h1 className="text-[clamp(1.85rem,4.5vw,3.75rem)] font-extrabold leading-[1.08] tracking-tight text-[#0b1d39]">
                            Welcome <span className="text-amber-400">Back!</span>
                        </h1>

                        <p className="mt-2 text-[clamp(1.05rem,1.9vw,1.6rem)] font-bold leading-snug text-[#0b1d39]">
                            Customer Portal
                        </p>

                        <p className="mt-2 max-w-xl text-[clamp(0.875rem,1.15vw,1.0625rem)] leading-relaxed text-slate-600">
                            Login to your BuildMate account and continue planning your dream home.
                        </p>
                    </div>

                    <div className="mt-5 w-full max-w-[540px] rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-[0_14px_34px_rgba(11,29,57,0.08)] backdrop-blur-xs sm:mt-6 sm:p-7">

                        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">

                            {successMessage && (
                                <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-center text-xs font-medium text-emerald-700">
                                    {successMessage}
                                </p>
                            )}

                            <div className="relative">
                                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                                <input
                                    type="email"
                                    name="identifier"
                                    value={formData.identifier}
                                    onChange={handleChange}
                                    placeholder="Email Address"
                                    aria-label="Email Address"
                                    autoComplete="username"
                                    disabled={isLoading}
                                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25 disabled:cursor-not-allowed disabled:opacity-60"
                                />
                            </div>

                            <div className="relative">
                                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    placeholder="Password"
                                    aria-label="Password"
                                    autoComplete="current-password"
                                    disabled={isLoading}
                                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25 disabled:cursor-not-allowed disabled:opacity-60"
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-[#0b1d39]"
                                >
                                    {showPassword
                                        ? <EyeOff className="h-4 w-4" />
                                        : <Eye className="h-4 w-4" />}
                                </button>
                            </div>

                            <div className="flex justify-end">
                                <Link
                                    to="/customer/forgot-password"
                                    className="text-xs font-semibold text-amber-600 hover:text-amber-700 hover:underline"
                                >
                                    Forgot Password?
                                </Link>
                            </div>

                            {errorMessage && (
                                <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs font-medium text-rose-600">
                                    {errorMessage}
                                </p>
                            )}

                            <div className="pt-1">
                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="mx-auto flex h-11 w-full max-w-[260px] cursor-pointer items-center justify-center gap-2 rounded-full bg-amber-400 text-sm font-bold text-[#0b1d39] shadow-sm transition hover:bg-amber-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                                    <span>{isLoading ? 'Logging in...' : 'Login'}</span>
                                </button>
                            </div>

                            <p className="pt-1 text-center text-xs text-slate-500 sm:text-sm">
                                Don&apos;t have an account?{' '}
                                <Link
                                    to="/customer/register"
                                    state={{ role: 'customer' }}
                                    className="font-bold text-amber-500 hover:text-amber-600 hover:underline"
                                >
                                    Sign Up
                                </Link>
                            </p>
                        </form>
                    </div>
                </section>

                <HeroShowcase
                    image={customerHero}
                    alt="Customer house design and blueprint showcase"
                />
            </div>
        </PublicLayout>
    );
}
