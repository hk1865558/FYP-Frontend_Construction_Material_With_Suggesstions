
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
    House,
    Check,
    Calculator,
    ArrowLeft,
    ArrowRight,
    LoaderCircle,
    Ruler,
} from 'lucide-react';

import api from '../../../services/api';

const NEXT_STEP_PATH = '/customer/projects/new/designs';

export default function CustomerPlotDimensionsPage() {
    const navigate = useNavigate();

    const [plotSizes, setPlotSizes] = useState([]);
    const [selectedPlotSizeId, setSelectedPlotSizeId] = useState(null);
    const [selectedDimensionId, setSelectedDimensionId] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    const fetchPlotOptions = useCallback(async () => {
        try {
            setLoading(true);
            setError('');

            const response = await api.get('/customer/plot-options');

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message ||
                    'Unable to load plot options.'
                );
            }

            const options = Array.isArray(response.data.plotSizes)
                ? response.data.plotSizes
                : [];

            setPlotSizes(options);

            if (options.length > 0) {
                // Select 5 Marla by default, otherwise select the first option.
                const defaultPlot =
                    options.find(
                        (plot) =>
                            String(plot.plotName).toLowerCase() === '5 marla'
                    ) || options[0];

                setSelectedPlotSizeId(defaultPlot.plotSizeId);

                setSelectedDimensionId(
                    defaultPlot.dimensions?.[0]?.dimensionId ?? null
                );
            }
        } catch (err) {
            console.error('Customer plot options error:', err);

            setError(
                err.response?.data?.message ||
                err.message ||
                'Unable to load plot sizes. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPlotOptions();
    }, [fetchPlotOptions]);

    const selectedPlot = plotSizes.find(
        (plot) => plot.plotSizeId === selectedPlotSizeId
    );

    const selectedDimension = selectedPlot?.dimensions?.find(
        (dimension) => dimension.dimensionId === selectedDimensionId
    );

    const handlePlotSizeChange = (plot) => {
        setSelectedPlotSizeId(plot.plotSizeId);

        // Select the first available dimension for the newly selected plot.
        setSelectedDimensionId(
            plot.dimensions?.[0]?.dimensionId ?? null
        );
    };

    const handleNext = () => {
        if (!selectedPlot || !selectedDimension) {
            setError('Please select a plot size and dimension.');
            return;
        }

        setSaving(true);
        setError('');

        const projectSelection = {
            plotSizeId: selectedPlot.plotSizeId,
            plotName: selectedPlot.plotName,
            areaSqFt: selectedPlot.areaSqFt,
            dimensionId: selectedDimension.dimensionId,
            length: selectedDimension.length,
            width: selectedDimension.width,
        };

        try {
            sessionStorage.setItem(
                'customer_project_selection',
                JSON.stringify(projectSelection)
            );

            navigate(NEXT_STEP_PATH);
        } catch (err) {
            console.error('Unable to save project selection:', err);
            setError('Unable to retain your selection. Please try again.');
            setSaving(false);
        }
    };

    return (
        <div className="min-h-full bg-[#f3f7fb]">

            {/* Page heading */}
            <div className="mb-7">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Plot &amp; Dimensions
                </h1>

                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-400">
                    <span>Projects</span>
                    <span>&gt;</span>
                    <span>Start Project</span>
                    <span>&gt;</span>
                    <span className="font-medium text-slate-600">
                        Plot &amp; Dimensions
                    </span>
                </div>
            </div>

            {/* Loading */}
            {loading && (
                <div className="flex min-h-[350px] flex-col items-center justify-center rounded-2xl bg-white">
                    <LoaderCircle
                        size={36}
                        className="animate-spin text-blue-600"
                    />

                    <p className="mt-4 text-sm text-slate-500">
                        Loading plot sizes and dimensions...
                    </p>
                </div>
            )}

            {/* Error */}
            {!loading && error && plotSizes.length === 0 && (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
                    <p className="text-sm text-red-700">{error}</p>

                    <button
                        type="button"
                        onClick={fetchPlotOptions}
                        className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                    >
                        Try Again
                    </button>
                </div>
            )}

            {/* Main content */}
            {!loading && plotSizes.length > 0 && (
                <>
                    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

                        {/* Plot size selection */}
                        <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm md:p-7">
                            <div className="mb-6">
                                <h2 className="text-xl font-bold text-slate-900">
                                    Select Plot Size
                                </h2>

                                <p className="mt-1 text-sm text-slate-500">
                                    Choose from predefined options
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                {plotSizes.map((plot) => {
                                    const isSelected =
                                        selectedPlotSizeId === plot.plotSizeId;

                                    return (
                                        <button
                                            key={plot.plotSizeId}
                                            type="button"
                                            onClick={() =>
                                                handlePlotSizeChange(plot)
                                            }
                                            className={`relative flex min-h-[125px] flex-col items-center justify-center rounded-xl border-2 p-4 transition ${
                                                isSelected
                                                    ? 'border-blue-500 bg-blue-50/80 text-blue-600'
                                                    : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-slate-50'
                                            }`}
                                        >
                                            {isSelected && (
                                                <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
                                                    <Check size={13} />
                                                </span>
                                            )}

                                            <House
                                                size={25}
                                                fill="currentColor"
                                                strokeWidth={1.5}
                                            />

                                            <span className="mt-3 text-base font-bold">
                                                {plot.plotName}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </section>

                        {/* Dimensions selection */}
                        <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm md:p-7">
                            <div className="mb-5">
                                <h2 className="text-xl font-bold text-slate-900">
                                    Select Plot Dimensions
                                </h2>

                                <p className="mt-1 text-sm text-slate-500">
                                    Choose one of the available dimensions
                                </p>
                            </div>

                            {selectedPlot && (
                                <>
                                    {/* Selected plot */}
                                    <div className="mb-4 flex items-center justify-center gap-3 rounded-lg bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-900">
                                        <House size={17} fill="currentColor" />

                                        {selectedPlot.plotName} Plot
                                    </div>

                                    {/* Dimension options */}
                                    <div className="space-y-3">
                                        {selectedPlot.dimensions.map(
                                            (dimension) => {
                                                const isSelected =
                                                    selectedDimensionId ===
                                                    dimension.dimensionId;

                                                return (
                                                    <button
                                                        key={dimension.dimensionId}
                                                        type="button"
                                                        onClick={() =>
                                                            setSelectedDimensionId(
                                                                dimension.dimensionId
                                                            )
                                                        }
                                                        className={`flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left transition ${
                                                            isSelected
                                                                ? 'border-slate-700 bg-white'
                                                                : 'border-slate-200 hover:border-blue-300'
                                                        }`}
                                                    >
                                                        <span className="text-sm font-semibold text-slate-700">
                                                            {dimension.label}
                                                        </span>

                                                        <span
                                                            className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                                                                isSelected
                                                                    ? 'border-blue-600'
                                                                    : 'border-slate-300'
                                                            }`}
                                                        >
                                                            {isSelected && (
                                                                <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                                                            )}
                                                        </span>
                                                    </button>
                                                );
                                            }
                                        )}
                                    </div>

                                    {/* Plot illustration */}
                                    <div className="my-8 flex min-h-[170px] items-center justify-center">
                                        <div className="relative flex h-32 w-56 items-center justify-center">
                                            <div className="absolute h-24 w-40 -rotate-[25deg] skew-y-[5deg] rounded-md border-[5px] border-[#4f8c29] bg-[#75b83e] shadow-[0_12px_0_#8b572b]">
                                                <div className="absolute inset-2 border-2 border-dashed border-white/90" />
                                            </div>

                                            <span className="absolute bottom-0 left-0 text-xs font-semibold text-slate-500">
                                                Width
                                            </span>

                                            <span className="absolute bottom-0 right-0 text-xs font-semibold text-slate-500">
                                                Length
                                            </span>
                                        </div>
                                    </div>

                                    {/* Area */}
                                    <div className="flex items-center gap-4 rounded-xl border border-blue-100 bg-blue-50 p-4">
                                        <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700">
                                            <Calculator size={22} />
                                        </div>

                                        <div>
                                            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                                                Plot Area
                                            </p>

                                            <p className="mt-0.5 text-lg font-bold text-slate-900">
                                                {Number(
                                                    selectedPlot.areaSqFt
                                                ).toLocaleString('en-PK')}{' '}
                                                sq ft
                                            </p>
                                        </div>
                                    </div>

                                    {/* Selected dimension details */}
                                    {selectedDimension && (
                                        <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                                            <Ruler size={15} />

                                            Selected:
                                            {' '}
                                            {selectedDimension.length} ft ×{' '}
                                            {selectedDimension.width} ft
                                        </div>
                                    )}
                                </>
                            )}
                        </section>
                    </div>

                    {/* Selection error */}
                    {error && (
                        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                            {error}
                        </p>
                    )}

                    {/* Bottom navigation */}
                    <div className="mt-8 flex items-center justify-between pb-6">
                        <button
                            type="button"
                            onClick={() => navigate('/customer/dashboard')}
                            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                            <ArrowLeft size={16} />
                            Back
                        </button>

                        <button
                            type="button"
                            disabled={!selectedDimension || saving}
                            onClick={handleNext}
                            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {saving ? 'Please wait...' : 'Next'}

                            {!saving && <ArrowRight size={17} />}
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}
