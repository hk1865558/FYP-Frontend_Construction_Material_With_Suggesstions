
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
    House,
    Eye,
    Check,
    Clock,
    ArrowRight,
    HardHat,
} from 'lucide-react';

import heroImage from '../../../assets/hero1.jpg';
import StatCard from '../../../components/architect/StatCard';
import DesignCard from '../../../components/architect/DesignCard';
import api from '../../../services/api';


// ==========================================
// GET LOGGED-IN ARCHITECT
// ==========================================

const getArchitectName = () => {
    try {
        const storedUser = localStorage.getItem('buildmate_user');

        if (!storedUser) return 'Architect';

        const user = JSON.parse(storedUser);
        const name = user.fullName || user.name || 'Architect';

        // Avoid displaying "Ar. Ar. Name"
        return name.replace(/^Ar\.\s*/i, '');
    } catch (error) {
        console.error('Unable to retrieve architect name:', error);
        return 'Architect';
    }
};


// ==========================================
// FORMAT API DESIGN RECORD
// ==========================================

const formatDesign = (item) => {
    const isPublished =
        item.IsPublished === true ||
        Number(item.IsPublished) === 1;

    const length = item.Length ?? '—';
    const width = item.Width ?? '—';
    const floors = item.TotalFloors ?? 0;
    const plotName = item.PlotName || 'Plot size unavailable';

    return {
        id: item.DesignID,
        title: item.DesignName || 'Untitled Design',
        specs: `${length} × ${width} ft • ${floors} Floors • ${plotName}`,
        status: isPublished ? 'Published' : 'Pending',
        image: heroImage,

        // Keep the original database record available if needed.
        rawData: item,
    };
};


// ==========================================
// ARCHITECT DASHBOARD
// ==========================================

export default function ArchitectDashboardPage() {
    const [designs, setDesigns] = useState([]);
    const [openMenuId, setOpenMenuId] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [actionError, setActionError] = useState('');

    const architectName = getArchitectName();


    // ==========================================
    // FETCH ARCHITECT DESIGNS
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
            console.error('Architect designs error:', err);

            setError(
                err.response?.data?.message ||
                err.message ||
                'Unable to load your designs. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };


    useEffect(() => {
        fetchDesigns();
    }, []);


    // ==========================================
    // CALCULATE STATISTICS
    // ==========================================

    const totalDesigns = designs.length;

    const publishedDesigns = designs.filter(
        (design) => design.status === 'Published'
    ).length;

    const pendingDesigns = designs.filter(
        (design) => design.status === 'Pending'
    ).length;

    const stats = [
        {
            id: 'designs',
            label: 'My Designs',
            value: totalDesigns.toString(),
            icon: House,
            iconBg: 'bg-blue-50 text-blue-600',
        },
        {
            id: 'views',
            label: 'Total Views',
            value: '—',
            icon: Eye,
            iconBg: 'bg-indigo-50 text-indigo-600',
        },
        {
            id: 'published',
            label: 'Published',
            value: publishedDesigns.toString(),
            icon: Check,
            iconBg: 'bg-emerald-500 text-white',
        },
        {
            id: 'pending',
            label: 'Pending',
            value: pendingDesigns.toString(),
            icon: Clock,
            iconBg: 'bg-cyan-50 text-cyan-600',
        },
    ];


    // ==========================================
    // PUBLISH DESIGN
    // ==========================================

    const handleToggleStatus = async (id) => {
        const selectedDesign = designs.find(
            (design) => design.id === id
        );

        if (!selectedDesign) return;

        // The current backend endpoint publishes designs.
        // It does not provide an unpublish operation here.
        if (selectedDesign.status === 'Published') {
            setOpenMenuId(null);
            return;
        }

        try {
            setActionError('');

            await api.patch(
                `/architect/designs/${id}/publish`
            );

            setDesigns((previous) =>
                previous.map((design) =>
                    design.id === id
                        ? { ...design, status: 'Published' }
                        : design
                )
            );

            setOpenMenuId(null);

        } catch (err) {
            console.error('Publish design error:', err);

            setActionError(
                err.response?.data?.message ||
                'Unable to publish this design. Please try again.'
            );
        }
    };


    // ==========================================
    // DELETE DESIGN
    // ==========================================

    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            'Are you sure you want to delete this design?'
        );

        if (!confirmed) {
            setOpenMenuId(null);
            return;
        }

        try {
            setActionError('');

            await api.delete(`/architect/designs/${id}`);

            setDesigns((previous) =>
                previous.filter((design) => design.id !== id)
            );

            setOpenMenuId(null);

        } catch (err) {
            console.error('Delete design error:', err);

            setActionError(
                err.response?.data?.message ||
                'Unable to delete this design. Please try again.'
            );
        }
    };


    // ==========================================
    // DASHBOARD UI
    // ==========================================

    return (
        <div className="space-y-6">

            {/* WELCOME CARD */}

            <section className="flex flex-col justify-between gap-4 rounded-2xl border border-blue-100/90 bg-gradient-to-r from-[#eaf1fa] via-[#eef3fa] to-[#e4edf8] p-4 shadow-2xs sm:flex-row sm:items-center sm:p-5">

                <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">

                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-amber-300/80 bg-amber-100/90 text-amber-500 shadow-2xs sm:h-16 sm:w-16">
                        <HardHat
                            className="h-6 w-6 sm:h-8 sm:w-8"
                            strokeWidth={2}
                        />
                    </div>

                    <div className="min-w-0">

                        <p className="text-xs font-medium text-slate-500 sm:text-sm">
                            Welcome Back,
                        </p>

                        <h2 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-xl">
                            Ar. {architectName}
                        </h2>

                        <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                            Manage your house designs and track their status.
                        </p>

                    </div>
                </div>


                {/* HOUSE IMAGE */}

                <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl border border-white/80 shadow-2xs sm:h-20 sm:w-36 md:w-40">

                    <img
                        src={heroImage}
                        alt="Modern architectural house preview"
                        className="h-full w-full object-cover object-center"
                    />

                </div>

            </section>


            {/* STATISTICS */}

            <section
                aria-label="Design statistics"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
                {stats.map((stat) => (
                    <StatCard
                        key={stat.id}
                        {...stat}
                    />
                ))}
            </section>


            {/* YOUR DESIGNS */}

            <section
                aria-label="Your Designs"
                className="space-y-3.5"
            >

                <div className="flex items-center justify-between">

                    <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                        Your Designs
                    </h3>

                    <Link
                        to="/architect/my-designs"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 transition hover:text-blue-700 sm:text-sm"
                    >
                        <span>View All</span>
                        <ArrowRight className="h-4 w-4" />
                    </Link>

                </div>


                {/* ACTION ERROR */}

                {actionError && (
                    <div
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                        {actionError}
                    </div>
                )}


                {/* LOADING */}

                {loading && (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                        {[1, 2].map((item) => (
                            <div
                                key={item}
                                className="h-52 animate-pulse rounded-2xl border border-slate-100 bg-slate-100"
                            />
                        ))}

                    </div>
                )}


                {/* FETCH ERROR */}

                {!loading && error && (
                    <div className="rounded-2xl border border-red-100 bg-red-50 p-5 text-center">

                        <p className="text-sm font-medium text-red-700">
                            {error}
                        </p>

                        <button
                            type="button"
                            onClick={fetchDesigns}
                            className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
                        >
                            Try Again
                        </button>

                    </div>
                )}


                {/* EMPTY STATE */}

                {!loading && !error && designs.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">

                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                            <House className="h-7 w-7" />
                        </div>

                        <h4 className="mt-4 text-base font-bold text-slate-900">
                            No designs yet
                        </h4>

                        <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                            Your house designs will appear here once you create them.
                        </p>

                        <Link
                            to="/architect/add-design"
                            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                        >
                            Create Your First Design
                            <ArrowRight className="h-4 w-4" />
                        </Link>

                    </div>
                )}


                {/* DESIGN CARDS */}

                {!loading && !error && designs.length > 0 && (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                        {designs.map((design) => (
                            <DesignCard
                                key={design.id}
                                design={design}
                                isMenuOpen={openMenuId === design.id}
                                onToggleMenu={() =>
                                    setOpenMenuId((previous) =>
                                        previous === design.id
                                            ? null
                                            : design.id
                                    )
                                }
                                onToggleStatus={() =>
                                    handleToggleStatus(design.id)
                                }
                                onDelete={() =>
                                    handleDelete(design.id)
                                }
                            />
                        ))}

                    </div>
                )}

            </section>

        </div>
    );
}
