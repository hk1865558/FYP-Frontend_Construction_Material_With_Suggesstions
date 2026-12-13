import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
    ArrowLeft,
    RefreshCw,
    MapPin,
    Award,
    Truck,
    ChevronDown,
    ChevronUp,
    CheckCircle2,
    TrendingDown,
    TrendingUp,
    LoaderCircle,
    Hammer,
    Store,
    X,
} from 'lucide-react';
import api from '../../../services/api';

const buildDraftLabor = (billData) => {
    const gray = billData?.labor?.grayStructure || [];
    const fin = billData?.labor?.finishing || [];
    return [...gray, ...fin].map((row) => ({
        workScope: row.workScope,
        floorNumber: row.floorNumber,
        floorLabel: row.floorLabel,
        laborMode: row.laborMode || 'None',
        workersCount: row.workersCount || 2,
        daysCount: row.daysCount || (row.workScope === 'GrayStructure' ? 18 : 14),
        helperCount: row.helperCount ?? 2,
        areaSqFt: row.areaSqFt || 0,
        vendorDehariRate: row.vendorDehariRate || 0,
        vendorHelperRate: row.vendorHelperRate || 0,
        vendorThekaRate: row.vendorThekaRate || 0,
        calculatedAmount: row.calculatedAmount || 0,
    }));
};

export default function CustomerBillPage() {
    const navigate = useNavigate();
    const { projectId } = useParams();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const requestedScope = searchParams.get('scope');

    const [bill, setBill] = useState(location.state?.freshBill || null);
    const [loading, setLoading] = useState(!location.state?.freshBill);
    const [refreshing, setRefreshing] = useState(false);
    const [savingLabor, setSavingLabor] = useState(false);
    const [vendorByCategory, setVendorByCategory] = useState(() => {
        const init = {};
        (location.state?.freshBill?.categoryVendors || []).forEach((cv) => {
            if (cv.selectedVendor?.vendorId) init[cv.categoryId] = cv.selectedVendor.vendorId;
        });
        return init;
    });
    const [laborDraft, setLaborDraft] = useState(() =>
        location.state?.freshBill ? buildDraftLabor(location.state.freshBill) : []
    );
    const [expandedCatCompare, setExpandedCatCompare] = useState({});
    const [openSections, setOpenSections] = useState({
        ground: true,
        first: true,
        finishing: true,
    });
    const [orderModalOpen, setOrderModalOpen] = useState(false);
    const [orderTargetCategory, setOrderTargetCategory] = useState(null); // null => all remaining categories, or single category object
    const [fulfillmentType, setFulfillmentType] = useState('VendorDelivery');
    const [deliveryAddress, setDeliveryAddress] = useState('');
    const [placingOrder, setPlacingOrder] = useState(false);
    const [error, setError] = useState('');
    const [bannerMsg, setBannerMsg] = useState('');

    const openOrderModal = (catVendor = null) => {
        setError('');
        setOrderTargetCategory(catVendor);
        setOrderModalOpen(true);
    };

    const syncFromBill = (b) => {
        setBill(b);
        const map = {};
        (b?.categoryVendors || []).forEach((cv) => {
            if (cv.selectedVendor?.vendorId) map[cv.categoryId] = cv.selectedVendor.vendorId;
        });
        setVendorByCategory(map);
        setLaborDraft(buildDraftLabor(b));
    };

    const fetchBill = useCallback(async () => {
        try {
            setLoading(true);
            setError('');
            const res = await api.get(`/customer/projects/${projectId}/bill`, {
                params: requestedScope ? { billScope: requestedScope } : undefined,
            });
            if (!res.data?.success) throw new Error(res.data?.message || 'Unable to load bill.');
            syncFromBill(res.data.bill);
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Unable to load bill.');
        } finally {
            setLoading(false);
        }
    }, [projectId, requestedScope]);

    useEffect(() => {
        if (!location.state?.freshBill) {
            const id = setTimeout(() => fetchBill(), 0);
            return () => clearTimeout(id);
        }
    }, [fetchBill, location.state]);

    const handleRefreshBill = async (overrideMap = null) => {
        try {
            setRefreshing(true);
            setError('');
            setBannerMsg('');
            const catMap = overrideMap || vendorByCategory;
            const res = await api.post(`/customer/projects/${projectId}/bill/refresh`, {
                vendorByCategory: Object.keys(catMap).length > 0 ? catMap : undefined,
                billScope: bill?.billScope || requestedScope || undefined,
            });
            if (!res.data?.success) throw new Error(res.data?.message || 'Refresh failed.');
            const refreshedBill = res.data.bill;
            syncFromBill(refreshedBill);

            const rs = refreshedBill.refreshSummary;
            if (rs && rs.updatedItemsCount > 0) {
                const dir =
                    rs.netDifference > 0
                        ? `+Rs. ${rs.netDifference.toLocaleString()}`
                        : `-Rs. ${Math.abs(rs.netDifference).toLocaleString()}`;
                setBannerMsg(
                    `Bill refreshed! ${rs.updatedItemsCount} vendor material price(s) updated (${dir}).`
                );
            } else {
                setBannerMsg('Bill refreshed with latest live vendor prices & nearest category vendors.');
            }
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Unable to refresh bill.');
        } finally {
            setRefreshing(false);
        }
    };

    const handleSelectCategoryVendor = async (categoryId, vendorId) => {
        const nextMap = { ...vendorByCategory, [categoryId]: vendorId };
        setVendorByCategory(nextMap);
        await handleRefreshBill(nextMap);
    };

    const updateLaborRow = (workScope, floorNumber, patch) => {
        setLaborDraft((prev) =>
            prev.map((r) =>
                r.workScope === workScope && Number(r.floorNumber) === Number(floorNumber)
                    ? { ...r, ...patch }
                    : r
            )
        );
    };

    const computeDraftRowAmount = (r) => {
        if (r.laborMode === 'Dehari') {
            return Math.round(
                ((Number(r.workersCount) || 1) * (Number(r.vendorDehariRate) || 0) +
                    (Number(r.helperCount) || 0) * (Number(r.vendorHelperRate) || 0)) *
                    (Number(r.daysCount) || 1)
            );
        }
        if (r.laborMode === 'Theka') {
            return Math.round((Number(r.areaSqFt) || 0) * (Number(r.vendorThekaRate) || 0));
        }
        return 0;
    };

    const handleSaveLabor = async () => {
        try {
            setSavingLabor(true);
            setError('');
            setBannerMsg('');
            const res = await api.put(`/customer/projects/${projectId}/labor-selections`, {
                selections: laborDraft.map((r) => ({
                    workScope: r.workScope,
                    floorNumber: r.floorNumber,
                    laborMode: r.laborMode,
                    workersCount: Number(r.workersCount || 1),
                    daysCount: Number(r.daysCount || 1),
                    helperCount: Number(r.helperCount || 0),
                })),
                billScope: bill?.billScope || requestedScope || undefined,
            });
            if (!res.data?.success) throw new Error(res.data?.message || 'Unable to save labor selection.');
            syncFromBill(res.data.bill);
            setBannerMsg('Dehari / Theka labor charges updated and added to your bill!');
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Unable to update labor charges.');
        } finally {
            setSavingLabor(false);
        }
    };

    const handlePlaceOrder = async (e) => {
        e.preventDefault();
        try {
            setPlacingOrder(true);
            setError('');
            const payload = {
                vendorByCategory: Object.keys(vendorByCategory).length > 0 ? vendorByCategory : undefined,
                fulfillmentType,
                deliveryAddress: deliveryAddress.trim() || undefined,
                billScope: bill?.billScope || requestedScope || undefined,
            };
            if (orderTargetCategory?.categoryId) {
                payload.categoryId = orderTargetCategory.categoryId;
            }
            const res = await api.post(`/customer/projects/${projectId}/orders`, payload);
            if (!res.data?.success) throw new Error(res.data?.message || 'Unable to place order.');
            setOrderModalOpen(false);
            setOrderTargetCategory(null);
            navigate('/customer/deliveries', {
                state: { orderSuccess: res.data.order, orders: res.data.orders },
            });
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Unable to submit delivery request.');
        } finally {
            setPlacingOrder(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl bg-white shadow-sm">
                <LoaderCircle size={34} className="animate-spin text-blue-600" />
                <p className="mt-3 text-sm text-slate-500">Calculating vendor-priced bill...</p>
            </div>
        );
    }

    if (error && !bill) {
        return (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
                {error}
            </div>
        );
    }

    const {
        grayStructure,
        finishing,
        totals,
        categoryVendors = [],
        suggestionReason,
        refreshSummary,
    } = bill;

    const changedRatesMap = new Map();
    if (refreshSummary?.priceChanges) {
        for (const pc of refreshSummary.priceChanges) {
            changedRatesMap.set(`${pc.materialName}:${pc.floorNumber ?? 'all'}`, pc);
        }
    }

    const renderFloorTable = (title, sectionKey, items, floorTotal) => {
        const isOpen = openSections[sectionKey];
        return (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <button
                    type="button"
                    onClick={() => setOpenSections((p) => ({ ...p, [sectionKey]: !p[sectionKey] }))}
                    className="flex w-full items-center justify-between bg-[#0b1d39] px-5 py-4 text-left text-white"
                >
                    <div className="flex items-center gap-2.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                        <span className="font-bold">{title}</span>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                        <span className="font-semibold text-amber-300">
                            Total: Rs. {Number(floorTotal).toLocaleString('en-PK')}
                        </span>
                        {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </div>
                </button>

                {isOpen && (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-500">
                                <tr>
                                    <th className="px-5 py-3">Material</th>
                                    <th className="px-4 py-3">Vendor</th>
                                    <th className="px-4 py-3">Class</th>
                                    <th className="px-4 py-3">Required Qty</th>
                                    <th className="px-4 py-3">Vendor Stock</th>
                                    <th className="px-4 py-3">Rate (PKR)</th>
                                    <th className="px-5 py-3 text-right">Amount (PKR)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {items.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-5 py-6 text-center text-xs text-slate-400">
                                            No items for this section.
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((it, idx) => {
                                        const ch = changedRatesMap.get(`${it.materialName}:${it.floorNumber ?? 'all'}`);
                                        return (
                                            <tr key={`${it.materialId}-${idx}`} className="hover:bg-slate-50/70">
                                                <td className="px-5 py-3 font-semibold text-slate-900">
                                                    {it.materialName}
                                                </td>
                                                <td className="px-4 py-3 text-xs text-slate-500">
                                                    {it.vendorName || '-'}
                                                </td>
                                                <td className="px-4 py-3 text-slate-600">
                                                    <span>{it.qualityName}</span>
                                                    {it.fallbackQualityUsed && (
                                                        <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                                            Fallback
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-slate-700">
                                                    {Number(it.requiredQuantity).toLocaleString()} {it.unit}
                                                </td>
                                                <td className="px-4 py-3 text-xs">
                                                    {it.vendorId ? (
                                                        <span
                                                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-bold ${
                                                                it.inStock
                                                                    ? 'bg-emerald-50 text-emerald-700'
                                                                    : 'bg-rose-50 text-rose-700'
                                                            }`}
                                                        >
                                                            {Number(it.availableQuantity || 0).toLocaleString()} {it.unit}{' '}
                                                            {it.inStock ? '✓' : '(Low)'}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-400">N/A</span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 font-medium text-slate-800">
                                                    <div className="flex items-center gap-2">
                                                        <span>Rs. {Number(it.unitRate).toLocaleString('en-PK')}</span>
                                                        {ch && (
                                                            <span
                                                                className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                                                    ch.rateDifference < 0
                                                                        ? 'bg-emerald-100 text-emerald-700'
                                                                        : 'bg-amber-100 text-amber-800'
                                                                }`}
                                                            >
                                                                {ch.rateDifference < 0 ? (
                                                                    <TrendingDown size={11} />
                                                                ) : (
                                                                    <TrendingUp size={11} />
                                                                )}
                                                                was {ch.previousRate}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-5 py-3 text-right font-bold text-slate-900">
                                                    Rs. {Number(it.totalAmount).toLocaleString('en-PK')}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                            <tfoot>
                                <tr className="border-t border-slate-200 bg-amber-50/70 font-bold text-slate-900">
                                    <td colSpan={6} className="px-5 py-3">{title} Subtotal</td>
                                    <td className="px-5 py-3 text-right">
                                        Rs. {Number(floorTotal).toLocaleString('en-PK')}
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                )}
            </div>
        );
    };

    const grayLaborRows = laborDraft.filter((r) => r.workScope === 'GrayStructure');
    const finishingLaborRows = laborDraft.filter((r) => r.workScope === 'Finishing');
    const draftGrayLaborTotal = grayLaborRows.reduce((s, r) => s + computeDraftRowAmount(r), 0);
    const draftFinishingLaborTotal = finishingLaborRows.reduce((s, r) => s + computeDraftRowAmount(r), 0);

    const renderLaborFloorCard = (row) => {
        const previewAmt = computeDraftRowAmount(row);
        return (
            <div key={`${row.workScope}-${row.floorNumber}`} className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <p className="text-sm font-bold text-slate-900">{row.floorLabel}</p>
                        <p className="text-[11px] text-slate-500">
                            Area: <strong>{Number(row.areaSqFt || 0).toLocaleString()} sq ft</strong> · Vendor Dehari: Rs.{' '}
                            {Number(row.vendorDehariRate || 0).toLocaleString()}/day (Helper: Rs.{' '}
                            {Number(row.vendorHelperRate || 0).toLocaleString()}) · Vendor Theka: Rs.{' '}
                            {Number(row.vendorThekaRate || 0).toLocaleString()}/sq ft
                        </p>
                    </div>
                    <span className="rounded-lg bg-[#0b1d39] px-3 py-1 text-xs font-bold text-amber-400">
                        Rs. {previewAmt.toLocaleString('en-PK')}
                    </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                    {[
                        { id: 'None', label: 'No Labor' },
                        { id: 'Dehari', label: 'Dehari (Daily)' },
                        { id: 'Theka', label: 'Theka (Contract)' },
                    ].map((m) => (
                        <button
                            key={m.id}
                            type="button"
                            onClick={() => updateLaborRow(row.workScope, row.floorNumber, { laborMode: m.id })}
                            className={`rounded-xl border py-2 text-xs font-bold transition ${
                                row.laborMode === m.id
                                    ? 'border-amber-400 bg-amber-400 text-[#0b1d39]'
                                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            {m.label}
                        </button>
                    ))}
                </div>

                {row.laborMode === 'Dehari' && (
                    <div className="grid grid-cols-3 gap-2.5 pt-1">
                        <div>
                            <label className="text-[11px] font-semibold text-slate-600">Skilled Mistri</label>
                            <input
                                type="number"
                                min="1"
                                value={row.workersCount}
                                onChange={(e) =>
                                    updateLaborRow(row.workScope, row.floorNumber, {
                                        workersCount: Math.max(1, Number(e.target.value)),
                                    })
                                }
                                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] font-semibold text-slate-600">Helpers / Mazdoor</label>
                            <input
                                type="number"
                                min="0"
                                value={row.helperCount}
                                onChange={(e) =>
                                    updateLaborRow(row.workScope, row.floorNumber, {
                                        helperCount: Math.max(0, Number(e.target.value)),
                                    })
                                }
                                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] font-semibold text-slate-600">Total Days</label>
                            <input
                                type="number"
                                min="1"
                                value={row.daysCount}
                                onChange={(e) =>
                                    updateLaborRow(row.workScope, row.floorNumber, {
                                        daysCount: Math.max(1, Number(e.target.value)),
                                    })
                                }
                                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                            />
                        </div>
                    </div>
                )}

                {row.laborMode === 'Theka' && (
                    <p className="rounded-lg bg-white px-3 py-2 text-xs text-slate-600">
                        Calculated as <strong>{Number(row.areaSqFt || 0).toLocaleString()} sq ft</strong> ×{' '}
                        <strong>Rs. {Number(row.vendorThekaRate || 0).toLocaleString()}/sq ft</strong> ={' '}
                        <strong className="text-[#0b1d39]">Rs. {previewAmt.toLocaleString('en-PK')}</strong>
                    </p>
                )}
            </div>
        );
    };

    const uniqueSelectedVendors = [];
    const seenVIds = new Set();
    for (const cv of categoryVendors) {
        if (cv.selectedVendor && !seenVIds.has(cv.selectedVendor.vendorId)) {
            seenVIds.add(cv.selectedVendor.vendorId);
            uniqueSelectedVendors.push(cv.selectedVendor);
        }
    }

    return (
        <div className="space-y-6 pb-10">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                    type="button"
                    onClick={() => navigate(`/customer/projects/${projectId}`)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                    <ArrowLeft size={16} /> Back to Project
                </button>

                <button
                    type="button"
                    disabled={refreshing}
                    onClick={() => handleRefreshBill(null)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0b1d39] px-5 py-2.5 text-sm font-bold text-amber-400 shadow-sm transition hover:bg-[#132d56] disabled:opacity-60"
                >
                    <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
                    {refreshing ? 'Refreshing Prices...' : 'Refresh Bill (Live Vendor Prices)'}
                </button>
            </div>

            {bannerMsg && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-semibold text-emerald-800">
                    <CheckCircle2 size={18} />
                    <span>{bannerMsg}</span>
                </div>
            )}

            {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">{error}</div>
            )}

            {/* Category-Wise Suggested Nearest & Lowest Price Vendors */}
            <div className="rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 to-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#0b1d39] px-3 py-1 text-xs font-bold text-amber-400">
                            <Award size={13} /> Nearest &amp; Lowest-Price Category Vendors
                        </span>
                        {suggestionReason && (
                            <p className="mt-2 text-xs font-medium text-slate-600">{suggestionReason}</p>
                        )}
                    </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                    {categoryVendors.map((cv) => {
                        const v = cv.selectedVendor;
                        const isOpenCompare = Boolean(expandedCatCompare[cv.categoryId]);
                        return (
                            <div key={cv.categoryId} className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                                            <Store size={11} /> {cv.categoryName}
                                        </span>
                                        <h3 className="mt-1.5 text-sm font-extrabold text-slate-900">
                                            {v ? v.shopName : 'No vendor priced this category yet'}
                                        </h3>
                                        {v && (
                                            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                                                <MapPin size={12} className="text-amber-600" />
                                                {v.distanceLabel}
                                            </p>
                                        )}
                                    </div>
                                    {v && (
                                        <div className="text-right">
                                            <p className="text-sm font-extrabold text-[#0b1d39]">
                                                Rs. {Number(v.materialSubtotal).toLocaleString('en-PK')}
                                            </p>
                                            <div className="mt-1 flex justify-end gap-1">
                                                {v.isNearest && (
                                                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                                        Nearest
                                                    </span>
                                                )}
                                                {v.isLowestPrice && (
                                                    <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                                                        Lowest
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {v?.laborRate && (
                                    <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600">
                                        Vendor Labor — Dehari: <strong>Rs. {Number(v.laborRate.dehariRatePerDay).toLocaleString()}/day</strong> · Theka:{' '}
                                        <strong>Rs. {Number(v.laborRate.thekaRatePerSqFt).toLocaleString()}/sq ft</strong>
                                    </p>
                                )}

                                {/* Vendor Available Stock Breakdown & Single-Category Order Action */}
                                {v && Array.isArray(v.stockDetails) && v.stockDetails.length > 0 && (
                                    <div className="mt-2.5 space-y-1 rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 text-[11px]">
                                        <div className="flex items-center justify-between font-bold text-slate-700">
                                            <span>Available Vendor Stock (Selected Class):</span>
                                            <span className={v.allInStock ? 'text-emerald-700' : 'text-rose-600'}>
                                                {v.allInStock ? 'All In Stock ✓' : 'Low Stock Warning ⚠'}
                                            </span>
                                        </div>
                                        {v.stockDetails.map((sd) => (
                                            <div key={`${sd.materialId}-${sd.qualityName}`} className="flex items-center justify-between text-slate-600">
                                                <span>
                                                    {sd.materialName} ({sd.qualityName})
                                                </span>
                                                <span className={sd.inStock ? 'font-semibold text-emerald-700' : 'font-bold text-rose-600'}>
                                                    Avail: {Number(sd.availableQuantity).toLocaleString()} {sd.unit} / Need:{' '}
                                                    {Number(sd.requiredQuantity).toLocaleString()} {sd.unit}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {v && (
                                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                                        {cv.alreadyOrdered && cv.activeOrder ? (
                                            <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                                                Ordered ({cv.activeOrder.orderNumber} · {cv.activeOrder.orderStatus})
                                            </span>
                                        ) : (
                                            <span className="text-[11px] text-slate-500">
                                                Delivery est.: Rs. {Number(v.deliveryCharges || 0).toLocaleString()}
                                            </span>
                                        )}

                                        <button
                                            type="button"
                                            disabled={!v.allInStock || refreshing}
                                            onClick={() => openOrderModal(cv)}
                                            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                                                !v.allInStock
                                                    ? 'cursor-not-allowed bg-rose-100 text-rose-700'
                                                    : cv.alreadyOrdered
                                                      ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                                      : 'bg-amber-400 text-[#0b1d39] hover:bg-amber-300'
                                            }`}
                                        >
                                            <Truck size={13} />
                                            {!v.allInStock
                                                ? 'Insufficient Stock'
                                                : cv.alreadyOrdered
                                                  ? `Order ${cv.categoryName} Again`
                                                  : `Order ${cv.categoryName}`}
                                        </button>
                                    </div>
                                )}

                                {(cv.vendors || []).length > 1 && (
                                    <div className="mt-2.5">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setExpandedCatCompare((p) => ({ ...p, [cv.categoryId]: !p[cv.categoryId] }))
                                            }
                                            className="text-xs font-bold text-blue-600 hover:underline"
                                        >
                                            {isOpenCompare ? 'Hide alternatives ▲' : `Compare ${cv.vendors.length} vendors in ${cv.categoryName} ▼`}
                                        </button>

                                        {isOpenCompare && (
                                            <div className="mt-2 space-y-1.5 border-t border-slate-100 pt-2">
                                                {cv.vendors.map((alt) => {
                                                    const isCurrent = alt.vendorId === v?.vendorId;
                                                    return (
                                                        <div
                                                            key={alt.vendorId}
                                                            className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2 text-xs"
                                                        >
                                                            <div>
                                                                <p className="font-bold text-slate-800">{alt.shopName}</p>
                                                                <p className="text-[11px] text-slate-500">
                                                                    {alt.distanceLabel} · Rs. {Number(alt.materialSubtotal).toLocaleString()} ·{' '}
                                                                    <span className={alt.allInStock ? 'text-emerald-700 font-semibold' : 'text-rose-600 font-semibold'}>
                                                                        {alt.allInStock ? 'In Stock ✓' : 'Low Stock ⚠'}
                                                                    </span>
                                                                </p>
                                                            </div>
                                                            <button
                                                                type="button"
                                                                disabled={isCurrent || refreshing}
                                                                onClick={() => handleSelectCategoryVendor(cv.categoryId, alt.vendorId)}
                                                                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                                                                    isCurrent
                                                                        ? 'bg-emerald-100 text-emerald-700'
                                                                        : 'bg-[#0b1d39] text-amber-400 hover:bg-[#132d56]'
                                                                }`}
                                                            >
                                                                {isCurrent ? 'Selected' : 'Select'}
                                                            </button>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Gray Structure Bill: Ground Floor & First Floor */}
            {renderFloorTable(
                'Ground Floor (Gray Structure)',
                'ground',
                grayStructure.groundFloor,
                grayStructure.groundFloorTotal
            )}

            {renderFloorTable(
                'First Floor (Gray Structure)',
                'first',
                grayStructure.firstFloor,
                grayStructure.firstFloorTotal
            )}

            {/* Finishing Bill (only when billScope === 'full') */}
            {bill.billScope === 'full' &&
                renderFloorTable(
                    'Finishing Materials (Ground & First Floor)',
                    'finishing',
                    [...(finishing.groundFloor || []), ...(finishing.firstFloor || [])],
                    finishing.sectionTotal
                )}

            {/* Labor Charges (Dehari vs Theka — Separate Gray Structure & Finishing, Floor-Wise) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0b1d39] text-amber-400">
                            <Hammer size={19} />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-slate-900">
                                Labor Selection — Dehari vs Theka (Floor-Wise)
                            </h3>
                            <p className="text-xs text-slate-500">
                                Choose daily wage (Dehari) or contract (Theka) using live vendor labor rates separately for Gray Structure &amp; Finishing per floor.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        disabled={savingLabor}
                        onClick={handleSaveLabor}
                        className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-[#0b1d39] shadow-xs hover:bg-amber-300 disabled:opacity-60"
                    >
                        {savingLabor ? 'Updating Bill...' : 'Update Labor in Bill'}
                    </button>
                </div>

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                                Gray Structure Labor (Ground &amp; First Floor)
                            </h4>
                            <span className="text-xs font-extrabold text-[#0b1d39]">
                                Subtotal: Rs. {draftGrayLaborTotal.toLocaleString('en-PK')}
                            </span>
                        </div>
                        {grayLaborRows.map(renderLaborFloorCard)}
                    </div>

                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                                Finishing Labor (Ground &amp; First Floor)
                            </h4>
                            <span className="text-xs font-extrabold text-[#0b1d39]">
                                Subtotal: Rs. {draftFinishingLaborTotal.toLocaleString('en-PK')}
                            </span>
                        </div>
                        {finishingLaborRows.map(renderLaborFloorCard)}
                    </div>
                </div>
            </div>

            {/* Complete House Total */}
            <div className="overflow-hidden rounded-2xl bg-[#0b1d39] p-6 text-white shadow-lg">
                <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                    <div className="space-y-2">
                        <h3 className="text-base font-bold text-amber-400">
                            {bill.billScope === 'full'
                                ? 'Complete House Total (Materials + Delivery + Labor)'
                                : 'Complete Gray Structure Total'}
                        </h3>
                        <div className="grid grid-cols-2 gap-x-8 gap-y-1.5 text-sm">
                            {(grayStructure.totals || []).map((t) => (
                                <div key={t.materialId} className="flex justify-between gap-4">
                                    <span className="text-slate-300">Total {t.materialName}:</span>
                                    <span className="font-semibold">
                                        {Number(t.totalQuantity).toLocaleString()} {t.unit}
                                    </span>
                                </div>
                            ))}
                            {bill.billScope === 'full' && (
                                <div className="flex justify-between gap-4">
                                    <span className="text-slate-300">Finishing Materials:</span>
                                    <span className="font-semibold">
                                        Rs. {Number(totals.finishingCost).toLocaleString('en-PK')}
                                    </span>
                                </div>
                            )}
                            <div className="flex justify-between gap-4">
                                <span className="text-slate-300">Delivery Charges:</span>
                                <span className="font-semibold">
                                    Rs. {Number(totals.deliveryCharges).toLocaleString('en-PK')}
                                </span>
                            </div>
                            <div className="flex justify-between gap-4">
                                <span className="text-slate-300">Gray Structure Labor:</span>
                                <span className="font-semibold">
                                    Rs. {Number(totals.grayLaborCost || 0).toLocaleString('en-PK')}
                                </span>
                            </div>
                            <div className="flex justify-between gap-4">
                                <span className="text-slate-300">Finishing Labor:</span>
                                <span className="font-semibold">
                                    Rs. {Number(totals.finishingLaborCost || 0).toLocaleString('en-PK')}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl bg-white/10 p-5 text-center md:min-w-[260px]">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                            Grand Total ({bill.billScope === 'full' ? 'Complete BOQ' : 'Gray Structure BOQ'})
                        </p>
                        <p className="mt-2 text-3xl font-extrabold text-amber-400">
                            Rs. {Number(totals.grandTotal).toLocaleString('en-PK')}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-300">
                            Last synced: {new Date(bill.lastRefreshedAt).toLocaleTimeString()}
                        </p>
                    </div>
                </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                <button
                    type="button"
                    onClick={() => openOrderModal(null)}
                    className="inline-flex min-w-[240px] items-center justify-center gap-2 rounded-full bg-amber-400 px-8 py-3.5 text-sm font-bold text-[#0b1d39] shadow-md transition hover:bg-amber-300"
                >
                    <Truck size={18} />
                    Order All Categories ({uniqueSelectedVendors.length})
                </button>

                {bill.billScope !== 'full' ? (
                    <button
                        type="button"
                        onClick={() => navigate(`/customer/projects/${projectId}/finishing/ground-floor`)}
                        className="inline-flex min-w-[240px] items-center justify-center gap-2 rounded-full bg-amber-400 px-8 py-3.5 text-sm font-bold text-[#0b1d39] shadow-md transition hover:bg-amber-300"
                    >
                        Continue for finishing →
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={() => navigate(`/customer/projects/${projectId}/finishing/ground-floor`)}
                        className="inline-flex min-w-[240px] items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-8 py-3.5 text-sm font-bold text-slate-800 shadow-xs transition hover:bg-slate-50"
                    >
                        Edit Finishing Details
                    </button>
                )}
            </div>

            {/* Request Delivery Modal (Single Category OR Explicit All Categories) */}
            {orderModalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                    onClick={() => {
                        setOrderModalOpen(false);
                        setOrderTargetCategory(null);
                    }}
                >
                    <div
                        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h3 className="text-lg font-bold text-slate-900">
                                {orderTargetCategory
                                    ? `Order ${orderTargetCategory.categoryName} Only`
                                    : 'Order All Material Categories'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => {
                                    setOrderModalOpen(false);
                                    setOrderTargetCategory(null);
                                }}
                                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {error && (
                            <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handlePlaceOrder} className="mt-4 space-y-4">
                            {orderTargetCategory ? (
                                <div className="rounded-xl bg-slate-50 p-3.5 text-xs space-y-1.5">
                                    <p className="font-bold text-slate-900">
                                        Supplier: {orderTargetCategory.selectedVendor?.shopName} ({orderTargetCategory.categoryName})
                                    </p>
                                    {(orderTargetCategory.selectedVendor?.stockDetails || []).map((sd) => (
                                        <p key={sd.materialId} className="text-slate-600">
                                            • {sd.materialName} ({sd.qualityName}): <strong>{Number(sd.requiredQuantity).toLocaleString()} {sd.unit}</strong>{' '}
                                            <span className="text-emerald-700">(Stock: {Number(sd.availableQuantity).toLocaleString()} {sd.unit})</span>
                                        </p>
                                    ))}
                                    <p className="pt-1 text-base font-extrabold text-[#0b1d39]">
                                        Total: Rs.{' '}
                                        {Number(
                                            fulfillmentType === 'SelfPickup'
                                                ? orderTargetCategory.selectedVendor?.materialSubtotal || 0
                                                : orderTargetCategory.selectedVendor?.grandTotal || 0
                                        ).toLocaleString('en-PK')}
                                    </p>
                                </div>
                            ) : (
                                <div className="rounded-xl bg-slate-50 p-3.5 text-xs space-y-1">
                                    <p className="font-bold text-slate-900">
                                        Orders will be dispatched to {uniqueSelectedVendors.length} category vendor(s):
                                    </p>
                                    {uniqueSelectedVendors.map((sv) => (
                                        <p key={sv.vendorId} className="text-slate-600">
                                            • {sv.shopName} ({sv.primaryCategoryName || 'Materials'})
                                        </p>
                                    ))}
                                    <p className="pt-1 text-base font-extrabold text-[#0b1d39]">
                                        Materials + Delivery: Rs.{' '}
                                        {Number((totals.materialSubtotal || 0) + (totals.deliveryCharges || 0)).toLocaleString('en-PK')}
                                    </p>
                                </div>
                            )}

                            <div>
                                <label className="text-xs font-semibold text-slate-600">Fulfillment Option</label>
                                <div className="mt-1.5 grid grid-cols-2 gap-2">
                                    {[
                                        { id: 'VendorDelivery', label: 'Vendor Delivery' },
                                        { id: 'SelfPickup', label: 'Self Pickup' },
                                    ].map((opt) => (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => setFulfillmentType(opt.id)}
                                            className={`rounded-xl border py-2.5 text-xs font-bold ${
                                                fulfillmentType === opt.id
                                                    ? 'border-[#0b1d39] bg-[#0b1d39] text-amber-400'
                                                    : 'border-slate-200 text-slate-600'
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {fulfillmentType === 'VendorDelivery' && (
                                <div>
                                    <label className="text-xs font-semibold text-slate-600">
                                        Site / Delivery Address
                                    </label>
                                    <input
                                        type="text"
                                        value={deliveryAddress}
                                        onChange={(e) => setDeliveryAddress(e.target.value)}
                                        placeholder="Enter plot / street / sector address"
                                        className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                                    />
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={placingOrder}
                                className="w-full rounded-full bg-amber-400 py-3 text-sm font-bold text-[#0b1d39] hover:bg-amber-300 disabled:opacity-60"
                            >
                                {placingOrder ? 'Submitting Request...' : 'Place Order Now'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
