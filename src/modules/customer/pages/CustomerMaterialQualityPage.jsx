import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Info, Layers, LoaderCircle } from 'lucide-react';
import api from '../../../services/api';

const GRAY_STRUCTURE_NAMES = ['bricks', 'cement', 'sand', 'crush', 'steel'];

export default function CustomerMaterialQualityPage() {
    const navigate = useNavigate();
    const { projectId } = useParams();
    const [searchParams] = useSearchParams();
    const scope = searchParams.get('scope') === 'full' ? 'full' : 'gray';

    const [materials, setMaterials] = useState([]);
    const [selections, setSelections] = useState({});
    const [hasFirstFloor, setHasFirstFloor] = useState(false);
    const [showFinishing, setShowFinishing] = useState(scope === 'full');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        Promise.all([
            api.get('/customer/materials'),
            api.get(`/customer/projects/${projectId}`),
        ])
            .then(([matRes, projRes]) => {
                const allMats = matRes.data?.materials || [];
                setMaterials(allMats);
                setHasFirstFloor((projRes.data?.floors || []).some((f) => Number(f.floorNumber) === 1));

                const existing = {};
                (projRes.data?.materialSelections || []).forEach((s) => {
                    existing[s.materialId] = s.qualityId;
                });

                const initial = {};
                allMats.forEach((m) => {
                    if (existing[m.materialId]) {
                        initial[m.materialId] = existing[m.materialId];
                    } else {
                        const classA = m.qualities.find((q) => q.qualityName === 'Class A') || m.qualities[0];
                        if (classA) initial[m.materialId] = classA.qualityId;
                    }
                });
                setSelections(initial);
            })
            .catch((err) => setError(err.response?.data?.message || 'Unable to load material options.'))
            .finally(() => setLoading(false));
    }, [projectId]);

    const handleSelect = (materialId, qualityId) => {
        setSelections((prev) => ({ ...prev, [materialId]: qualityId }));
    };

    const handleGenerateBill = async () => {
        try {
            setSaving(true);
            setError('');
            const payload = Object.entries(selections).map(([materialId, qualityId]) => ({
                materialId: Number(materialId),
                qualityId: Number(qualityId),
            }));
            const res = await api.put(`/customer/projects/${projectId}/material-selections`, {
                selections: payload,
                billScope: scope,
            });
            if (!res.data?.success) throw new Error(res.data?.message || 'Failed to generate bill.');
            navigate(`/customer/projects/${projectId}/bill?scope=${scope}`, {
                state: { freshBill: res.data.bill },
            });
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Unable to generate bill.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl bg-white shadow-sm">
                <LoaderCircle size={34} className="animate-spin text-blue-600" />
                <p className="mt-3 text-sm text-slate-500">Loading material quality classes...</p>
            </div>
        );
    }

    const grayMats = materials.filter((m) =>
        GRAY_STRUCTURE_NAMES.includes(m.materialName.toLowerCase())
    );
    const finishMats = materials.filter(
        (m) => !GRAY_STRUCTURE_NAMES.includes(m.materialName.toLowerCase())
    );

    const renderMaterialCard = (mat) => (
        <div
            key={mat.materialId}
            className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
        >
            <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0b1d39] text-amber-400">
                    <Layers size={20} />
                </div>
                <div>
                    <h3 className="text-base font-bold text-slate-900">{mat.materialName}</h3>
                    <p className="text-xs text-slate-400">
                        ({mat.categoryName}) · Unit: {mat.unit}
                    </p>
                </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5">
                {mat.qualities.map((q) => {
                    const active = Number(selections[mat.materialId]) === Number(q.qualityId);
                    return (
                        <button
                            key={q.qualityId}
                            type="button"
                            onClick={() => handleSelect(mat.materialId, q.qualityId)}
                            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                                active
                                    ? 'border-amber-400 bg-amber-50 text-[#0b1d39] shadow-2xs'
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                            }`}
                        >
                            <span
                                className={`flex h-3.5 w-3.5 items-center justify-center rounded-full border ${
                                    active ? 'border-[#0b1d39]' : 'border-slate-300'
                                }`}
                            >
                                {active && <span className="h-2 w-2 rounded-full bg-[#0b1d39]" />}
                            </span>
                            {q.qualityName}
                        </button>
                    );
                })}
            </div>
        </div>
    );

    return (
        <div className="mx-auto max-w-4xl space-y-6">
            <div className="flex items-center justify-between">
                <button
                    type="button"
                    onClick={() =>
                        navigate(
                            scope === 'full'
                                ? `/customer/projects/${projectId}/finishing/${hasFirstFloor ? 'first-floor' : 'ground-floor'}`
                                : `/customer/projects/${projectId}/customize/${hasFirstFloor ? 'first-floor' : 'ground-floor'}`
                        )
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                    <ArrowLeft size={16} />
                    {scope === 'full' ? 'Back to Finishing' : 'Back to Gray Structure'}
                </button>
            </div>

            <div>
                <h1 className="text-2xl font-bold text-slate-900">
                    {scope === 'full'
                        ? 'Select Material Quality / Class (Full House)'
                        : 'Select Material Quality / Class (Gray Structure)'}
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                    Choose the quality class for each material type as per your budget and requirement.
                </p>
            </div>

            {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">{error}</div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {grayMats.map(renderMaterialCard)}
            </div>

            <div>
                <button
                    type="button"
                    onClick={() => setShowFinishing((v) => !v)}
                    className="text-sm font-bold text-blue-600 hover:underline"
                >
                    {showFinishing ? 'Hide Finishing Material Classes ▲' : 'Customize Finishing Material Classes (Optional) ▼'}
                </button>

                {showFinishing && (
                    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                        {finishMats.map(renderMaterialCard)}
                    </div>
                )}
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-xs text-sky-900">
                <Info size={18} className="mt-0.5 shrink-0 text-sky-600" />
                <p>
                    Material class affects quality, durability, and live vendor pricing. BuildMate will automatically find the nearest vendor offering the lowest total cost for your selected classes.
                </p>
            </div>

            <div className="flex justify-center pt-2 pb-8">
                <button
                    type="button"
                    disabled={saving}
                    onClick={handleGenerateBill}
                    className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-10 py-3.5 text-sm font-bold text-[#0b1d39] shadow-md transition hover:bg-amber-300 disabled:opacity-60"
                >
                    {saving
                        ? 'Generating Vendor Bill...'
                        : scope === 'full'
                          ? 'Generate Full Bill (Gray + Finishing)'
                          : 'Generate Gray Structure Bill'}
                    {!saving && <ArrowRight size={17} />}
                </button>
            </div>
        </div>
    );
}
