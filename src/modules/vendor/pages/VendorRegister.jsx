import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    Store,
    User,
    Mail,
    Phone,
    MapPin,
    Layers,
    Lock,
    Eye,
    EyeOff,
    Loader2,
} from 'lucide-react';

import PublicLayout from '../../../layouts/PublicLayout';
import HeroShowcase from '../../../components/common/HeroShowcase';
import vendorHero from '../../../assets/hero1.png';
import api from '../../../services/api';

export default function VendorRegister() {
    const navigate = useNavigate();

    const [categories, setCategories] = useState([]);
    const [formData, setFormData] = useState({
        shopName: '',
        fullName: '',
        email: '',
        primaryCategoryId: '',
        city: '',
        shopAddress: '',
        phoneNumber: '',
        password: '',
        confirmPassword: '',
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        api.get('/catalog/categories')
            .then((res) => {
                if (res.data?.success && Array.isArray(res.data.categories)) {
                    setCategories(res.data.categories);
                }
            })
            .catch(() => {});
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        if (errorMessage) setErrorMessage('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isLoading) return;

        const {
            shopName,
            fullName,
            email,
            primaryCategoryId,
            city,
            shopAddress,
            phoneNumber,
            password,
            confirmPassword,
        } = formData;

        if (!shopName.trim() || !fullName.trim() || !email.trim() || !primaryCategoryId || !city.trim() || !phoneNumber.trim() || !password || !confirmPassword) {
            setErrorMessage('Please fill in all required fields, including your Primary Material Category.');
            return;
        }

        const normalizedEmail = email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            setErrorMessage('Please enter a valid email address.');
            return;
        }

        const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/;
        if (password.length < 8 || !passwordPattern.test(password)) {
            setErrorMessage('Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.');
            return;
        }

        if (password !== confirmPassword) {
            setErrorMessage('Password and Confirm Password do not match.');
            return;
        }

        setIsLoading(true);
        setErrorMessage('');

        try {
            const response = await api.post('/auth/register/vendor', {
                shopName: shopName.trim(),
                fullName: fullName.trim(),
                email: normalizedEmail,
                phone: phoneNumber.trim(),
                city: city.trim(),
                shopAddress: shopAddress.trim() || null,
                primaryCategoryId: primaryCategoryId ? Number(primaryCategoryId) : null,
                password,
            });

            if (response.data?.success) {
                navigate('/vendor/login', {
                    replace: true,
                    state: {
                        registrationSuccess: true,
                        message: 'Your Vendor account has been created successfully. Please login to continue.',
                        email: normalizedEmail,
                    },
                });
            } else {
                setErrorMessage(response.data?.message || 'Registration failed.');
            }
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message ||
                    error.message ||
                    'Registration failed. Please try again.'
            );
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <PublicLayout
            actionLabel="Login"
            actionTo="/vendor/login"
            actionState={{ role: 'vendor' }}
        >
            <div className="grid w-full grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-6">
                <section className="flex min-w-0 flex-col justify-center">
                    <div className="max-w-2xl">
                        <h1 className="text-[clamp(1.85rem,4.5vw,3.75rem)] font-extrabold leading-[1.08] tracking-tight text-[#0b1d39]">
                            Register <span className="text-amber-400">Vendor</span>
                        </h1>
                        <p className="mt-2 text-[clamp(1.05rem,1.9vw,1.6rem)] font-bold leading-snug text-[#0b1d39]">
                            Join BuildMate Supplier Network
                        </p>
                        <p className="mt-2 max-w-xl text-[clamp(0.875rem,1.15vw,1.0625rem)] leading-relaxed text-slate-600">
                            List your construction material rates and connect with customers near your shop.
                        </p>
                    </div>

                    <div className="mt-5 w-full max-w-[560px] rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-[0_14px_34px_rgba(11,29,57,0.08)] backdrop-blur-xs sm:mt-6 sm:p-6">
                        <form onSubmit={handleSubmit} noValidate className="space-y-3">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="relative">
                                    <Store className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        name="shopName"
                                        value={formData.shopName}
                                        onChange={handleChange}
                                        placeholder="Shop Name"
                                        disabled={isLoading}
                                        className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25"
                                    />
                                </div>
                                <div className="relative">
                                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        name="fullName"
                                        value={formData.fullName}
                                        onChange={handleChange}
                                        placeholder="Vendor Name"
                                        disabled={isLoading}
                                        className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="relative">
                                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        placeholder="Email Address"
                                        disabled={isLoading}
                                        className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25"
                                    />
                                </div>
                                <div className="relative">
                                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="tel"
                                        name="phoneNumber"
                                        value={formData.phoneNumber}
                                        onChange={handleChange}
                                        placeholder="Phone Number"
                                        disabled={isLoading}
                                        className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="relative">
                                    <Layers className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <select
                                        name="primaryCategoryId"
                                        value={formData.primaryCategoryId}
                                        onChange={handleChange}
                                        disabled={isLoading}
                                        required
                                        className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-800 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25"
                                    >
                                        <option value="">Select Category (Required) *</option>
                                        {categories.map((c) => (
                                            <option key={c.categoryId} value={c.categoryId}>
                                                {c.categoryName}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="relative">
                                    <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        name="city"
                                        value={formData.city}
                                        onChange={handleChange}
                                        placeholder="City (e.g. Rawalpindi)"
                                        disabled={isLoading}
                                        className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25"
                                    />
                                </div>
                            </div>

                            <div className="relative">
                                <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    name="shopAddress"
                                    value={formData.shopAddress}
                                    onChange={handleChange}
                                    placeholder="Shop Address (e.g. Saddar, Rawalpindi)"
                                    disabled={isLoading}
                                    className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="relative">
                                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        name="password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        placeholder="Password"
                                        disabled={isLoading}
                                        className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((p) => !p)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                                    >
                                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                                <div className="relative">
                                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type={showConfirmPassword ? 'text' : 'password'}
                                        name="confirmPassword"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        placeholder="Confirm Password"
                                        disabled={isLoading}
                                        className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/25"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword((p) => !p)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                                    >
                                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                            </div>

                            {errorMessage && (
                                <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs font-medium text-rose-600">
                                    {errorMessage}
                                </p>
                            )}

                            <div className="pt-1.5">
                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="mx-auto flex h-11 w-full max-w-[260px] cursor-pointer items-center justify-center gap-2 rounded-full bg-amber-400 text-sm font-bold text-[#0b1d39] shadow-sm transition hover:bg-amber-300 disabled:opacity-70"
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

                            <p className="pt-1 text-center text-xs text-slate-500 sm:text-sm">
                                Already have an account?{' '}
                                <Link to="/vendor/login" className="font-bold text-amber-500 hover:text-amber-600 hover:underline">
                                    Login
                                </Link>
                            </p>
                        </form>
                    </div>
                </section>

                <HeroShowcase
                    image={vendorHero}
                    alt="BuildMate vendor registration"
                />
            </div>
        </PublicLayout>
    );
}
