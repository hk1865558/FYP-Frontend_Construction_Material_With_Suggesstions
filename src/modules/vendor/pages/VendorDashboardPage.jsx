import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Package,
    ClipboardList,
    Clock,
    DollarSign,
    ArrowRight,
    RefreshCw,
    MapPin,
} from 'lucide-react';
import api from '../../../services/api';

export default function VendorDashboardPage() {
    const navigate = useNavigate();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchDashboard = useCallback(async () => {
        try {
            setLoading(true);
            setError('');
            const res = await api.get('/vendor/dashboard');
            if (!res.data?.success) throw new Error(res.data?.message || 'Failed to load dashboard.');
            setData(res.data);
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Unable to load dashboard.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const id = setTimeout(() => fetchDashboard(), 0);
        return () => clearTimeout(id);
    }, [fetchDashboard]);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-white py-20 shadow-sm">
                <div className="h-9 w-9 animate-spin rounded-full border-4 border-amber-100 border-t-amber-500" />
                <p className="mt-3 text-sm text-slate-500">Loading vendor dashboard...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
                <p className="text-sm text-red-700">{error}</p>
                <button
                    type="button"
                    onClick={fetchDashboard}
                    className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-red-700"
                >
                    <RefreshCw size={16} /> Try Again
                </button>
            </div>
        );
    }

    const { vendor, stats, recentOrders, recentMaterials } = data;

    const kpis = [
        {
            label: 'Listed Materials',
            value: stats.availableMaterials,
            sub: `${stats.totalMaterials} total items`,
            icon: Package,
            color: 'bg-blue-50 text-blue-600',
        },
        {
            label: 'Pending Requests',
            value: stats.pendingOrders,
            sub: `${stats.activeOrders} active orders`,
            icon: Clock,
            color: 'bg-amber-50 text-amber-600',
        },
        {
            label: 'Total Orders',
            value: stats.totalOrders,
            sub: `${stats.completedOrders} completed`,
            icon: ClipboardList,
            color: 'bg-emerald-50 text-emerald-600',
        },
        {
            label: 'Total Revenue',
            value: `Rs. ${Number(stats.totalRevenue || 0).toLocaleString('en-PK')}`,
            sub: 'Accepted & completed',
            icon: DollarSign,
            color: 'bg-sky-50 text-sky-600',
        },
    ];

    return (
        <div className="space-y-7">
            {/* Hero / Shop Banner */}
            <div className="flex flex-col justify-between gap-5 rounded-2xl bg-[#0b1d39] p-6 text-white shadow-md md:flex-row md:items-center md:p-8">
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-semibold text-amber-300">
                            <MapPin size={13} />
                            {vendor.city || 'Location not set'} {vendor.shopAddress ? `· ${vendor.shopAddress}` : ''}
                        </span>
                        {vendor.primaryCategoryName && (
                            <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white">
                                Category: {vendor.primaryCategoryName}
                            </span>
                        )}
                    </div>
                    <h1 className="mt-3 text-2xl font-extrabold tracking-tight md:text-3xl">
                        {vendor.shopName}
                    </h1>
                    <p className="mt-1 text-sm text-slate-300">
                        Manage your Class A/B/C material rates, delivery fleet ({stats.totalVehicles || 0} vehicles), and Dehari / Theka labor pricing.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                    <button
                        type="button"
                        onClick={() => navigate('/vendor/materials')}
                        className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-[#0b1d39] transition hover:bg-amber-300"
                    >
                        Material Prices
                        <ArrowRight size={16} />
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/vendor/vehicles')}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
                    >
                        Vehicles ({stats.totalVehicles || 0})
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/vendor/labor')}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
                    >
                        Labor (Dehari/Theka)
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/vendor/orders')}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
                    >
                        Orders
                    </button>
                </div>
            </div>

            {/* KPIs */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {kpis.map((item) => {
                    const Icon = item.icon;
                    return (
                        <div
                            key={item.label}
                            className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                        >
                            <div className="flex items-center justify-between">
                                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.color}`}>
                                    <Icon size={22} />
                                </div>
                                <span className="text-xs font-medium text-slate-400">{item.sub}</span>
                            </div>
                            <p className="mt-4 text-sm text-slate-500">{item.label}</p>
                            <h3 className="mt-1 text-2xl font-bold text-slate-900">{item.value}</h3>
                        </div>
                    );
                })}
            </section>

            {/* Recent Orders & Recent Rates */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-lg font-bold text-slate-900">Recent Customer Orders</h2>
                        <button
                            type="button"
                            onClick={() => navigate('/vendor/orders')}
                            className="text-sm font-semibold text-blue-600 hover:underline"
                        >
                            View All →
                        </button>
                    </div>
                    {recentOrders.length === 0 ? (
                        <p className="rounded-xl bg-slate-50 py-10 text-center text-sm text-slate-500">
                            No customer orders yet.
                        </p>
                    ) : (
                        <div className="space-y-3">
                            {recentOrders.map((ord) => (
                                <div
                                    key={ord.orderId}
                                    onClick={() => navigate('/vendor/orders')}
                                    className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 p-4 transition hover:bg-slate-50"
                                >
                                    <div>
                                        <p className="font-bold text-slate-900">{ord.orderNumber}</p>
                                        <p className="text-xs text-slate-500">
                                            {ord.customerName} · {ord.customerCity || 'Local'}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-bold text-slate-900">
                                            Rs. {Number(ord.grandTotal).toLocaleString('en-PK')}
                                        </p>
                                        <span className="inline-block rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                                            {ord.orderStatus}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-lg font-bold text-slate-900">Latest Material Rates</h2>
                        <button
                            type="button"
                            onClick={() => navigate('/vendor/materials')}
                            className="text-sm font-semibold text-blue-600 hover:underline"
                        >
                            Edit All →
                        </button>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                                    <th className="py-2">Material</th>
                                    <th className="py-2">Class</th>
                                    <th className="py-2 text-right">Rate (PKR)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {recentMaterials.map((m) => (
                                    <tr key={m.vendorMaterialId}>
                                        <td className="py-2.5 font-medium text-slate-800">
                                            {m.materialName}
                                            <span className="ml-1 text-xs text-slate-400">/ {m.unit}</span>
                                        </td>
                                        <td className="py-2.5 text-slate-600">{m.qualityName}</td>
                                        <td className="py-2.5 text-right font-bold text-slate-900">
                                            Rs. {Number(m.pricePerUnit).toLocaleString('en-PK')}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </div>
    );
}
