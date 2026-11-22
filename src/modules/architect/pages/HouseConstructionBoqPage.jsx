
import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Home,
    Square,
    Maximize2,
    Layers,
    ArrowLeft,
    ArrowRight,
} from 'lucide-react';

import FloorBoqCard from '../../../components/architect/FloorBoqCard';
import api from '../../../services/api';

const DEFAULT_BOQ_ITEMS = [
    { key: 'bricks', material: 'Bricks', quantity: '', unit: 'Pcs' },
    { key: 'cement', material: 'Cement', quantity: '', unit: 'Bags' },
    { key: 'sand', material: 'Sand', quantity: '', unit: 'Cft' },
    { key: 'crush', material: 'Crush', quantity: '', unit: 'Cft' },
    { key: 'steel', material: 'Steel', quantity: '', unit: 'Kg' },
];

const createMaterialKey = (material) => {
    return String(material)
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
};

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
                savedItem.quantity ?? savedItem.RequiredQuantity ?? ''
            ),
            unit: savedItem.unit ?? savedItem.Unit ?? defaultItem.unit,
        };
    });

    // Preserve any additional materials already saved in the database.
    savedMap.forEach((item) => {
        const material = item.material ?? item.MaterialName;

        mappedItems.push({
            key: createMaterialKey(material),
            material,
            quantity: String(
                item.quantity ?? item.RequiredQuantity ?? ''
            ),
            unit: item.unit ?? item.Unit ?? '',
        });
    });

    return mappedItems;
};

const prepareItemsForSaving = (items, floorName) => {
    const result = [];

    for (const item of items) {
        const quantityValue = String(item.quantity ?? '').trim();

        // Empty fields should not create database records.
        if (quantityValue === '') continue;

        const quantity = Number(quantityValue);

        if (!Number.isFinite(quantity) || quantity <= 0) {
            throw new Error(
                `${floorName}: Enter a valid quantity greater than zero for ${item.material}.`
            );
        }

        if (!/^\d+(\.\d{1,3})?$/.test(quantityValue)) {
            throw new Error(
                `${floorName}: ${item.material} can have a maximum of 3 decimal places.`
            );
        }

        if (!item.material?.trim() || !item.unit?.trim()) {
            throw new Error(
                `${floorName}: Material and unit are required.`
            );
        }

        result.push({
            material: item.material.trim(),
            quantity,
            unit: item.unit.trim(),
        });
    }

    return result;
};

export default function HouseConstructionBoqPage() {
    const navigate = useNavigate();
    const { state } = useLocation();

    const designId = state?.designId || state?.id;

    const designName = state?.designName || '5 Marla House';
    const plotSize = state?.plotSize || '5 Marla';
    const dimensions = state?.dimension || '25 × 50 ft';
    const floorsLabel = state?.floorsLabel || 'Ground Floor + First Floor';

    const [groundBoq, setGroundBoq] = useState(() =>
        DEFAULT_BOQ_ITEMS.map((item) => ({ ...item }))
    );

    const [firstBoq, setFirstBoq] = useState(() =>
        DEFAULT_BOQ_ITEMS.map((item) => ({ ...item }))
    );

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [statusMessage, setStatusMessage] = useState('');
    const [statusType, setStatusType] = useState('info');

    useEffect(() => {
        let isMounted = true;

        const fetchDesignBoq = async () => {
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

                const response = await api.get(
                    `/architect/designs/${designId}/boq`
                );

                const data = response.data;

                if (!data.success) {
                    throw new Error(
                        data.message || 'Unable to load BOQ details.'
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
            } catch (error) {
                console.error('Fetch Design BOQ Error:', error);

                if (!isMounted) return;

                setStatusType('error');
                setStatusMessage(
                    error.response?.data?.message ||
                    error.message ||
                    'Failed to load BOQ details.'
                );
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        fetchDesignBoq();

        return () => {
            isMounted = false;
        };
    }, [designId]);

    const handleQuantityChange = (floor, materialKey, rawValue) => {
        const setter =
            floor === 'ground' ? setGroundBoq : setFirstBoq;

        setter((previousItems) =>
            previousItems.map((item) =>
                item.key === materialKey
                    ? { ...item, quantity: rawValue }
                    : item
            )
        );

        setStatusMessage('');
    };

    const handleNext = async () => {
        if (!designId) {
            setStatusType('error');
            setStatusMessage('Design ID is missing.');
            return;
        }

        try {
            setIsSaving(true);
            setStatusMessage('');

            const groundFloor = prepareItemsForSaving(
                groundBoq,
                'Ground Floor'
            );

            const firstFloor = prepareItemsForSaving(
                firstBoq,
                'First Floor'
            );

            const response = await api.put(
                `/architect/designs/${designId}/boq`,
                {
                    groundFloor,
                    firstFloor,
                }
            );

            if (!response.data.success) {
                throw new Error(
                    response.data.message || 'Failed to save BOQ.'
                );
            }

            navigate('/architect/preview-design', {
                state: {
                    ...(state || {}),
                    designId,
                    designName,
                    plotSize,
                    dimension: dimensions,
                    floorsLabel,
                    boq: {
                        groundFloor,
                        firstFloor,
                    },
                },
            });
        } catch (error) {
            console.error('Save Design BOQ Error:', error);

            setStatusType('error');
            setStatusMessage(
                error.response?.data?.message ||
                error.message ||
                'Failed to save BOQ. Please try again.'
            );
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="flex min-h-full flex-col justify-between gap-6 pb-2">
            <div className="space-y-5">
                <p className="text-xs text-slate-400 sm:text-sm">
                    Manage and review floor-wise construction material quantities.
                </p>

                {/* SUMMARY METADATA STRIP */}
                <section className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/75 bg-white p-4 shadow-2xs sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-slate-200/70 sm:p-5">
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

                {/* FLOOR-WISE BOQ CARDS */}
                {isLoading ? (
                    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-12 text-center">
                        <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-[#0b1d39]" />
                        <p className="mt-3 text-sm font-medium text-slate-500">
                            Loading BOQ details...
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                        <FloorBoqCard
                            cardTitle="Ground Floor BOQ"
                            floorBadgeLabel="Ground Floor"
                            items={groundBoq}
                            onChangeQuantity={(key, value) =>
                                handleQuantityChange('ground', key, value)
                            }
                        />

                        <FloorBoqCard
                            cardTitle="First Floor BOQ"
                            floorBadgeLabel="First Floor"
                            items={firstBoq}
                            onChangeQuantity={(key, value) =>
                                handleQuantityChange('first', key, value)
                            }
                        />
                    </div>
                )}
            </div>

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

            {/* BOTTOM ACTION BAR */}
            <div className="flex items-center justify-between gap-3 border-t border-slate-200/80 pt-4">
                <button
                    type="button"
                    disabled={isSaving}
                    onClick={() =>
                        navigate('/architect/roof-slab-details', { state })
                    }
                    className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                </button>

                <button
                    type="button"
                    disabled={isLoading || isSaving || !designId}
                    onClick={handleNext}
                    className="inline-flex h-10 min-w-[116px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-6 text-xs font-bold text-white shadow-xs transition hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                >
                    <span>{isSaving ? 'Saving...' : 'Next'}</span>
                    {!isSaving && <ArrowRight className="h-4 w-4" />}
                </button>
            </div>
        </div>
    );
}
