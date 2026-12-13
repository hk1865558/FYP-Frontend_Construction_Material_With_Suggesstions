import { useCallback, useEffect, useState } from 'react';
import { Truck, Plus, Trash2, CheckCircle2, Edit3, X, RefreshCw } from 'lucide-react';
import api from '../../../services/api';

const VEHICLE_TYPES = ['Dumper Truck', 'Mazda Pickup', 'Suzuki Pickup', 'Tractor Trolley', 'Flatbed Truck', 'Other'];

const EMPTY_FORM = {
    vehicleName: '',
    vehicleType: 'Dumper Truck',
    vehicleNumber: '',
    driverName: '',
    driverPhone: '',
    capacity: '',
    isAvailable: true,
};

export default function VendorVehiclesPage() {
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState(EMPTY_FORM);
    const [editingId, setEditingId] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const fetchVehicles = useCallback(async () => {
        try {
            setLoading(true);
            setError('');
            const res = await api.get('/vendor/vehicles');
            setVehicles(res.data?.vehicles || []);
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to load vehicles.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const id = setTimeout(() => fetchVehicles(), 0);
        return () => clearTimeout(id);
    }, [fetchVehicles]);

    const openCreate = () => {
        setEditingId(null);
        setForm(EMPTY_FORM);
        setShowForm(true);
        setError('');
        setMessage('');
    };

    const openEdit = (v) => {
        setEditingId(v.vehicleId);
        setForm({
            vehicleName: v.vehicleName || '',
            vehicleType: v.vehicleType || 'Dumper Truck',
            vehicleNumber: v.vehicleNumber || '',
            driverName: v.driverName || '',
            driverPhone: v.driverPhone || '',
            capacity: v.capacity || '',
            isAvailable: Boolean(v.isAvailable),
        });
        setShowForm(true);
        setError('');
        setMessage('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setSaving(true);
            setError('');
            if (editingId) {
                await api.put(`/vendor/vehicles/${editingId}`, form);
                setMessage('Vehicle updated successfully.');
            } else {
                await api.post('/vendor/vehicles', form);
                setMessage('New delivery vehicle added successfully.');
            }
            setShowForm(false);
            setEditingId(null);
            await fetchVehicles();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to save vehicle.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (vehicleId) => {
        try {
            await api.delete(`/vendor/vehicles/${vehicleId}`);
            setMessage('Vehicle removed from fleet.');
            await fetchVehicles();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to delete vehicle.');
        }
    };

    const toggleAvailability = async (v) => {
        try {
            await api.put(`/vendor/vehicles/${v.vehicleId}`, { isAvailable: !v.isAvailable });
            await fetchVehicles();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to update availability.');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                <div>
                    <h2 className="text-lg font-bold text-slate-900">Delivery Fleet &amp; Vehicles</h2>
                    <p className="text-xs text-slate-500">
                        Add your delivery trucks, dumpers, and pickups here. You can assign a vehicle with delivery date &amp; time whenever a customer order arrives.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0b1d39] px-5 py-2.5 text-sm font-bold text-amber-400 shadow-sm hover:bg-[#132d56]"
                >
                    <Plus size={16} /> Add Vehicle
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

            {showForm && (
                <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <h3 className="text-base font-bold text-slate-900">
                            {editingId ? 'Edit Vehicle Details' : 'Register New Delivery Vehicle'}
                        </h3>
                        <button type="button" onClick={() => setShowForm(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                            <X size={18} />
                        </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                            <label className="text-xs font-semibold text-slate-600">Vehicle Name *</label>
                            <input
                                type="text"
                                required
                                value={form.vehicleName}
                                onChange={(e) => setForm((p) => ({ ...p, vehicleName: e.target.value }))}
                                placeholder="e.g. Hino Dumper 10-Wheeler"
                                className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-slate-600">Vehicle Type *</label>
                            <select
                                value={form.vehicleType}
                                onChange={(e) => setForm((p) => ({ ...p, vehicleType: e.target.value }))}
                                className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                            >
                                {VEHICLE_TYPES.map((t) => (
                                    <option key={t} value={t}>{t}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-slate-600">Plate Number *</label>
                            <input
                                type="text"
                                required
                                value={form.vehicleNumber}
                                onChange={(e) => setForm((p) => ({ ...p, vehicleNumber: e.target.value }))}
                                placeholder="e.g. RIK-4521"
                                className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm uppercase"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-slate-600">Driver Name *</label>
                            <input
                                type="text"
                                required
                                value={form.driverName}
                                onChange={(e) => setForm((p) => ({ ...p, driverName: e.target.value }))}
                                placeholder="Driver full name"
                                className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-slate-600">Driver Phone *</label>
                            <input
                                type="text"
                                required
                                value={form.driverPhone}
                                onChange={(e) => setForm((p) => ({ ...p, driverPhone: e.target.value }))}
                                placeholder="03XX-XXXXXXX"
                                className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-slate-600">Load Capacity</label>
                            <input
                                type="text"
                                value={form.capacity}
                                onChange={(e) => setForm((p) => ({ ...p, capacity: e.target.value }))}
                                placeholder="e.g. 5000 Bricks / 3 Ton"
                                className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                            <input
                                type="checkbox"
                                checked={form.isAvailable}
                                onChange={(e) => setForm((p) => ({ ...p, isAvailable: e.target.checked }))}
                                className="h-4 w-4 accent-amber-500"
                            />
                            Vehicle currently available for dispatch
                        </label>
                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-[#0b1d39] hover:bg-amber-300 disabled:opacity-60"
                        >
                            {saving ? 'Saving...' : editingId ? 'Update Vehicle' : 'Save Vehicle'}
                        </button>
                    </div>
                </form>
            )}

            {loading ? (
                <div className="flex flex-col items-center justify-center rounded-2xl bg-white py-14 shadow-sm">
                    <RefreshCw size={26} className="animate-spin text-amber-500" />
                    <p className="mt-2 text-sm text-slate-500">Loading vehicles...</p>
                </div>
            ) : vehicles.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                    <Truck size={34} className="mx-auto text-slate-400" />
                    <h3 className="mt-3 text-base font-bold text-slate-800">No Delivery Vehicles Added Yet</h3>
                    <p className="mt-1 text-xs text-slate-500">
                        Click &quot;Add Vehicle&quot; to register trucks or pickups for customer material dispatch.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {vehicles.map((v) => (
                        <div key={v.vehicleId} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0b1d39] text-amber-400">
                                        <Truck size={20} />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-slate-900">{v.vehicleName}</p>
                                        <p className="text-xs font-semibold text-amber-700">
                                            {v.vehicleType} · {v.vehicleNumber}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => toggleAvailability(v)}
                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                        v.isAvailable
                                            ? 'bg-emerald-100 text-emerald-700'
                                            : 'bg-slate-100 text-slate-500'
                                    }`}
                                >
                                    {v.isAvailable ? 'Available' : 'Busy'}
                                </button>
                            </div>

                            <div className="mt-4 space-y-1 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                                <p>
                                    Driver: <strong className="text-slate-900">{v.driverName}</strong> ({v.driverPhone})
                                </p>
                                {v.capacity && (
                                    <p>
                                        Capacity: <strong className="text-slate-900">{v.capacity}</strong>
                                    </p>
                                )}
                            </div>

                            <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
                                <button
                                    type="button"
                                    onClick={() => openEdit(v)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    <Edit3 size={13} /> Edit
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleDelete(v.vehicleId)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                                >
                                    <Trash2 size={13} /> Remove
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
