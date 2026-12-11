
import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

import {
    Home,
    Square,
    Maximize2,
    Layers,
    ArrowLeft,
    ArrowRight,
    RefreshCw,
} from 'lucide-react';

import FloorBoqCard from '../../../components/architect/FloorBoqCard';
import api from '../../../services/api';

// ==========================================
// DEFAULT CONSTRUCTION BOQ ITEMS
// ==========================================

const DEFAULT_BOQ_ITEMS = [
    { key: 'bricks', material: 'Bricks', quantity: '0', unit: 'Pcs' },
    { key: 'cement', material: 'Cement', quantity: '0', unit: 'Bags' },
    { key: 'sand', material: 'Sand', quantity: '0', unit: 'Cft' },
    { key: 'crush', material: 'Crush', quantity: '0', unit: 'Cft' },
    { key: 'steel', material: 'Steel', quantity: '0', unit: 'Kg' },
];

// ==========================================
// CREATE MATERIAL KEY
// ==========================================

const createMaterialKey = (material) => {
    return String(material)
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
};

// ==========================================
// MAP AUTOMATICALLY CALCULATED BOQ ITEMS
// ==========================================

const mapBoqItems = (savedItems = []) => {
    const savedMap = new Map();

    savedItems.forEach((item) => {
        const material = item.material ?? item.MaterialName;

        if (!material) return;

        savedMap.set(String(material).toLowerCase().trim(), item);
    });

    const mappedItems = DEFAULT_BOQ_ITEMS.map((defaultItem) => {
        const savedItem = savedMap.get(
            defaultItem.material.toLowerCase()
        );

        if (!savedItem) {
            return { ...defaultItem };
        }

        savedMap.delete(defaultItem.material.toLowerCase());

        return {
            ...defaultItem,
            quantity: String(
                savedItem.quantity ??
                savedItem.RequiredQuantity ??
                0
            ),
            unit:
                savedItem.unit ??
                savedItem.Unit ??
                defaultItem.unit,
        };
    });

    // Preserve additional materials returned by the backend.
    savedMap.forEach((item) => {
        const material = item.material ?? item.MaterialName;

        mappedItems.push({
            key: createMaterialKey(material),
            material,
            quantity: String(
                item.quantity ??
                item.RequiredQuantity ??
                0
            ),
            unit: item.unit ?? item.Unit ?? '',
        });
    });

    return mappedItems;
};

// ==========================================
// HOUSE CONSTRUCTION BOQ PAGE
// ==========================================

export default function HouseConstructionBoqPage() {
    const navigate = useNavigate();
    const { state } = useLocation();

    const designId = state?.designId || state?.id;

    const designName = state?.designName || '5 Marla House';
    const plotSize = state?.plotSize || '5 Marla';
    const dimensions = state?.dimension || '25 × 50 ft';
    const floorsLabel =
        state?.floorsLabel || 'Ground Floor + First Floor';

    // ======================================
    // FLOOR-WISE BOQ STATES
    // ======================================

    const [groundBoq, setGroundBoq] = useState(() =>
        DEFAULT_BOQ_ITEMS.map((item) => ({ ...item }))
    );

    const [firstBoq, setFirstBoq] = useState(() =>
        DEFAULT_BOQ_ITEMS.map((item) => ({ ...item }))
    );

    // ======================================
    // PAGE STATES
    // ======================================

    const [isLoading, setIsLoading] = useState(true);
    const [statusMessage, setStatusMessage] = useState('');
    const [statusType, setStatusType] = useState('info');
    const [assumptions, setAssumptions] = useState([]);
    const [exclusions, setExclusions] = useState([]);

    // ======================================
    // AUTOMATICALLY CALCULATE AND LOAD BOQ
    // ======================================

    useEffect(() => {
        let isMounted = true;

        const calculateAndLoadBoq = async () => {
            if (!designId) {
                setStatusType('error');
                setStatusMessage(
                    'Design ID is missing. Please return to your design and try again.'
                );
                setIsLoading(false);
                return;
            }

            try {
                setIsLoading(true);
                setStatusMessage('');

                // Backend calculates quantities from saved design dimensions
                // and automatically replaces the generated BOQ records.
                const response = await api.post(
                    `/architect/designs/${designId}/boq/calculate`
                );

                const data = response.data;

                if (!data?.success) {
                    throw new Error(
                        data?.message ||
                        'Unable to calculate construction BOQ.'
                    );
                }

                if (!isMounted) return;

                const boq = data.boq || {};

                setGroundBoq(
                    mapBoqItems(boq.groundFloor || [])
                );

                setFirstBoq(
                    mapBoqItems(boq.firstFloor || [])
                );

                setAssumptions(
                    Array.isArray(data.assumptions)
                        ? data.assumptions
                        : []
                );

                setExclusions(
                    Array.isArray(data.exclusions)
                        ? data.exclusions
                        : []
                );

                setStatusType('info');
                setStatusMessage(
                    data.message ||
                    'Construction BOQ calculated successfully from your saved design dimensions.'
                );

            } catch (error) {
                console.error(
                    'Automatic Design BOQ Calculation Error:',
                    error
                );

                if (!isMounted) return;

                setStatusType('error');
                setStatusMessage(
                    error.response?.data?.message ||
                    error.message ||
                    'Failed to calculate construction BOQ. Please check your saved design dimensions.'
                );

            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        calculateAndLoadBoq();

        return () => {
            isMounted = false;
        };
    }, [designId]);

    // ======================================
    // NEXT: GROUND FLOOR FINISHING
    // NO BOQ SAVE REQUEST HERE
    // ======================================

    const handleNext = () => {
        if (!designId) {
            setStatusType('error');
            setStatusMessage('Design ID is missing.');
            return;
        }

        navigate(
            '/architect/ground-floor-finishing',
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
        <div className="flex min-h-full flex-col justify-between gap-6 pb-2">

            <div className="space-y-5">

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-slate-400 sm:text-sm">
                        Construction material quantities are automatically
                        calculated from your saved design dimensions.
                    </p>

                    {!isLoading && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700">
                            <RefreshCw className="h-3 w-3" />
                            Automatic BOQ
                        </span>
                    )}
                </div>

                {/* ==================================
                    SUMMARY METADATA STRIP
                ================================== */}

                <section className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/75 bg-white p-4 shadow-2xs sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-slate-200/70 sm:p-5">

                    {/* DESIGN NAME */}

                    <div className="flex min-w-0 items-center gap-3 lg:px-3 first:lg:pl-0">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50/70 text-slate-600">
                            <Home className="h-4 w-4" strokeWidth={2} />
                        </span>

                        <div className="min-w-0">
                            <p className="truncate text-[11px] font-medium text-slate-400">
                                House Design Name:
                            </p>

                            <p className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                                {designName}
                            </p>
                        </div>
                    </div>

                    {/* PLOT SIZE */}

                    <div className="flex min-w-0 items-center gap-3 lg:px-4">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50/70 text-slate-600">
                            <Square className="h-4 w-4" strokeWidth={2} />
                        </span>

                        <div className="min-w-0">
                            <p className="truncate text-[11px] font-medium text-slate-400">
                                Plot Size:
                            </p>

                            <p className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                                {plotSize}
                            </p>
                        </div>
                    </div>

                    {/* DIMENSIONS */}

                    <div className="flex min-w-0 items-center gap-3 lg:px-4">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50/70 text-slate-600">
                            <Maximize2 className="h-4 w-4" strokeWidth={2} />
                        </span>

                        <div className="min-w-0">
                            <p className="truncate text-[11px] font-medium text-slate-400">
                                Dimensions:
                            </p>

                            <p className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                                {dimensions}
                            </p>
                        </div>
                    </div>

                    {/* FLOORS */}

                    <div className="flex min-w-0 items-center gap-3 lg:px-4">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50/70 text-slate-600">
                            <Layers className="h-4 w-4" strokeWidth={2} />
                        </span>

                        <div className="min-w-0">
                            <p className="truncate text-[11px] font-medium text-slate-400">
                                Floors:
                            </p>

                            <p className="truncate text-xs font-extrabold leading-snug text-slate-900 sm:text-sm">
                                {floorsLabel}
                            </p>
                        </div>
                    </div>

                </section>

                {/* ==================================
                    FLOOR-WISE BOQ CARDS
                ================================== */}

                {isLoading ? (

                    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-12 text-center">
                        <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-[#0b1d39]" />

                        <p className="mt-3 text-sm font-medium text-slate-500">
                            Calculating construction materials from saved dimensions...
                        </p>
                    </div>

                ) : (

                    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">

                        <FloorBoqCard
                            cardTitle="Ground Floor BOQ"
                            floorBadgeLabel="Ground Floor"
                            items={groundBoq}
                        />

                        <FloorBoqCard
                            cardTitle="First Floor BOQ"
                            floorBadgeLabel="First Floor"
                            items={firstBoq}
                        />

                    </div>

                )}

                {/* ==================================
                    CALCULATION ASSUMPTIONS
                ================================== */}

                {!isLoading && (assumptions.length > 0 || exclusions.length > 0) && (

                    <section className="rounded-2xl border border-slate-200/75 bg-white p-4 sm:p-5">

                        <h3 className="text-sm font-bold text-slate-900">
                            BOQ Calculation Notes
                        </h3>

                        {assumptions.length > 0 && (
                            <div className="mt-3">
                                <p className="text-xs font-bold text-slate-600">
                                    Assumptions
                                </p>

                                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-slate-500">
                                    {assumptions.map((item, index) => (
                                        <li key={`assumption-${index}`}>
                                            {typeof item === 'string'
                                                ? item
                                                : item.description || item.name || JSON.stringify(item)}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {exclusions.length > 0 && (
                            <div className="mt-4">
                                <p className="text-xs font-bold text-slate-600">
                                    Not Included
                                </p>

                                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-slate-500">
                                    {exclusions.map((item, index) => (
                                        <li key={`exclusion-${index}`}>
                                            {typeof item === 'string'
                                                ? item
                                                : item.description || item.name || JSON.stringify(item)}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                    </section>
                )}

            </div>

            {/* ==================================
                STATUS MESSAGE
            ================================== */}

            {statusMessage && (
                <div
                    className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
                        statusType === 'error'
                            ? 'border-red-200 bg-red-50/80 text-red-800'
                            : 'border-blue-200 bg-blue-50/80 text-blue-900'
                    }`}
                >
                    {statusMessage}
                </div>
            )}

            {/* ==================================
                BOTTOM ACTION BAR
            ================================== */}

            <div className="flex items-center justify-between gap-3 border-t border-slate-200/80 pt-4">

                {/* BACK */}

                <button
                    type="button"
                    disabled={isLoading}
                    onClick={() =>
                        navigate(
                            '/architect/roof-slab-details',
                            { state }
                        )
                    }
                    className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                </button>

                {/* NEXT */}

                <button
                    type="button"
                    disabled={
                        isLoading ||
                        !designId ||
                        statusType === 'error'
                    }
                    onClick={handleNext}
                    className="inline-flex h-10 min-w-[116px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-6 text-xs font-bold text-white shadow-xs transition hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                >
                    <span>Next</span>
                    <ArrowRight className="h-4 w-4" />
                </button>

            </div>

        </div>
    );
}
