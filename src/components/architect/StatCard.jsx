export default function StatCard({
    label,
    value,
    icon: Icon,
    iconBg = 'bg-blue-50 text-blue-600',
}) {
    return (
        <div className="flex min-w-0 flex-col items-center justify-center rounded-2xl border border-slate-200/70 bg-white px-4 py-5 text-center shadow-2xs transition hover:border-slate-300/80 sm:py-6">
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${iconBg}`}>
                <Icon className="h-5 w-5" strokeWidth={2.2} />
            </div>
            <p className="mt-3 truncate text-xs font-medium text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">{value}</p>
        </div>
    );
}