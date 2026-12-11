
import { Home, BrickWall, Package, Mountain, AlignJustify } from 'lucide-react';

function getMaterialIcon(key) {
    switch (key) {
        case 'bricks':
            return {
                Icon: BrickWall,
                iconClass: 'text-amber-700',
                bgClass: 'bg-amber-100/70',
            };
        case 'cement':
            return {
                Icon: Package,
                iconClass: 'text-amber-800',
                bgClass: 'bg-amber-100/60',
            };
        case 'sand':
            return {
                Icon: Mountain,
                iconClass: 'text-amber-500',
                bgClass: 'bg-yellow-100/70',
            };
        case 'crush':
            return {
                Icon: Mountain,
                iconClass: 'text-slate-600',
                bgClass: 'bg-slate-200/70',
            };
        case 'steel':
        default:
            return {
                Icon: AlignJustify,
                iconClass: 'text-slate-700',
                bgClass: 'bg-slate-200/70',
            };
    }
}

export default function FloorBoqCard({
    cardTitle,
    floorBadgeLabel,
    items = [],
}) {
    return (
        <section className="flex min-w-0 flex-col rounded-2xl border border-slate-200/75 bg-white p-4 shadow-2xs sm:p-6">
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                {cardTitle}
            </h2>

            {/* FLOOR HEADER BANNER */}
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200/70 bg-slate-50/50 px-3.5 py-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0b1d39] text-white">
                    <Home className="h-4 w-4" strokeWidth={2.2} />
                </span>

                <span className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                    {floorBadgeLabel}
                </span>
            </div>

            {/* TABLE HEADERS */}
            <div className="mt-4 grid grid-cols-[minmax(0,1fr)_92px_72px] items-center gap-2 px-2 text-[11px] font-semibold text-slate-400 sm:grid-cols-[minmax(0,1fr)_120px_86px] sm:gap-3 sm:text-xs">
                <span>Material</span>
                <span className="text-center">Quantity</span>
                <span className="text-center">Unit</span>
            </div>

            {/* AUTOMATICALLY CALCULATED MATERIAL ROWS */}
            <div className="mt-1.5 divide-y divide-slate-200/70 rounded-xl border border-slate-200/75 bg-white">
                {items.map((item) => {
                    const { Icon, iconClass, bgClass } = getMaterialIcon(item.key);

                    return (
                        <div
                            key={item.key}
                            className="grid grid-cols-[minmax(0,1fr)_92px_72px] items-center gap-2 px-3 py-3 sm:grid-cols-[minmax(0,1fr)_120px_86px] sm:gap-3 sm:px-4"
                        >
                            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                                <span
                                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${bgClass} ${iconClass}`}
                                >
                                    <Icon className="h-4 w-4" strokeWidth={2} />
                                </span>

                                <span className="break-words text-xs font-bold leading-snug text-slate-900 sm:text-sm">
                                    {item.material}
                                </span>
                            </div>

                            {/* READ-ONLY CALCULATED QUANTITY */}
                            <div
                                aria-label={`${floorBadgeLabel} ${item.material} calculated quantity`}
                                className="flex h-9 w-full items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs font-bold tabular-nums text-slate-800 sm:text-sm"
                            >
                                {Number(item.quantity || 0).toLocaleString('en-PK', {
                                    maximumFractionDigits: 3,
                                })}
                            </div>

                            {/* UNIT */}
                            <div className="flex h-9 w-full items-center justify-center rounded-lg border border-slate-200/90 bg-slate-50/70 px-2 text-xs font-medium text-slate-600">
                                {item.unit}
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
