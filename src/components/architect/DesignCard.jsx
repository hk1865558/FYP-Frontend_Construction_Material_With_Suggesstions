import { MoreVertical } from 'lucide-react';

export default function DesignCard({
    design,
    isMenuOpen,
    onToggleMenu,
    onToggleStatus,
    onDelete,
}) {
    const isPublished = design.status === 'Published';

    return (
        <div className="relative flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white p-3.5 shadow-2xs transition hover:border-slate-300/80">
            <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
                <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-20 sm:w-24">
                    <img
                        src={design.image}
                        alt={design.title}
                        className="h-full w-full object-cover object-center"
                    />
                </div>

                <div className="min-w-0">
                    <h4 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                        {design.title}
                    </h4>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                        {design.specs}
                    </p>
                    <span
                        className={`mt-2 inline-flex items-center rounded-md px-2.5 py-0.5 text-[11px] font-semibold ${
                            isPublished
                                ? 'bg-emerald-100/80 text-emerald-700'
                                : 'bg-amber-100/80 text-amber-700'
                        }`}
                    >
                        {design.status}
                    </span>
                </div>
            </div>

            <div className="relative shrink-0">
                <button
                    type="button"
                    onClick={onToggleMenu}
                    aria-label={`Actions for ${design.title}`}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                    <MoreVertical className="h-4 w-4" />
                </button>

                {isMenuOpen && (
                    <div className="absolute right-0 top-9 z-20 w-40 rounded-xl border border-slate-200 bg-white py-1.5 text-xs shadow-lg">
                        <button
                            type="button"
                            onClick={onToggleStatus}
                            className="flex w-full cursor-pointer items-center px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50"
                        >
                            Mark as {isPublished ? 'Pending' : 'Published'}
                        </button>
                        <button
                            type="button"
                            onClick={onDelete}
                            className="flex w-full cursor-pointer items-center px-3 py-2 text-left font-medium text-rose-600 hover:bg-rose-50"
                        >
                            Remove Design
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}