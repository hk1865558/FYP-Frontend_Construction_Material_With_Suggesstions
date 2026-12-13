import { useCallback, useEffect, useState } from 'react';
import {
    ClipboardList,
    Truck,
    CheckCircle2,
    XCircle,
    Eye,
    X,
    RefreshCw,
} from 'lucide-react';
import api from '../../../services/api';

const STATUS_BADGES = {
    Pending: 'bg-amber-100 text-amber-800',
    Accepted: 'bg-blue-100 text-blue-800',
    Processing: 'bg-indigo-100 text-indigo-800',
    'Ready for Delivery': 'bg-cyan-100 text-cyan-800',
    'Ready for Collection': 'bg-cyan-100 text-cyan-800',
    Completed: 'bg-emerald-100 text-emerald-800',
    Rejected: 'bg-rose-100 text-rose-800',
    Cancelled: 'bg-slate-100 text-slate-600',
};

export default function VendorOrdersPage() {
    const [orders, setOrders] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState('All');
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [orderDetail, setOrderDetail] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [deliveryForm, setDeliveryForm] = useState({
        vehicleId: '',
        vehicleName: '',
        deliveryPersonName: '',
        deliveryPersonPhone: '',
        vehicleNumber: '',
        vehicleType: '',
        deliveryCharges: '',
        expectedDeliveryDate: '',
        deliveryTimeSlot: '',
        deliveryStatus: 'Pending',
        remarks: '',
    });
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const fetchOrders = useCallback(async () => {
        try {
            setLoading(true);
            setError('');
            const [ordRes, vehRes] = await Promise.all([
                api.get('/vendor/orders'),
                api.get('/vendor/vehicles').catch(() => ({ data: { vehicles: [] } })),
            ]);
            setOrders(ordRes.data?.orders || []);
            setVehicles(vehRes.data?.vehicles || []);
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to load orders.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const id = setTimeout(() => fetchOrders(), 0);
        return () => clearTimeout(id);
    }, [fetchOrders]);

    const openOrderDetail = async (order) => {
        setSelectedOrder(order);
        setDetailLoading(true);
        setMessage('');
        setError('');
        try {
            const res = await api.get(`/vendor/orders/${order.orderId}`);
            setOrderDetail(res.data);
            const del = res.data.delivery;
            setDeliveryForm({
                vehicleId: del?.vehicleId ? String(del.vehicleId) : '',
                vehicleName: del?.vehicleName || '',
                deliveryPersonName: del?.deliveryPersonName || '',
                deliveryPersonPhone: del?.deliveryPersonPhone || '',
                vehicleNumber: del?.vehicleNumber || '',
                vehicleType: del?.vehicleType || '',
                deliveryCharges: del?.deliveryCharges != null ? String(del.deliveryCharges) : String(order.deliveryCharges || 0),
                expectedDeliveryDate: del?.expectedDeliveryDate ? String(del.expectedDeliveryDate).slice(0, 10) : '',
                deliveryTimeSlot: del?.deliveryTimeSlot || '',
                deliveryStatus: del?.deliveryStatus || 'Pending',
                remarks: '',
            });
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to load order details.');
        } finally {
            setDetailLoading(false);
        }
    };

    const handleStatusChange = async (orderId, status) => {
        try {
            setActionLoading(true);
            let rejectionReason = null;
            if (status === 'Rejected') {
                rejectionReason = window.prompt('Enter rejection reason (optional):') || 'Rejected by vendor';
            }
            const res = await api.patch(`/vendor/orders/${orderId}/status`, {
                status,
                rejectionReason,
            });
            if (!res.data?.success) throw new Error(res.data?.message || 'Failed.');
            setMessage(`Order status updated to ${status}.`);
            await fetchOrders();
            if (selectedOrder) {
                await openOrderDetail({ ...selectedOrder, orderId });
            }
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Action failed.');
        } finally {
            setActionLoading(false);
        }
    };

    const handleVehicleSelect = (val) => {
        const chosen = vehicles.find((v) => String(v.vehicleId) === String(val));
        if (chosen) {
            setDeliveryForm((p) => ({
                ...p,
                vehicleId: String(chosen.vehicleId),
                vehicleName: chosen.vehicleName,
                vehicleType: chosen.vehicleType,
                vehicleNumber: chosen.vehicleNumber,
                deliveryPersonName: chosen.driverName,
                deliveryPersonPhone: chosen.driverPhone,
            }));
        } else {
            setDeliveryForm((p) => ({ ...p, vehicleId: '' }));
        }
    };

    const handleSaveDelivery = async (e) => {
        e.preventDefault();
        if (!selectedOrder) return;
        try {
            setActionLoading(true);
            const res = await api.put(`/vendor/orders/${selectedOrder.orderId}/delivery`, {
                ...deliveryForm,
                vehicleId: deliveryForm.vehicleId ? Number(deliveryForm.vehicleId) : null,
            });
            if (!res.data?.success) throw new Error(res.data?.message || 'Failed to update delivery.');
            setMessage('Delivery details & status updated!');
            await fetchOrders();
            await openOrderDetail(selectedOrder);
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Unable to update delivery.');
        } finally {
            setActionLoading(false);
        }
    };

    const filteredOrders = orders.filter(
        (o) => filterStatus === 'All' || o.orderStatus === filterStatus
    );

    return (
        <div className="space-y-6">
            {message && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-700">
                    {message}
                </div>
            )}
            {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-700">
                    {error}
                </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap gap-2">
                    {['All', 'Pending', 'Accepted', 'Processing', 'Ready for Delivery', 'Completed', 'Rejected'].map(
                        (st) => (
                            <button
                                key={st}
                                type="button"
                                onClick={() => setFilterStatus(st)}
                                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                                    filterStatus === st
                                        ? 'bg-[#0b1d39] text-amber-400'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                            >
                                {st}
                            </button>
                        )
                    )}
                </div>

                <button
                    type="button"
                    onClick={fetchOrders}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                    <RefreshCw size={14} /> Refresh
                </button>
            </div>

            {loading ? (
                <div className="flex flex-col items-center justify-center rounded-2xl bg-white py-16 shadow-sm">
                    <RefreshCw size={28} className="animate-spin text-amber-500" />
                    <p className="mt-3 text-sm text-slate-500">Loading orders...</p>
                </div>
            ) : filteredOrders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                    <ClipboardList size={34} className="mx-auto text-slate-400" />
                    <h3 className="mt-3 text-lg font-bold text-slate-800">No Orders Found</h3>
                    <p className="mt-1 text-sm text-slate-500">
                        Customer material delivery orders will appear here.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {filteredOrders.map((ord) => (
                        <div
                            key={ord.orderId}
                            className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:shadow-md"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-base font-bold text-slate-900">{ord.orderNumber}</p>
                                    <p className="text-xs text-slate-500">
                                        {new Date(ord.orderDate).toLocaleString()} · {ord.fulfillmentType}
                                    </p>
                                </div>
                                <span
                                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                                        STATUS_BADGES[ord.orderStatus] || 'bg-slate-100 text-slate-700'
                                    }`}
                                >
                                    {ord.orderStatus}
                                </span>
                            </div>

                            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
                                <div>
                                    <p className="text-slate-400">Customer</p>
                                    <p className="font-semibold text-slate-800">{ord.customerName}</p>
                                    <p className="text-slate-500">{ord.customerPhone}</p>
                                </div>
                                <div>
                                    <p className="text-slate-400">Location</p>
                                    <p className="font-semibold text-slate-800">{ord.customerCity || 'N/A'}</p>
                                    <p className="truncate text-slate-500">{ord.customerAddress || ''}</p>
                                </div>
                            </div>

                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                                <div>
                                    <p className="text-xs text-slate-400">
                                        {ord.itemsCount} items · Delivery: {ord.deliveryStatus || 'Pending'}
                                    </p>
                                    <p className="text-lg font-extrabold text-[#0b1d39]">
                                        Rs. {Number(ord.grandTotal).toLocaleString('en-PK')}
                                    </p>
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    {ord.orderStatus === 'Pending' && (
                                        <>
                                            <button
                                                type="button"
                                                disabled={actionLoading}
                                                onClick={() => handleStatusChange(ord.orderId, 'Accepted')}
                                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                                            >
                                                <CheckCircle2 size={14} /> Accept
                                            </button>
                                            <button
                                                type="button"
                                                disabled={actionLoading}
                                                onClick={() => handleStatusChange(ord.orderId, 'Rejected')}
                                                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-700"
                                            >
                                                <XCircle size={14} /> Reject
                                            </button>
                                        </>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => openOrderDetail(ord)}
                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                    >
                                        <Eye size={14} /> Manage &amp; Delivery
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Order & Delivery Modal */}
            {selectedOrder && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                    onClick={() => setSelectedOrder(null)}
                >
                    <div
                        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900">
                                    Order {selectedOrder.orderNumber}
                                </h3>
                                <p className="text-xs text-slate-500">
                                    {selectedOrder.customerName} · {selectedOrder.customerCity}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedOrder(null)}
                                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {detailLoading || !orderDetail ? (
                            <div className="py-12 text-center text-sm text-slate-500">Loading details...</div>
                        ) : (
                            <div className="mt-5 space-y-6">
                                {/* Items */}
                                <div>
                                    <h4 className="mb-2 text-sm font-bold text-slate-800">Ordered Materials</h4>
                                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                                        <table className="w-full text-left text-xs">
                                            <thead className="bg-slate-50 text-slate-500">
                                                <tr>
                                                    <th className="px-3 py-2">Material</th>
                                                    <th className="px-3 py-2">Quality</th>
                                                    <th className="px-3 py-2">Qty</th>
                                                    <th className="px-3 py-2">Rate</th>
                                                    <th className="px-3 py-2 text-right">Amount</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {(orderDetail.items || []).map((it) => (
                                                    <tr key={it.orderItemId}>
                                                        <td className="px-3 py-2 font-semibold">{it.materialName}</td>
                                                        <td className="px-3 py-2">{it.qualityName}</td>
                                                        <td className="px-3 py-2">{Number(it.quantity).toLocaleString()} {it.unit}</td>
                                                        <td className="px-3 py-2">Rs. {Number(it.unitPrice).toLocaleString()}</td>
                                                        <td className="px-3 py-2 text-right font-bold">Rs. {Number(it.totalAmount).toLocaleString()}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {/* Delivery Update Form */}
                                <form onSubmit={handleSaveDelivery} className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                                    <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                                        <Truck size={18} className="text-amber-500" />
                                        <span>Delivery &amp; Dispatch Details</span>
                                    </div>

                                    <div className="rounded-xl border border-amber-200 bg-white p-3">
                                        <label className="text-xs font-bold text-[#0b1d39]">
                                            Assign Delivery Vehicle from Your Fleet
                                        </label>
                                        <select
                                            value={deliveryForm.vehicleId}
                                            onChange={(e) => handleVehicleSelect(e.target.value)}
                                            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium"
                                        >
                                            <option value="">-- Select Registered Vehicle (or enter manually below) --</option>
                                            {vehicles.map((v) => (
                                                <option key={v.vehicleId} value={v.vehicleId}>
                                                    {v.vehicleName} ({v.vehicleType}) · {v.vehicleNumber} · Driver: {v.driverName}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div>
                                            <label className="text-xs font-semibold text-slate-600">Delivery Status</label>
                                            <select
                                                value={deliveryForm.deliveryStatus}
                                                onChange={(e) =>
                                                    setDeliveryForm((p) => ({ ...p, deliveryStatus: e.target.value }))
                                                }
                                                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                                            >
                                                {['Pending', 'Preparing', 'Dispatched', 'In Transit', 'Delivered', 'Failed'].map((s) => (
                                                    <option key={s} value={s}>{s}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-slate-600">Delivery Charges (PKR)</label>
                                            <input
                                                type="number"
                                                min="0"
                                                value={deliveryForm.deliveryCharges}
                                                onChange={(e) =>
                                                    setDeliveryForm((p) => ({ ...p, deliveryCharges: e.target.value }))
                                                }
                                                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-slate-600">Driver / Contact Person</label>
                                            <input
                                                type="text"
                                                value={deliveryForm.deliveryPersonName}
                                                onChange={(e) =>
                                                    setDeliveryForm((p) => ({ ...p, deliveryPersonName: e.target.value }))
                                                }
                                                placeholder="Driver name"
                                                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-slate-600">Driver Phone</label>
                                            <input
                                                type="text"
                                                value={deliveryForm.deliveryPersonPhone}
                                                onChange={(e) =>
                                                    setDeliveryForm((p) => ({ ...p, deliveryPersonPhone: e.target.value }))
                                                }
                                                placeholder="03XX-XXXXXXX"
                                                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-slate-600">Vehicle Number</label>
                                            <input
                                                type="text"
                                                value={deliveryForm.vehicleNumber}
                                                onChange={(e) =>
                                                    setDeliveryForm((p) => ({ ...p, vehicleNumber: e.target.value }))
                                                }
                                                placeholder="e.g. RWP-4521"
                                                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-slate-600">Expected Delivery Date</label>
                                            <input
                                                type="date"
                                                value={deliveryForm.expectedDeliveryDate}
                                                onChange={(e) =>
                                                    setDeliveryForm((p) => ({ ...p, expectedDeliveryDate: e.target.value }))
                                                }
                                                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-slate-600">Delivery Time / Slot</label>
                                            <input
                                                type="text"
                                                value={deliveryForm.deliveryTimeSlot}
                                                onChange={(e) =>
                                                    setDeliveryForm((p) => ({ ...p, deliveryTimeSlot: e.target.value }))
                                                }
                                                placeholder="e.g. 10:00 AM - 12:00 PM"
                                                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                                            />
                                        </div>
                                        <div className="sm:col-span-2">
                                            <label className="text-xs font-semibold text-slate-600">Driver / Dispatch Remarks (shown to customer)</label>
                                            <input
                                                type="text"
                                                value={deliveryForm.remarks}
                                                onChange={(e) =>
                                                    setDeliveryForm((p) => ({ ...p, remarks: e.target.value }))
                                                }
                                                placeholder="e.g. Loaded bricks and dispatched via GT Road"
                                                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex justify-end gap-2 pt-2">
                                        <button
                                            type="submit"
                                            disabled={actionLoading}
                                            className="rounded-xl bg-[#0b1d39] px-5 py-2.5 text-sm font-bold text-amber-400 hover:bg-[#132d56] disabled:opacity-60"
                                        >
                                            {actionLoading ? 'Updating...' : 'Save Delivery Update'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
