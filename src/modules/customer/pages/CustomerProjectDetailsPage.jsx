import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    Wrench,
    Layers,
    Receipt,
    ArrowLeft,
    History,
    LoaderCircle,
} from 'lucide-react';
import api from '../../../services/api';

export default function CustomerProjectDetailsPage() {
    const navigate = useNavigate();
    const { projectId } = useParams();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        api.get(`/customer/projects/${projectId}`)
            .then((res) => {
                if (!res.data?.success) throw new Error(res.data?.message || 'Not found.');
                setData(res.data);
            })
            .catch((err) => setError(err.response?.data?.message || err.message || 'Unable to load project.'))
            .finally(() => setLoading(false));
    }, [projectId]);

    if (loading) {
        return (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl bg-white shadow-sm">
                <LoaderCircle size={32} className="animate-spin text-blue-600" />
                <p className="mt-3 text-sm text-slate-500">Loading project workspace...</p>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
                {error || 'Project not found.'}
            </div>
        );
    }

    const { project, floors, rooms, materialSelections, customizationHistory } = data;

    const actionCards = [
        {
            title: 'Customize Gray Structure',
            desc: 'Change doors/windows count & size, shared wall 9"/4.5" thickness & open walls per floor',
            icon: Wrench,
            color: 'bg-amber-50 text-amber-600 border-amber-200',
            onClick: () => navigate(`/customer/projects/${projectId}/customize/ground-floor`),
        },
        {
            title: 'Customize Finishing',
            desc: 'Ground & First floor tiles, paint, doors/windows finish, bathroom & kitchen fittings, electrical & ceiling',
            icon: Layers,
            color: 'bg-indigo-50 text-indigo-600 border-indigo-200',
            onClick: () => navigate(`/customer/projects/${projectId}/finishing/ground-floor`),
        },
        {
            title: 'Material Class & Live Bill',
            desc: `${materialSelections.length} materials configured (Class A/B/C) · View & refresh vendor bill`,
            icon: Receipt,
            color: 'bg-emerald-50 text-emerald-600 border-emerald-200',
            onClick: () => navigate(`/customer/projects/${projectId}/bill`),
        },
    ];

    return (
        <div className="space-y-6">
            <button
                type="button"
                onClick={() => navigate('/customer/projects')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
                <ArrowLeft size={16} /> Back to My Projects
            </button>

            <div className="rounded-2xl bg-[#0b1d39] p-6 text-white shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <span className="rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-300">
                            {project.projectStatus} · v{project.versionNumber}
                        </span>
                        <h1 className="mt-2 text-2xl font-extrabold">{project.projectName}</h1>
                        <p className="mt-1 text-sm text-slate-300">
                            Based on {project.designName} · {project.plotName} ({project.length} × {project.width} ft)
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => navigate(`/customer/projects/${projectId}/bill`)}
                        className="rounded-xl bg-amber-400 px-6 py-3 text-sm font-bold text-[#0b1d39] hover:bg-amber-300"
                    >
                        Open Bill &amp; Vendor Quote →
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {actionCards.map((c) => {
                    const Icon = c.icon;
                    return (
                        <button
                            key={c.title}
                            type="button"
                            onClick={c.onClick}
                            className="flex flex-col items-start rounded-2xl border border-slate-100 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md"
                        >
                            <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${c.color}`}>
                                <Icon size={21} />
                            </div>
                            <h3 className="mt-4 text-base font-bold text-slate-900">{c.title}</h3>
                            <p className="mt-1 text-xs text-slate-500">{c.desc}</p>
                        </button>
                    );
                })}
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                    <h2 className="mb-4 text-base font-bold text-slate-900">Floor &amp; Room Summary</h2>
                    <div className="space-y-4">
                        {floors.map((fl) => {
                            const fRooms = rooms.filter((r) => r.projectFloorId === fl.projectFloorId);
                            return (
                                <div key={fl.projectFloorId} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                                    <p className="font-bold text-slate-800">{fl.floorName}</p>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                        {fRooms.map((r) => (
                                            <span key={r.projectRoomId} className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-2xs">
                                                {r.roomName} ({r.length}&apos;×{r.width}&apos;)
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                    <div className="mb-4 flex items-center gap-2">
                        <History size={18} className="text-slate-500" />
                        <h2 className="text-base font-bold text-slate-900">Customization History</h2>
                    </div>
                    <div className="space-y-2.5 max-h-72 overflow-y-auto">
                        {customizationHistory.map((h) => (
                            <div key={h.historyId} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                                <p className="font-semibold text-slate-800">{h.changeDescription}</p>
                                <p className="mt-0.5 text-slate-400">{new Date(h.createdAt).toLocaleString()}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
