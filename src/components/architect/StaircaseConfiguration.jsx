
import { Plus, Trash2, Milestone } from 'lucide-react';

const field =
    'h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-blue-400';

const makeFlight = (i = 0, type = 'Straight') => ({
    id: `flight-${Date.now()}-${i}`,
    steps: 9,
    width: 4,
    landingLength: type === 'Straight' ? '' : 4,
    landingWidth: type === 'Straight' ? '' : 4,
});

const labels = {
    Straight: 'Straight',
    'L-shaped': 'L-shape',
    'U-shaped': 'U-shape',
};

export default function StaircaseConfiguration({
    staircases,
    setStaircases,
    onRemove,
}) {
    const add = (type) =>
        setStaircases((items) => [
            ...items,
            {
                id: `stair-${Date.now()}-${items.length}`,
                type,
                length: 12,
                width: 8,
                flights: [
                    makeFlight(items.length, type),
                    ...(type === 'Straight'
                        ? []
                        : [makeFlight(items.length + 1, type)]),
                ],
            },
        ]);

    const updateStair = (id, key, value) =>
        setStaircases((items) =>
            items.map((s) =>
                s.id === id ? { ...s, [key]: value } : s
            )
        );

    const updateStairType = (id, type) =>
        setStaircases((items) =>
            items.map((s) => {
                if (s.id !== id) return s;

                return {
                    ...s,
                    type,
                    flights: s.flights.map((flight) => ({
                        ...flight,
                        landingLength:
                            type === 'Straight' ? '' : (flight.landingLength || 4),
                        landingWidth:
                            type === 'Straight' ? '' : (flight.landingWidth || 4),
                    })),
                };
            })
        );

    const updateFlight = (stairId, flightId, key, value) =>
        setStaircases((items) =>
            items.map((s) =>
                s.id !== stairId
                    ? s
                    : {
                          ...s,
                          flights: s.flights.map((f) =>
                              f.id === flightId
                                  ? { ...f, [key]: value }
                                  : f
                          ),
                      }
            )
        );

    const addFlight = (id) =>
        setStaircases((items) =>
            items.map((s) =>
                s.id !== id
                    ? s
                    : {
                          ...s,
                          flights: [
                              ...s.flights,
                              makeFlight(s.flights.length, s.type),
                          ],
                      }
            )
        );

    const removeFlight = (id, flightId) =>
        setStaircases((items) =>
            items.map((s) =>
                s.id !== id
                    ? s
                    : {
                          ...s,
                          flights: s.flights.filter(
                              (f) => f.id !== flightId
                          ),
                      }
            )
        );

    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center gap-2">
                <Milestone className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                    Staircase Configuration
                </h3>
            </div>

            <div className="space-y-4">
                {staircases.map((s, index) => (
                    <div
                        key={s.id}
                        className="rounded-xl border border-slate-200 p-3 sm:p-4"
                    >
                        <div className="mb-3 flex items-center justify-between">
                            <span className="flex items-center gap-2 text-xs font-bold text-slate-900">
                                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[10px] text-white">
                                    {index + 1}
                                </span>
                                ST{index + 1} · Staircase
                            </span>

                            <button
                                type="button"
                                onClick={() => onRemove(s)}
                                className="text-slate-400 hover:text-red-600"
                            >
                                <Trash2 className="h-4 w-4" />
                            </button>
                        </div>

                        <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-blue-600">
                            1 · Pick the type
                        </p>

                        <div className="grid grid-cols-3 gap-2">
                            {['Straight', 'L-shaped', 'U-shaped'].map(
                                (type) => (
                                    <button
                                        key={type}
                                        type="button"
                                        onClick={() =>
                                            updateStairType(s.id, type)
                                        }
                                        className={`flex min-h-[62px] flex-col items-center justify-center gap-1 rounded-xl border text-[11px] font-bold ${
                                            s.type === type
                                                ? 'border-blue-500 bg-blue-50 text-blue-700 ring-1 ring-blue-400'
                                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        <Milestone className="h-4 w-4" />
                                        {labels[type]}
                                    </button>
                                )
                            )}
                        </div>

                        <p className="mb-2 mt-4 text-[10px] font-extrabold uppercase tracking-wider text-blue-600">
                            2 · Stair area
                        </p>

                        <div className="grid grid-cols-2 gap-2">
                            <label className="text-[10px] text-slate-500">
                                Length (ft)
                                <input
                                    className={field}
                                    type="number"
                                    min="1"
                                    value={s.length}
                                    onChange={(e) =>
                                        updateStair(
                                            s.id,
                                            'length',
                                            e.target.value
                                        )
                                    }
                                />
                            </label>

                            <label className="text-[10px] text-slate-500">
                                Width (ft)
                                <input
                                    className={field}
                                    type="number"
                                    min="1"
                                    value={s.width}
                                    onChange={(e) =>
                                        updateStair(
                                            s.id,
                                            'width',
                                            e.target.value
                                        )
                                    }
                                />
                            </label>
                        </div>

                        <p className="mb-2 mt-4 text-[10px] font-extrabold uppercase tracking-wider text-blue-600">
                            3 · {s.type === 'Straight' ? 'Steps' : 'Steps and landing'} ({labels[s.type]})
                        </p>

                        <div className="space-y-2">
                            {s.flights.map((f, i) => (
                                <div
                                    key={f.id}
                                    className="rounded-lg bg-slate-50 p-2.5"
                                >
                                    <div className="mb-2 flex items-center justify-between">
                                        <span className="text-[10px] font-bold text-slate-700">
                                            Flight {i + 1} steps
                                        </span>

                                        {s.flights.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removeFlight(s.id, f.id)
                                                }
                                                className="text-red-400 hover:text-red-600"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                        )}
                                    </div>

                                    <div
                                        className={`grid gap-2 ${
                                            s.type === 'Straight'
                                                ? 'grid-cols-1 sm:grid-cols-2'
                                                : 'grid-cols-2 sm:grid-cols-3'
                                        }`}
                                    >
                                        <label className="text-[10px] text-slate-500">
                                            Steps
                                            <input
                                                className={field}
                                                type="number"
                                                min="0"
                                                value={f.steps}
                                                onChange={(e) =>
                                                    updateFlight(
                                                        s.id,
                                                        f.id,
                                                        'steps',
                                                        e.target.value
                                                    )
                                                }
                                            />
                                        </label>

                                        {s.type !== 'Straight' && (
                                            <>
                                                <label className="text-[10px] text-slate-500">
                                                    Landing length (ft)
                                                    <input
                                                        className={field}
                                                        type="number"
                                                        min="0"
                                                        value={f.landingLength}
                                                        onChange={(e) =>
                                                            updateFlight(
                                                                s.id,
                                                                f.id,
                                                                'landingLength',
                                                                e.target.value
                                                            )
                                                        }
                                                    />
                                                </label>

                                                <label className="text-[10px] text-slate-500">
                                                    Landing width (ft)
                                                    <input
                                                        className={field}
                                                        type="number"
                                                        min="0"
                                                        value={f.landingWidth}
                                                        onChange={(e) =>
                                                            updateFlight(
                                                                s.id,
                                                                f.id,
                                                                'landingWidth',
                                                                e.target.value
                                                            )
                                                        }
                                                    />
                                                </label>
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <p className="mb-2 mt-4 text-[10px] font-extrabold uppercase tracking-wider text-blue-600">
                            4 · Flight width
                        </p>

                        {s.flights.map((f, i) => (
                            <div
                                key={f.id}
                                className="mb-2 flex items-end gap-2"
                            >
                                <label className="flex-1 text-[10px] text-slate-500">
                                    {s.flights.length > 1
                                        ? `Flight ${i + 1} width (ft)`
                                        : 'Flight width (ft)'}

                                    <input
                                        className={field}
                                        type="number"
                                        min="1"
                                        value={f.width}
                                        onChange={(e) =>
                                            updateFlight(
                                                s.id,
                                                f.id,
                                                'width',
                                                e.target.value
                                            )
                                        }
                                    />
                                </label>
                            </div>
                        ))}

                        <button
                            type="button"
                            onClick={() => addFlight(s.id)}
                            className="mt-1 w-full rounded-lg border border-slate-200 py-2 text-[10px] font-bold text-blue-700 hover:bg-blue-50"
                        >
                            <Plus className="mr-1 inline h-3 w-3" />
                            Add another flight
                        </button>

                        <div className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-[10px] font-semibold text-blue-800">
                            Stair area: {labels[s.type]} staircase ·{' '}
                            {s.flights.reduce(
                                (n, f) => n + (Number(f.steps) || 0),
                                0
                            )}{' '}
                            steps ·{' '}
                            {(Number(s.length) || 0) *
                                (Number(s.width) || 0)}{' '}
                            sq ft
                        </div>
                    </div>
                ))}
            </div>

            <button
                type="button"
                onClick={() => add('Straight')}
                className="mt-3 w-full rounded-lg border border-slate-200 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50"
            >
                <Plus className="mr-1 inline h-3.5 w-3.5" />
                Add another staircase
            </button>
        </section>
    );
}
