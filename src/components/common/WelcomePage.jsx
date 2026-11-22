import { Link } from 'react-router-dom';
import {
    DraftingCompass,
    HardHat,
    UserRound,
    ArrowRight,
    LogIn,
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import HeroShowcase from './HeroShowcase';

const ROLES = [
    {
        title: 'Architect',
        description: 'Access your projects and designs',
        icon: DraftingCompass,
        path: '/architect/login',
        cardClass: 'border-emerald-300 bg-emerald-50/70 hover:border-emerald-400',
        badgeClass: 'bg-emerald-100/90 text-slate-800',
        buttonClass: 'bg-emerald-600 hover:bg-emerald-700',
    },
    {
        title: 'Vendor',
        description: 'Manage your services and materials',
        icon: HardHat,
        path: '/vendor/login',
        cardClass: 'border-amber-300 bg-amber-50/75 hover:border-amber-400',
        badgeClass: 'bg-amber-100/90 text-slate-800',
        buttonClass: 'bg-amber-400 hover:bg-amber-500 text-slate-900',
    },
    {
        title: 'Customer',
        description: 'Find and plan your construction project',
        icon: UserRound,
        path: '/customer/login',
        cardClass: 'border-sky-200 bg-sky-50/60 hover:border-sky-300',
        badgeClass: 'bg-sky-100/80 text-slate-800',
        buttonClass: 'bg-[#0b1d39] hover:bg-[#132d56]',
    },
];

export default function WelcomePage() {
    return (
        <PublicLayout>
            <div className="grid w-full grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-6">
                <section className="flex min-w-0 flex-col justify-center">
                    <div className="max-w-2xl">
                        <h1 className="text-[clamp(1.85rem,4.5vw,3.75rem)] font-extrabold leading-[1.08] tracking-tight text-[#0b1d39]">
                            Welcome to Build<span className="text-amber-400">Mate</span>
                        </h1>

                        <p className="mt-2 text-[clamp(1.05rem,2.1vw,1.85rem)] font-bold leading-snug text-[#0b1d39]">
                            Estimate. Plan. Build Better.
                        </p>

                        <p className="mt-2 max-w-xl text-[clamp(0.875rem,1.15vw,1.0625rem)] leading-relaxed text-slate-600">
                            Get accurate construction material estimates,
                            professional suggestions and detailed BOQ for your project.
                        </p>
                    </div>

                    <div className="mt-5 w-full max-w-[650px] rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-[0_14px_34px_rgba(11,29,57,0.08)] backdrop-blur-xs sm:mt-6 sm:p-6">
                        <div className="text-center">
                            <div className="inline-flex items-center justify-center gap-2 sm:gap-2.5">
                                <LogIn
                                    className="h-5 w-5 text-[#0b1d39] sm:h-7 sm:w-7"
                                    strokeWidth={2.3}
                                />
                                <h2 className="text-lg font-extrabold tracking-tight text-[#0b1d39] sm:text-2xl lg:text-[28px]">
                                    Login As
                                </h2>
                            </div>
                            <p className="mt-1 text-xs font-medium text-slate-500 sm:text-sm">
                                Choose your role to continue
                            </p>
                        </div>

                        <div className="mt-4 grid grid-cols-1 gap-3 sm:mt-5 sm:grid-cols-3 sm:gap-3.5">
                            {ROLES.map((role) => {
                                const Icon = role.icon;

                                return (
                                    <Link
                                        key={role.title}
                                        to={role.path}
                                        state={{ role: role.title.toLowerCase() }}
                                        className={`group flex min-w-0 flex-col items-center justify-between rounded-xl border px-3 py-4 text-center transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 sm:px-2.5 sm:py-5 ${role.cardClass}`}
                                    >
                                        <div
                                            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full sm:h-16 sm:w-16 ${role.badgeClass}`}
                                        >
                                            <Icon className="h-6 w-6 sm:h-8 sm:w-8" strokeWidth={1.8} />
                                        </div>

                                        <div className="mt-2.5 sm:mt-3">
                                            <h3 className="text-base font-bold text-[#0b1d39] sm:text-lg">
                                                {role.title}
                                            </h3>
                                            <p className="mt-1 line-clamp-2 max-w-[175px] text-xs leading-4 text-slate-600">
                                                {role.description}
                                            </p>
                                        </div>

                                        <span
                                            className={`mt-3.5 inline-flex h-7 w-9 items-center justify-center rounded-md text-white transition-transform duration-200 group-hover:translate-x-0.5 ${role.buttonClass}`}
                                        >
                                            <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                                        </span>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                </section>

                <HeroShowcase />
            </div>
        </PublicLayout>
    );
}