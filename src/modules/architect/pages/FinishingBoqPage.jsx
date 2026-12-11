
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import {
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    Home,
    RefreshCw,
    Layers,
} from 'lucide-react';

import api from '../../../services/api';

// ==========================================
// FORMAT QUANTITY
// ==========================================

const formatQuantity = (value) => {
    const quantity = Number(value);

    if (!Number.isFinite(quantity)) return '0';

    return quantity.toLocaleString('en-PK', {
        maximumFractionDigits: 3,
    });
};

// ==========================================
// FINISHING BOQ PAGE
// ==========================================

export default function FinishingBoqPage() {
    const { state } = useLocation();
    const navigate = useNavigate();

    const designId = state?.designId || state?.id;

    const designName = state?.designName || 'House Design';
    const plotSize = state?.plotSize || '';
    const dimensions = state?.dimension || '';
    const floorsLabel =
        state?.floorsLabel || 'Ground Floor + First Floor';

    // ======================================
    // STATES
    // ======================================

    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState('');
    const [error, setError] = useState(false);

    // ======================================
    // AUTOMATICALLY CALCULATE FINISHING BOQ
    // ======================================

    useEffect(() => {
        let active = true;

        const calculateFinishingBoq = async () => {
            if (!designId) {
                setError(true);
                setMessage('Design ID is missing. Please return to your design.');
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError(false);
                setMessage('');

                const response = await api.post(
                    `/architect/designs/${designId}/finishing-boq/recalculate`
                );

                const data = response.data;

                if (!data?.success) {
                    throw new Error(
                        data?.message ||
                        'Unable to calculate finishing BOQ.'
                    );
                }

                if (!active) return;

                setItems(
                    Array.isArray(data.items)
                        ? data.items
                        : []
                );

                setMessage(
                    data.note ||
                    'Finishing quantities calculated successfully.'
                );

            } catch (err) {
                console.error(
                    'Finishing BOQ Calculation Error:',
                    err
                );

                if (!active) return;

                setError(true);

                setMessage(
                    err.response?.data?.message ||
                    err.message ||
                    'Unable to calculate finishing BOQ.'
                );

            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        calculateFinishingBoq();

        return () => {
            active = false;
        };
    }, [designId]);

    // ======================================
    // GROUP ITEMS BY FLOOR
    // ======================================

    const floorGroups = useMemo(() => {
        return [
            {
                floorNumber: 0,
                title: 'Ground Floor',
                rows: items.filter(
                    item => Number(item.floorNumber) === 0
                ),
            },
            {
                floorNumber: 1,
                title: 'First Floor',
                rows: items.filter(
                    item => Number(item.floorNumber) === 1
                ),
            },
        ];
    }, [items]);

    // ======================================
    // GROUP ITEMS BY CATEGORY
    // ======================================

    const getCategoryCount = (rows) => {
        return new Set(
            rows.map(item => item.category)
        ).size;
    };

    // ======================================
    // NAVIGATION
    // ======================================

    const handleBack = () => {
        navigate(
            '/architect/first-floor-finishing',
            { state }
        );
    };

    const handleNext = () => {
        navigate(
            '/architect/preview-design',
            {
                state: {
                    ...(state || {}),
                    designId,
                    designName,
                    plotSize,
                    dimension: dimensions,
                    floorsLabel,
                },
            }
        );
    };

    // ======================================
    // PAGE UI
    // ======================================

    return (
        <div className="flex min-h-full flex-col justify-between gap-6 pb-4">

            <div className="space-y-5">

                {/* PAGE HEADING */}

                <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">

                        <h2 className="text-lg font-bold text-slate-900">
                            Finishing BOQ
                        </h2>

                        {!loading && !error && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700">
                                <RefreshCw className="h-3 w-3" />
                                Automatically Calculated
                            </span>
                        )}

                    </div>

                    <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
                        Finishing material selections and their measured
                        quantities are calculated from the saved floor
                        dimensions, rooms, walls and openings.
                    </p>
                </div>

                {/* DESIGN INFORMATION */}

                <section className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/75 bg-white p-4 shadow-2xs sm:grid-cols-2 lg:grid-cols-4 sm:p-5">

                    <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600">
                            <Home className="h-4 w-4" />
                        </span>

                        <div className="min-w-0">
                            <p className="text-[11px] text-slate-400">
                                Design Name
                            </p>

                            <p className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                                {designName}
                            </p>
                        </div>
                    </div>

                    <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600">
                            <Layers className="h-4 w-4" />
                        </span>

                        <div className="min-w-0">
                            <p className="text-[11px] text-slate-400">
                                Floors
                            </p>

                            <p className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                                {floorsLabel}
                            </p>
                        </div>
                    </div>

                    <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600">
                            <Home className="h-4 w-4" />
                        </span>

                        <div className="min-w-0">
                            <p className="text-[11px] text-slate-400">
                                Plot Size
                            </p>

                            <p className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                                {plotSize || 'Not specified'}
                            </p>
                        </div>
                    </div>

                    <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600">
                            <Layers className="h-4 w-4" />
                        </span>

                        <div className="min-w-0">
                            <p className="text-[11px] text-slate-400">
                                Dimensions
                            </p>

                            <p className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                                {dimensions || 'Not specified'}
                            </p>
                        </div>
                    </div>

                </section>

                {/* LOADING */}

                {loading && (
                    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-12 text-center">

                        <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-[#0b1d39]" />

                        <p className="mt-3 text-sm font-medium text-slate-500">
                            Calculating finishing quantities...
                        </p>

                    </div>
                )}

                {/* ERROR */}

                {!loading && error && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-4">

                        <p className="text-sm font-bold text-red-800">
                            Finishing BOQ Calculation Failed
                        </p>

                        <p className="mt-1 text-xs leading-relaxed text-red-700">
                            {message}
                        </p>

                    </div>
                )}

                {/* FLOOR-WISE FINISHING BOQ */}

                {!loading && !error && (

                    <div className="space-y-5">

                        {floorGroups.map((floor) => (

                            <section
                                key={floor.floorNumber}
                                className="overflow-hidden rounded-2xl border border-slate-200/75 bg-white shadow-2xs"
                            >

                                {/* FLOOR HEADER */}

                                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 bg-slate-50/70 px-4 py-3 sm:px-5">

                                    <div className="flex items-center gap-3">

                                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0b1d39] text-white">
                                            <Home className="h-4 w-4" />
                                        </span>

                                        <div>
                                            <h3 className="text-sm font-extrabold text-slate-900">
                                                {floor.title}
                                            </h3>

                                            <p className="text-[11px] text-slate-500">
                                                {floor.rows.length} BOQ items
                                            </p>
                                        </div>

                                    </div>

                                    <span className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600">
                                        {getCategoryCount(floor.rows)} Categories
                                    </span>

                                </div>

                                {/* TABLE */}

                                {floor.rows.length > 0 ? (

                                    <div className="overflow-x-auto">

                                        <table className="w-full min-w-[600px] text-left text-xs">

                                            <thead className="bg-white text-[11px] font-semibold text-slate-400">

                                                <tr>
                                                    <th className="px-4 py-3 sm:px-5">
                                                        Work Category
                                                    </th>

                                                    <th className="px-4 py-3">
                                                        Material / Finish
                                                    </th>

                                                    <th className="px-4 py-3 text-right">
                                                        Quantity
                                                    </th>

                                                    <th className="px-4 py-3 sm:px-5">
                                                        Unit
                                                    </th>
                                                </tr>

                                            </thead>

                                            <tbody>

                                                {floor.rows.map((item, index) => (

                                                    <tr
                                                        key={`${item.floorId}-${item.category}-${item.material}-${item.unit}-${index}`}
                                                        className="border-t border-slate-100 transition hover:bg-slate-50/60"
                                                    >

                                                        <td className="px-4 py-3 font-semibold text-slate-600 sm:px-5">
                                                            {item.category}
                                                        </td>

                                                        <td className="px-4 py-3 font-bold text-slate-900">
                                                            {item.material}
                                                        </td>

                                                        <td className="px-4 py-3 text-right">
                                                            <span className="inline-flex min-w-[90px] justify-end rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-bold tabular-nums text-slate-800">
                                                                {formatQuantity(item.quantity)}
                                                            </span>
                                                        </td>

                                                        <td className="px-4 py-3 text-slate-500 sm:px-5">
                                                            {item.unit}
                                                        </td>

                                                    </tr>

                                                ))}

                                            </tbody>

                                        </table>

                                    </div>

                                ) : (

                                    <div className="px-4 py-8 text-center">

                                        <p className="text-sm font-semibold text-slate-600">
                                            No finishing quantities available
                                        </p>

                                        <p className="mt-1 text-xs text-slate-400">
                                            Save the finishing selections for this floor to generate its BOQ.
                                        </p>

                                    </div>

                                )}

                            </section>

                        ))}

                        {/* CALCULATION NOTE */}

                        <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">

                            <p className="flex items-center gap-2 text-xs font-bold text-blue-900">
                                <CheckCircle2 className="h-4 w-4 shrink-0" />
                                Automatic Quantity Calculation
                            </p>

                            <p className="mt-2 text-xs leading-relaxed text-blue-800">
                                Quantities are measured from saved design
                                dimensions and finishing selections. Flooring
                                and ceiling are shown in square feet, skirting
                                in linear feet, and doors/windows in pieces
                                and square feet where applicable.
                            </p>

                            <p className="mt-2 text-xs leading-relaxed text-blue-800">
                                Material coverage, paint coats, consumption
                                ratios, pack sizes and wastage are not included
                                in these measured quantities.
                            </p>

                        </div>

                    </div>

                )}

            </div>

            {/* BOTTOM NAVIGATION */}

            <div className="flex items-center justify-between gap-3 border-t border-slate-200/80 pt-4">

                <button
                    type="button"
                    onClick={handleBack}
                    disabled={loading}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                </button>

                <button
                    type="button"
                    onClick={handleNext}
                    disabled={loading || error || !designId}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-6 text-xs font-bold text-white shadow-xs transition hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                >
                    <span>Next</span>
                    <ArrowRight className="h-4 w-4" />
                </button>

            </div>

        </div>
    );
}
