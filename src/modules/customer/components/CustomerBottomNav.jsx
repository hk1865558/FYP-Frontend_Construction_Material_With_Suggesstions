
import {
    Home,
    FolderOpen,
    Truck,
    UserRound,
} from 'lucide-react';

const navigationItems = [
    {
        id: 'home',
        label: 'Home',
        icon: Home,
    },
    {
        id: 'projects',
        label: 'Projects',
        icon: FolderOpen,
    },
    {
        id: 'delivery',
        label: 'Delivery',
        icon: Truck,
    },
    {
        id: 'profile',
        label: 'Profile',
        icon: UserRound,
    },
];

export default function CustomerBottomNav({
    activeTab = 'home',
    onNavigate,
}) {
    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white px-2 pb-safe shadow-[0_-4px_15px_rgba(0,0,0,0.05)]">
            <div className="mx-auto flex max-w-3xl items-center justify-around">
                {navigationItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;

                    return (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => onNavigate?.(item.id)}
                            aria-current={isActive ? 'page' : undefined}
                            className={`flex min-w-0 flex-1 flex-col items-center gap-1 py-3 text-xs font-medium transition ${
                                isActive
                                    ? 'text-blue-700'
                                    : 'text-gray-400 hover:text-gray-700'
                            }`}
                        >
                            <Icon
                                size={22}
                                strokeWidth={isActive ? 2.5 : 1.8}
                            />

                            <span>{item.label}</span>
                        </button>
                    );
                })}
            </div>
        </nav>
    );
}
