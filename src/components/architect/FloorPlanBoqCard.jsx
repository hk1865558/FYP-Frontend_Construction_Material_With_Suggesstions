
function FloorPlanBlueprint({ variant = 'ground' }) {
    const isGround = variant === 'ground';

    return (
        <div className="flex min-w-0 flex-col items-center">
            <div className="mb-1 flex w-full max-w-[190px] items-center justify-between text-[10px] text-slate-400">
                <span>&larr;</span>
                <span className="font-semibold text-slate-600">25 ft</span>
                <span>&rarr;</span>
            </div>

            <div className="flex items-center gap-1.5">
                <div className="flex h-[240px] flex-col items-center justify-between py-1 text-[10px] text-slate-400">
                    <span>&uarr;</span>
                    <span className="-rotate-90 whitespace-nowrap font-semibold text-slate-600">
                        50 ft
                    </span>
                    <span>&darr;</span>
                </div>

                <div className="w-[186px] rounded-md border-2 border-slate-700 bg-white p-1.5 text-[9px] text-slate-700 shadow-2xs">
                    {/* TOP ROW: MASTER BED & BATH */}
                    <div className="grid grid-cols-[1.35fr_0.65fr] border border-slate-400">
                        <div className="border-r border-slate-400 p-1.5">
                            <p className="font-bold text-slate-900">Master Bed</p>
                            <p className="text-[8px] text-slate-400">12&apos; &times; 14&apos;</p>
                            <div className="mx-auto mt-2 h-4 w-7 rounded-[2px] border border-amber-300 bg-amber-50/70" />
                        </div>
                        <div className="p-1.5">
                            <p className="font-bold text-slate-900">Bath</p>
                            <p className="text-[8px] text-slate-400">5&apos; &times; 8&apos;</p>
                            <div className="mx-auto mt-2 h-4 w-4 rounded-[2px] border border-sky-300 bg-sky-50/70" />
                        </div>
                    </div>

                    {/* MIDDLE ROW: TV LOUNGE & KITCHEN */}
                    <div className="grid grid-cols-[1.35fr_0.65fr] border-x border-b border-slate-400">
                        <div className="border-r border-slate-400 p-1.5">
                            <p className="font-bold text-slate-900">TV Lounge</p>
                            <p className="text-[8px] text-slate-400">14&apos; &times; 16&apos;</p>
                            <div className="mx-auto mt-2.5 h-3 w-8 rounded-[2px] border border-amber-300 bg-amber-50/70" />
                        </div>
                        <div className="p-1.5">
                            <p className="font-bold text-slate-900">Kitchen</p>
                            <p className="text-[8px] text-slate-400">8&apos; &times; 10&apos;</p>
                            <div className="mx-auto mt-2.5 h-4 w-5 rounded-[2px] border border-dashed border-emerald-400 bg-emerald-50/50" />
                        </div>
                    </div>

                    {/* DRAWING ROOM */}
                    <div className="flex items-center justify-between border-x border-b border-slate-400 px-1.5 py-1.5">
                        <div>
                            <p className="font-bold text-slate-900">Drawing Room</p>
                            <p className="text-[8px] text-slate-400">12&apos; &times; 12&apos;</p>
                        </div>
                        <span className="h-3 w-2.5 rounded-[1px] border border-rose-300 bg-rose-50" />
                    </div>

                    {/* BOTTOM ZONE */}
                    {isGround ? (
                        <div className="grid grid-cols-[1.15fr_0.85fr] border-x border-b border-slate-400">
                            <div className="flex flex-col items-center justify-between border-r border-slate-400 p-1.5 text-center">
                                <p className="font-bold text-slate-900">Car Porch</p>
                                <div className="my-1 flex h-8 w-5 flex-col items-center justify-between rounded-[3px] border border-blue-900 bg-blue-700 p-0.5 text-white">
                                    <span className="h-1.5 w-3 rounded-[1px] bg-sky-200" />
                                    <span className="text-[6px] font-bold">CAR</span>
                                </div>
                                <span className="text-[7px] font-medium text-slate-400">
                                    Main Gate
                                </span>
                            </div>
                            <div className="flex flex-col justify-between p-1">
                                <div className="border-b border-slate-300 pb-1 text-center text-[8px] font-semibold text-slate-600">
                                    Stairs
                                </div>
                                <div className="mt-1 flex h-10 items-center justify-center rounded-[2px] bg-emerald-500 text-[9px] font-bold text-white">
                                    Lawn
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-[1.15fr_0.85fr] border-x border-b border-slate-400">
                            <div className="flex flex-col items-center justify-between border-r border-slate-400 p-1.5 text-center">
                                <p className="font-bold text-slate-900">Prayer Room</p>
                                <div className="my-2 h-4 w-7 rounded-[2px] border border-slate-300 bg-slate-50" />
                                <span className="text-[7px] text-slate-400">10&apos; &times; 11&apos;</span>
                            </div>
                            <div className="flex flex-col justify-between p-1">
                                <div className="border-b border-slate-300 pb-1 text-center text-[8px] font-semibold text-slate-600">
                                    Stairs
                                </div>
                                <div className="mt-1 flex h-10 items-center justify-center rounded-[2px] bg-emerald-500 text-[9px] font-bold text-white">
                                    Balcony
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <p className="mt-2 break-words text-center text-[11px] font-bold text-slate-800">
                {isGround ? 'Ground Floor Plan' : 'First Floor Plan'}
            </p>
        </div>
    );
}

export default function FloorPlanBoqCard({
    cardTitle,
    boqTitle,
    variant = 'ground',
    items = [],
    imageUrl = null,
}) {
    const isGround = variant === 'ground';

    return (
        <section className="flex min-w-0 flex-col rounded-2xl border border-slate-200/75 bg-white p-4 shadow-2xs sm:p-6">
            <h2 className="break-words text-base font-extrabold text-slate-900 sm:text-lg">
                {cardTitle}
            </h2>

            <div className="mt-4 grid grid-cols-1 items-center gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
                {/* ACTUAL UPLOADED FLOOR PLAN OR ORIGINAL BLUEPRINT */}
                {imageUrl ? (
                    <div className="flex min-w-0 flex-col items-center">
                        <div className="flex min-h-[260px] w-full items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                            <img
                                src={imageUrl}
                                alt={
                                    isGround
                                        ? 'Architect uploaded Ground Floor Plan'
                                        : 'Architect uploaded First Floor Plan'
                                }
                                className="max-h-[280px] w-full object-contain"
                            />
                        </div>

                        <p className="mt-2 break-words text-center text-[11px] font-bold text-slate-800">
                            {isGround ? 'Ground Floor Plan' : 'First Floor Plan'}
                        </p>
                    </div>
                ) : (
                    <FloorPlanBlueprint variant={variant} />
                )}

                {/* BOQ TABLE */}
                <div className="min-w-0 rounded-xl border border-slate-200/70 bg-slate-50/75 p-3.5 sm:p-4">
                    <h3 className="break-words text-xs font-extrabold text-slate-900 sm:text-sm">
                        {boqTitle}
                    </h3>

                    <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_auto] gap-x-3 gap-y-2.5 text-xs">
                        <span className="font-semibold text-slate-400">
                            Material
                        </span>
                        <span className="text-right font-semibold text-slate-400">
                            Qty
                        </span>
                        <span className="text-left font-semibold text-slate-400">
                            Unit
                        </span>

                        {items.length > 0 ? (
                            items.map((row, index) => (
                                <div
                                    key={`${row.material}-${index}`}
                                    className="col-span-3 grid grid-cols-[minmax(0,1fr)_auto_auto] items-baseline gap-x-3"
                                >
                                    <span className="break-words font-medium text-slate-700">
                                        {row.material}
                                    </span>

                                    <span className="text-right font-extrabold text-slate-900">
                                        {row.qty}
                                    </span>

                                    <span className="min-w-[2.5rem] text-left text-[11px] text-slate-500">
                                        {row.unit}
                                    </span>
                                </div>
                            ))
                        ) : (
                            <div className="col-span-3 rounded-lg border border-dashed border-slate-200 px-2 py-5 text-center">
                                <p className="text-xs font-medium text-slate-400">
                                    No BOQ items added for this floor.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
