
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
    Search,
    MoreVertical,
    ChevronLeft,
    ChevronRight,
    Eye,
    FileSpreadsheet,
    Trash2,
} from 'lucide-react';

import houseHeroImg from '../../../assets/hero1.jpg';
import api from '../../../services/api';


// ==========================================
// FORMAT DATABASE DESIGN
// ==========================================

const formatDesign = (item) => {
    const isPublished =
        item.IsPublished === true ||
        Number(item.IsPublished) === 1;

    return {
        id: item.DesignID,
        title: item.DesignName || 'Untitled Design',
        dimensions: `${item.Length ?? '—'} × ${item.Width ?? '—'} ft`,
        plotSize: item.PlotName || 'Plot size unavailable',
        floorsLabel: `${item.TotalFloors ?? 0} Floors`,
        status: isPublished ? 'Published' : 'Pending',
        image: houseHeroImg,
        rawData: item,
    };
};


// ==========================================
// MY DESIGNS PAGE
// ==========================================

export default function MyDesignsPage() {
    const navigate = useNavigate();

    const [designs, setDesigns] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [openMenuId, setOpenMenuId] = useState(null);
    const [pageIndex, setPageIndex] = useState(0);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [deletingId, setDeletingId] = useState(null);
    const [actionError, setActionError] = useState('');

    const pageSize = 4;


    // ==========================================
    // FETCH DESIGNS FROM BACKEND
    // ==========================================

    const fetchDesigns = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await api.get('/architect/designs');

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || 'Unable to retrieve designs.'
                );
            }

            const records = Array.isArray(response.data.designs)
                ? response.data.designs
                : [];

            setDesigns(records.map(formatDesign));

        } catch (err) {
            console.error('Fetch architect designs error:', err);

            setError(
                err.response?.data?.message ||
                err.message ||
                'Unable to load your designs.'
            );
        } finally {
            setLoading(false);
        }
    };


    useEffect(() => {
        fetchDesigns();
    }, []);


    // ==========================================
    // SEARCH AND FILTER
    // ==========================================

    const filteredDesigns = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();

        if (!q) return designs;

        return designs.filter((item) =>
            item.title.toLowerCase().includes(q) ||
            item.dimensions.toLowerCase().includes(q) ||
            item.plotSize.toLowerCase().includes(q) ||
            item.floorsLabel.toLowerCase().includes(q) ||
            item.status.toLowerCase().includes(q)
        );
    }, [designs, searchQuery]);


    // ==========================================
    // PAGINATION
    // ==========================================

    const totalPages = Math.max(
        1,
        Math.ceil(filteredDesigns.length / pageSize)
    );

    const safePageIndex = Math.min(pageIndex, totalPages - 1);

    const visibleDesigns = filteredDesigns.slice(
        safePageIndex * pageSize,
        safePageIndex * pageSize + pageSize
    );

    const startItem = filteredDesigns.length === 0
        ? 0
        : safePageIndex * pageSize + 1;

    const endItem = Math.min(
        filteredDesigns.length,
        (safePageIndex + 1) * pageSize
    );


    // ==========================================
    // OPEN DESIGN DETAILS
    // ==========================================

    const openDesignDetails = (design) => {
        navigate('/architect/design-details', {
            state: {
                designId: design.id,
                designName: design.title,
                dimension: design.dimensions,
                plotSize: design.plotSize,
                floorsLabel: design.floorsLabel,
                status: design.status,
            },
        });
    };


    // ==========================================
    // DELETE DESIGN
    // ==========================================

    const handleDeleteDesign = async (e, id) => {
        e.stopPropagation();

        const confirmed = window.confirm(
            'Are you sure you want to delete this design? This action cannot be undone.'
        );

        if (!confirmed) {
            setOpenMenuId(null);
            return;
        }

        try {
            setActionError('');
            setDeletingId(id);

            await api.delete(`/architect/designs/${id}`);

            setDesigns((previous) =>
                previous.filter((item) => item.id !== id)
            );

            setOpenMenuId(null);

        } catch (err) {
            console.error('Delete architect design error:', err);

            setActionError(
                err.response?.data?.message ||
                'Unable to delete this design. Please try again.'
            );
        } finally {
            setDeletingId(null);
        }
    };


    // ==========================================
    // PAGE UI
    // ==========================================

    return (
        <div className="flex min-h-full flex-col justify-between gap-6 pb-2">

            <div className="space-y-4">

                {/* SEARCH INPUT ROW */}

                <div className="flex justify-end">

                    <div className="relative w-full sm:w-64 md:w-72">

                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => {
                                setSearchQuery(e.target.value);
                                setPageIndex(0);
                            }}
                            placeholder="Search designs..."
                            aria-label="Search designs"
                            className="h-10 w-full rounded-xl border border-slate-200/80 bg-white pl-9 pr-3.5 text-xs text-slate-800 shadow-2xs placeholder:text-slate-400 focus:border-blue-400 focus:outline-none sm:text-sm"
                        />

                    </div>

                </div>


                {/* ACTION ERROR */}

                {actionError && (
                    <div
                        role="alert"
                        className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 sm:text-sm"
                    >
                        {actionError}
                    </div>
                )}


                {/* LOADING STATE */}

                {loading && (
                    <div className="space-y-3.5">

                        {[1, 2, 3].map((item) => (
                            <div
                                key={item}
                                className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-slate-100"
                            />
                        ))}

                    </div>
                )}


                {/* FETCH ERROR */}

                {!loading && error && (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">

                        <p className="text-sm font-bold text-rose-700">
                            Unable to load designs
                        </p>

                        <p className="mt-1 text-xs text-rose-600">
                            {error}
                        </p>

                        <button
                            type="button"
                            onClick={fetchDesigns}
                            className="mt-4 rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                        >
                            Try Again
                        </button>

                    </div>
                )}


                {/* EMPTY DATABASE STATE */}

                {!loading && !error && designs.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-2xs">

                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                            <Search className="h-6 w-6" />
                        </div>

                        <h2 className="mt-4 text-sm font-bold text-slate-800">
                            No designs available
                        </h2>

                        <p className="mt-1 text-xs text-slate-400">
                            Your created house designs will appear here.
                        </p>

                        <button
                            type="button"
                            onClick={() => navigate('/architect/add-design')}
                            className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                        >
                            Create New Design
                        </button>

                    </div>
                )}


                {/* NO SEARCH RESULTS */}

                {!loading && !error &&
                    designs.length > 0 &&
                    filteredDesigns.length === 0 && (
                        <div className="rounded-2xl border border-slate-200/75 bg-white p-8 text-center shadow-2xs">

                            <p className="break-words text-sm font-bold text-slate-800">
                                No matching designs found
                            </p>

                            <p className="mt-1 break-words text-xs text-slate-400">
                                Try clearing or changing your search keyword.
                            </p>

                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="mt-3 text-xs font-semibold text-blue-600 hover:text-blue-700"
                            >
                                Clear Search
                            </button>

                        </div>
                    )}


                {/* DESIGNS LIST */}

                {!loading && !error && visibleDesigns.length > 0 && (

                    <div className="space-y-3.5">

                        {visibleDesigns.map((design) => {
                            const isPublished = design.status === 'Published';
                            const menuOpen = openMenuId === design.id;
                            const isDeleting = deletingId === design.id;

                            return (
                                <div
                                    key={design.id}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => openDesignDetails(design)}
                                    onKeyDown={(e) => {
                                        if (
                                            e.key === 'Enter' ||
                                            e.key === ' '
                                        ) {
                                            e.preventDefault();
                                            openDesignDetails(design);
                                        }
                                    }}
                                    className="relative flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200/75 bg-white px-3.5 py-3 shadow-2xs transition hover:border-blue-300 hover:bg-slate-50/50 sm:gap-4 sm:px-4 sm:py-3.5"
                                >

                                    {/* DESIGN INFORMATION */}

                                    <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">

                                        <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200/80 bg-slate-100 sm:h-16 sm:w-24">

                                            <img
                                                src={design.image}
                                                alt={design.title}
                                                className="h-full w-full object-cover object-center"
                                            />

                                        </div>


                                        <div className="min-w-0 flex-1">

                                            <h2 className="break-words text-sm font-extrabold leading-snug text-slate-900 sm:text-base">
                                                {design.title}
                                            </h2>

                                            <p className="mt-0.5 break-words text-xs text-slate-400">
                                                {design.dimensions}
                                            </p>

                                            <p className="mt-0.5 break-words text-[11px] text-slate-500">
                                                {design.plotSize} · {design.floorsLabel}
                                            </p>

                                            <div className="mt-1.5">

                                                <span
                                                    className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-[11px] font-bold ${
                                                        isPublished
                                                            ? 'bg-emerald-50 text-emerald-600'
                                                            : 'bg-sky-50 text-sky-600'
                                                    }`}
                                                >
                                                    {design.status}
                                                </span>

                                            </div>

                                        </div>

                                    </div>


                                    {/* OVERFLOW MENU */}

                                    <div
                                        className="relative shrink-0"
                                        onClick={(e) => e.stopPropagation()}
                                        onKeyDown={(e) => e.stopPropagation()}
                                    >

                                        <button
                                            type="button"
                                            disabled={isDeleting}
                                            onClick={() =>
                                                setOpenMenuId((previous) =>
                                                    previous === design.id
                                                        ? null
                                                        : design.id
                                                )
                                            }
                                            aria-label={`More actions for ${design.title}`}
                                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <MoreVertical className="h-4 w-4" />
                                        </button>


                                        {menuOpen && (

                                            <div className="absolute right-0 top-9 z-30 w-44 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">

                                                {/* PREVIEW */}

                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setOpenMenuId(null);

                                                        navigate('/architect/preview-design', {
                                                            state: {
                                                                designId: design.id,
                                                                designName: design.title,
                                                                dimension: design.dimensions,
                                                                plotSize: design.plotSize,
                                                                floorsLabel: design.floorsLabel,
                                                                status: design.status,
                                                            },
                                                        });
                                                    }}
                                                    className="flex w-full cursor-pointer items-center gap-2 px-3.5 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                                                >
                                                    <Eye className="h-3.5 w-3.5 text-slate-500" />
                                                    <span>Preview Design</span>
                                                </button>


                                                {/* BOQ */}

                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setOpenMenuId(null);

                                                        navigate('/architect/house-construction-boq', {
                                                            state: {
                                                                designId: design.id,
                                                                designName: design.title,
                                                                dimension: design.dimensions,
                                                                plotSize: design.plotSize,
                                                                floorsLabel: design.floorsLabel,
                                                            },
                                                        });
                                                    }}
                                                    className="flex w-full cursor-pointer items-center gap-2 px-3.5 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                                                >
                                                    <FileSpreadsheet className="h-3.5 w-3.5 text-slate-500" />
                                                    <span>View BOQ</span>
                                                </button>


                                                {/* DELETE */}

                                                <button
                                                    type="button"
                                                    disabled={isDeleting}
                                                    onClick={(e) =>
                                                        handleDeleteDesign(e, design.id)
                                                    }
                                                    className="flex w-full cursor-pointer items-center gap-2 px-3.5 py-2 text-left text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />

                                                    <span>
                                                        {isDeleting ? 'Deleting...' : 'Delete'}
                                                    </span>
                                                </button>

                                            </div>

                                        )}

                                    </div>

                                </div>
                            );
                        })}

                    </div>

                )}

            </div>


            {/* PAGINATION FOOTER */}

            {!loading && !error && filteredDesigns.length > 0 && (

                <div className="flex flex-wrap items-center justify-center gap-3 pt-4 text-xs text-slate-400">

                    <span>
                        {startItem} - {endItem} of {filteredDesigns.length}
                    </span>

                    <div className="flex items-center gap-1.5">

                        <button
                            type="button"
                            onClick={() =>
                                setPageIndex((previous) =>
                                    Math.max(0, previous - 1)
                                )
                            }
                            disabled={safePageIndex === 0}
                            aria-label="Previous page"
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-slate-200/90 bg-white text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ChevronLeft className="h-3.5 w-3.5" />
                        </button>

                        <button
                            type="button"
                            onClick={() =>
                                setPageIndex((previous) =>
                                    Math.min(totalPages - 1, previous + 1)
                                )
                            }
                            disabled={safePageIndex >= totalPages - 1}
                            aria-label="Next page"
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-slate-200/90 bg-white text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ChevronRight className="h-3.5 w-3.5" />
                        </button>

                    </div>

                </div>

            )}

        </div>
    );
}
