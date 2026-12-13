
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
    ArrowLeft,
    ArrowRight,
    Check,
    Eye,
    House,
    LoaderCircle,
    Ruler,
    X,
    Layers,
    ImageOff,
} from 'lucide-react';

import api from '../../../services/api';

const DESIGNS_PER_PAGE = 6;

export default function CustomerDimensionDesignsPage() {
    const navigate = useNavigate();

    const [selection, setSelection] = useState(null);
    const [designs, setDesigns] = useState([]);
    const [imageUrls, setImageUrls] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [page, setPage] = useState(1);

    const [selectedDesignId, setSelectedDesignId] = useState(null);
    const [previewDesign, setPreviewDesign] = useState(null);

    useEffect(() => {
        let isMounted = true;
        let objectUrls = [];

        const loadDesigns = async () => {
            try {
                setLoading(true);
                setError('');

                const storedSelection = sessionStorage.getItem(
                    'customer_project_selection'
                );

                if (!storedSelection) {
                    navigate('/customer/projects/new', {
                        replace: true,
                    });
                    return;
                }

                const parsedSelection = JSON.parse(storedSelection);

                if (
                    !Number.isInteger(Number(parsedSelection.dimensionId)) ||
                    Number(parsedSelection.dimensionId) <= 0
                ) {
                    throw new Error(
                        'Your selected plot dimension is invalid. Please select it again.'
                    );
                }

                if (isMounted) {
                    setSelection(parsedSelection);
                }

                const response = await api.get('/customer/designs', {
                    params: {
                        dimensionId: parsedSelection.dimensionId,
                    },
                });

                if (!response.data?.success) {
                    throw new Error(
                        response.data?.message ||
                        'Unable to retrieve available designs.'
                    );
                }

                const availableDesigns = Array.isArray(
                    response.data.designs
                )
                    ? response.data.designs
                    : [];

                const savedDesign = sessionStorage.getItem(
                    'customer_selected_design'
                );

                let savedDesignId = null;

                if (savedDesign) {
                    try {
                        const parsedDesign = JSON.parse(savedDesign);

                        if (
                            Number(parsedDesign.dimensionId) ===
                            Number(parsedSelection.dimensionId)
                        ) {
                            savedDesignId = Number(parsedDesign.designId);
                        }
                    } catch {
                        sessionStorage.removeItem(
                            'customer_selected_design'
                        );
                    }
                }

                if (isMounted) {
                    setDesigns(availableDesigns);
                    setSelectedDesignId(
                        availableDesigns.some(
                            (design) =>
                                design.designId === savedDesignId
                        )
                            ? savedDesignId
                            : null
                    );
                }

                // Load actual image files through authenticated Axios requests.
                const imageResults = await Promise.all(
                    availableDesigns.map(async (design) => {
                        if (!design.previewFileId) {
                            return {
                                designId: design.designId,
                                imageUrl: null,
                            };
                        }

                        try {
                            const imageResponse = await api.get(
                                `/customer/designs/files/${design.previewFileId}`,
                                {
                                    params: {
                                        inline: 'true',
                                    },
                                    responseType: 'blob',
                                }
                            );

                            const imageUrl = URL.createObjectURL(
                                imageResponse.data
                            );

                            objectUrls.push(imageUrl);

                            return {
                                designId: design.designId,
                                imageUrl,
                            };
                        } catch (imageError) {
                            console.error(
                                `Unable to load preview for design ${design.designId}:`,
                                imageError
                            );

                            return {
                                designId: design.designId,
                                imageUrl: null,
                            };
                        }
                    })
                );

                if (isMounted) {
                    const imageMap = {};

                    imageResults.forEach((item) => {
                        imageMap[item.designId] = item.imageUrl;
                    });

                    setImageUrls(imageMap);
                }
            } catch (err) {
                console.error('Customer design gallery error:', err);

                if (isMounted) {
                    setError(
                        err.response?.data?.message ||
                        err.message ||
                        'Unable to load designs. Please try again.'
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        loadDesigns();

        return () => {
            isMounted = false;

            objectUrls.forEach((url) => {
                URL.revokeObjectURL(url);
            });
        };
    }, [navigate]);

    const totalPages = Math.max(
        1,
        Math.ceil(designs.length / DESIGNS_PER_PAGE)
    );

    const startIndex = (page - 1) * DESIGNS_PER_PAGE;

    const visibleDesigns = designs.slice(
        startIndex,
        startIndex + DESIGNS_PER_PAGE
    );

    const handleSelectDesign = (design) => {
        const selectedDesign = {
            designId: design.designId,
            designName: design.designName,
            description: design.description,
            dimensionId: design.dimensionId,
            plotName: design.plotName,
            areaSqFt: design.areaSqFt,
            length: design.length,
            width: design.width,
            totalFloors: design.totalFloors,
            previewFileId: design.previewFileId,
        };

        try {
            sessionStorage.setItem(
                'customer_selected_design',
                JSON.stringify(selectedDesign)
            );

            setSelectedDesignId(design.designId);
        } catch (err) {
            console.error('Unable to save selected design:', err);
            setError('Unable to save your selected design.');
        }
    };

    return (
        <div className="min-h-full bg-[#f3f7fb]">

            {/* Page heading */}
            <div className="mb-7">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Dimension Designs
                </h1>

                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-400">
                    <span>Projects</span>
                    <span>&gt;</span>
                    <span>Start Project</span>
                    <span>&gt;</span>
                    <span>Plot &amp; Dimensions</span>
                    <span>&gt;</span>
                    <span className="font-medium text-slate-600">
                        Dimension Designs
                    </span>
                </div>
            </div>

            {/* Selected plot information */}
            {selection && (
                <div className="mb-6 grid grid-cols-1 gap-4 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                            <House size={21} />
                        </div>

                        <div>
                            <p className="text-xs text-slate-500">
                                Plot Size
                            </p>
                            <p className="font-bold text-slate-900">
                                {selection.plotName}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                            <Ruler size={21} />
                        </div>

                        <div>
                            <p className="text-xs text-slate-500">
                                Dimensions
                            </p>
                            <p className="font-bold text-slate-900">
                                {selection.length} × {selection.width} ft
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                            <Layers size={21} />
                        </div>

                        <div>
                            <p className="text-xs text-slate-500">
                                Plot Area
                            </p>
                            <p className="font-bold text-slate-900">
                                {Number(selection.areaSqFt).toLocaleString('en-PK')} sq ft
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                            <Check size={21} />
                        </div>

                        <div>
                            <p className="text-xs text-slate-500">
                                Dimension ID
                            </p>
                            <p className="font-bold text-slate-900">
                                {selection.dimensionId}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Introduction */}
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h2 className="text-xl font-bold text-slate-900">
                        Choose Your House Design
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Select a published design matching your plot dimensions.
                    </p>
                </div>

                {!loading && (
                    <p className="text-sm font-medium text-slate-500">
                        {designs.length} design{designs.length !== 1 ? 's' : ''} found
                    </p>
                )}
            </div>

            {/* Loading */}
            {loading && (
                <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl bg-white">
                    <LoaderCircle
                        size={36}
                        className="animate-spin text-blue-600"
                    />

                    <p className="mt-4 text-sm text-slate-500">
                        Loading available house designs...
                    </p>
                </div>
            )}

            {/* Error */}
            {!loading && error && (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
                    <p className="text-sm text-red-700">{error}</p>

                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                    >
                        Try Again
                    </button>
                </div>
            )}

            {/* Empty state */}
            {!loading && !error && designs.length === 0 && (
                <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                        <House size={30} />
                    </div>

                    <h3 className="mt-4 text-lg font-bold text-slate-900">
                        No Designs Available
                    </h3>

                    <p className="mt-2 max-w-md text-sm text-slate-500">
                        There are currently no published house designs for
                        your selected plot dimensions.
                    </p>

                    <button
                        type="button"
                        onClick={() => navigate('/customer/projects/new')}
                        className="mt-5 rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Change Dimensions
                    </button>
                </div>
            )}

            {/* Design cards */}
            {!loading && !error && designs.length > 0 && (
                <>
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                        {visibleDesigns.map((design) => {
                            const isSelected =
                                selectedDesignId === design.designId;

                            const imageUrl = imageUrls[design.designId];

                            return (
                                <article
                                    key={design.designId}
                                    className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition ${
                                        isSelected
                                            ? 'border-blue-500 ring-2 ring-blue-100'
                                            : 'border-slate-200 hover:border-blue-200 hover:shadow-md'
                                    }`}
                                >
                                    {/* Design image */}
                                    <div className="relative flex h-52 items-center justify-center overflow-hidden bg-slate-100">
                                        {imageUrl ? (
                                            <img
                                                src={imageUrl}
                                                alt={design.designName}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex flex-col items-center gap-2 text-slate-400">
                                                <ImageOff size={34} />
                                                <span className="text-xs">
                                                    Preview image unavailable
                                                </span>
                                            </div>
                                        )}

                                        {isSelected && (
                                            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-blue-600 px-3 py-1.5 text-xs font-bold text-white shadow">
                                                <Check size={13} />
                                                Selected
                                            </span>
                                        )}

                                        <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-slate-700 shadow">
                                            {design.totalFloors} Floors
                                        </span>
                                    </div>

                                    {/* Design details */}
                                    <div className="p-5">
                                        <div className="mb-2 flex items-start justify-between gap-2">
                                            <h3 className="text-lg font-bold text-slate-900">
                                                {design.designName}
                                            </h3>

                                            <span className="shrink-0 rounded-md bg-green-50 px-2 py-1 text-xs font-semibold text-green-700">
                                                Published
                                            </span>
                                        </div>

                                        <p className="min-h-[42px] text-sm leading-5 text-slate-500">
                                            {design.description ||
                                                'No description available.'}
                                        </p>

                                        <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
                                            <div>
                                                <p className="text-xs text-slate-500">
                                                    Plot Size
                                                </p>
                                                <p className="mt-1 text-sm font-semibold text-slate-800">
                                                    {design.plotName}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-xs text-slate-500">
                                                    Dimensions
                                                </p>
                                                <p className="mt-1 text-sm font-semibold text-slate-800">
                                                    {design.length} × {design.width} ft
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-xs text-slate-500">
                                                    Covered Plot Area
                                                </p>
                                                <p className="mt-1 text-sm font-semibold text-slate-800">
                                                    {Number(design.areaSqFt).toLocaleString('en-PK')} sq ft
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-xs text-slate-500">
                                                    Floors
                                                </p>
                                                <p className="mt-1 text-sm font-semibold text-slate-800">
                                                    {design.totalFloors}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="mt-5 flex gap-3">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setPreviewDesign(design)
                                                }
                                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                                            >
                                                <Eye size={16} />
                                                Preview
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleSelectDesign(design)
                                                }
                                                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-white transition ${
                                                    isSelected
                                                        ? 'bg-green-600 hover:bg-green-700'
                                                        : 'bg-blue-600 hover:bg-blue-700'
                                                }`}
                                            >
                                                {isSelected ? (
                                                    <>
                                                        <Check size={16} />
                                                        Selected
                                                    </>
                                                ) : (
                                                    'Select Design'
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="mt-8 flex flex-wrap items-center justify-center gap-3 pb-5">
                            <button
                                type="button"
                                disabled={page === 1}
                                onClick={() =>
                                    setPage((current) => current - 1)
                                }
                                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <ArrowLeft size={16} />
                                Previous
                            </button>

                            <span className="text-sm font-medium text-slate-600">
                                Page {page} of {totalPages}
                            </span>

                            <button
                                type="button"
                                disabled={page === totalPages}
                                onClick={() =>
                                    setPage((current) => current + 1)
                                }
                                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Next
                                <ArrowRight size={16} />
                            </button>
                        </div>
                    )}
                </>
            )}

            {/* Bottom navigation */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5 pb-6">
                <button
                    type="button"
                    onClick={() => navigate('/customer/projects/new')}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                    <ArrowLeft size={16} />
                    Back to Dimensions
                </button>

                <div className="flex items-center gap-4">
                    <div className="text-right">
                        {selectedDesignId ? (
                            <p className="text-xs font-medium text-green-700">
                                Design selected and saved.
                            </p>
                        ) : (
                            <p className="text-xs text-slate-400">
                                Select a design to continue.
                            </p>
                        )}
                    </div>

                    <button
                        type="button"
                        disabled={!selectedDesignId}
                        onClick={() =>
                            navigate(`/customer/designs/${selectedDesignId}`)
                        }
                        className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Next: Design Details
                        <ArrowRight size={17} />
                    </button>
                </div>
            </div>

            {/* Preview modal */}
            {previewDesign && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
                    onClick={() => setPreviewDesign(null)}
                >
                    <div
                        className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-slate-200 p-4">
                            <div>
                                <h2 className="font-bold text-slate-900">
                                    {previewDesign.designName}
                                </h2>
                                <p className="mt-1 text-xs text-slate-500">
                                    {previewDesign.plotName} · {previewDesign.length} × {previewDesign.width} ft
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setPreviewDesign(null)}
                                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                                aria-label="Close preview"
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <div className="flex max-h-[70vh] min-h-[250px] items-center justify-center bg-slate-100">
                            {imageUrls[previewDesign.designId] ? (
                                <img
                                    src={imageUrls[previewDesign.designId]}
                                    alt={previewDesign.designName}
                                    className="max-h-[70vh] w-full object-contain"
                                />
                            ) : (
                                <div className="flex flex-col items-center gap-2 p-8 text-slate-400">
                                    <ImageOff size={36} />
                                    <p className="text-sm">
                                        Preview image unavailable.
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                            <p className="text-sm text-slate-500">
                                {previewDesign.totalFloors} floors
                            </p>

                            <button
                                type="button"
                                onClick={() => {
                                    handleSelectDesign(previewDesign);
                                    setPreviewDesign(null);
                                    navigate(`/customer/designs/${previewDesign.designId}`);
                                }}
                                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                            >
                                View Design Details &amp; Select
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
