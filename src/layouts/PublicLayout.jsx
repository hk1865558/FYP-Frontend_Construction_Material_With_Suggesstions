import { Link } from 'react-router-dom';
import BrandLogo from '../components/common/BrandLogo';
import FeatureStrip from '../components/common/FeatureStrip';

export default function PublicLayout({
    children,
    actionLabel,
    actionTo,
    actionState,
}) {
    return (
        <div className="flex min-h-dvh w-full flex-col overflow-x-hidden bg-gradient-to-br from-sky-100/80 via-slate-50 to-sky-100/60 text-[#0b1d39]">
            <header className="relative z-20 flex w-full items-center justify-between gap-3 px-3 pt-3 sm:px-7 sm:pt-4 lg:px-10 lg:pt-5">
                <div className="min-w-0 rounded-br-[28px] bg-[#0b1d39] py-2 pl-2.5 pr-5 shadow-sm sm:rounded-br-[36px] sm:py-3 sm:pl-4 sm:pr-9">
                    <BrandLogo />
                </div>

                {actionLabel && actionTo && (
                    <Link
                        to={actionTo}
                        state={actionState}
                        className="shrink-0 rounded-full bg-amber-400 px-4 py-1.5 text-xs font-bold text-[#0b1d39] shadow-sm transition hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 sm:px-7 sm:py-2.5 sm:text-sm"
                    >
                        {actionLabel}
                    </Link>
                )}
            </header>

            <main className="relative z-10 mx-auto flex w-full max-w-[1600px] flex-1 items-center px-3 py-5 sm:px-7 sm:py-8 lg:px-10 lg:py-4">
                {children}
            </main>

            <FeatureStrip />

            <footer className="relative z-20 w-full bg-[#0b1d39] text-white">
                <div className="mx-auto flex w-full max-w-[1600px] flex-col items-center justify-between gap-1.5 px-4 py-3 text-xs sm:flex-row sm:px-7 sm:py-3.5 sm:text-sm lg:px-10">
                    <p className="text-slate-200">
                        <span className="font-bold text-white">BuildMate</span> © 2026. All rights reserved.
                    </p>
                    <p className="font-medium text-slate-200">
                        Building Better <span className="font-bold text-amber-400">Together</span>
                    </p>
                </div>
            </footer>
        </div>
    );
}