import { Link } from 'react-router-dom';
import { House } from 'lucide-react';

export default function BrandLogo({
    to = '/',
    subtitle = 'Estimate Construction • For a Better Tomorrow',
    compact = false,
}) {
    return (
        <Link
            to={to}
            className="inline-flex min-w-0 items-center gap-2.5 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 sm:gap-3"
        >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-amber-400 bg-[#0b1d39] text-amber-400 sm:h-11 sm:w-11">
                <House className="h-4 w-4 sm:h-6 sm:w-6" strokeWidth={2.3} />
            </div>

            <div className="min-w-0 pr-1">
                <span className="block truncate text-lg font-extrabold leading-none tracking-tight sm:text-2xl lg:text-[26px]">
                    Build<span className="text-amber-400">Mate</span>
                </span>
                {!compact && subtitle && (
                    <span className="mt-1 block truncate text-[10px] font-medium tracking-wide text-slate-200 sm:text-xs">
                        {subtitle}
                    </span>
                )}
            </div>
        </Link>
    );
}