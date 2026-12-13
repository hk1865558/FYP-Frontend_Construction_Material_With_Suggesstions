import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Truck, Clock, CheckCircle2, Eye, X, RefreshCw, Phone } from 'lucide-react';
import api from '../../../services/api';

export default function CustomerDeliveriesPage() {
    const location = useLocation();
    const [deliveries, setDeliveries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState(null);
    const [detail, setDetail] = useState(null);
    const [error, setError] = useState('');

    const fetchDeliveries = useCallback(async (silent = false) => {
        try {
            if (!silent) setLoading(true);
            setError('');
            const res = await api.get('/customer/deliveries');
            setDeliveries(res.data?.deliveries || []);
        } catch (err) {
            if (!silent) setError(err.response?.data?.message || 'Unable to load deliveries.');
        } finally {
            if (!silent) setLoading(false);
        }
    }, []);

    useEffect(() => {
        const id = setTimeout(() => fetchDeliveries(false), 0);
        const intervalId = setInterval(() => {
            fetchDeliveries(true);
            if (selected?.orderId) {
                api.get(`/customer/deliveries/${selected.orderId}`)
                    .then((res) => setDetail(res.data))
                    .catch(() => {});
            }
        }, 15000);
        const onFocus = () => fetchDeliveries(true);
        window.addEventListener('focus', onFocus);
        return () => {
            clearTimeout(id);
            clearInterval(intervalId);
            window.removeEventListener('focus', onFocus);
        };
    }, [fetchDeliveries, selected?.orderId]);

    const openDetails = async (del) => {
        setSelected(del);
        try {
            const res = await api.get(`/customer/deliveries/${del.orderId}`);
            setDetail(res.data);
        } catch {
            setError('Unable to load delivery tracking details.');
        }
    };

    return (
        <div className="space-y-6">
            {location.state?.orderSuccess && (
                <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
                    <CheckCircle2 size={20} />
                    <span>
                        {location.state?.orders?.length > 1 ? (
                            <>
                                <strong>{location.state.orders.length} orders</strong> placed with category vendors! Track vehicle assignments &amp; live status below.
                            </>
                        ) : (
                            <>
                                Order <strong>{location.state.orderSuccess.orderNumber}</strong> placed with{' '}
                                {location.state.orderSuccess.shopName}! Track vehicle &amp; delivery status below.
                            </>
                        )}
                    </span>
                </div>
            )}

            <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Material Orders &amp; Delivery Tracking</h2>
                <button
                    type="button"
                    onClick={fetchDeliveries}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                    <RefreshCw size={14} /> Refresh
                </button>
            </div>

            {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
            )}

            {loading ? (
                <div className="flex flex-col items-center justify-center rounded-2xl bg-white py-16 shadow-sm">
                    <RefreshCw size={28} className="animate-spin text-blue-600" />
                    <p className="mt-3 text-sm text-slate-500">Loading deliveries...</p>
                </div>
            ) : deliveries.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center">
                    <Truck size={36} className="mx-auto text-slate-400" />
                    <h3 className="mt-3 text-lg font-bold text-slate-800">No Delivery Requests Yet</h3>
                    <p className="mt-1 text-sm text-slate-500">
                        Open a project&apos;s bill and click &quot;Request Delivery&quot; to order materials from a suggested vendor.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {deliveries.map((d) => (
                        <div key={d.orderId} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <p className="text-base font-bold text-slate-900">{d.orderNumber}</p>
                                        {d.categoryName && (
                                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                                                {d.categoryName}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-500">
                                        {d.projectName} · {d.shopName} ({d.vendorCity || 'Local'})
                                    </p>
                                </div>
                                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                                    {d.deliveryStatus || d.orderStatus}
                                </span>
                            </div>

                            <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-3 text-xs sm:grid-cols-3">
                                <div>
                                    <p className="text-slate-400">Order &amp; Schedule</p>
                                    <p className="font-bold text-slate-800">{d.orderStatus}</p>
                                    <p className="text-slate-600">
                                        {d.expectedDeliveryDate
                                            ? `${new Date(d.expectedDeliveryDate).toLocaleDateString()} ${d.deliveryTimeSlot ? `(${d.deliveryTimeSlot})` : ''}`
                                            : 'Awaiting delivery date/time'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-slate-400">Assigned Vehicle</p>
                                    <p className="font-bold text-slate-800">
                                        {d.vehicleName || d.vehicleType || 'Not assigned yet'}
                                    </p>
                                    <p className="text-slate-600">
                                        {d.vehicleNumber ? `Plate: ${d.vehicleNumber}` : d.fulfillmentType}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-slate-400">Driver Contact</p>
                                    <p className="font-bold text-slate-800">{d.deliveryPersonName || 'Pending'}</p>
                                    <p className="text-slate-600">{d.deliveryPersonPhone || ''}</p>
                                </div>
                            </div>

                            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                                <div>
                                    <p className="text-xs text-slate-400">{d.itemsCount} items</p>
                                    <p className="text-base font-extrabold text-[#0b1d39]">
                                        Rs. {Number(d.grandTotal).toLocaleString('en-PK')}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => openDetails(d)}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                                >
                                    <Eye size={14} /> Track &amp; Items
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {selected && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                    onClick={() => {
                        setSelected(null);
                        setDetail(null);
                    }}
                >
                    <div
                        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900">
                                    Tracking {selected.orderNumber}
                                </h3>
                                <p className="flex items-center gap-1 text-xs text-slate-500">
                                    {selected.shopName} · <Phone size={12} /> {selected.vendorPhone || 'N/A'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setSelected(null);
                                    setDetail(null);
                                }}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {!detail ? (
                            <div className="py-10 text-center text-sm text-slate-500">Loading tracking history...</div>
                        ) : (
                            <div className="mt-4 space-y-5">
                                <div className="grid grid-cols-1 gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-xs sm:grid-cols-2">
                                    <div>
                                        <p className="text-slate-500">Assigned Vehicle</p>
                                        <p className="text-sm font-bold text-slate-900">
                                            {detail.delivery?.VehicleName || detail.delivery?.VehicleType || 'Pending vehicle assignment'}
                                            {detail.delivery?.VehicleNumber ? ` (${detail.delivery.VehicleNumber})` : ''}
                                        </p>
                                        <p className="text-slate-600">
                                            Driver: {detail.delivery?.DeliveryPersonName || 'Pending'} ({detail.delivery?.DeliveryPersonPhone || 'N/A'})
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-slate-500">Scheduled Delivery Date &amp; Time</p>
                                        <p className="text-sm font-bold text-[#0b1d39]">
                                            {detail.delivery?.ExpectedDeliveryDate
                                                ? new Date(detail.delivery.ExpectedDeliveryDate).toLocaleDateString()
                                                : 'Pending Vendor Confirmation'}
                                            {detail.delivery?.DeliveryTimeSlot ? ` · ${detail.delivery.DeliveryTimeSlot}` : ''}
                                        </p>
                                        <p className="text-slate-600">
                                            Current Status: <strong>{detail.delivery?.DeliveryStatus || detail.order?.orderStatus}</strong>
                                        </p>
                                    </div>
                                </div>

                                <div>
                                    <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
                                        <Clock size={14} /> Delivery Timeline
                                    </h4>
                                    <div className="space-y-2">
                                        {(detail.deliveryHistory || []).map((h) => (
                                            <div key={h.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                                                <span className="font-bold text-slate-900">{h.newStatus}</span>
                                                <span className="ml-2 text-slate-500">{h.remarks}</span>
                                                <p className="mt-0.5 text-[11px] text-slate-400">
                                                    {new Date(h.changedAt).toLocaleString()}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <h4 className="mb-2 text-xs font-bold uppercase text-slate-500">Order Items</h4>
                                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                                        <table className="w-full text-left text-xs">
                                            <thead className="bg-slate-50 text-slate-500">
                                                <tr>
                                                    <th className="px-3 py-2">Material</th>
                                                    <th className="px-3 py-2">Class</th>
                                                    <th className="px-3 py-2">Qty</th>
                                                    <th className="px-3 py-2 text-right">Amount</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {(detail.items || []).map((it) => (
                                                    <tr key={it.orderItemId}>
                                                        <td className="px-3 py-2 font-semibold">{it.materialName}</td>
                                                        <td className="px-3 py-2">{it.qualityName}</td>
                                                        <td className="px-3 py-2">{Number(it.quantity).toLocaleString()} {it.unit}</td>
                                                        <td className="px-3 py-2 text-right font-bold">
                                                            Rs. {Number(it.totalAmount).toLocaleString()}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
