
import { House } from 'lucide-react';

export default function CustomerWelcomeCard({
    customer,
    onStartProject,
}) {
    return (
        <section className="flex min-h-[140px] items-center justify-between gap-5 overflow-hidden rounded-2xl border border-blue-100 bg-[#e8f2fc] px-6 py-6 shadow-sm md:px-8">
            <div className="flex min-w-0 items-center gap-5">
                <div className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-full border border-amber-300 bg-amber-100 text-amber-500 sm:flex">
                    <House size={32} />
                </div>

                <div className="min-w-0">
                    <p className="text-sm text-slate-500">
                        Welcome Back,
                    </p>

                    <h2 className="mt-1 truncate text-xl font-bold text-slate-900">
                        {customer?.fullName || 'Customer'}
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                        Manage your construction projects and track their progress.
                    </p>

                    <button
                        type="button"
                        onClick={onStartProject}
                        className="mt-3 text-sm font-semibold text-blue-600 hover:text-blue-800"
                    >
                        + Add New Project
                    </button>
                </div>
            </div>

            <div className="hidden h-24 w-36 shrink-0 items-center justify-center rounded-xl bg-white/70 text-blue-500 md:flex">
                <House size={65} strokeWidth={1.2} />
            </div>
        </section>
    );
}
