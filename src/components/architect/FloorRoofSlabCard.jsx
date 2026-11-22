import { Home, Disc, Layers, Hash } from 'lucide-react';

function IsometricSlabGraphic() {
    return (
        <svg
            viewBox="0 0 88 68"
            className="h-14 w-16 shrink-0 select-none sm:h-16 sm:w-20"
            aria-hidden="true"
        >
            {/* Base / Sub-slab foundation block */}
            <polygon points="44,24 80,41 44,58 8,41" fill="#8b6b4a" opacity="0.88" />
            <polygon points="8,41 44,58 44,65 8,48" fill="#6d5237" />
            <polygon points="80,41 44,58 44,65 80,48" fill="#543e29" />

            {/* Top slab surface */}
            <polygon
                points="44,10 80,27 44,44 8,27"
                fill="#9aa8bd"
                stroke="#64748b"
                strokeWidth="1.5"
            />
            <polygon points="8,27 44,44 44,49 8,32" fill="#7c8ca3" />
            <polygon points="80,27 44,44 44,49 80,32" fill="#64748b" />

            {/* Grid reinforcement lines on slab */}
            <line x1="26" y1="18.5" x2="62" y2="35.5" stroke="#cbd5e1" strokeWidth="1.2" />
            <line x1="62" y1="18.5" x2="26" y2="35.5" stroke="#cbd5e1" strokeWidth="1.2" />
        </svg>
    );
}

export default function FloorRoofSlabCard({
    floorTitle,
    data,
    onChangeField,
}) {
    return (
        <section className="flex min-w-0 flex-col rounded-2xl border border-slate-200/75 bg-white p-4 shadow-2xs sm:p-6">
            {/* DARK NAVY FLOOR PILL HEADER */}
            <div className="mb-4">
                <span className="inline-flex items-center gap-2 rounded-lg bg-[#0b1d39] px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs sm:text-sm">
                    <Home className="h-3.5 w-3.5 text-white" strokeWidth={2.2} />
                    <span>{floorTitle}</span>
                </span>
            </div>

            <div className="space-y-3.5">
                {/* ROOF DIMENSIONS */}
                <div className="rounded-xl border border-amber-200/55 bg-[#fbf8f2] p-3.5 sm:p-4">
                    <div className="flex items-start gap-3 sm:gap-4">
                        <IsometricSlabGraphic />

                        <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-bold text-slate-900">
                                Roof Dimensions
                            </h3>
                            <p className="text-[11px] text-slate-400">
                                (same as plot or as per design)
                            </p>

                            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="min-w-0">
                                    <label
                                        htmlFor={`${floorTitle}-length`}
                                        className="block text-[11px] font-medium text-slate-500"
                                    >
                                        Length
                                    </label>
                                    <div className="mt-1 flex h-9 items-center justify-between rounded-lg border border-slate-200/90 bg-white px-3 focus-within:border-blue-400">
                                        <input
                                            id={`${floorTitle}-length`}
                                            type="number"
                                            min="0"
                                            value={data.length}
                                            onChange={(e) => onChangeField('length', e.target.value)}
                                            className="w-full bg-transparent text-xs font-extrabold text-slate-900 focus:outline-none sm:text-sm"
                                        />
                                        <span className="ml-2 shrink-0 text-[11px] text-slate-400">
                                            ft
                                        </span>
                                    </div>
                                </div>

                                <div className="min-w-0">
                                    <label
                                        htmlFor={`${floorTitle}-width`}
                                        className="block text-[11px] font-medium text-slate-500"
                                    >
                                        Width
                                    </label>
                                    <div className="mt-1 flex h-9 items-center justify-between rounded-lg border border-slate-200/90 bg-white px-3 focus-within:border-blue-400">
                                        <input
                                            id={`${floorTitle}-width`}
                                            type="number"
                                            min="0"
                                            value={data.width}
                                            onChange={(e) => onChangeField('width', e.target.value)}
                                            className="w-full bg-transparent text-xs font-extrabold text-slate-900 focus:outline-none sm:text-sm"
                                        />
                                        <span className="ml-2 shrink-0 text-[11px] text-slate-400">
                                            ft
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* STEEL DIAMETER */}
                <div className="flex items-center gap-3.5 rounded-xl border border-amber-200/55 bg-[#fbf8f2] px-3.5 py-3 sm:px-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-700">
                        <Disc className="h-5 w-5" strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                        <label
                            htmlFor={`${floorTitle}-steel-diameter`}
                            className="block text-xs font-bold text-slate-800"
                        >
                            Steel Diameter
                        </label>
                        <div className="mt-1.5 flex h-9 w-full max-w-[230px] items-center justify-between rounded-lg border border-slate-200/90 bg-white px-3 focus-within:border-blue-400">
                            <select
                                id={`${floorTitle}-steel-diameter`}
                                value={data.steelDiameter}
                                onChange={(e) => onChangeField('steelDiameter', e.target.value)}
                                className="w-full cursor-pointer bg-transparent text-xs font-extrabold text-slate-900 focus:outline-none sm:text-sm"
                            >
                                <option value="10">10</option>
                                <option value="12">12</option>
                                <option value="16">16</option>
                                <option value="20">20</option>
                            </select>
                            <span className="ml-2 shrink-0 text-[11px] text-slate-400">
                                mm
                            </span>
                        </div>
                    </div>
                </div>

                {/* SLAB THICKNESS */}
                <div className="flex items-center gap-3.5 rounded-xl border border-amber-200/55 bg-[#fbf8f2] px-3.5 py-3 sm:px-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-700">
                        <Layers className="h-5 w-5" strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                        <label
                            htmlFor={`${floorTitle}-slab-thickness`}
                            className="block text-xs font-bold text-slate-800"
                        >
                            Slab Thickness
                        </label>
                        <div className="mt-1.5 flex h-9 w-full max-w-[230px] items-center justify-between rounded-lg border border-slate-200/90 bg-white px-3 focus-within:border-blue-400">
                            <input
                                id={`${floorTitle}-slab-thickness`}
                                type="number"
                                min="1"
                                max="24"
                                step="0.5"
                                value={data.slabThickness}
                                onChange={(e) => onChangeField('slabThickness', e.target.value)}
                                className="w-16 bg-transparent text-xs font-extrabold text-slate-900 focus:outline-none sm:text-sm"
                            />
                            <span className="ml-2 shrink-0 text-[11px] text-slate-400">
                                inches
                            </span>
                        </div>
                    </div>
                </div>

                {/* STEEL SPACING */}
                <div className="flex items-center gap-3.5 rounded-xl border border-amber-200/55 bg-[#fbf8f2] px-3.5 py-3 sm:px-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-700">
                        <Hash className="h-5 w-5" strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                        <label
                            htmlFor={`${floorTitle}-steel-spacing`}
                            className="block text-xs font-bold text-slate-800"
                        >
                            Steel Spacing
                        </label>
                        <div className="mt-1.5 flex h-9 w-full max-w-[230px] items-center justify-between rounded-lg border border-slate-200/90 bg-white px-3 focus-within:border-blue-400">
                            <input
                                id={`${floorTitle}-steel-spacing`}
                                type="number"
                                min="1"
                                max="24"
                                step="0.5"
                                value={data.steelSpacing}
                                onChange={(e) => onChangeField('steelSpacing', e.target.value)}
                                className="w-16 bg-transparent text-xs font-extrabold text-slate-900 focus:outline-none sm:text-sm"
                            />
                            <span className="ml-2 shrink-0 text-[11px] text-slate-400">
                                inches
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}