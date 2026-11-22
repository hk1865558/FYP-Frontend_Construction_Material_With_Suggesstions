import {
    Calculator,
    ShieldCheck,
    ChartNoAxesCombined,
    Handshake,
} from 'lucide-react';

const DEFAULT_FEATURES = [
    {
        icon: Calculator,
        title: 'Accurate Estimates',
        description: 'Get precise cost calculations',
    },
    {
        icon: ShieldCheck,
        title: 'Expert Guidance',
        description: 'Professional suggestions',
    },
    {
        icon: ChartNoAxesCombined,
        title: 'Smart Planning',
        description: 'Plan your project better',
    },
    {
        icon: Handshake,
        title: 'Trusted Platform',
        description: 'Built for your needs',
    },
];

export default function FeatureStrip({ items = DEFAULT_FEATURES }) {
    return (
        <section className="relative z-10 w-full border-t border-slate-200/80 bg-white/90">
            <div className="mx-auto grid w-full max-w-[1600px] grid-cols-1 divide-y divide-slate-200/80 sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
                {items.map((feature) => {
                    const Icon = feature.icon;

                    return (
                        <div
                            key={feature.title}
                            className="flex min-w-0 items-center gap-3 px-4 py-3 sm:gap-3.5 sm:px-6 sm:py-4"
                        >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#0b1d39] sm:h-10 sm:w-10">
                                <Icon className="h-6 w-6 sm:h-8 sm:w-8" strokeWidth={2.1} />
                            </div>
                            <div className="min-w-0">
                                <h4 className="truncate text-xs font-bold text-[#0b1d39] sm:text-sm lg:text-base">
                                    {feature.title}
                                </h4>
                                <p className="truncate text-[11px] text-slate-500 sm:text-xs lg:text-sm">
                                    {feature.description}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}