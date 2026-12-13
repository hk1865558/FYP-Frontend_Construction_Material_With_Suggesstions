import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Search,
    PlusCircle,
    House,
    ArrowLeft,
    ArrowRight,
    RefreshCw,
} from 'lucide-react';
import api from '../../../services/api';

const PAGE_SIZE = 6;

export default function CustomerProjectsPage() {
    const navigate = useNavigate();
    const [projects, setProjects] = useState([]);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchProjects = useCallback(async () => {
        try {
            setLoading(true);
            setError('');
            const res = await api.get('/customer/projects');
            setProjects(res.data?.projects || []);
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to load projects.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const id = setTimeout(() => fetchProjects(), 0);
        return () => clearTimeout(id);
    }, [fetchProjects]);

    const filtered = projects.filter((p) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
            String(p.projectName).toLowerCase().includes(q) ||
            String(p.designName).toLowerCase().includes(q) ||
            String(p.plotName).toLowerCase().includes(q)
        );
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 max-w-md">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                        placeholder="Search projects..."
                        className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 text-sm focus:border-amber-400 focus:bg-white focus:outline-none"
                    />
                </div>

                <button
                    type="button"
                    onClick={() => navigate('/customer/projects/new')}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-[#0b1d39] shadow-sm transition hover:bg-amber-300"
                >
                    <PlusCircle size={17} /> Start New Project
                </button>
            </div>

            {loading ? (
                <div className="flex flex-col items-center justify-center rounded-2xl bg-white py-16 shadow-sm">
                    <RefreshCw size={28} className="animate-spin text-blue-600" />
                    <p className="mt-3 text-sm text-slate-500">Loading your projects...</p>
                </div>
            ) : error ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">{error}</div>
            ) : filtered.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center">
                    <House size={36} className="mx-auto text-slate-400" />
                    <h3 className="mt-3 text-lg font-bold text-slate-800">No Projects Yet</h3>
                    <p className="mt-1 text-sm text-slate-500">
                        Start a new project by picking your plot dimensions and house design.
                    </p>
                    <button
                        type="button"
                        onClick={() => navigate('/customer/projects/new')}
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                        <PlusCircle size={17} /> Add First Project
                    </button>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {visible.map((p) => (
                            <div
                                key={p.projectId}
                                onClick={() => navigate(`/customer/projects/${p.projectId}`)}
                                className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
                            >
                                <div className="flex items-center gap-4 min-w-0">
                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0b1d39] text-white">
                                        <House size={22} />
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="truncate text-base font-bold text-slate-900">
                                            {p.projectName}
                                        </h3>
                                        <p className="text-xs text-slate-500">
                                            {p.totalFloors} Floors · {p.plotName} ({p.length}×{p.width} ft)
                                        </p>
                                        <p className="mt-1 text-xs text-slate-400">
                                            Updated: {new Date(p.updatedAt).toLocaleDateString()}
                                            {p.suggestedVendorName ? ` · Vendor: ${p.suggestedVendorName}` : ''}
                                        </p>
                                    </div>
                                </div>
                                <div className="text-right shrink-0">
                                    {p.estimatedCost != null && (
                                        <p className="text-sm font-extrabold text-[#0b1d39]">
                                            Rs. {Number(p.estimatedCost).toLocaleString('en-PK')}
                                        </p>
                                    )}
                                    <span className="mt-1 inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                                        {p.projectStatus}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-3 pt-2">
                            <button
                                type="button"
                                disabled={page === 1}
                                onClick={() => setPage((c) => c - 1)}
                                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 disabled:opacity-40"
                            >
                                <ArrowLeft size={16} />
                            </button>
                            <span className="text-sm font-medium text-slate-600">
                                Page {page} of {totalPages}
                            </span>
                            <button
                                type="button"
                                disabled={page === totalPages}
                                onClick={() => setPage((c) => c + 1)}
                                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 disabled:opacity-40"
                            >
                                <ArrowRight size={16} />
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
