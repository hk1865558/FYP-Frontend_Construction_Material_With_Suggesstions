
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    Home,
    ChevronDown,
    ArrowLeft,
    ArrowRight
} from 'lucide-react';
import api from '../../../services/api';

// 1. Flooring and skirting
const FLOOR_OPTIONS = [
    '',
    'Marble (local)',
    "Tile 2' × 2'",
    "Tile 1' × 1' anti-skid"
];

const SKIRTING_OPTIONS = [
    '',
    'Same as floor',
    'Marble (local)',
    "Tile 2' × 2'",
    "Tile 1' × 1' anti-skid"
];

// 2. Wall tiles
const WALL_TILE_OPTIONS = [
    '',
    '8" × 12"',
    '12" × 18"'
];

// 3. Paint
const PAINT_OPTIONS = [
    '',
    'Emulsion',
    'Distemper'
];

// 4. Doors and windows
const DOOR_OPTIONS = [
    '',
    'Wood',
    'Aluminium'
];

const DOOR_PAINT_OPTIONS = [
    '',
    'Polish',
    'Powder coat',
    'Duco paint'
];

const WINDOW_OPTIONS = [
    '',
    'Aluminium',
    'Wood'
];

const WINDOW_PAINT_OPTIONS = [
    '',
    'Powder coat',
    'Polish',
    'Duco paint'
];

// Room data

const blankRoom = (room) => ({
    roomId: room.roomId,
    roomName: room.roomName,
    roomType: room.roomType,
    length: room.length,
    width: room.width,

    flooringMaterial: room.flooringMaterial || '',
    skirtingMaterial: room.skirtingMaterial || '',

    // Wall tiles
    wallTileMaterial: room.wallTileMaterial || '',
    wallTileHeight:
        room.wallTileHeight == null
            ? ''
            : String(room.wallTileHeight),

    plasterRequired: room.plasterRequired ?? false,
    plasterHeight: room.plasterHeight ?? '',

    ceilingType: room.ceilingType || '',
    wallPaint: room.wallPaint || '',

    doorMaterial: room.doorMaterial || '',
    doorPaint: room.doorPaint || '',

    windowMaterial: room.windowMaterial || '',
    windowPaint: room.windowPaint || '',
    windowGrid: room.windowGrid ?? null,
    glassType: room.glassType || ''
});

// Reusable dropdown
function SelectField({
    label,
    value,
    options,
    onChange
}) {
    return (
        <label className="block min-w-0">
            <span className="mb-1 block text-[11px] font-medium text-slate-500">
                {label}
            </span>

            <span className="relative block">
                <select
                    value={value ?? ''}
                    onChange={e => onChange(e.target.value)}
                    className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 pr-8 text-xs text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                >
                    {options.map(option => (
                        <option
                            key={option || '__empty'}
                            value={option}
                        >
                            {option || 'Select...'}
                        </option>
                    ))}
                </select>

                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </span>
        </label>
    );
}

// Reusable section
function Section({
    number,
    title,
    children,
    unit
}) {
    return (
        <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
                        {number}
                    </span>

                    <h2 className="text-xs font-bold text-slate-800">
                        {title}
                    </h2>
                </div>

                {unit && (
                    <span className="text-[9px] text-slate-400">
                        {unit}
                    </span>
                )}
            </div>

            {children}
        </section>
    );
}

// Apply to all checkbox
function ApplyToAllCheckbox({
    checked,
    onChange
}) {
    return (
        <label className="mb-3 flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 text-[11px] text-slate-600">
            <input
                type="checkbox"
                checked={checked}
                onChange={e => onChange(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />

            Apply to all rooms
        </label>
    );
}

// Individual room card
function RoomCard({
    room,
    children
}) {
    const area =
        Number(room.length) > 0 &&
        Number(room.width) > 0
            ? `${room.length} × ${room.width} ft · ${(
                Number(room.length) * Number(room.width)
            ).toFixed(0)} sqft`
            : '';

    return (
        <div className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">
                    {room.roomName}
                </span>

                {area && (
                    <span className="text-[9px] text-slate-400">
                        {area}
                    </span>
                )}
            </div>

            {children}
        </div>
    );
}

// Only bathrooms and kitchens get wall tiles
function isBathroomOrKitchen(room) {
    const value = `${room.roomName || ''} ${room.roomType || ''}`.toLowerCase();

    return (
        value.includes('bath') ||
        value.includes('kitchen')
    );
}

export default function FloorFinishingPage({
    floorNumber
}) {
    const navigate = useNavigate();
    const location = useLocation();

    const state = location.state || {};
    const designId = Number(state.designId || state.id);

    const floorName =
        floorNumber === 0
            ? 'Ground Floor'
            : 'First Floor';

    const backPath =
        floorNumber === 0
            ? '/architect/house-construction-boq'
            : '/architect/ground-floor-finishing';

    const nextPath = floorNumber === 0
        ? '/architect/ground-floor-finishing-part2'
        : '/architect/first-floor-finishing-part2';

    const [floorId, setFloorId] = useState(
        state.floorId ||
        (floorNumber === 0
            ? state.groundFloorId
            : state.firstFloorId) ||
        null
    );

    const [wallHeight, setWallHeight] = useState('');
    const [defaultWallThickness, setDefaultWallThickness] = useState('');

    const [rooms, setRooms] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [message, setMessage] = useState('');
    const [error, setError] = useState(false);

    // Independent Apply-to-all checkboxes
    const [applyFlooring, setApplyFlooring] = useState(false);
    const [applyPaint, setApplyPaint] = useState(false);
    const [applyDoors, setApplyDoors] = useState(false);

    // Common flooring and skirting
    const [commonFlooring, setCommonFlooring] = useState('');
    const [commonSkirting, setCommonSkirting] = useState('');

    // Common paint
    const [commonPaint, setCommonPaint] = useState('');

    // Common doors and windows
    const [commonDoor, setCommonDoor] = useState('');
    const [commonDoorPaint, setCommonDoorPaint] = useState('');
    const [commonWindow, setCommonWindow] = useState('');
    const [commonWindowPaint, setCommonWindowPaint] = useState('');

    // Load saved finishing information
    useEffect(() => {
        let active = true;

        const load = async () => {
            if (!designId) {
                setError(true);
                setMessage(
                    'Design ID is missing. Return to House Construction BOQ and try again.'
                );
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError(false);
                setMessage('');

                const response = await api.get(
                    `/architect/designs/${designId}/floors/${floorNumber}/finishing`
                );

                if (!response.data?.success) {
                    throw new Error(
                        response.data?.message ||
                        'Unable to load finishing data.'
                    );
                }

                if (!active) return;

                const settings = response.data.settings || {};

                const loadedRooms = (
                    response.data.rooms || []
                ).map(blankRoom);

                setFloorId(
                    settings.floorId ||
                    state.floorId ||
                    (floorNumber === 0
                        ? state.groundFloorId
                        : state.firstFloorId) ||
                    null
                );
                setWallHeight(settings.wallHeight ?? '');
                setDefaultWallThickness(
                    settings.defaultWallThickness ?? ''
                );

                setRooms(loadedRooms);

                // Never automatically apply one room's values
                // to other rooms when loading saved data.
                setApplyFlooring(false);
                setApplyPaint(false);
                setApplyDoors(false);

                setCommonFlooring(
                    loadedRooms[0]?.flooringMaterial || ''
                );

                setCommonSkirting(
                    loadedRooms[0]?.skirtingMaterial || ''
                );

                setCommonPaint(
                    loadedRooms[0]?.wallPaint || ''
                );

                setCommonDoor(
                    loadedRooms[0]?.doorMaterial || ''
                );

                setCommonDoorPaint(
                    loadedRooms[0]?.doorPaint || ''
                );

                setCommonWindow(
                    loadedRooms[0]?.windowMaterial || ''
                );

                setCommonWindowPaint(
                    loadedRooms[0]?.windowPaint || ''
                );
            } catch (e) {
                if (!active) return;

                setError(true);
                setMessage(
                    e.response?.data?.message ||
                    e.message ||
                    'Unable to load finishing data.'
                );
            } finally {
                if (active) setLoading(false);
            }
        };

        load();

        return () => {
            active = false;
        };
    }, [designId, floorNumber]);

    const roomCount = rooms.length;

    // Update individual room or all rooms
    // depending on the active section checkbox.
    const updateRoom = (
        roomId,
        field,
        value
    ) => {
        const flooringFields = [
            'flooringMaterial',
            'skirtingMaterial'
        ];

        const paintFields = [
            'wallPaint'
        ];

        const doorFields = [
            'doorMaterial',
            'doorPaint',
            'windowMaterial',
            'windowPaint'
        ];

        const applyToAll =
            (
                applyFlooring &&
                flooringFields.includes(field)
            ) ||
            (
                applyPaint &&
                paintFields.includes(field)
            ) ||
            (
                applyDoors &&
                doorFields.includes(field)
            );

        setRooms(prev =>
            prev.map(room => {
                if (
                    applyToAll ||
                    room.roomId === roomId
                ) {
                    return {
                        ...room,
                        [field]: value
                    };
                }

                return room;
            })
        );
    };

    // Update all rooms on the current floor
    const updateAll = (fields) => {
        setRooms(prev =>
            prev.map(room => ({
                ...room,
                ...fields
            }))
        );
    };

    // =========================================
    // 1. FLOORING AND SKIRTING
    // =========================================

    const toggleFlooring = (checked) => {
        setApplyFlooring(checked);

        if (!checked || rooms.length === 0) return;

        const firstRoom = rooms[0];

        const fields = {
            flooringMaterial:
                firstRoom.flooringMaterial || '',

            skirtingMaterial:
                firstRoom.skirtingMaterial || ''
        };

        setCommonFlooring(fields.flooringMaterial);
        setCommonSkirting(fields.skirtingMaterial);

        updateAll(fields);
    };

    const changeCommonFlooring = (value) => {
        setCommonFlooring(value);

        if (applyFlooring) {
            updateAll({
                flooringMaterial: value
            });
        }
    };

    const changeCommonSkirting = (value) => {
        setCommonSkirting(value);

        if (applyFlooring) {
            updateAll({
                skirtingMaterial: value
            });
        }
    };

    // =========================================
    // 3. PAINT
    // =========================================

    const togglePaint = (checked) => {
        setApplyPaint(checked);

        if (!checked || rooms.length === 0) return;

        const paint = rooms[0].wallPaint || '';

        setCommonPaint(paint);

        updateAll({
            wallPaint: paint
        });
    };

    const changeCommonPaint = (value) => {
        setCommonPaint(value);

        if (applyPaint) {
            updateAll({
                wallPaint: value
            });
        }
    };

    // =========================================
    // 4. DOORS AND WINDOWS
    // =========================================

    const toggleDoors = (checked) => {
        setApplyDoors(checked);

        if (!checked || rooms.length === 0) return;

        const firstRoom = rooms[0];

        const fields = {
            doorMaterial:
                firstRoom.doorMaterial || '',

            doorPaint:
                firstRoom.doorPaint || '',

            windowMaterial:
                firstRoom.windowMaterial || '',

            windowPaint:
                firstRoom.windowPaint || ''
        };

        setCommonDoor(fields.doorMaterial);
        setCommonDoorPaint(fields.doorPaint);
        setCommonWindow(fields.windowMaterial);
        setCommonWindowPaint(fields.windowPaint);

        updateAll(fields);
    };

    const changeCommonDoorField = (
        field,
        value
    ) => {
        const setters = {
            doorMaterial: setCommonDoor,
            doorPaint: setCommonDoorPaint,
            windowMaterial: setCommonWindow,
            windowPaint: setCommonWindowPaint
        };

        setters[field](value);

        if (applyDoors) {
            updateAll({
                [field]: value
            });
        }
    };

    // =========================================
    // SAVE AND CONTINUE
    // =========================================


const handleSaveNext = async () => {
    if (!designId) {
        setError(true);
        setMessage('Design ID is missing.');
        return;
    }

    if (!floorId) {
        setError(true);
        setMessage(`${floorName} Floor ID could not be verified.`);
        return;
    }

    if (rooms.length === 0) {
        setError(true);
        setMessage('No rooms found. Please add rooms before continuing.');
        return;
    }

    // Validate every room before saving.
    for (const room of rooms) {
        const requiredFields = [
            { field: 'flooringMaterial', label: 'Floor material' },
            { field: 'skirtingMaterial', label: 'Skirting material' },
            { field: 'wallPaint', label: 'Wall paint' },
            { field: 'doorMaterial', label: 'Door material' },
            { field: 'doorPaint', label: 'Door paint' },
            { field: 'windowMaterial', label: 'Window material' },
            { field: 'windowPaint', label: 'Window paint' }
        ];

        for (const item of requiredFields) {
            if (!String(room[item.field] ?? '').trim()) {
                setError(true);
                setMessage(
                    `${item.label} is required for ${room.roomName}.`
                );
                return;
            }
        }

        // Wall tiles and height are compulsory
        // only for bathrooms and kitchens.
        if (isBathroomOrKitchen(room)) {
            if (!String(room.wallTileMaterial ?? '').trim()) {
                setError(true);
                setMessage(
                    `Wall tile material is required for ${room.roomName}.`
                );
                return;
            }

            if (
                room.wallTileHeight === '' ||
                !Number.isFinite(Number(room.wallTileHeight)) ||
                Number(room.wallTileHeight) <= 0
            ) {
                setError(true);
                setMessage(
                    `Enter a valid wall tile height for ${room.roomName}.`
                );
                return;
            }
        }
    }

    try {
        setSaving(true);
        setMessage('');
        setError(false);

    
const payloadRooms = rooms.map(room => ({
    ...room,

    wallTileMaterial: room.wallTileMaterial || '',

    wallTileHeight:
        room.wallTileHeight === '' ||
        room.wallTileHeight == null
            ? null
            : Number(room.wallTileHeight),

    windowPaint: room.windowPaint || ''
}));

        // Save finishing information to the database.
        const response = await api.put(
            `/architect/designs/${designId}/floors/${floorNumber}/finishing`,
            {
                wallHeight,
                defaultWallThickness,
                rooms: payloadRooms
            }
        );

        // Do not navigate unless the API confirms success.
        if (!response.data?.success) {
            throw new Error(
                response.data?.message ||
                'Unable to save finishing details.'
            );
        }

        // Navigate only after successful saving.
        navigate(nextPath, {
            state: {
                ...state,
                designId,
                floorId,

                ...(floorNumber === 0
                    ? { groundFloorId: floorId }
                    : { firstFloorId: floorId })
            }
        });

    } catch (e) {
        setError(true);
        setMessage(
            e.response?.data?.message ||
            e.message ||
            'Unable to save finishing details.'
        );
    } finally {
        setSaving(false);
    }
};

    // =========================================
    // SCREEN
    // =========================================

    return (
        <div className="flex min-h-full flex-col gap-4 pb-3">

            {/* Floor heading */}
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100">
                        <Home className="h-5 w-5 text-slate-700" />
                    </div>

                    <div className="text-xs font-bold text-slate-800">
                        {floorName}
                    </div>
                </div>
            </div>

            {/* Loading */}
            {loading ? (
                <div className="rounded-xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500">
                    Loading {floorName} rooms...
                </div>
            ) : roomCount === 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
                    No rooms were found for this floor in Add Design.
                    Save the floor rooms and dimensions before configuring finishing.
                </div>
            ) : (
                <>
                    {/* ================================= */}
                    {/* 1. FLOORING AND SKIRTING */}
                    {/* ================================= */}

                    <Section
                        number="1"
                        title="Flooring and skirting"
                        unit="sq ft / ft"
                    >
                        <ApplyToAllCheckbox
                            checked={applyFlooring}
                            onChange={toggleFlooring}
                        />

                        {applyFlooring ? (
                            // Collapsed room view:
                            // one common card for all rooms.
                            <div className="rounded-lg border border-slate-200 p-3">
                                <div className="mb-2 text-xs font-bold text-slate-700">
                                    All {roomCount} rooms
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <SelectField
                                        label="Floor"
                                        value={commonFlooring}
                                        options={FLOOR_OPTIONS}
                                        onChange={changeCommonFlooring}
                                    />

                                    <SelectField
                                        label="Skirting"
                                        value={commonSkirting}
                                        options={SKIRTING_OPTIONS}
                                        onChange={changeCommonSkirting}
                                    />
                                </div>
                            </div>
                        ) : (
                            // Expanded room view
                            <div className="space-y-3">
                                {rooms.map(room => (
                                    <RoomCard
                                        key={room.roomId}
                                        room={room}
                                    >
                                        <div className="grid grid-cols-2 gap-2">
                                            <SelectField
                                                label="Floor"
                                                value={room.flooringMaterial}
                                                options={FLOOR_OPTIONS}
                                                onChange={value =>
                                                    updateRoom(
                                                        room.roomId,
                                                        'flooringMaterial',
                                                        value
                                                    )
                                                }
                                            />

                                            <SelectField
                                                label="Skirting"
                                                value={room.skirtingMaterial}
                                                options={SKIRTING_OPTIONS}
                                                onChange={value =>
                                                    updateRoom(
                                                        room.roomId,
                                                        'skirtingMaterial',
                                                        value
                                                    )
                                                }
                                            />
                                        </div>
                                    </RoomCard>
                                ))}
                            </div>
                        )}
                    </Section>

                    {/* ================================= */}
                    {/* 2. WALL TILES */}
                    {/* ================================= */}

                    <Section
                        number="2"
                        title="Wall tiles (bathrooms and kitchen)"
                        unit="sq ft"
                    >
                        <div className="space-y-3">
                            {rooms
                                .filter(isBathroomOrKitchen)
                                .map(room => (
                                    <RoomCard
                                        key={room.roomId}
                                        room={room}
                                    >
                                        <div className="grid grid-cols-2 gap-2">
                                            <SelectField
                                                label="Wall tile"
                                                value={room.wallTileMaterial}
                                                options={WALL_TILE_OPTIONS}
                                                onChange={value =>
                                                    updateRoom(
                                                        room.roomId,
                                                        'wallTileMaterial',
                                                        value
                                                    )
                                                }
                                            />

                                            <label className="block min-w-0">
                                                <span className="mb-1 block text-[11px] font-medium text-slate-500">
                                                    Height (ft)
                                                </span>

                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="0.1"
                                                    value={room.wallTileHeight}
                                                    onChange={e =>
                                                        updateRoom(
                                                            room.roomId,
                                                            'wallTileHeight',
                                                            e.target.value
                                                        )
                                                    }
                                                    placeholder="Height"
                                                    className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-blue-400"
                                                />
                                            </label>
                                        </div>
                                    </RoomCard>
                                ))}

                            {rooms.filter(isBathroomOrKitchen).length === 0 && (
                                <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
                                    No bathroom or kitchen rooms were found on this floor.
                                </p>
                            )}
                        </div>
                    </Section>

                    {/* ================================= */}
                    {/* 3. PAINT */}
                    {/* ================================= */}

                    <Section
                        number="3"
                        title="Paint"
                        unit="sq ft / ft"
                    >
                        <ApplyToAllCheckbox
                            checked={applyPaint}
                            onChange={togglePaint}
                        />

                        {applyPaint ? (
                            // Collapsed room view
                            <div className="rounded-lg border border-slate-200 p-3">
                                <div className="mb-2 text-xs font-bold text-slate-700">
                                    All {roomCount} rooms
                                </div>

                                <SelectField
                                    label="Paint (choose one)"
                                    value={commonPaint}
                                    options={PAINT_OPTIONS}
                                    onChange={changeCommonPaint}
                                />
                            </div>
                        ) : (
                            // Expanded room view
                            <div className="space-y-3">
                                {rooms.map(room => (
                                    <RoomCard
                                        key={room.roomId}
                                        room={room}
                                    >
                                        <SelectField
                                            label="Paint (choose one)"
                                            value={room.wallPaint}
                                            options={PAINT_OPTIONS}
                                            onChange={value =>
                                                updateRoom(
                                                    room.roomId,
                                                    'wallPaint',
                                                    value
                                                )
                                            }
                                        />
                                    </RoomCard>
                                ))}
                            </div>
                        )}
                    </Section>

                    {/* ================================= */}
                    {/* 4. DOORS AND WINDOWS */}
                    {/* ================================= */}

                    <Section
                        number="4"
                        title="Doors and windows"
                        unit="nos / sq ft"
                    >
                        <ApplyToAllCheckbox
                            checked={applyDoors}
                            onChange={toggleDoors}
                        />

                        {applyDoors ? (
                            // Collapsed room view
                            <div className="rounded-lg border border-slate-200 p-3">
                                <div className="mb-2 text-xs font-bold text-slate-700">
                                    All {roomCount} rooms
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <SelectField
                                        label="Door"
                                        value={commonDoor}
                                        options={DOOR_OPTIONS}
                                        onChange={value =>
                                            changeCommonDoorField(
                                                'doorMaterial',
                                                value
                                            )
                                        }
                                    />

                                    <SelectField
                                        label="Door paint"
                                        value={commonDoorPaint}
                                        options={DOOR_PAINT_OPTIONS}
                                        onChange={value =>
                                            changeCommonDoorField(
                                                'doorPaint',
                                                value
                                            )
                                        }
                                    />

                                    <SelectField
                                        label="Window"
                                        value={commonWindow}
                                        options={WINDOW_OPTIONS}
                                        onChange={value =>
                                            changeCommonDoorField(
                                                'windowMaterial',
                                                value
                                            )
                                        }
                                    />

                                    <SelectField
                                        label="Window paint"
                                        value={commonWindowPaint}
                                        options={WINDOW_PAINT_OPTIONS}
                                        onChange={value =>
                                            changeCommonDoorField(
                                                'windowPaint',
                                                value
                                            )
                                        }
                                    />
                                </div>
                            </div>
                        ) : (
                            // Expanded room view
                            <div className="space-y-3">
                                {rooms.map(room => (
                                    <RoomCard
                                        key={room.roomId}
                                        room={room}
                                    >
                                        <div className="grid grid-cols-2 gap-2">
                                            <SelectField
                                                label="Door"
                                                value={room.doorMaterial}
                                                options={DOOR_OPTIONS}
                                                onChange={value =>
                                                    updateRoom(
                                                        room.roomId,
                                                        'doorMaterial',
                                                        value
                                                    )
                                                }
                                            />

                                            <SelectField
                                                label="Door paint"
                                                value={room.doorPaint}
                                                options={DOOR_PAINT_OPTIONS}
                                                onChange={value =>
                                                    updateRoom(
                                                        room.roomId,
                                                        'doorPaint',
                                                        value
                                                    )
                                                }
                                            />

                                            <SelectField
                                                label="Window"
                                                value={room.windowMaterial}
                                                options={WINDOW_OPTIONS}
                                                onChange={value =>
                                                    updateRoom(
                                                        room.roomId,
                                                        'windowMaterial',
                                                        value
                                                    )
                                                }
                                            />

                                            <SelectField
                                                label="Window paint"
                                                value={room.windowPaint}
                                                options={WINDOW_PAINT_OPTIONS}
                                                onChange={value =>
                                                    updateRoom(
                                                        room.roomId,
                                                        'windowPaint',
                                                        value
                                                    )
                                                }
                                            />
                                        </div>
                                    </RoomCard>
                                ))}
                            </div>
                        )}
                    </Section>
                </>
            )}

            {/* Messages */}
            {message && (
                <div
                    className={`rounded-lg border px-4 py-3 text-xs ${
                        error
                            ? 'border-red-200 bg-red-50 text-red-700'
                            : 'border-blue-200 bg-blue-50 text-blue-700'
                    }`}
                >
                    {message}
                </div>
            )}

            {/* Navigation */}
            <div className="mt-auto flex items-center justify-between border-t border-slate-200 pt-4">
                <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                        navigate(backPath, {
                            state: {
                                ...state,
                                designId,
                                floorId,
                                ...(floorNumber === 0
                                    ? { groundFloorId: floorId }
                                    : { firstFloorId: floorId })
                            }
                        })
                    }
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 disabled:opacity-50"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                </button>

                <button
                    type="button"
                    disabled={loading || saving || roomCount === 0}
                    onClick={handleSaveNext}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-amber-400 px-6 text-xs font-bold text-white hover:bg-amber-500 disabled:opacity-50"
                >
                    {saving ? 'Saving...' : 'Next'}

                    {!saving && (
                        <ArrowRight className="h-4 w-4" />
                    )}
                </button>
            </div>
        </div>
    );
}
