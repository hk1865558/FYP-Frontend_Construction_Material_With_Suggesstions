
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
    FolderOpen,
    Layers3,
    CheckCircle2,
    Clock3,
    PlusCircle,
    RefreshCw,
} from 'lucide-react';

import api from '../../../services/api';

import CustomerWelcomeCard from '../components/CustomerWelcomeCard';
import CustomerProjectCard from '../components/CustomerProjectCard';

export default function CustomerDashboardPage() {
    const navigate = useNavigate();

    const [customer, setCustomer] = useState(null);
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchDashboard = useCallback(async () => {
        try {
            setLoading(true);
            setError('');

            const response = await api.get('/customer/dashboard');

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || 'Unable to load dashboard.'
                );
            }

            setCustomer(response.data.customer || null);

            setProjects(
                Array.isArray(response.data.projects)
                    ? response.data.projects
                    : []
            );
        } catch (err) {
            console.error('Customer dashboard error:', err);

            setError(
                err.response?.data?.message ||
                err.message ||
                'Unable to load your dashboard.'
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboard();
    }, [fetchDashboard]);

    const handleStartProject = () => {
        navigate('/customer/projects/new');
    };

    const handleProjectClick = (project) => {
        navigate(`/customer/projects/${project.projectId}`);
    };

    const totalFloors = projects.reduce(
        (total, project) =>
            total + (Number(project.totalFloors) || 0),
        0
    );

    const inProgressProjects = projects.filter(
        (project) =>
            String(project.projectStatus || '').toLowerCase() ===
            'in progress'
    ).length;

    const completedProjects = projects.filter(
        (project) =>
            String(project.projectStatus || '').toLowerCase() ===
            'completed'
    ).length;

    const statistics = [
        {
            label: 'Recent Projects',
            value: projects.length,
            icon: FolderOpen,
            color: 'bg-blue-50 text-blue-500',
        },
        {
            label: 'Floors in Recent Projects',
            value: totalFloors,
            icon: Layers3,
            color: 'bg-sky-50 text-sky-500',
        },
        {
            label: 'In Progress',
            value: inProgressProjects,
            icon: Clock3,
            color: 'bg-emerald-50 text-emerald-500',
        },
        {
            label: 'Completed',
            value: completedProjects,
            icon: CheckCircle2,
            color: 'bg-cyan-50 text-cyan-500',
        },
    ];

    return (
        <div className="space-y-7">

            {/* Welcome banner */}
            <CustomerWelcomeCard
                customer={customer}
                onStartProject={handleStartProject}
            />

            {/* Loading state */}
            {loading && (
                <div className="flex flex-col items-center justify-center rounded-2xl bg-white py-16 shadow-sm">
                    <div className="h-9 w-9 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

                    <p className="mt-3 text-sm text-slate-500">
                        Loading your dashboard...
                    </p>
                </div>
            )}

            {/* Error state */}
            {!loading && error && (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
                    <p className="text-sm text-red-700">
                        {error}
                    </p>

                    <button
                        type="button"
                        onClick={fetchDashboard}
                        className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-red-700"
                    >
                        <RefreshCw size={16} />
                        Try Again
                    </button>
                </div>
            )}

            {/* Dashboard data */}
            {!loading && !error && customer && (
                <>
                    {/* Statistics */}
                    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        {statistics.map((stat) => {
                            const Icon = stat.icon;

                            return (
                                <div
                                    key={stat.label}
                                    className="flex min-h-[150px] flex-col items-center justify-center rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                                >
                                    <div className={`mb-3 flex h-12 w-12 items-center justify-center rounded-full ${stat.color}`}>
                                        <Icon size={23} />
                                    </div>

                                    <p className="text-center text-sm text-slate-500">
                                        {stat.label}
                                    </p>

                                    <h3 className="mt-1 text-3xl font-bold text-slate-800">
                                        {stat.value}
                                    </h3>
                                </div>
                            );
                        })}
                    </section>

                    {/* Recent projects */}
                    <section>
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-bold text-slate-800">
                                    Recent Projects
                                </h2>

                                <p className="mt-1 text-xs text-slate-500">
                                    Your latest construction projects
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => navigate('/customer/projects')}
                                className="flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800"
                            >
                                View All
                                <span>→</span>
                            </button>
                        </div>

                        {projects.length > 0 ? (
                            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                                {projects.map((project) => (
                                    <CustomerProjectCard
                                        key={project.projectId}
                                        project={project}
                                        onClick={handleProjectClick}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
                                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                                    <FolderOpen size={30} />
                                </div>

                                <h3 className="mt-4 text-lg font-semibold text-slate-800">
                                    No Projects Yet
                                </h3>

                                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                                    You haven't added a construction
                                    project yet. Start planning your
                                    dream home with BuildMate.
                                </p>

                                <button
                                    type="button"
                                    onClick={handleStartProject}
                                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                                >
                                    <PlusCircle size={18} />
                                    Add Your First Project
                                </button>
                            </div>
                        )}
                    </section>
                </>
            )}
        </div>
    );
}
