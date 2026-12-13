import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    Wrench,
    CheckCircle2,
    Layers,
    LoaderCircle,
    ImageOff,
} from 'lucide-react';
import api from '../../../services/api';

export default function CustomerDesignDetailsPage() {
    const navigate = useNavigate();
    const { designId } = useParams();

    const [data, setData] = useState(null);
    const [activeFloor, setActiveFloor] = useState(0);
    const [projectName, setProjectName] = useState('');
    const [images, setImages] = useState({ front: null, ground: null, first: null });
    const [loading, setLoading] = useState(true);
    const [creatingMode, setCreatingMode] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        let mounted = true;
        const objectUrls = [];

        const fetchDetails = async () => {
            try {
                setLoading(true);
                setError('');
                const res = await api.get(`/customer/designs/${designId}`);
                if (!res.data?.success) throw new Error(res.data?.message || 'Unable to load design.');
                if (!mounted) return;
                setData(res.data);
                setProjectName(`${res.data.design.designName} Project`);

                const files = res.data.files || [];
                const frontFile =
                    files.find((f) => f.filePurpose === 'FrontElevation') ||
                    files.find((f) => String(f.fileType).startsWith('image/'));
                const groundFile = files.find(
                    (f) => f.filePurpose === 'FloorPlan' && Number(f.floorNumber) === 0
                );
                const firstFile = files.find(
                    (f) => f.filePurpose === 'FloorPlan' && Number(f.floorNumber) === 1
                );

                const loadBlob = async (file) => {
                    if (!file) return null;
                    try {
                        const r = await api.get(`/customer/designs/files/${file.fileId}`, {
                            params: { inline: 'true' },
                            responseType: 'blob',
                        });
                        const url = URL.createObjectURL(r.data);
                        objectUrls.push(url);
                        return url;
                    } catch {
                        return null;
                    }
                };

                const [front, ground, first] = await Promise.all([
                    loadBlob(frontFile),
                    loadBlob(groundFile),
                    loadBlob(firstFile),
                ]);

                if (mounted) {
                    setImages({ front, ground, first });
                }
            } catch (err) {
                if (mounted) {
                    setError(err.response?.data?.message || err.message || 'Unable to load design details.');
                }
            } finally {
                if (mounted) setLoading(false);
            }
        };

        fetchDetails();
        return () => {
            mounted = false;
            objectUrls.forEach((u) => URL.revokeObjectURL(u));
        };
    }, [designId]);

    const handleStartProject = async (mode) => {
        try {
            setCreatingMode(mode);
            setError('');
            const res = await api.post('/customer/projects', {
                designId: Number(designId),
                projectName: projectName.trim() || `${data.design.designName} Project`,
                mode,
            });
            if (!res.data?.success) throw new Error(res.data?.message || 'Unable to create project.');

            if (mode === 'customize') {
                navigate(`/customer/projects/${res.data.projectId}/customize`);
            } else {
                navigate(`/customer/projects/${res.data.projectId}/material-quality`);
            }
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Unable to start project.');
        } finally {
            setCreatingMode('');
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl bg-white shadow-sm">
                <LoaderCircle size={36} className="animate-spin text-blue-600" />
                <p className="mt-3 text-sm text-slate-500">Loading design details...</p>
            </div>
        );
    }

    if (error && !data) {
        return (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6">
                <p className="text-sm text-rose-700">{error}</p>
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="mt-3 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white"
                >
                    Go Back
                </button>
            </div>
        );
    }

    const { design, floors, rooms, boqItems, finishingBoqItems } = data;
    const floorRooms = rooms.filter((r) => Number(r.floorNumber) === activeFloor);
    const floorBoq = boqItems.filter((b) => Number(b.floorNumber) === activeFloor);
    const floorFinishing = finishingBoqItems.filter((f) => Number(f.floorNumber) === activeFloor);
    const activeImage = activeFloor === 0 ? images.ground || images.front : images.first || images.front;

    return (
        <div className="space-y-6">
            {/* Back + Title */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                    type="button"
                    onClick={() => navigate('/customer/projects/new/designs')}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                    <ArrowLeft size={16} /> Back to Designs
                </button>
            </div>

            {/* Design Summary Card */}
            <div className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm md:flex-row md:items-center">
                <div className="flex items-center gap-5">
                    <div className="h-24 w-32 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                        {images.front ? (
                            <img src={images.front} alt={design.designName} className="h-full w-full object-cover" />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-400">
                                <ImageOff size={24} />
                            </div>
                        )}
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">{design.designName}</h1>
                        <p className="mt-1 text-sm text-slate-500">
                            {design.plotName} · {design.length} ft × {design.width} ft · {Number(design.areaSqFt).toLocaleString()} sq ft
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                                <Layers size={13} /> {floors.length} Floors
                            </span>
                            {design.architectName && (
                                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                                    By {design.architectName}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="w-full max-w-xs">
                    <label className="text-xs font-semibold text-slate-500">Project Name</label>
                    <input
                        type="text"
                        value={projectName}
                        onChange={(e) => setProjectName(e.target.value)}
                        placeholder="My Dream Home"
                        className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-800 focus:border-amber-400 focus:outline-none"
                    />
                </div>
            </div>

            {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>
            )}

            {/* Floor Toggle */}
            <div className="flex rounded-full border border-slate-200 bg-white p-1.5 shadow-xs">
                {[
                    { num: 0, label: 'Ground Floor' },
                    { num: 1, label: 'First Floor' },
                ].map((tab) => (
                    <button
                        key={tab.num}
                        type="button"
                        onClick={() => setActiveFloor(tab.num)}
                        className={`flex-1 rounded-full py-2.5 text-sm font-bold transition ${
                            activeFloor === tab.num
                                ? 'bg-[#0b1d39] text-white shadow-sm'
                                : 'text-slate-600 hover:bg-slate-50'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Floor Plan + BOQ */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Left: Floor Plan & Rooms */}
                <div className="space-y-4 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                    <h2 className="text-base font-bold text-slate-900">
                        {activeFloor === 0 ? 'Ground Floor Plan' : 'First Floor Plan'}
                    </h2>

                    <div className="flex min-h-[260px] items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                        {activeImage ? (
                            <img src={activeImage} alt="Floor plan" className="max-h-[340px] w-full object-contain" />
                        ) : (
                            <div className="flex flex-col items-center gap-2 text-slate-400">
                                <ImageOff size={32} />
                                <span className="text-xs">Floor plan image not uploaded</span>
                            </div>
                        )}
                    </div>

                    <div>
                        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                            Rooms ({floorRooms.length})
                        </h3>
                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                            {floorRooms.map((r) => (
                                <div key={r.roomId} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                                    <p className="text-sm font-bold text-slate-800">{r.roomName}</p>
                                    <p className="text-xs text-slate-500">
                                        {r.length}&apos; × {r.width}&apos; · {r.roomType}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Right: Floor BOQ */}
                <div className="space-y-5 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                    <div>
                        <h2 className="text-base font-bold text-slate-900">
                            {activeFloor === 0 ? 'Ground Floor BOQ' : 'First Floor BOQ'}
                        </h2>
                        <p className="text-xs text-slate-500">Estimated structural material quantities from architect design</p>
                    </div>

                    <div className="overflow-hidden rounded-xl border border-slate-100 bg-blue-50/40">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-slate-200/70 text-xs font-semibold text-slate-500">
                                <tr>
                                    <th className="px-4 py-2.5">Material</th>
                                    <th className="px-4 py-2.5 text-center">Qty</th>
                                    <th className="px-4 py-2.5 text-right">Unit</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {floorBoq.length === 0 ? (
                                    <tr>
                                        <td colSpan={3} className="px-4 py-6 text-center text-xs text-slate-400">
                                            No BOQ items saved for this floor yet.
                                        </td>
                                    </tr>
                                ) : (
                                    floorBoq.map((item) => (
                                        <tr key={item.boqItemId}>
                                            <td className="px-4 py-2.5 font-medium text-slate-800">{item.materialName}</td>
                                            <td className="px-4 py-2.5 text-center font-bold text-slate-900">
                                                {Number(item.requiredQuantity).toLocaleString()}
                                            </td>
                                            <td className="px-4 py-2.5 text-right text-slate-500">{item.unit}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {floorFinishing.length > 0 && (
                        <div>
                            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                                Included Finishing Highlights
                            </h3>
                            <div className="flex flex-wrap gap-2">
                                {floorFinishing.slice(0, 8).map((fi) => (
                                    <span
                                        key={fi.finishingBoqItemId}
                                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                                    >
                                        {fi.materialName}: <strong>{Number(fi.requiredQuantity).toLocaleString()}</strong> {fi.unit}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Action Buttons: Customize Plan & Select Plan */}
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2 pb-8">
                <button
                    type="button"
                    disabled={Boolean(creatingMode)}
                    onClick={() => handleStartProject('customize')}
                    className="inline-flex min-w-[220px] items-center justify-center gap-2 rounded-full bg-amber-400 px-8 py-3.5 text-sm font-bold text-[#0b1d39] shadow-md transition hover:bg-amber-300 disabled:opacity-60"
                >
                    <Wrench size={17} />
                    {creatingMode === 'customize' ? 'Opening Customizer...' : 'Customize Plan'}
                </button>

                <button
                    type="button"
                    disabled={Boolean(creatingMode)}
                    onClick={() => handleStartProject('select')}
                    className="inline-flex min-w-[220px] items-center justify-center gap-2 rounded-full bg-[#0b1d39] px-8 py-3.5 text-sm font-bold text-amber-400 shadow-md transition hover:bg-[#132d56] disabled:opacity-60"
                >
                    <CheckCircle2 size={17} />
                    {creatingMode === 'select' ? 'Creating Project...' : 'Select Plan'}
                </button>
            </div>
        </div>
    );
}
