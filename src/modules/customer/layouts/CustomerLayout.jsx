
import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';

import {
    Home,
    LayoutDashboard,
    PlusCircle,
    FolderOpen,
    Truck,
    UserRound,
    Bell,
    LogOut,
    Settings,
    Menu,
    X,
} from 'lucide-react';

import CustomerBottomNav from '../components/CustomerBottomNav';

const navigationItems = [
    {
        label: 'Dashboard',
        icon: LayoutDashboard,
        path: '/customer/dashboard',
    },
    {
        label: 'Add Project',
        icon: PlusCircle,
        path: '/customer/projects/new',
    },
    {
        label: 'Projects',
        icon: FolderOpen,
        path: '/customer/projects',
    },
    {
        label: 'Delivery',
        icon: Truck,
        path: '/customer/deliveries',
    },
    {
        label: 'Profile',
        icon: UserRound,
        path: '/customer/profile',
    },
];

function getCustomerName() {
    try {
        const user = JSON.parse(
            localStorage.getItem('buildmate_user') || '{}'
        );

        return user?.fullName || user?.name || 'Customer';
    } catch {
        return 'Customer';
    }
}

export default function CustomerLayout() {
    const navigate = useNavigate();
    const location = useLocation();

    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);

    const customerName = getCustomerName();

    const initials = customerName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join('');

    // Identify the active navigation item, including nested routes.
    const currentPage =
        navigationItems.find(
            (item) => location.pathname === item.path
        ) ||
        (
            location.pathname.startsWith('/customer/projects/new/')
                ? navigationItems.find(
                    (item) => item.path === '/customer/projects/new'
                )
                : null
        ) ||
        navigationItems.find(
            (item) =>
                item.path !== '/customer/dashboard' &&
                location.pathname.startsWith(item.path + '/')
        ) ||
        navigationItems[0];

    const handleNavigation = (path) => {
        setMobileSidebarOpen(false);
        setProfileMenuOpen(false);
        navigate(path);
    };

    const handleLogout = () => {
        localStorage.removeItem('buildmate_token');
        localStorage.removeItem('buildmate_user');

        navigate('/customer/login', { replace: true });
    };

    const mobileActiveTab =
        currentPage.label === 'Dashboard'
            ? 'home'
            : currentPage.label === 'Delivery'
                ? 'delivery'
                : currentPage.label === 'Profile'
                    ? 'profile'
                    : 'projects';

    return (
        <div className="min-h-screen bg-[#f3f6fc] text-slate-800">

            {/* Mobile sidebar overlay */}
            {mobileSidebarOpen && (
                <button
                    type="button"
                    aria-label="Close sidebar"
                    className="fixed inset-0 z-40 bg-black/40 lg:hidden"
                    onClick={() => setMobileSidebarOpen(false)}
                />
            )}

            {/* Shared sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col bg-[#0c2039] text-white transition-transform duration-300 lg:translate-x-0 ${
                    mobileSidebarOpen
                        ? 'translate-x-0'
                        : '-translate-x-full'
                }`}
            >
                {/* Logo */}
                <div className="flex h-[96px] items-center justify-between px-8">
                    <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-500 text-amber-400">
                            <Home size={21} />
                        </div>

                        <h1 className="text-[22px] font-bold tracking-tight">
                            Build<span className="text-amber-400">Mate</span>
                        </h1>
                    </div>

                    <button
                        type="button"
                        onClick={() => setMobileSidebarOpen(false)}
                        className="lg:hidden"
                        aria-label="Close menu"
                    >
                        <X size={22} />
                    </button>
                </div>

                {/* Sidebar navigation */}
                <nav className="mt-5 flex-1 space-y-2 px-5">
                    {navigationItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = currentPage.label === item.label;

                        return (
                            <button
                                key={item.label}
                                type="button"
                                onClick={() => handleNavigation(item.path)}
                                className={`flex w-full items-center gap-4 rounded-xl px-4 py-3.5 text-left transition ${
                                    isActive
                                        ? 'border border-amber-500/30 bg-[#1b3858] text-amber-400'
                                        : 'text-slate-400 hover:bg-[#142d49] hover:text-white'
                                }`}
                            >
                                <Icon size={21} />

                                <span className="text-[15px] font-medium">
                                    {item.label}
                                </span>
                            </button>
                        );
                    })}
                </nav>

                {/* Sidebar footer */}
                <div className="border-t border-slate-700/50 p-5">
                    <button
                        type="button"
                        onClick={() =>
                            handleNavigation('/customer/profile')
                        }
                        className="mb-5 flex w-full items-center gap-3 px-3 py-2 text-slate-400 hover:text-white"
                    >
                        <Settings size={20} />
                        <span className="text-sm">Settings</span>
                    </button>

                    <div className="flex items-center gap-3 rounded-xl bg-[#122a45] p-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-amber-300 bg-amber-100 font-semibold text-amber-700">
                            {initials || 'C'}
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-white">
                                {customerName}
                            </p>

                            <p className="text-xs text-slate-400">
                                Customer Account
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={handleLogout}
                            title="Logout"
                            aria-label="Logout"
                            className="text-slate-400 hover:text-red-400"
                        >
                            <LogOut size={18} />
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main application area */}
            <div className="min-h-screen lg:ml-[260px]">

                {/* Shared top header */}
                <header className="sticky top-0 z-30 flex h-[86px] items-center justify-between border-b border-slate-100 bg-[#f3f6fc]/95 px-5 backdrop-blur-md md:px-8 lg:px-10">

                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileSidebarOpen(true)}
                            className="rounded-lg p-2 text-slate-600 hover:bg-white lg:hidden"
                            aria-label="Open menu"
                        >
                            <Menu size={23} />
                        </button>

                        <h2 className="text-2xl font-bold tracking-tight text-slate-800">
                            {currentPage.label}
                        </h2>
                    </div>

                    {/* Header actions */}
                    <div className="relative flex items-center gap-5">
                        <button
                            type="button"
                            className="relative rounded-full p-2 text-slate-500 hover:bg-white"
                            aria-label="Notifications"
                        >
                            <Bell size={21} />
                        </button>

                        <button
                            type="button"
                            onClick={() =>
                                setProfileMenuOpen(!profileMenuOpen)
                            }
                            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-sm font-semibold text-slate-600 shadow-sm"
                            aria-label="Customer profile menu"
                        >
                            {initials || 'C'}
                        </button>

                        {/* Profile dropdown */}
                        {profileMenuOpen && (
                            <div className="absolute right-0 top-12 z-50 w-48 rounded-xl border border-slate-100 bg-white p-2 shadow-lg">
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleNavigation('/customer/profile')
                                    }
                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                                >
                                    <UserRound size={17} />
                                    My Profile
                                </button>

                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-red-600 hover:bg-red-50"
                                >
                                    <LogOut size={17} />
                                    Logout
                                </button>
                            </div>
                        )}
                    </div>
                </header>

                {/* Child page content */}
                <main className="mx-auto max-w-[1600px] px-5 py-7 pb-24 md:px-8 lg:px-10 lg:pb-8">
                    <Outlet />
                </main>
            </div>

            {/* Shared mobile bottom navigation */}
            <div className="lg:hidden">
                <CustomerBottomNav
                    activeTab={mobileActiveTab}
                    onNavigate={(tab) => {
                        const routes = {
                            home: '/customer/dashboard',
                            projects: '/customer/projects',
                            delivery: '/customer/deliveries',
                            profile: '/customer/profile',
                        };

                        if (routes[tab]) {
                            handleNavigation(routes[tab]);
                        }
                    }}
                />
            </div>
        </div>
    );
}
