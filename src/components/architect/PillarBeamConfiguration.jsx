
import { Plus, Trash2, Columns3, Hammer } from 'lucide-react';

const field =
    'h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-blue-400';

const update = (setter, id, key, value) => {
    setter((items) =>
        items.map((item) =>
            item.id === id
                ? { ...item, [key]: value }
                : item
        )
    );
};

export default function PillarBeamConfiguration({
    wall,
    room,
    pillars = [],
    setPillars,
    beams = [],
    setBeams,
    allWalls = [],
    onRemovePillar,
    onRemoveBeam,
}) {
    const wallRef = `${room.id}::${wall.id}`;

    const wallPillars = pillars.filter(
        (pillar) =>
            pillar.wallRef === wallRef &&
            !pillar.cornerCode
    );

    const wallBeams = beams.filter(
        (beam) => beam.wallRef === wallRef
    );

    const addPillar = () => {
        setPillars((items) => [
            ...items,
            {
                id: `pillar-${Date.now()}-${items.length}`,
                roomRef: room.id,
                wallRef,
                type: 'Wall',
                cornerCode: '',
                width: '',
                depth: '',
                position: '',
                label: `Pillar ${items.length + 1}`,
            },
        ]);
    };

    const addBeam = () => {
        setBeams((items) => [
            ...items,
            {
                id: `beam-${Date.now()}-${items.length}`,
                wallRef,
                width: '',
                depth: '',
                length: '',
                label: `Beam ${items.length + 1}`,
            },
        ]);
    };

    const removePillar = (pillar) => {
        if (onRemovePillar) {
            onRemovePillar(pillar);
        } else {
            setPillars((items) =>
                items.filter((item) => item.id !== pillar.id)
            );
        }
    };

    const removeBeam = (beam) => {
        if (onRemoveBeam) {
            onRemoveBeam(beam);
        } else {
            setBeams((items) =>
                items.filter((item) => item.id !== beam.id)
            );
        }
    };

    return (
        <div className="mt-2 space-y-2">

            {wall.pillar && (
                <section className="rounded-lg border border-slate-200 bg-white p-2.5">
                    <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-blue-700">
                            <Columns3 className="h-3.5 w-3.5" />
                            Pillars ({wallPillars.length})
                        </div>

                        <button
                            type="button"
                            onClick={addPillar}
                            className="text-[11px] font-bold text-blue-700 hover:text-blue-900"
                        >
                            <Plus className="mr-0.5 inline h-3 w-3" />
                            Add another pillar
                        </button>
                    </div>

                    {wallPillars.map((pillar) => (
                        <div
                            key={pillar.id}
                            className="mb-2 grid grid-cols-1 gap-2 rounded-md bg-slate-50 p-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
                        >
                            <label className="text-[10px] text-slate-500">
                                Pillar size

                                <select
                                    className={field}
                                    value={
                                        pillar.width && pillar.depth
                                            ? `${pillar.width} x ${pillar.depth}`
                                            : ''
                                    }
                                    onChange={(event) => {
                                        const [width, depth] =
                                            event.target.value
                                                .split(' x ')
                                                .map(Number);

                                        update(
                                            setPillars,
                                            pillar.id,
                                            'width',
                                            width
                                        );

                                        update(
                                            setPillars,
                                            pillar.id,
                                            'depth',
                                            depth
                                        );
                                    }}
                                >
                                    <option value="">Select size</option>
                                    <option value="9 x 9">9" x 9"</option>
                                    <option value="9 x 12">9" x 12"</option>
                                    <option value="12 x 12">12" x 12"</option>
                                    <option value="12 x 18">12" x 18"</option>
                                </select>
                            </label>

                            <label className="text-[10px] text-slate-500">
                                From wall start (ft)

                                <input
                                    className={field}
                                    type="number"
                                    min="0"
                                    value={pillar.position ?? ''}
                                    onChange={(event) =>
                                        update(
                                            setPillars,
                                            pillar.id,
                                            'position',
                                            event.target.value
                                        )
                                    }
                                />
                            </label>

                            <button
                                type="button"
                                onClick={() => removePillar(pillar)}
                                aria-label="Remove pillar"
                                className="h-9 rounded-md px-2 text-red-400 hover:bg-red-50 hover:text-red-600"
                            >
                                <Trash2 className="h-4 w-4" />
                            </button>
                        </div>
                    ))}

                    {!wallPillars.length && (
                        <p className="text-[10px] text-slate-400">
                            No pillars added to this wall yet.
                        </p>
                    )}
                </section>
            )}

            {wall.beam && (
                <section className="rounded-lg border border-slate-200 bg-white p-2.5">
                    <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-blue-700">
                            <Hammer className="h-3.5 w-3.5" />
                            Beams ({wallBeams.length})
                        </div>

                        <button
                            type="button"
                            onClick={addBeam}
                            className="text-[11px] font-bold text-blue-700 hover:text-blue-900"
                        >
                            <Plus className="mr-0.5 inline h-3 w-3" />
                            Add another beam
                        </button>
                    </div>

                    {wallBeams.map((beam) => (
                        <div
                            key={beam.id}
                            className="mb-2 grid grid-cols-1 gap-2 rounded-md bg-slate-50 p-2 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end"
                        >
                            <label className="text-[10px] text-slate-500">
                                Beam size

                                <select
                                    className={field}
                                    value={
                                        beam.width && beam.depth
                                            ? `${beam.width} x ${beam.depth}`
                                            : ''
                                    }
                                    onChange={(event) => {
                                        const [width, depth] =
                                            event.target.value
                                                .split(' x ')
                                                .map(Number);

                                        update(
                                            setBeams,
                                            beam.id,
                                            'width',
                                            width
                                        );

                                        update(
                                            setBeams,
                                            beam.id,
                                            'depth',
                                            depth
                                        );
                                    }}
                                >
                                    <option value="">Select size</option>
                                    <option value="9 x 12">9" x 12"</option>
                                    <option value="9 x 18">9" x 18"</option>
                                    <option value="12 x 18">12" x 18"</option>
                                    <option value="12 x 24">12" x 24"</option>
                                </select>
                            </label>

                            <label className="text-[10px] text-slate-500">
                                Beam Length (ft)

                                <input
                                    className={field}
                                    type="number"
                                    min="0"
                                    step="0.1"
                                    placeholder="Enter length"
                                    value={beam.length ?? ''}
                                    onChange={(event) =>
                                        update(
                                            setBeams,
                                            beam.id,
                                            'length',
                                            event.target.value
                                        )
                                    }
                                />
                            </label>

                            <div className="text-[10px] text-slate-500">
                                Cross-section

                                <div className="flex h-9 items-center rounded-lg border border-slate-200 bg-slate-100 px-2.5 text-xs font-semibold text-slate-700">
                                    {beam.width && beam.depth
                                        ? `${beam.width}" × ${beam.depth}"`
                                        : 'Not selected'}
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => removeBeam(beam)}
                                aria-label="Remove beam"
                                className="h-9 rounded-md px-2 text-red-400 hover:bg-red-50 hover:text-red-600"
                            >
                                <Trash2 className="h-4 w-4" />
                            </button>
                        </div>
                    ))}

                    {!wallBeams.length && (
                        <p className="text-[10px] text-slate-400">
                            No beams added to this wall yet.
                        </p>
                    )}
                </section>
            )}
        </div>
    );
}
