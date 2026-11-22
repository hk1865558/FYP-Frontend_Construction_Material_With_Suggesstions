
import { useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';

import {
    Bell,
    Menu,
    X,
    LogOut,
    HardHat,
} from 'lucide-react';

import BrandLogo from '../components/common/BrandLogo';


// ==========================================
// GET LOGGED-IN ARCHITECT INFORMATION
// ==========================================

const getStoredArchitectUser = () => {
    try {
        const storedUser = localStorage.getItem('buildmate_user');

        if (!storedUser) {
            return null;
        }

        const parsedUser = JSON.parse(storedUser);

        const name =
            parsedUser.fullName ||
            parsedUser.name ||
            'Architect';

        const initials = name
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part.charAt(0).toUpperCase())
            .join('');

        return {
            name,
            roleLabel:
                parsedUser.role?.toLowerCase() === 'architect'
                    ? 'Licensed Architect'
                    : parsedUser.role || 'Architect',
            initials: initials || 'AR',
        };
    } catch (error) {
        console.error('Unable to read architect information:', error);
        return null;
    }
};


// ==========================================
// DASHBOARD LAYOUT
// ==========================================

export default function DashboardLayout({
    pageTitle = 'Dashboard',
    breadcrumb = '',
    unreadCount = 0,
    navItems = [],
    user,
    notifications = [],
}) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);

    const navigate = useNavigate();
    const { pathname } = useLocation();

    // Get actual logged-in architect information
    const storedUser = getStoredArchitectUser();

    const displayUser = user || storedUser || {
        name: 'Architect',
        roleLabel: 'Licensed Architect',
        initials: 'AR',
    };


    // ==========================================
    // LOGOUT
    // ==========================================

   const handleLogout = () => {
    const confirmed = window.confirm(
        'Are you sure you want to logout?'
    );

    if (!confirmed) return;

    localStorage.removeItem('buildmate_token');
    localStorage.removeItem('buildmate_user');

    sessionStorage.removeItem('buildmate_token');
    sessionStorage.removeItem('buildmate_user');

    setMobileMenuOpen(false);
    setShowNotifications(false);

    navigate('/architect/login', { replace: true });
};

    // ==========================================
    // SIDEBAR
    // ==========================================

    const SidebarBody = ({ onNavigate }) => (
        <aside className="flex h-full w-64 max-w-[85vw] flex-col justify-between overflow-hidden bg-[#08172d] text-slate-300 select-none">

            <div>
                {/* Logo */}

                <div className="flex items-center justify-between px-5 pt-6 pb-7">
                    <BrandLogo compact />

                    {onNavigate && (
                        <button
                            type="button"
                            onClick={onNavigate}
                            aria-label="Close navigation menu"
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    )}
                </div>


                {/* Navigation */}

                <nav
                    aria-label="Sidebar navigation"
                    className="space-y-1.5 px-3"
                >
                    {navItems.map((item) => {
                        const Icon = item.icon;

                        const isMatched = item.matchPaths
                            ? item.matchPaths.some((p) =>
                                pathname.startsWith(p)
                            )
                            : false;

                        return (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                end={item.end}
                                onClick={onNavigate}
                                className={({ isActive }) => {
                                    const active = isActive || isMatched;

                                    return `flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                                        active
                                            ? 'border border-amber-400/35 bg-[#122a4e] font-semibold text-amber-400 shadow-2xs'
                                            : 'text-slate-300 hover:bg-white/5 hover:text-white'
                                    }`;
                                }}
                            >
                                {({ isActive }) => {
                                    const active = isActive || isMatched;

                                    return (
                                        <>
                                            <Icon
                                                className={`h-4 w-4 shrink-0 ${
                                                    active
                                                        ? 'text-amber-400'
                                                        : 'text-slate-400'
                                                }`}
                                                strokeWidth={2}
                                            />

                                            <span className="truncate">
                                                {item.label}
                                            </span>
                                        </>
                                    );
                                }}
                            </NavLink>
                        );
                    })}
                </nav>
            </div>


            {/* Sidebar Bottom */}

            <div className="space-y-3 border-t border-white/10 px-3 py-4">

                {/* Logout */}

                <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
                >
                    <LogOut className="h-4 w-4 shrink-0" />

                    <span>Logout</span>
                </button>


                {/* Logged-in Architect Information */}

                <div className="flex items-center gap-3 rounded-xl bg-[#0e2240] px-3 py-2.5">

                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[#0b1d39]">
                        <HardHat
                            className="h-4 w-4"
                            strokeWidth={2.2}
                        />
                    </div>

                    <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-white">
                            {displayUser.name}
                        </p>

                        <p className="truncate text-[11px] text-slate-400">
                            {displayUser.roleLabel}
                        </p>
                    </div>

                </div>
            </div>
        </aside>
    );


    // ==========================================
    // MAIN LAYOUT
    // ==========================================

    return (
        <div className="flex h-dvh w-full overflow-hidden bg-[#f4f7fb] text-slate-800">

            {/* DESKTOP SIDEBAR */}

            <div className="hidden h-full shrink-0 lg:block">
                <SidebarBody />
            </div>


            {/* MOBILE SIDEBAR DRAWER */}

            {mobileMenuOpen && (
                <div className="fixed inset-0 z-50 flex lg:hidden">

                    <div
                        className="fixed inset-0 bg-slate-950/50 backdrop-blur-2xs"
                        onClick={() => setMobileMenuOpen(false)}
                    />

                    <div className="relative z-10 h-full">
                        <SidebarBody
                            onNavigate={() => setMobileMenuOpen(false)}
                        />
                    </div>

                </div>
            )}


            {/* RIGHT CONTENT PANE */}

            <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">

                {/* HEADER */}

                <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200/70 bg-[#f4f7fb]/95 px-4 py-3.5 backdrop-blur-xs sm:px-7 sm:py-4 lg:px-9">

                    {/* Page Title */}

                    <div className="flex min-w-0 items-center gap-3">

                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(true)}
                            aria-label="Open navigation menu"
                            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:bg-slate-50 lg:hidden"
                        >
                            <Menu className="h-5 w-5" />
                        </button>

                        <div className="min-w-0 flex-1">

                            {breadcrumb && (
                                <p className="break-words text-[11px] font-medium leading-snug text-slate-400">
                                    {breadcrumb}
                                </p>
                            )}

                            <h1 className="break-words text-base font-bold leading-snug tracking-tight text-slate-900 sm:text-2xl">
                                {pageTitle}
                            </h1>

                        </div>
                    </div>


                    {/* HEADER ACTIONS */}

                    <div className="relative flex shrink-0 items-center gap-2.5 sm:gap-3">

                        {/* Notifications */}

                        <button
                            type="button"
                            onClick={() =>
                                setShowNotifications((prev) => !prev)
                            }
                            aria-label="Notifications"
                            className="relative flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900"
                        >
                            <Bell className="h-4 w-4" />

                            {unreadCount > 0 ? (
                                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
                                    {unreadCount}
                                </span>
                            ) : (
                                notifications.length > 0 && (
                                    <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-amber-400" />
                                )
                            )}
                        </button>


                        {/* Architect Profile Avatar */}

                        <button
                            type="button"
                            onClick={() => navigate('/architect/profile')}
                            title={displayUser.name}
                            aria-label="Open architect profile"
                            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#0b1d39] text-xs font-bold text-white ring-1 ring-slate-300 transition hover:bg-[#132d56]"
                        >
                            {displayUser.initials}
                        </button>


                        {/* Notifications Dropdown */}

                        {showNotifications && (
                            <div className="absolute right-0 top-12 z-40 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-4 shadow-lg">

                                <div className="flex items-center justify-between pb-2">

                                    <span className="text-xs font-bold text-slate-900">
                                        Notifications
                                    </span>

                                    <button
                                        type="button"
                                        onClick={() => setShowNotifications(false)}
                                        className="text-[11px] font-medium text-amber-600 hover:underline"
                                    >
                                        Close
                                    </button>

                                </div>

                                <ul className="space-y-2 text-xs text-slate-600">

                                    {notifications.length > 0 ? (
                                        notifications.map((note) => (
                                            <li
                                                key={note.id}
                                                className="rounded-xl bg-slate-50 p-2.5"
                                            >
                                                {note.text}
                                            </li>
                                        ))
                                    ) : (
                                        <li className="rounded-xl bg-slate-50 p-3 text-center text-slate-400">
                                            No notifications available.
                                        </li>
                                    )}

                                </ul>
                            </div>
                        )}

                    </div>
                </header>


                {/* PAGE CONTENT */}

                <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 pb-6 pt-3 sm:px-7 sm:pt-4 lg:px-9">
                    <Outlet />
                </main>

            </div>
        </div>
    );
}
