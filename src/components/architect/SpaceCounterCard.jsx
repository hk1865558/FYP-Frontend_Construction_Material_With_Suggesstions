import { Minus, Plus, Trash2, BedDouble } from 'lucide-react';

export default function SpaceCounterCard({
    space,
    onDecrement,
    onIncrement,
    onRemove,
}) {
    const Icon = space.icon || BedDouble;

    return (
        <div className="flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/55 p-3 transition hover:border-slate-300/90">
            <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-bold text-slate-800 sm:text-sm">
                    {space.label}
                </span>
                {onRemove && (
                    <button
                        type="button"
                        onClick={onRemove}
                        aria-label={`Remove ${space.label}`}
                        className="shrink-0 cursor-pointer rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </button>
                )}
            </div>

            <div className="flex items-center justify-between gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 ring-1 ring-slate-200/80">
                    <Icon className="h-4 w-4" strokeWidth={1.9} />
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2">
                    <button
                        type="button"
                        onClick={onDecrement}
                        disabled={space.count <= 0}
                        aria-label={`Decrease ${space.label}`}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <Minus className="h-3.5 w-3.5" />
                    </button>

                    <span className="min-w-[1.5rem] text-center text-xs font-extrabold text-slate-900 sm:text-sm">
                        {space.count}
                    </span>

                    <button
                        type="button"
                        onClick={onIncrement}
                        aria-label={`Increase ${space.label}`}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100"
                    >
                        <Plus className="h-3.5 w-3.5" />
                    </button>
                </div>
            </div>
        </div>
    );
}