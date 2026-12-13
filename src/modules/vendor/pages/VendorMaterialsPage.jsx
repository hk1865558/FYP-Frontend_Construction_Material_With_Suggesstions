import { useCallback, useEffect, useState } from 'react';
import {
    Search,
    Save,
    CheckCircle2,
    RefreshCw,
    Info,
} from 'lucide-react';
import api from '../../../services/api';

export default function VendorMaterialsPage() {
    const [categories, setCategories] = useState([]);
    const [primaryCategoryName, setPrimaryCategoryName] = useState('');
    const [catalog, setCatalog] = useState([]);
    const [edits, setEdits] = useState({});
    const [activeCategory, setActiveCategory] = useState('all');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [savingKey, setSavingKey] = useState('');
    const [bulkSaving, setBulkSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const fetchCatalog = useCallback(async () => {
        try {
            setLoading(true);
            setError('');
            const res = await api.get('/vendor/catalog');
            if (!res.data?.success) throw new Error(res.data?.message || 'Failed to load catalog.');
            setCategories(res.data.categories || []);
            setPrimaryCategoryName(res.data.primaryCategoryName || res.data.categories?.[0]?.categoryName || '');
            const items = res.data.catalog || [];
            setCatalog(items);

            const initialEdits = {};
            items.forEach((item) => {
                const key = `${item.materialId}:${item.qualityId}`;
                initialEdits[key] = {
                    materialId: item.materialId,
                    qualityId: item.qualityId,
                    pricePerUnit: item.pricePerUnit != null ? String(item.pricePerUnit) : '',
                    availableQuantity: item.availableQuantity != null ? String(item.availableQuantity) : '1000',
                    isAvailable: Boolean(item.isAvailable),
                };
            });
            setEdits(initialEdits);
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Unable to load material catalog.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const id = setTimeout(() => fetchCatalog(), 0);
        return () => clearTimeout(id);
    }, [fetchCatalog]);

    const handleFieldChange = (key, field, value) => {
        setEdits((prev) => ({
            ...prev,
            [key]: {
                ...prev[key],
                [field]: value,
            },
        }));
        setMessage('');
        setError('');
    };

    const handleSaveOne = async (item) => {
        const key = `${item.materialId}:${item.qualityId}`;
        const row = edits[key];
        const price = Number(row?.pricePerUnit);
        const qty = Number(row?.availableQuantity || 0);

        if (!Number.isFinite(price) || price < 0) {
            setError(`Please enter a valid price for ${item.materialName} (${item.qualityName}).`);
            return;
        }

        try {
            setSavingKey(key);
            setError('');
            setMessage('');
            const res = await api.post('/vendor/materials', {
                materialId: item.materialId,
                qualityId: item.qualityId,
                pricePerUnit: price,
                availableQuantity: Math.max(0, qty),
                isAvailable: Boolean(row.isAvailable),
            });
            if (!res.data?.success) throw new Error(res.data?.message || 'Save failed.');
            setMessage(`Saved ${item.materialName} (${item.qualityName}) rate: Rs. ${price.toLocaleString('en-PK')}`);
            await fetchCatalog();
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Unable to save rate.');
        } finally {
            setSavingKey('');
        }
    };

    const handleSaveAll = async () => {
        const payload = Object.values(edits)
            .filter((e) => e.pricePerUnit !== '' && Number.isFinite(Number(e.pricePerUnit)))
            .map((e) => ({
                materialId: e.materialId,
                qualityId: e.qualityId,
                pricePerUnit: Number(e.pricePerUnit),
                availableQuantity: Math.max(0, Number(e.availableQuantity || 0)),
                isAvailable: Boolean(e.isAvailable),
            }));

        if (payload.length === 0) return;

        try {
            setBulkSaving(true);
            setError('');
            setMessage('');
            const res = await api.put('/vendor/materials/bulk', { items: payload });
            if (!res.data?.success) throw new Error(res.data?.message || 'Bulk save failed.');
            setMessage(`Updated ${payload.length} material prices successfully! Customers refreshing bills will see these new rates immediately.`);
            await fetchCatalog();
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Unable to save prices.');
        } finally {
            setBulkSaving(false);
        }
    };

    const filtered = catalog.filter((item) => {
        const catMatch =
            activeCategory === 'all' || Number(activeCategory) === Number(item.categoryId);
        const q = search.trim().toLowerCase();
        const textMatch =
            !q ||
            item.materialName.toLowerCase().includes(q) ||
            item.categoryName.toLowerCase().includes(q) ||
            item.qualityName.toLowerCase().includes(q);
        return catMatch && textMatch;
    });

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-blue-50/80 p-4 text-sm text-blue-900">
                <div className="flex items-center gap-3">
                    <Info size={20} className="shrink-0 text-blue-600" />
                    <div>
                        <p>
                            Registered Category:{' '}
                            <span className="inline-block rounded-full bg-[#0b1d39] px-3 py-0.5 text-xs font-bold text-amber-400">
                                {primaryCategoryName || 'Category Assigned'}
                            </span>
                        </p>
                        <p className="mt-1 text-xs text-blue-800">
                            You can set <strong>Class A, Class B &amp; Class C</strong> rates only for your registered category. Customers refreshing bills will receive your updated rates live.
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={handleSaveAll}
                    disabled={bulkSaving || loading}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0b1d39] px-5 py-2.5 text-sm font-bold text-amber-400 shadow-sm transition hover:bg-[#132d56] disabled:opacity-60"
                >
                    <Save size={16} />
                    {bulkSaving ? 'Saving All...' : 'Save All Changes'}
                </button>
            </div>

            {message && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-700">
                    <CheckCircle2 size={18} />
                    <span>{message}</span>
                </div>
            )}

            {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-700">
                    {error}
                </div>
            )}

            {/* Filters */}
            <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm md:flex-row md:items-center md:justify-between">
                <div className="relative flex-1 max-w-md">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search materials, categories, or quality class..."
                        className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 text-sm focus:border-amber-400 focus:bg-white focus:outline-none"
                    />
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => setActiveCategory('all')}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                            activeCategory === 'all'
                                ? 'bg-[#0b1d39] text-amber-400'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                    >
                        All Categories
                    </button>
                    {categories.map((cat) => (
                        <button
                            key={cat.categoryId}
                            type="button"
                            onClick={() => setActiveCategory(cat.categoryId)}
                            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                                Number(activeCategory) === Number(cat.categoryId)
                                    ? 'bg-[#0b1d39] text-amber-400'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            {cat.categoryName}
                        </button>
                    ))}
                </div>
            </div>

            {/* Table */}
            {loading ? (
                <div className="flex flex-col items-center justify-center rounded-2xl bg-white py-16 shadow-sm">
                    <RefreshCw size={28} className="animate-spin text-amber-500" />
                    <p className="mt-3 text-sm text-slate-500">Loading material catalog...</p>
                </div>
            ) : (
                <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-[#0b1d39] text-xs uppercase text-slate-200">
                                <tr>
                                    <th className="px-5 py-3.5">Material</th>
                                    <th className="px-4 py-3.5">Category</th>
                                    <th className="px-4 py-3.5">Quality</th>
                                    <th className="px-4 py-3.5">Price / Unit (PKR)</th>
                                    <th className="px-4 py-3.5">Available Stock</th>
                                    <th className="px-4 py-3.5 text-center">Available</th>
                                    <th className="px-5 py-3.5 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filtered.map((item) => {
                                    const key = `${item.materialId}:${item.qualityId}`;
                                    const row = edits[key] || {};
                                    return (
                                        <tr key={key} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-3.5">
                                                <p className="font-semibold text-slate-900">
                                                    {item.materialName}
                                                </p>
                                                <p className="text-xs text-slate-400">
                                                    Unit: {item.unit}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3.5 text-slate-600">{item.categoryName}</td>
                                            <td className="px-4 py-3.5">
                                                <span
                                                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                                        item.qualityName === 'Class A'
                                                            ? 'bg-amber-100 text-amber-800'
                                                            : item.qualityName === 'Class B'
                                                              ? 'bg-blue-100 text-blue-800'
                                                              : 'bg-slate-100 text-slate-700'
                                                    }`}
                                                >
                                                    {item.qualityName}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    value={row.pricePerUnit ?? ''}
                                                    onChange={(e) =>
                                                        handleFieldChange(key, 'pricePerUnit', e.target.value)
                                                    }
                                                    placeholder="0.00"
                                                    className="h-9 w-28 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-900 focus:border-amber-400 focus:outline-none"
                                                />
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <input
                                                    type="number"
                                                    min="0"
                                                    value={row.availableQuantity ?? ''}
                                                    onChange={(e) =>
                                                        handleFieldChange(key, 'availableQuantity', e.target.value)
                                                    }
                                                    className="h-9 w-28 rounded-lg border border-slate-200 px-3 text-sm text-slate-700 focus:border-amber-400 focus:outline-none"
                                                />
                                            </td>
                                            <td className="px-4 py-3.5 text-center">
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(row.isAvailable)}
                                                    onChange={(e) =>
                                                        handleFieldChange(key, 'isAvailable', e.target.checked)
                                                    }
                                                    className="h-4 w-4 accent-amber-500"
                                                />
                                            </td>
                                            <td className="px-5 py-3.5 text-right">
                                                <button
                                                    type="button"
                                                    disabled={savingKey === key}
                                                    onClick={() => handleSaveOne(item)}
                                                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#0b1d39] transition hover:bg-amber-300 disabled:opacity-60"
                                                >
                                                    <Save size={13} />
                                                    {savingKey === key ? 'Saving...' : 'Save'}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
