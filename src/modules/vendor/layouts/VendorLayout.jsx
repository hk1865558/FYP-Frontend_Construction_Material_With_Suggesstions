import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
    Home,
    LayoutDashboard,
    Package,
    Truck,
    Hammer,
    ClipboardList,
    UserRound,
    LogOut,
    Menu,
    X,
} from 'lucide-react';

const navigationItems = [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/vendor/dashboard' },
    { label: 'Materials & Prices', icon: Package, path: '/vendor/materials' },
    { label: 'My Vehicles', icon: Truck, path: '/vendor/vehicles' },
    { label: 'Labor (Dehari / Theka)', icon: Hammer, path: '/vendor/labor' },
    { label: 'Orders & Delivery', icon: ClipboardList, path: '/vendor/orders' },
    { label: 'Profile', icon: UserRound, path: '/vendor/profile' },
];

function getVendorUser() {
    try {
        const user = JSON.parse(localStorage.getItem('buildmate_user') || '{}');
        return {
            name: user?.shopName || user?.fullName || 'Vendor',
            sub: user?.fullName || 'Vendor Account',
        };
    } catch {
        return { name: 'Vendor', sub: 'Vendor Account' };
    }
}

export default function VendorLayout() {
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

    const vendorUser = getVendorUser();
    const initials = vendorUser.name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0].toUpperCase())
        .join('');

    const currentPage =
        navigationItems.find(
            (item) =>
                location.pathname === item.path ||
                location.pathname.startsWith(item.path + '/')
        ) || navigationItems[0];

    const handleNavigation = (path) => {
        setMobileSidebarOpen(false);
        navigate(path);
    };

    const handleLogout = () => {
        localStorage.removeItem('buildmate_token');
        localStorage.removeItem('buildmate_user');
        navigate('/vendor/login', { replace: true });
    };

    return (
        <div className="min-h-screen bg-[#f3f6fc] text-slate-800">
            {mobileSidebarOpen && (
                <button
                    type="button"
                    aria-label="Close sidebar"
                    className="fixed inset-0 z-40 bg-black/40 lg:hidden"
                    onClick={() => setMobileSidebarOpen(false)}
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col bg-[#0c2039] text-white transition-transform duration-300 lg:translate-x-0 ${
                    mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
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
                                <span className="text-[15px] font-medium">{item.label}</span>
                            </button>
                        );
                    })}
                </nav>

                <div className="border-t border-slate-700/50 p-5">
                    <div className="flex items-center gap-3 rounded-xl bg-[#122a45] p-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-amber-300 bg-amber-100 font-semibold text-amber-700">
                            {initials || 'V'}
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-white">
                                {vendorUser.name}
                            </p>
                            <p className="truncate text-xs text-slate-400">
                                {vendorUser.sub}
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

            <div className="min-h-screen lg:ml-[260px]">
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
                    <button
                        type="button"
                        onClick={() => handleNavigation('/vendor/profile')}
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-sm font-semibold text-slate-700 shadow-sm"
                    >
                        {initials || 'V'}
                    </button>
                </header>

                <main className="mx-auto max-w-[1600px] px-5 py-7 pb-20 md:px-8 lg:px-10">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
