
import {
    Home,
    ArrowLeftRight,
    Plus,
    Trash2,
} from 'lucide-react';

import PillarBeamConfiguration from '../architect/PillarBeamConfiguration';

const getWallLabel = (code) => {
    const match = String(code || '').match(/^W(\d+)$/i);
    return match ? `Wall ${match[1]}` : code;
};

const input =
    'h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-blue-400';

const doorSizes = [
    '3.5 x 7',
    '4 x 7',
    '4 x 8',
    '3 x 7',
    '2.5 x 7',
];

const windowSizes = [
    '4 x 4',
    '3 x 3',
    '5 x 4',
    '6 x 4',
    '2 x 3',
];

const makeSharedEntry = () => ({
    id: `shared-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    roomName: '',
    wallCode: '',
    sharedLength: '',
    otherSharedLength: null,
    isOpen: false,
});

const isBathroomRoom = (room) => {
    const roomType = String(room?.roomType || '').toLowerCase();
    const roomName = String(
        room?.name || room?.roomName || ''
    ).toLowerCase();

    return (
        roomType.includes('bathroom') ||
        roomType.includes('washroom') ||
        roomName.includes('bathroom') ||
        roomName.includes('washroom')
    );
};

export default function WallOpeningRow({
    wall,
    room,
    availableRooms = [],
    availableWallCodes = ['W1', 'W2', 'W3', 'W4'],
    onToggleOption,
    onChangeSharedWith,
    onChangeSharedWithWall,
    onChangeSharedWithRooms,
    onChangeSharedLength,
    onChangeOpenWall,
    onChangeLength,
    onChangeOpening,
    pillars,
    setPillars,
    beams,
    setBeams,
    onRemovePillar,
    onRemoveBeam,
}) {
    const label = getWallLabel(wall.code);

    const doors = Array.isArray(wall.doors)
        ? wall.doors
        : [];

    const windows = Array.isArray(wall.windows)
        ? wall.windows
        : [];
        
    const legacyEntries = wall.sharedWith
        ? [{
            id: `legacy-${wall.id}`,
            roomName: wall.sharedWith,
            wallCode: wall.sharedWithWall || '',
            sharedLength: '',
            otherSharedLength: null,
            isOpen: false,
        }]
        : [];

    const sharedEntries = Array.isArray(wall.sharedWithRooms)
        ? wall.sharedWithRooms
        : legacyEntries;

    const wallLength = Number(wall.length) || 0;

    // Calculate this room's total allocated shared length.
    const totalShared = sharedEntries.reduce(
        (sum, entry) =>
            sum + (Number(entry.sharedLength) || 0),
        0
    );

    const remaining = Math.max(
        0,
        wallLength - totalShared
    );

    const fullyAssigned =
        wallLength > 0 &&
        Math.abs(totalShared - wallLength) < 0.001;

    const exceedsWallLength =
        totalShared > wallLength + 0.001;

    const updateOpening = (kind, id, key, value) =>
        onChangeOpening?.(wall.id, kind, id, key, value);

    const addOpening = (kind) =>
        onChangeOpening?.(wall.id, kind, null, 'add');

    const removeOpening = (kind, id) =>
        onChangeOpening?.(wall.id, kind, id, 'remove');

    const updateSharedEntry = (entryId, key, value) => {
        const updated = sharedEntries.map((entry) =>
            entry.id === entryId
                ? { ...entry, [key]: value }
                : entry
        );

        onChangeSharedWithRooms?.(wall.id, updated);
    };

    const addSharedEntry = () => {
        onChangeSharedWithRooms?.(wall.id, [
            ...sharedEntries,
            makeSharedEntry(),
        ]);
    };

    const removeSharedEntry = (entryId) => {
        const updated = sharedEntries.filter(
            (entry) => entry.id !== entryId
        );

        onChangeSharedWithRooms?.(wall.id, updated);
    };

    const getConnectedRoom = (entry) =>
        availableRooms.find(
            (item) =>
                item.name === entry.roomName ||
                item.roomName === entry.roomName
        );

    const isBathroomEntry = (entry) => {
        const connectedRoom = getConnectedRoom(entry);

        return (
            isBathroomRoom(room) ||
            isBathroomRoom(connectedRoom) ||
            isBathroomRoom({
                name: entry.roomName,
                roomType: entry.roomType,
            })
        );
    };

    return (
        <article
            className={`rounded-xl border p-3 transition ${
                wall.sharedWall
                    ? 'border-blue-300 bg-sky-50/60'
                    : 'border-slate-200 bg-white'
            }`}
        >
            {/* WALL HEADER */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold text-slate-900">
                    {label}
                </h3>

                <div className="rounded-md bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-500">
                    Length: {wall.length} ft
                </div>
            </div>

            {/* WALL OPTIONS */}
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                {[
                    ['door', 'Door'],
                    ['window', 'Window'],
                    ['sharedWall', 'Shared Wall'],
                    ['pillar', 'Pillar'],
                    ['beam', 'Beam'],
                ].map(([key, text]) => (
                    <label
                        key={key}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[10px] font-medium text-slate-600"
                    >
                        <input
                            type="checkbox"
                            checked={Boolean(wall[key])}
                            onChange={() =>
                                onToggleOption(wall.id, key)
                            }
                            className="h-3 w-3 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        {text}
                    </label>
                ))}

                <label className="ml-auto flex items-center gap-1 text-[10px] text-slate-500">
                    Length
                    <input
                        type="number"
                        min="1"
                        step="0.5"
                        value={wall.length}
                        onChange={(e) =>
                            onChangeLength(
                                wall.id,
                                e.target.value
                            )
                        }
                        className="h-7 w-14 rounded border border-slate-200 bg-white px-1.5 text-right text-[10px] font-bold text-slate-800"
                    />
                    ft
                </label>
            </div>

            {/* DOORS */}
            {wall.door && (
                <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2">
                    <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase tracking-wide text-blue-700">
                            Doors ({doors.length})
                        </span>

                        <button
                            type="button"
                            onClick={() => addOpening('door')}
                            className="text-[10px] font-bold text-blue-700"
                        >
                            <Plus className="mr-0.5 inline h-3 w-3" />
                            Add another door
                        </button>
                    </div>

                    {doors.map((door, index) => (
                        <div
                            key={door.id}
                            className="mb-1.5 flex items-center gap-1.5"
                        >
                            <select
                                className={input}
                                value={door.size ?? ''}
                                onChange={(e) =>
                                    updateOpening(
                                        'door',
                                        door.id,
                                        'size',
                                        e.target.value
                                    )
                                }
                            >
                                <option value="">Select door size</option>
                                {doorSizes.map((size) => (
                                    <option key={size} value={size}>
                                        {`D${index + 1} · ${size.replace(' x ', '′ × ')}′`}
                                    </option>
                                ))}
                            </select>

                            <button
                                type="button"
                                onClick={() =>
                                    removeOpening('door', door.id)
                                }
                                className="rounded-md p-2 text-red-400 hover:bg-red-50 hover:text-red-600"
                                title="Remove door"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* WINDOWS */}
            {wall.window && (
                <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2">
                    <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase tracking-wide text-blue-700">
                            Windows ({windows.length})
                        </span>

                        <button
                            type="button"
                            onClick={() => addOpening('window')}
                            className="text-[10px] font-bold text-blue-700"
                        >
                            <Plus className="mr-0.5 inline h-3 w-3" />
                            Add another window
                        </button>
                    </div>

                    {windows.map((window, index) => (
                        <div
                            key={window.id}
                            className="mb-1.5 flex items-center gap-1.5"
                        >
                            <select
                                className={input}
                                value={window.size ?? ''}
                                onChange={(e) =>
                                    updateOpening(
                                        'window',
                                        window.id,
                                        'size',
                                        e.target.value
                                    )
                                }
                            >
                                <option value="">Select window size</option>
                                {windowSizes.map((size) => (
                                    <option key={size} value={size}>
                                        {`W${index + 1} · ${size.replace(' x ', '′ × ')}′`}
                                    </option>
                                ))}
                            </select>

                            <button
                                type="button"
                                onClick={() =>
                                    removeOpening('window', window.id)
                                }
                                className="rounded-md p-2 text-red-400 hover:bg-red-50 hover:text-red-600"
                                title="Remove window"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* SHARED WALL CONFIGURATION */}
            {wall.sharedWall && (
                <div className="mt-2 rounded-lg border border-blue-200 bg-white p-2.5">

                    {/* COMMON THICKNESS */}
                    <div className="mb-2 text-[10px] font-extrabold uppercase tracking-wide text-blue-700">
                        Shared wall thickness
                    </div>

                    <div className="mb-3 flex flex-wrap gap-4 text-[10px] font-medium text-slate-600">
                        <label className="flex items-center gap-1">
                            <input
                                type="radio"
                                name={`${wall.id}-thickness`}
                                checked={
                                    String(wall.sharedThickness || '9') === '9'
                                }
                                onChange={() =>
                                    onChangeOpening?.(
                                        wall.id,
                                        'shared',
                                        null,
                                        'thickness',
                                        '9'
                                    )
                                }
                            />
                            9 inch
                        </label>

                        <label className="flex items-center gap-1">
                            <input
                                type="radio"
                                name={`${wall.id}-thickness`}
                                checked={
                                    String(wall.sharedThickness || '9') === '4.5'
                                }
                                onChange={() =>
                                    onChangeOpening?.(
                                        wall.id,
                                        'shared',
                                        null,
                                        'thickness',
                                        '4.5'
                                    )
                                }
                            />
                            4.5 inch
                        </label>
                    </div>

                    {/* CONNECTED ROOMS */}
                    <div className="mb-2 flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase tracking-wide text-blue-700">
                            Shared connections ({sharedEntries.length})
                        </span>
                    </div>

                    <div className="space-y-2">
                        {sharedEntries.map((entry, index) => {
                            const bathroomConnection =
                                isBathroomEntry(entry);

                            return (
                                <div
                                    key={
                                        entry.id ||
                                        `${wall.id}-shared-${index}`
                                    }
                                    className="rounded-lg border border-slate-200 bg-white p-2.5"
                                >
                                    <div className="mb-2 flex items-center justify-between">
                                        <span className="text-[10px] font-extrabold text-slate-600">
                                            Connection {index + 1}
                                        </span>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                removeSharedEntry(entry.id)
                                            }
                                            className="rounded-md bg-red-50 p-2 text-red-500 hover:bg-red-100"
                                            title="Remove shared room"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    </div>

                                    {/* CONNECTED ROOM */}
                                    <label className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                                        <Home className="h-3 w-3" />
                                        Shared with room
                                    </label>

                                    <select
                                        className={input}
                                        value={entry.roomName || ''}
                                        onChange={(e) =>
                                            updateSharedEntry(
                                                entry.id,
                                                'roomName',
                                                e.target.value
                                            )
                                        }
                                    >
                                        <option value="">
                                            Select room
                                        </option>

                                        {availableRooms
                                            .filter(
                                                (item) =>
                                                    item.name !== room.name
                                            )
                                            .map((item) => (
                                                <option
                                                    key={
                                                        item.id ||
                                                        item.name
                                                    }
                                                    value={item.name}
                                                >
                                                    {item.name}
                                                </option>
                                            ))}
                                    </select>

                                    {/* CONNECTED WALL */}
                                    <div className="mt-2">
                                        <label className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                                            <ArrowLeftRight className="h-3 w-3" />
                                            Connected wall
                                        </label>

                                        <select
                                            className={input}
                                            value={entry.wallCode || ''}
                                            disabled={!entry.roomName}
                                            onChange={(e) =>
                                                updateSharedEntry(
                                                    entry.id,
                                                    'wallCode',
                                                    e.target.value
                                                )
                                            }
                                        >
                                            <option value="">
                                                Select wall
                                            </option>

                                            {availableWallCodes.map(
                                                (code) => (
                                                    <option
                                                        key={code}
                                                        value={code}
                                                    >
                                                        {getWallLabel(code)}
                                                    </option>
                                                )
                                            )}
                                        </select>
                                    </div>

                                    {/* THIS CONNECTION'S SHARED LENGTH */}
                                    <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50/40 p-2.5">
                                        <label className="mb-1 block text-[10px] font-semibold text-blue-700">
                                            This connection's shared length
                                        </label>

                                        <div className="relative">
                                            <input
                                                type="number"
                                                min="0.01"
                                                max={
                                                    wallLength || undefined
                                                }
                                                step="0.5"
                                                className={`${input} pr-10`}
                                                value={
                                                    entry.sharedLength ?? ''
                                                }
                                                onChange={(e) =>
                                                    onChangeSharedLength?.(
                                                        wall.id,
                                                        entry.roomName,
                                                        entry.wallCode,
                                                        e.target.value
                                                    )
                                                }
                                            />

                                            <span className="absolute right-2.5 top-2 text-[10px] text-slate-400">
                                                ft
                                            </span>
                                        </div>
                                    </div>

                                    {/* OPEN WALL */}
                                    {!bathroomConnection && (
                                        <label className="mt-2 flex cursor-pointer items-center gap-2 rounded-lg border border-blue-100 bg-blue-50/40 p-2.5 text-[10px] font-semibold text-slate-700">
                                            <input
                                                type="checkbox"
                                                checked={Boolean(entry.isOpen)}
                                                onChange={(e) =>
                                                    onChangeOpenWall?.(
                                                        wall.id,
                                                        entry.roomName,
                                                        entry.wallCode,
                                                        e.target.checked
                                                    )
                                                }
                                                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                            />
                                            Open Wall (no wall between these rooms)
                                        </label>
                                    )}

                                    {bathroomConnection && (
                                        <p className="mt-2 text-[10px] text-slate-400">
                                            Bathroom connections are always solid.
                                        </p>
                                    )}

                                    {/* PARTNER LENGTH DISPLAY */}
                                    {entry.otherSharedLength !== null &&
                                        entry.otherSharedLength !== undefined &&
                                        entry.otherSharedLength !== '' && (
                                            <p className="mt-2 text-[10px] text-slate-500">
                                                {entry.roomName}'s saved shared length:{' '}
                                                {entry.otherSharedLength} ft
                                            </p>
                                        )}
                                </div>
                            );
                        })}
                    </div>

                    {/* SHARED LENGTH SUMMARY */}
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 text-[10px]">
                        <span className="text-slate-500">
                            Your shared total: {totalShared.toFixed(2)} ft of {wallLength} ft
                        </span>

                        <strong
                            className={
                                exceedsWallLength
                                    ? 'text-red-600'
                                    : fullyAssigned
                                        ? 'text-emerald-600'
                                        : 'text-slate-500'
                            }
                        >
                            {exceedsWallLength
                                ? 'Exceeds wall length'
                                : fullyAssigned
                                    ? 'Fully assigned'
                                    : `${remaining.toFixed(2)} ft remaining`}
                        </strong>
                    </div>

                    <button
                        type="button"
                        onClick={addSharedEntry}
                        className="mt-2 flex h-9 w-full items-center justify-center rounded-lg border border-slate-200 text-[10px] font-bold text-blue-600 hover:bg-blue-50"
                    >
                        <Plus className="mr-1 h-3 w-3" />
                        Add another room
                    </button>
                </div>
            )}

            {/* PILLARS AND BEAMS */}
            {(wall.pillar || wall.beam) && (
                <PillarBeamConfiguration
                    wall={wall}
                    room={room}
                    pillars={pillars}
                    setPillars={setPillars}
                    beams={beams}
                    setBeams={setBeams}
                    onRemovePillar={onRemovePillar}
                    onRemoveBeam={onRemoveBeam}
                />
            )}
        </article>
    );
}
