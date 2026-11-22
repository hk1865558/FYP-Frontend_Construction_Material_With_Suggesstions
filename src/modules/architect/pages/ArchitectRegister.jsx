
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    User,
    Mail,
    Phone,
    Lock,
    Eye,
    EyeOff,
    Loader2,
} from 'lucide-react';

import PublicLayout from '../../../layouts/PublicLayout';
import HeroShowcase from '../../../components/common/HeroShowcase';
import architectHero from '../../../assets/ahero.png';
import api from '../../../services/api';

export default function ArchitectRegister() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        email: '',
        phoneNumber: '',
        password: '',
        confirmPassword: '',
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

        if (errorMessage) {
            setErrorMessage('');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (isLoading) return;

        const {
            firstName,
            lastName,
            email,
            phoneNumber,
            password,
            confirmPassword,
        } = formData;

        if (
            !firstName.trim() ||
            !lastName.trim() ||
            !email.trim() ||
            !phoneNumber.trim() ||
            !password ||
            !confirmPassword
        ) {
            setErrorMessage('Please fill in all required fields.');
            return;
        }

        const fullName = `${firstName.trim()} ${lastName.trim()}`;

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email.trim())) {
            setErrorMessage('Please enter a valid email address.');
            return;
        }

        if (password.length < 8) {
            setErrorMessage('Password must contain at least 8 characters.');
            return;
        }

        const passwordPattern =
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/;

        if (!passwordPattern.test(password)) {
            setErrorMessage(
                'Password must contain uppercase, lowercase, a number, and a special character.'
            );
            return;
        }

        if (password !== confirmPassword) {
            setErrorMessage('Password and Confirm Password do not match.');
            return;
        }

        setIsLoading(true);
        setErrorMessage('');

        try {
            const response = await api.post('/auth/register/architect', {
                fullName,
                email: email.trim().toLowerCase(),
                phone: phoneNumber.trim(),
                password,
            });

            if (response.data.success) {
                navigate('/architect/login', {
                    replace: true,
                    state: {
                        role: 'architect',
                        registrationSuccess: true,
                        message:
                            'Your Architect account has been created successfully. Please login to continue.',
                        email: email.trim().toLowerCase(),
                    },
                });
            } else {
                setErrorMessage(
                    response.data.message ||
                    'Registration could not be completed.'
                );
            }
        } catch (error) {
            console.error('Architect registration error:', error);

            const status = error.response?.status;
            const backendMessage = error.response?.data?.message;

            if (status === 409) {
                setErrorMessage(
                    backendMessage ||
                    'An account with this email already exists.'
                );
            } else if (status === 400) {
                setErrorMessage(
                    backendMessage ||
                    'Please check your registration details.'
                );
            } else if (error.response) {
                setErrorMessage(
                    backendMessage ||
                    'Registration failed. Please try again.'
                );
            } else {
                setErrorMessage(
                    'Unable to connect to the server. Please make sure the backend is running.'
                );
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <PublicLayout
            actionLabel="Login"
            actionTo="/architect/login"
            actionState={{ role: 'architect' }}
        >
            <div className="grid w-full grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-6">

                {/* Registration Form Section */}
                <section className="flex min-w-0 flex-col justify-center">

                    <div className="max-w-2xl">
                        <h1 className="text-[clamp(1.85rem,4.5vw,3.75rem)] font-extrabold leading-[1.08] tracking-tight text-[#0b1d39]">
                            Register <span className="text-amber-400">Now!</span>
                        </h1>

                        <p className="mt-2 text-[clamp(1.05rem,1.9vw,1.6rem)] font-bold leading-snug text-[#0b1d39]">
                            Create Architect Account
                        </p>

                        <p className="mt-2 max-w-xl text-[clamp(0.875rem,1.15vw,1.0625rem)] leading-relaxed text-slate-600">
                            Join us and start planning your dream home with accurate material estimates and smart BOQ suggestions.
                        </p>
                    </div>

                    <div className="mt-5 w-full max-w-[560px] rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-[0_14px_34px_rgba(11,29,57,0.08)] backdrop-blur-xs sm:mt-6 sm:p-6">

                        <form onSubmit={handleSubmit} noValidate className="space-y-3">

                            {/* First Name and Last Name */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                                <div className="relative">
                                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                                    <input
                                        type="text"
                                        name="firstName"
                                        value={formData.firstName}
                                        onChange={handleChange}
                                        placeholder="First Name"
                                        aria-label="First Name"
                                        autoComplete="given-name"
                                        disabled={isLoading}
                                        className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25 disabled:opacity-60"
                                    />
                                </div>

                                <div className="relative">
                                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                                    <input
                                        type="text"
                                        name="lastName"
                                        value={formData.lastName}
                                        onChange={handleChange}
                                        placeholder="Last Name"
                                        aria-label="Last Name"
                                        autoComplete="family-name"
                                        disabled={isLoading}
                                        className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25 disabled:opacity-60"
                                    />
                                </div>
                            </div>

                            {/* Email */}
                            <div className="relative">
                                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="Email Address"
                                    aria-label="Email Address"
                                    autoComplete="email"
                                    disabled={isLoading}
                                    className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25 disabled:opacity-60"
                                />
                            </div>

                            {/* Phone Number */}
                            <div className="relative">
                                <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                                <input
                                    type="tel"
                                    name="phoneNumber"
                                    value={formData.phoneNumber}
                                    onChange={handleChange}
                                    placeholder="Phone Number"
                                    aria-label="Phone Number"
                                    autoComplete="tel"
                                    disabled={isLoading}
                                    className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25 disabled:opacity-60"
                                />
                            </div>

                            {/* Password Fields */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                                {/* Password */}
                                <div className="relative">
                                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        name="password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        placeholder="Password"
                                        aria-label="Password"
                                        autoComplete="new-password"
                                        disabled={isLoading}
                                        className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25 disabled:opacity-60"
                                    />

                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-[#0b1d39]"
                                    >
                                        {showPassword ? (
                                            <EyeOff className="h-4 w-4" />
                                        ) : (
                                            <Eye className="h-4 w-4" />
                                        )}
                                    </button>
                                </div>

                                {/* Confirm Password */}
                                <div className="relative">
                                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                                    <input
                                        type={showConfirmPassword ? 'text' : 'password'}
                                        name="confirmPassword"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        placeholder="Confirm Password"
                                        aria-label="Confirm Password"
                                        autoComplete="new-password"
                                        disabled={isLoading}
                                        className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25 disabled:opacity-60"
                                    />

                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                                        aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-[#0b1d39]"
                                    >
                                        {showConfirmPassword ? (
                                            <EyeOff className="h-4 w-4" />
                                        ) : (
                                            <Eye className="h-4 w-4" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            <p className="px-1 text-[11px] leading-relaxed text-slate-500">
                                Password must contain at least 8 characters, including uppercase, lowercase, a number, and a special character.
                            </p>

                            {/* Error Message */}
                            {errorMessage && (
                                <p
                                    role="alert"
                                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs font-medium text-rose-600"
                                >
                                    {errorMessage}
                                </p>
                            )}

                            {/* Sign Up Button */}
                            <div className="pt-1.5">
                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="mx-auto flex h-11 w-full max-w-[260px] cursor-pointer items-center justify-center gap-2 rounded-full bg-amber-400 text-sm font-bold text-[#0b1d39] shadow-sm transition hover:bg-amber-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
                                >
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Creating Account...
                                        </>
                                    ) : (
                                        'Sign Up'
                                    )}
                                </button>
                            </div>

                            {/* Login Link */}
                            <p className="pt-1 text-center text-xs text-slate-500 sm:text-sm">
                                Already have an account?{' '}
                                <Link
                                    to="/architect/login"
                                    state={{ role: 'architect' }}
                                    className="font-bold text-amber-500 hover:text-amber-600 hover:underline"
                                >
                                    Login
                                </Link>
                            </p>

                        </form>
                    </div>
                </section>

                {/* Hero Section */}
                <HeroShowcase
                    image={architectHero}
                    alt="Architect house design and blueprint showcase"
                />

            </div>
        </PublicLayout>
    );
}
