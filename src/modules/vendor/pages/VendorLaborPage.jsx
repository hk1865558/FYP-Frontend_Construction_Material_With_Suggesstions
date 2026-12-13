import { useCallback, useEffect, useState } from 'react';
import { Hammer, Save, CheckCircle2, Info, RefreshCw } from 'lucide-react';
import api from '../../../services/api';

export default function VendorLaborPage() {
    const [meta, setMeta] = useState({
        primaryCategoryName: '',
        defaultWorkScope: 'GrayStructure',
    });
    const [form, setForm] = useState({
        dehariRatePerDay: '',
        dehariHelperRatePerDay: '',
        thekaRatePerSqFt: '',
        notes: '',
        isAvailable: true,
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const fetchLabor = useCallback(async () => {
        try {
            setLoading(true);
            setError('');
            const res = await api.get('/vendor/labor-rates');
            if (!res.data?.success) throw new Error(res.data?.message || 'Unable to load labor rates.');
            setMeta({
                primaryCategoryName: res.data.primaryCategoryName || 'Registered Category',
                defaultWorkScope: res.data.defaultWorkScope || 'GrayStructure',
            });
            const row = (res.data.laborRates || [])[0];
            if (row) {
                setForm({
                    dehariRatePerDay: String(row.dehariRatePerDay ?? ''),
                    dehariHelperRatePerDay: String(row.dehariHelperRatePerDay ?? ''),
                    thekaRatePerSqFt: String(row.thekaRatePerSqFt ?? ''),
                    notes: row.notes || '',
                    isAvailable: Boolean(row.isAvailable),
                });
            }
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Unable to load labor pricing.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const id = setTimeout(() => fetchLabor(), 0);
        return () => clearTimeout(id);
    }, [fetchLabor]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setSaving(true);
            setError('');
            setMessage('');
            const res = await api.put('/vendor/labor-rates', {
                dehariRatePerDay: Number(form.dehariRatePerDay || 0),
                dehariHelperRatePerDay: Number(form.dehariHelperRatePerDay || 0),
                thekaRatePerSqFt: Number(form.thekaRatePerSqFt || 0),
                notes: form.notes,
                isAvailable: Boolean(form.isAvailable),
            });
            setMessage(res.data?.message || 'Dehari & Theka rates saved!');
            await fetchLabor();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to save labor rates.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="mx-auto max-w-4xl space-y-6">
            <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/80 p-4 text-sm text-blue-900">
                <Info size={20} className="mt-0.5 shrink-0 text-blue-600" />
                <div>
                    <p>
                        Labor Rates for Category:{' '}
                        <span className="inline-block rounded-full bg-[#0b1d39] px-3 py-0.5 text-xs font-bold text-amber-400">
                            {meta.primaryCategoryName} ({meta.defaultWorkScope === 'GrayStructure' ? 'Gray Structure' : 'Finishing'})
                        </span>
                    </p>
                    <p className="mt-1 text-xs text-blue-800">
                        Set both your <strong>Dehari (Daily Wage)</strong> and <strong>Theka (Per Sq Ft Contract)</strong> charges. Customers can view these rates on their bill and add either Dehari or Theka floor-wise (Ground Floor / First Floor).
                    </p>
                </div>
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

            {loading ? (
                <div className="flex flex-col items-center justify-center rounded-2xl bg-white py-14 shadow-sm">
                    <RefreshCw size={26} className="animate-spin text-amber-500" />
                    <p className="mt-2 text-sm text-slate-500">Loading labor pricing...</p>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                    <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0b1d39] text-amber-400">
                            <Hammer size={20} />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-900">Dehari &amp; Theka Labor Rates</h2>
                            <p className="text-xs text-slate-500">
                                Applied automatically to customer {meta.defaultWorkScope === 'GrayStructure' ? 'Gray Structure' : 'Finishing'} bills per floor.
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                            <label className="block text-xs font-bold text-slate-700">
                                Dehari Rate (Mistri / Skilled) — PKR / Day
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="1"
                                required
                                value={form.dehariRatePerDay}
                                onChange={(e) => setForm((p) => ({ ...p, dehariRatePerDay: e.target.value }))}
                                placeholder="e.g. 2800"
                                className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base font-bold text-[#0b1d39]"
                            />
                            <p className="mt-1.5 text-[11px] text-slate-500">Daily wage per skilled mason/technician</p>
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                            <label className="block text-xs font-bold text-slate-700">
                                Helper / Mazdoor Dehari — PKR / Day
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="1"
                                value={form.dehariHelperRatePerDay}
                                onChange={(e) => setForm((p) => ({ ...p, dehariHelperRatePerDay: e.target.value }))}
                                placeholder="e.g. 1400"
                                className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base font-bold text-[#0b1d39]"
                            />
                            <p className="mt-1.5 text-[11px] text-slate-500">Daily wage per helper / laborer</p>
                        </div>

                        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                            <label className="block text-xs font-bold text-slate-800">
                                Theka Rate (Contract) — PKR / Sq Ft
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="1"
                                required
                                value={form.thekaRatePerSqFt}
                                onChange={(e) => setForm((p) => ({ ...p, thekaRatePerSqFt: e.target.value }))}
                                placeholder="e.g. 440"
                                className="mt-2 h-11 w-full rounded-xl border border-amber-300 bg-white px-3 text-base font-bold text-[#0b1d39]"
                            />
                            <p className="mt-1.5 text-[11px] text-slate-600">Lump-sum per sq.ft covered area per floor</p>
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-600">Work Scope Notes (Optional)</label>
                        <input
                            type="text"
                            value={form.notes}
                            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                            placeholder="e.g. Includes steel binding / plaster & curing labor"
                            className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                        />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                            <input
                                type="checkbox"
                                checked={form.isAvailable}
                                onChange={(e) => setForm((p) => ({ ...p, isAvailable: e.target.checked }))}
                                className="h-4 w-4 accent-amber-500"
                            />
                            Offer labor service to customers
                        </label>
                        <button
                            type="submit"
                            disabled={saving}
                            className="inline-flex items-center gap-2 rounded-xl bg-[#0b1d39] px-6 py-3 text-sm font-bold text-amber-400 hover:bg-[#132d56] disabled:opacity-60"
                        >
                            <Save size={16} />
                            {saving ? 'Saving...' : 'Save Dehari & Theka Rates'}
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}
