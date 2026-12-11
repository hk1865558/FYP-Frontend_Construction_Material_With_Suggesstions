import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, ArrowLeft, ArrowRight, ChevronDown } from 'lucide-react';
import api from '../../../services/api';

const CEILING_OPTIONS = [
    '',
    'Plaster & fall ceiling',
    'Gypsum ceiling',
];

const TOILET_OPTIONS = ['', 'Western commode', 'Toilet'];
const BASIN_OPTIONS = ['', 'Wall-mounted', 'Pedestal'];
const SHOWER_OPTIONS = ['', 'Overhead shower', 'Hand shower'];
const BIDET_OPTIONS = ['', 'Standard'];
const TAP_OPTIONS = ['', 'Mixer tap', 'Standard tap'];
const SINK_OPTIONS = ['', 'Double bowl with drainboard', 'Single bowl'];
const PLATFORM_OPTIONS = ['', 'Granite', 'Marble', 'Quartz'];
const CABINET_MATERIAL_OPTIONS = ['', 'Plywood', 'MDF', 'Wood'];
const CABINET_FINISH_OPTIONS = ['', 'Laminate', 'Acrylic', 'Paint'];
const LIGHT_OPTIONS = ['', 'Panel light', 'Downlight', 'LED light'];
const WIRE_OPTIONS = ['', '3/29 (1.5 mm²)', '7/29 (2.5 mm²)'];

// Initial room data
const emptyRoom = room => ({
    roomId: room.RoomID,
    roomName: room.RoomName,
    roomType: room.RoomType,
    length: Number(room.Length) || 0,
    width: Number(room.Width) || 0,

    toiletQuantity: room.ToiletQuantity ?? '',
    toiletType: room.ToiletType || '',
    washBasinQuantity: room.WashBasinQuantity ?? '',
    washBasinType: room.WashBasinType || '',
    showerQuantity: room.ShowerQuantity ?? '',
    showerType: room.ShowerType || '',
    handBidetQuantity: room.HandBidetQuantity ?? '',
    handBidetType: room.HandBidetType || '',
    bathroomTapsQuantity: room.BathroomTapsQuantity ?? '',
    bathroomTapsType: room.BathroomTapsType || '',

    kitchenSinkQuantity: room.KitchenSinkQuantity ?? '',
    kitchenSinkType: room.KitchenSinkType || '',
    kitchenPlatformLength: room.KitchenPlatformLength ?? '',
    kitchenPlatformMaterial: room.KitchenPlatformMaterial || '',
    cabinetBaseLength: room.CabinetBaseLength ?? '',
    cabinetWallLength: room.CabinetWallLength ?? '',
    cabinetMaterial: room.CabinetMaterial || '',
    cabinetFinish: room.CabinetFinish || '',
    kitchenTapsQuantity: room.KitchenTapsQuantity ?? '',
    kitchenTapsType: room.KitchenTapsType || '',

    lights: room.Lights ?? '',
    fans: room.Fans ?? '',
    switches: room.Switches ?? '',
    sockets: room.Sockets ?? '',
    exhaustFans: room.ExhaustFans ?? '',
    lightType: room.LightType || '',
    lightWire: room.LightWire || '',
    socketWire: room.SocketWire || '',

    ceilingType: room.CeilingType || ''
});

// Convert blank numeric values to null
const toNullableNumber = value => {
    if (value === '' || value === null || value === undefined) {
        return null;
    }

    return Number(value);
};

// Validate optional quantities
const isValidOptionalQuantity = value => {
    if (value === '' || value === null || value === undefined) {
        return true;
    }

    const number = Number(value);

    return (
        Number.isFinite(number) &&
        number >= 0 &&
        Number.isInteger(number)
    );
};

// Validate a fitting that has quantity and type
const validateOptionalFitting = (
    room,
    quantityField,
    typeField,
    fittingLabel
) => {
    const quantity = room[quantityField];
    const type = String(room[typeField] ?? '').trim();

    if (!isValidOptionalQuantity(quantity)) {
        return `${fittingLabel} quantity must be a valid non-negative whole number in ${room.roomName}.`;
    }

    const hasQuantity =
        quantity !== '' &&
        quantity !== null &&
        quantity !== undefined &&
        Number(quantity) > 0;

    if (hasQuantity && !type) {
        return `Please select a type for ${fittingLabel} in ${room.roomName}.`;
    }

    if (!hasQuantity && type) {
        return `Please enter a quantity for ${fittingLabel} or clear its selected type in ${room.roomName}.`;
    }

    return '';
};

// Validate all finishing details before saving

const validateFinishingPart2 = rooms => {
    for (const room of rooms) {
        const roomText =
            `${room.roomName || ''} ${room.roomType || ''}`.toLowerCase();

        const isBathroom =
            roomText.includes('bathroom') ||
            roomText.includes('washroom');

        const isKitchen = roomText.includes('kitchen');

        // =========================================
        // 1. BATHROOM FITTINGS
        // =========================================
        if (isBathroom) {
            const bathroomFittings = [
                ['toiletQuantity', 'toiletType', 'Toilet'],
                ['washBasinQuantity', 'washBasinType', 'Wash-basin'],
                ['showerQuantity', 'showerType', 'Shower'],
                ['handBidetQuantity', 'handBidetType', 'Hand bidet'],
                ['bathroomTapsQuantity', 'bathroomTapsType', 'Bathroom taps']
            ];

            for (const [quantityField, typeField, label] of bathroomFittings) {
                const validationError = validateOptionalFitting(
                    room,
                    quantityField,
                    typeField,
                    label
                );

                if (validationError) {
                    return validationError;
                }
            }
        }

        // =========================================
        // 2. KITCHEN FITTINGS
        // =========================================
        if (isKitchen) {

            // Kitchen sink and taps
            const kitchenFittings = [
                ['kitchenSinkQuantity', 'kitchenSinkType', 'Kitchen sink'],
                ['kitchenTapsQuantity', 'kitchenTapsType', 'Kitchen taps']
            ];

            for (const [quantityField, typeField, label] of kitchenFittings) {
                const validationError = validateOptionalFitting(
                    room,
                    quantityField,
                    typeField,
                    label
                );

                if (validationError) {
                    return validationError;
                }
            }

            // -------------------------------------
            // Kitchen platform
            // -------------------------------------
            const platformLength = room.kitchenPlatformLength;

            const platformMaterial =
                String(room.kitchenPlatformMaterial ?? '').trim();

            const hasPlatformLength =
                platformLength !== '' &&
                platformLength !== null &&
                platformLength !== undefined;

            const hasPlatformMaterial = platformMaterial !== '';

            // Platform is enabled if either field has a value.
            const hasPlatform =
                hasPlatformLength || hasPlatformMaterial;

            if (hasPlatform) {
                const length = Number(platformLength);

                if (
                    !hasPlatformLength ||
                    !Number.isFinite(length) ||
                    length <= 0
                ) {
                    return `Enter a valid kitchen platform length greater than zero for ${room.roomName}.`;
                }

                if (!hasPlatformMaterial) {
                    return `Select a kitchen platform top material for ${room.roomName}.`;
                }
            }

            // -------------------------------------
            // Kitchen cabinets
            // -------------------------------------
            const cabinetBase = room.cabinetBaseLength;
            const cabinetWall = room.cabinetWallLength;

            const hasCabinetBase =
                cabinetBase !== '' &&
                cabinetBase !== null &&
                cabinetBase !== undefined;

            const hasCabinetWall =
                cabinetWall !== '' &&
                cabinetWall !== null &&
                cabinetWall !== undefined;

            const cabinetMaterial =
                String(room.cabinetMaterial ?? '').trim();

            const cabinetFinish =
                String(room.cabinetFinish ?? '').trim();

            const hasAnyCabinetDetail =
                hasCabinetBase ||
                hasCabinetWall ||
                cabinetMaterial !== '' ||
                cabinetFinish !== '';

            if (hasAnyCabinetDetail) {
                const baseLength = Number(cabinetBase);
                const wallLength = Number(cabinetWall);

                if (
                    !hasCabinetBase ||
                    !Number.isFinite(baseLength) ||
                    baseLength < 0
                ) {
                    return `Enter a valid cabinet base length for ${room.roomName}.`;
                }

                if (
                    !hasCabinetWall ||
                    !Number.isFinite(wallLength) ||
                    wallLength < 0
                ) {
                    return `Enter a valid cabinet wall length for ${room.roomName}.`;
                }

                if (!cabinetMaterial) {
                    return `Select a cabinet material for ${room.roomName}.`;
                }

                if (!cabinetFinish) {
                    return `Select a cabinet finish for ${room.roomName}.`;
                }
            }
        }

        // =========================================
        // 3. ELECTRICAL QUANTITIES
        // =========================================
        const electricalQuantityFields = [
            ['lights', 'Lights'],
            ['fans', 'Fans'],
            ['switches', 'Switches'],
            ['sockets', 'Sockets'],
            ['exhaustFans', 'Exhaust fans']
        ];

        for (const [field, label] of electricalQuantityFields) {
            if (!isValidOptionalQuantity(room[field])) {
                return `${label} quantity must be a valid non-negative whole number in ${room.roomName}.`;
            }
        }

        // -------------------------------------
        // Light type and wire
        // Required when lights quantity > 0
        // -------------------------------------
        if (Number(room.lights) > 0) {
            if (!String(room.lightType ?? '').trim()) {
                return `Select a light type for ${room.roomName}.`;
            }

            if (!String(room.lightWire ?? '').trim()) {
                return `Select a light wire for ${room.roomName}.`;
            }
        }

        // -------------------------------------
        // Socket wire
        // Required when sockets quantity > 0
        // -------------------------------------
        if (Number(room.sockets) > 0) {
            if (!String(room.socketWire ?? '').trim()) {
                return `Select a socket wire for ${room.roomName}.`;
            }
        }

        // =========================================
        // 4. CEILING
        // Required for every room
        // =========================================
        if (!String(room.ceilingType ?? '').trim()) {
            return `Please select a ceiling type for ${room.roomName}.`;
        }
    }

    return '';
};


function SelectField({ label, value, options, onChange }) {
    return (
        <label className="block min-w-0">
            <span className="mb-1 block text-[10px] font-medium text-slate-500">
                {label}
            </span>

            <span className="relative block">
                <select
                    value={value ?? ''}
                    onChange={e => onChange(e.target.value)}
                    className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white px-2.5 pr-7 text-xs text-slate-700 outline-none focus:border-blue-400"
                >
                    {options.map(option => (
                        <option key={option || 'empty'} value={option}>
                            {option || 'Select...'}
                        </option>
                    ))}
                </select>

                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </span>
        </label>
    );
}

function NumberField({ label, value, onChange, unit }) {
    return (
        <label className="block min-w-0">
            <span className="mb-1 block text-[10px] text-slate-500">
                {label}{unit ? ` (${unit})` : ''}
            </span>

            <input
                type="number"
                min="0"
                step="any"
                value={value ?? ''}
                onChange={e => onChange(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs outline-none focus:border-blue-400"
            />
        </label>
    );
}

function QuantitySelect({
    label,
    quantity,
    type,
    options,
    onQuantity,
    onType
}) {
    return (
        <div className="space-y-2">
            <div className="grid grid-cols-[1fr_68px_auto] items-center gap-2">
                <label className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-slate-700">
                    <input
                        type="checkbox"
                        checked={quantity !== '' && Number(quantity) > 0}
                        onChange={e => {
                            if (e.target.checked) {
                                onQuantity('1');
                            } else {
                                // Unchecked means this fitting is not required
                                onQuantity('');
                                onType('');
                            }
                        }}
                        className="h-4 w-4 accent-blue-600"
                    />

                    <span className="truncate">{label}</span>
                </label>

                <input
                    type="number"
                    min="0"
                    step="1"
                    value={quantity}
                    onChange={e => onQuantity(e.target.value)}
                    className="h-8 w-full rounded-md border border-slate-200 px-2 text-xs"
                />

                <span className="text-[10px] text-slate-400">nos</span>
            </div>

            <SelectField
                label=""
                value={type}
                options={options}
                onChange={onType}
            />
        </div>
    );
}

function Section({ number, title, unit, children }) {
    return (
        <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[10px] text-white">
                        {number}
                    </span>

                    {title}
                </h2>

                {unit && (
                    <span className="text-[10px] text-slate-400">
                        {unit}
                    </span>
                )}
            </div>

            {children}
        </section>
    );
}

export default function FloorFinishingPart2Page({ floorNumber }) {
    const navigate = useNavigate();
    const location = useLocation();
    const state = location.state || {};

    const designId = Number(state.designId || state.id);

    const floorName = floorNumber === 0
        ? 'Ground Floor'
        : 'First Floor';

    const backPath = floorNumber === 0
        ? '/architect/ground-floor-finishing'
        : '/architect/first-floor-finishing';

    const nextPath = floorNumber === 0
        ? '/architect/first-floor-finishing'
        : '/architect/finishing-boq';

    const [floorId, setFloorId] = useState(null);
    const [rooms, setRooms] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [message, setMessage] = useState('');
    const [error, setError] = useState(false);

    const [applyElectrical, setApplyElectrical] = useState(false);
    const [applyCeiling, setApplyCeiling] = useState(false);

    const [commonElectrical, setCommonElectrical] = useState({
        lights: '',
        fans: '',
        switches: '',
        sockets: '',
        exhaustFans: '',
        lightType: '',
        lightWire: '',
        socketWire: ''
    });

    const [commonCeiling, setCommonCeiling] = useState('');

    // Load finishing details
    useEffect(() => {
        let active = true;

        const load = async () => {
            if (!designId) {
                setError(true);
                setMessage('Design ID is missing.');
                setLoading(false);
                return;
            }

            try {
                const response = await api.get(
                    `/architect/designs/${designId}/floors/${floorNumber}/finishing-part2`
                );

                if (!response.data?.success) {
                    throw new Error(
                        response.data?.message ||
                        'Unable to load finishing details.'
                    );
                }

                if (!active) return;

                setFloorId(response.data.floorId || null);

                const loadedRooms = (response.data.rooms || []).map(emptyRoom);

                setRooms(loadedRooms);

                if (loadedRooms.length) {
                    const first = loadedRooms[0];

                    setCommonElectrical({
                        lights: first.lights,
                        fans: first.fans,
                        switches: first.switches,
                        sockets: first.sockets,
                        exhaustFans: first.exhaustFans,
                        lightType: first.lightType,
                        lightWire: first.lightWire,
                        socketWire: first.socketWire
                    });

                    setCommonCeiling(first.ceilingType);
                }
            } catch (e) {
                if (!active) return;

                setError(true);

                setMessage(
                    e.response?.data?.message ||
                    e.message ||
                    'Unable to load finishing details.'
                );
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        load();

        return () => {
            active = false;
        };
    }, [designId, floorNumber]);

    // Update one room
    const updateRoom = (roomId, field, value) => {
        setRooms(previous =>
            previous.map(room =>
                room.roomId === roomId
                    ? { ...room, [field]: value }
                    : room
            )
        );
    };

    // Update all rooms
    const updateAll = fields => {
        setRooms(previous =>
            previous.map(room => ({
                ...room,
                ...fields
            }))
        );
    };

    // Identify bathroom rooms
    const bathroomRooms = useMemo(
        () => rooms.filter(room => {
            const roomText =
                `${room.roomName || ''} ${room.roomType || ''}`.toLowerCase();

            return (
                roomText.includes('bathroom') ||
                roomText.includes('washroom')
            );
        }),
        [rooms]
    );

    // Identify kitchen rooms
    const kitchenRooms = useMemo(
        () => rooms.filter(room => {
            const roomText =
                `${room.roomName || ''} ${room.roomType || ''}`.toLowerCase();

            return roomText.includes('kitchen');
        }),
        [rooms]
    );

    // Calculate total room area
    const totalArea = rooms.reduce(
        (sum, room) => sum + room.length * room.width,
        0
    );

    // Save and navigate only after successful save
 
const handleSaveNext = async () => {
    if (saving) return;

    setMessage('');
    setError(false);

    // ======================================
    // BASIC VALIDATION
    // ======================================

    if (!designId || !Number.isInteger(designId) || designId <= 0) {
        setError(true);
        setMessage('Design ID is missing or invalid. Please reopen your design.');
        return;
    }

    if (!floorId) {
        setError(true);
        setMessage('Floor ID could not be verified. Please reload this page.');
        return;
    }

    if (!rooms || rooms.length === 0) {
        setError(true);
        setMessage('No rooms found for this floor.');
        return;
    }

    // ======================================
    // PREPARE ROOMS FOR SAVING
    // ======================================

    let roomsToSave = rooms.map(room => ({ ...room }));

    // Apply common electrical values to every room
    // when the user selects "Apply the same to all rooms".
    if (applyElectrical) {
        roomsToSave = roomsToSave.map(room => ({
            ...room,
            ...commonElectrical
        }));
    }

    // Apply common ceiling selection to every room.
    if (applyCeiling) {
        roomsToSave = roomsToSave.map(room => ({
            ...room,
            ceilingType: commonCeiling
        }));
    }

    // ======================================
    // VALIDATE FINAL DATA
    // ======================================

    const validationError = validateFinishingPart2(roomsToSave);

    if (validationError) {
        setError(true);
        setMessage(validationError);
        return;
    }

    try {
        setSaving(true);

        // ==================================
        // CONVERT NUMERIC VALUES
        // ==================================

        const payloadRooms = roomsToSave.map(room => ({
            ...room,

            toiletQuantity: toNullableNumber(room.toiletQuantity),
            washBasinQuantity: toNullableNumber(room.washBasinQuantity),
            showerQuantity: toNullableNumber(room.showerQuantity),
            handBidetQuantity: toNullableNumber(room.handBidetQuantity),
            bathroomTapsQuantity: toNullableNumber(room.bathroomTapsQuantity),

            kitchenSinkQuantity: toNullableNumber(room.kitchenSinkQuantity),
            kitchenTapsQuantity: toNullableNumber(room.kitchenTapsQuantity),

            kitchenPlatformLength: toNullableNumber(room.kitchenPlatformLength),
            cabinetBaseLength: toNullableNumber(room.cabinetBaseLength),
            cabinetWallLength: toNullableNumber(room.cabinetWallLength),

            lights: toNullableNumber(room.lights),
            fans: toNullableNumber(room.fans),
            switches: toNullableNumber(room.switches),
            sockets: toNullableNumber(room.sockets),
            exhaustFans: toNullableNumber(room.exhaustFans)
        }));

        // ==================================
        // SAVE TO BACKEND
        // ==================================

        const response = await api.put(
            `/architect/designs/${designId}/floors/${floorNumber}/finishing-part2`,
            {
                rooms: payloadRooms
            }
        );

        if (response.data?.success !== true) {
            throw new Error(
                response.data?.message ||
                'Unable to save finishing details.'
            );
        }

        // ==================================
        // NAVIGATE AFTER SUCCESSFUL SAVE
        // ==================================

        setMessage('Finishing details saved successfully.');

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
        console.error('Error saving finishing details:', e);

        setError(true);

        setMessage(
            e.response?.data?.message ||
            e.message ||
            'Unable to save finishing details. Please try again.'
        );

    } finally {
        setSaving(false);
    }
};

    const roomTitle = room =>
        `${room.roomName}${room.roomType ? ` · ${room.roomType}` : ''}`;

    const electricalFields = [
        ['lights', 'Lights'],
        ['fans', 'Fans'],
        ['switches', 'Switches'],
        ['sockets', 'Sockets'],
        ['exhaustFans', 'Exhaust fans']
    ];

    return (
        <div className="flex min-h-full flex-col gap-4 pb-4">

            {/* Page heading */}
            <div className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                    <Home className="h-4 w-4" />
                    {floorName}
                </div>

                <p className="mt-1 text-[11px] text-slate-500">
                    Finishing Details
                </p>
            </div>

            {/* Loading */}
            {loading ? (
                <div className="rounded-xl bg-white p-10 text-center text-sm text-slate-500">
                    Loading {floorName} finishing details...
                </div>
            ) : rooms.length === 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
                    No rooms were found for this floor.
                </div>
            ) : (
                <>
                    {/* SECTION 5: BATHROOM AND KITCHEN FITTINGS */}
                    <Section
                        number="5"
                        title="Bathroom and kitchen fittings"
                        unit="nos / ft"
                    >
                        {/* Bathroom rooms */}
                        {bathroomRooms.map(room => (
                            <div
                                key={room.roomId}
                                className="mb-4 rounded-lg border border-slate-100 p-2.5 last:mb-0"
                            >
                                <div className="mb-3 text-xs font-bold text-slate-800">
                                    {roomTitle(room)}
                                </div>

                                <div className="space-y-3">
                                    <QuantitySelect
                                        label="Toilet"
                                        quantity={room.toiletQuantity}
                                        type={room.toiletType}
                                        options={TOILET_OPTIONS}
                                        onQuantity={v =>
                                            updateRoom(room.roomId, 'toiletQuantity', v)
                                        }
                                        onType={v =>
                                            updateRoom(room.roomId, 'toiletType', v)
                                        }
                                    />

                                    <QuantitySelect
                                        label="Wash-basin"
                                        quantity={room.washBasinQuantity}
                                        type={room.washBasinType}
                                        options={BASIN_OPTIONS}
                                        onQuantity={v =>
                                            updateRoom(room.roomId, 'washBasinQuantity', v)
                                        }
                                        onType={v =>
                                            updateRoom(room.roomId, 'washBasinType', v)
                                        }
                                    />

                                    <QuantitySelect
                                        label="Shower"
                                        quantity={room.showerQuantity}
                                        type={room.showerType}
                                        options={SHOWER_OPTIONS}
                                        onQuantity={v =>
                                            updateRoom(room.roomId, 'showerQuantity', v)
                                        }
                                        onType={v =>
                                            updateRoom(room.roomId, 'showerType', v)
                                        }
                                    />

                                    <QuantitySelect
                                        label="Hand bidet (shataf)"
                                        quantity={room.handBidetQuantity}
                                        type={room.handBidetType}
                                        options={BIDET_OPTIONS}
                                        onQuantity={v =>
                                            updateRoom(room.roomId, 'handBidetQuantity', v)
                                        }
                                        onType={v =>
                                            updateRoom(room.roomId, 'handBidetType', v)
                                        }
                                    />

                                    <QuantitySelect
                                        label="Taps"
                                        quantity={room.bathroomTapsQuantity}
                                        type={room.bathroomTapsType}
                                        options={TAP_OPTIONS}
                                        onQuantity={v =>
                                            updateRoom(room.roomId, 'bathroomTapsQuantity', v)
                                        }
                                        onType={v =>
                                            updateRoom(room.roomId, 'bathroomTapsType', v)
                                        }
                                    />
                                </div>
                            </div>
                        ))}

                        
{/* Kitchen rooms */}
{kitchenRooms.map(room => {
    const hasPlatform =
        room.kitchenPlatformLength !== '' &&
        room.kitchenPlatformLength !== null &&
        room.kitchenPlatformLength !== undefined;

    const hasCabinets =
        room.cabinetBaseLength !== '' ||
        room.cabinetWallLength !== '' ||
        room.cabinetMaterial !== '' ||
        room.cabinetFinish !== '';

    return (
        <div
            key={room.roomId}
            className="mb-4 rounded-lg border border-slate-200 bg-white p-2.5 last:mb-0"
        >
            {/* Kitchen heading */}
            <div className="mb-3 text-xs font-bold text-slate-800">
                {roomTitle(room)}
            </div>

            <div className="space-y-3">

                {/* 1. Kitchen sink */}
                <QuantitySelect
                    label="Kitchen sink"
                    quantity={room.kitchenSinkQuantity}
                    type={room.kitchenSinkType}
                    options={SINK_OPTIONS}
                    onQuantity={v =>
                        updateRoom(
                            room.roomId,
                            'kitchenSinkQuantity',
                            v
                        )
                    }
                    onType={v =>
                        updateRoom(
                            room.roomId,
                            'kitchenSinkType',
                            v
                        )
                    }
                />

                {/* 2. Kitchen platform */}
                <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <input
                            type="checkbox"
                            checked={hasPlatform}
                            onChange={e => {
                                if (e.target.checked) {
                                    updateRoom(
                                        room.roomId,
                                        'kitchenPlatformLength',
                                        '1'
                                    );
                                } else {
                                    updateRoom(
                                        room.roomId,
                                        'kitchenPlatformLength',
                                        ''
                                    );

                                    updateRoom(
                                        room.roomId,
                                        'kitchenPlatformMaterial',
                                        ''
                                    );
                                }
                            }}
                            className="h-4 w-4 accent-blue-600"
                        />

                        Kitchen platform (counter)
                    </label>

                    {hasPlatform && (
                        <div className="mt-2 grid grid-cols-2 gap-2">
                            <NumberField
                                label="Length"
                                unit="ft"
                                value={room.kitchenPlatformLength}
                                onChange={v =>
                                    updateRoom(
                                        room.roomId,
                                        'kitchenPlatformLength',
                                        v
                                    )
                                }
                            />

                            <SelectField
                                label="Top"
                                value={room.kitchenPlatformMaterial}
                                options={PLATFORM_OPTIONS}
                                onChange={v =>
                                    updateRoom(
                                        room.roomId,
                                        'kitchenPlatformMaterial',
                                        v
                                    )
                                }
                            />
                        </div>
                    )}
                </div>

                {/* 3. Cabinets */}
                <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <input
                            type="checkbox"
                            checked={hasCabinets}
                            onChange={e => {
                                if (e.target.checked) {
                                    updateRoom(
                                        room.roomId,
                                        'cabinetBaseLength',
                                        '0'
                                    );

                                    updateRoom(
                                        room.roomId,
                                        'cabinetWallLength',
                                        '0'
                                    );
                                } else {
                                    updateRoom(
                                        room.roomId,
                                        'cabinetBaseLength',
                                        ''
                                    );

                                    updateRoom(
                                        room.roomId,
                                        'cabinetWallLength',
                                        ''
                                    );

                                    updateRoom(
                                        room.roomId,
                                        'cabinetMaterial',
                                        ''
                                    );

                                    updateRoom(
                                        room.roomId,
                                        'cabinetFinish',
                                        ''
                                    );
                                }
                            }}
                            className="h-4 w-4 accent-blue-600"
                        />

                        Cabinets
                    </label>

                    {hasCabinets && (
                        <div className="mt-2 grid grid-cols-2 gap-2">
                            <NumberField
                                label="Base length"
                                unit="ft"
                                value={room.cabinetBaseLength}
                                onChange={v =>
                                    updateRoom(
                                        room.roomId,
                                        'cabinetBaseLength',
                                        v
                                    )
                                }
                            />

                            <NumberField
                                label="Wall length"
                                unit="ft"
                                value={room.cabinetWallLength}
                                onChange={v =>
                                    updateRoom(
                                        room.roomId,
                                        'cabinetWallLength',
                                        v
                                    )
                                }
                            />

                            <SelectField
                                label="Material"
                                value={room.cabinetMaterial}
                                options={CABINET_MATERIAL_OPTIONS}
                                onChange={v =>
                                    updateRoom(
                                        room.roomId,
                                        'cabinetMaterial',
                                        v
                                    )
                                }
                            />

                            <SelectField
                                label="Finish"
                                value={room.cabinetFinish}
                                options={CABINET_FINISH_OPTIONS}
                                onChange={v =>
                                    updateRoom(
                                        room.roomId,
                                        'cabinetFinish',
                                        v
                                    )
                                }
                            />
                        </div>
                    )}
                </div>

                {/* 4. Kitchen taps */}
                <QuantitySelect
                    label="Taps"
                    quantity={room.kitchenTapsQuantity}
                    type={room.kitchenTapsType}
                    options={TAP_OPTIONS}
                    onQuantity={v =>
                        updateRoom(
                            room.roomId,
                            'kitchenTapsQuantity',
                            v
                        )
                    }
                    onType={v =>
                        updateRoom(
                            room.roomId,
                            'kitchenTapsType',
                            v
                        )
                    }
                />

            </div>
        </div>
    );
})}

                        {bathroomRooms.length === 0 &&
                            kitchenRooms.length === 0 && (
                                <p className="text-xs text-slate-500">
                                    No bathroom or kitchen rooms were identified on this floor.
                                </p>
                            )}
                    </Section>

                    {/* SECTION 6: ELECTRICAL FITTINGS */}
                    <Section
                        number="6"
                        title="Electrical fittings and wires"
                        unit="nos / ft"
                    >
                        <label className="mb-3 flex items-center gap-2 rounded-lg border border-slate-100 p-2 text-xs text-slate-600">
                            <input
                                type="checkbox"
                                checked={applyElectrical}
                                onChange={e => setApplyElectrical(e.target.checked)}
                                className="accent-blue-600"
                            />

                            Apply the same to all rooms
                        </label>

                        {applyElectrical ? (
                            <div className="space-y-3 rounded-lg bg-slate-50 p-3">
                                <div className="grid grid-cols-4 gap-2">
                                    {electricalFields.map(([field, label]) => (
                                        <NumberField
                                            key={field}
                                            label={label}
                                            value={commonElectrical[field]}
                                            onChange={value =>
                                                setCommonElectrical(old => ({
                                                    ...old,
                                                    [field]: value
                                                }))
                                            }
                                        />
                                    ))}
                                </div>

                                <SelectField
                                    label="Light type"
                                    value={commonElectrical.lightType}
                                    options={LIGHT_OPTIONS}
                                    onChange={value =>
                                        setCommonElectrical(old => ({
                                            ...old,
                                            lightType: value
                                        }))
                                    }
                                />

                                <div className="grid grid-cols-2 gap-2">
                                    <SelectField
                                        label="Light wire"
                                        value={commonElectrical.lightWire}
                                        options={WIRE_OPTIONS}
                                        onChange={value =>
                                            setCommonElectrical(old => ({
                                                ...old,
                                                lightWire: value
                                            }))
                                        }
                                    />

                                    <SelectField
                                        label="Socket wire"
                                        value={commonElectrical.socketWire}
                                        options={WIRE_OPTIONS}
                                        onChange={value =>
                                            setCommonElectrical(old => ({
                                                ...old,
                                                socketWire: value
                                            }))
                                        }
                                    />
                                </div>

                                <button
                                    type="button"
                                    onClick={() => updateAll(commonElectrical)}
                                    className="text-xs font-semibold text-blue-600"
                                >
                                    Apply to all {rooms.length} rooms
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {rooms.map(room => (
                                    <div
                                        key={room.roomId}
                                        className="rounded-lg border border-slate-100 p-2.5"
                                    >
                                        <div className="mb-2 text-xs font-bold text-slate-800">
                                            {roomTitle(room)}
                                        </div>

                                        <div className="grid grid-cols-4 gap-2">
                                            {electricalFields.map(([field, label]) => (
                                                <NumberField
                                                    key={field}
                                                    label={label}
                                                    value={room[field]}
                                                    onChange={value =>
                                                        updateRoom(room.roomId, field, value)
                                                    }
                                                />
                                            ))}
                                        </div>

                                        <div className="mt-2">
                                            <SelectField
                                                label="Light type"
                                                value={room.lightType}
                                                options={LIGHT_OPTIONS}
                                                onChange={value =>
                                                    updateRoom(room.roomId, 'lightType', value)
                                                }
                                            />
                                        </div>

                                        <div className="mt-2 grid grid-cols-2 gap-2">
                                            <SelectField
                                                label="Light wire"
                                                value={room.lightWire}
                                                options={WIRE_OPTIONS}
                                                onChange={value =>
                                                    updateRoom(room.roomId, 'lightWire', value)
                                                }
                                            />

                                            <SelectField
                                                label="Socket wire"
                                                value={room.socketWire}
                                                options={WIRE_OPTIONS}
                                                onChange={value =>
                                                    updateRoom(room.roomId, 'socketWire', value)
                                                }
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Section>

                    {/* SECTION 7: CEILING */}
                    <Section
                        number="7"
                        title="Ceiling"
                        unit="sq ft / ft"
                    >
                        <label className="mb-3 flex items-center gap-2 rounded-lg border border-slate-100 p-2 text-xs text-slate-600">
                            <input
                                type="checkbox"
                                checked={applyCeiling}
                                onChange={e => setApplyCeiling(e.target.checked)}
                                className="accent-blue-600"
                            />

                            Apply the same to all rooms
                        </label>

                        {applyCeiling ? (
                            <div className="rounded-lg bg-slate-50 p-3">
                                <p className="mb-2 text-xs font-bold text-slate-800">
                                    All {rooms.length} rooms · {totalArea.toFixed(0)} sqft
                                </p>

                                <SelectField
                                    label="Ceiling type"
                                    value={commonCeiling}
                                    options={CEILING_OPTIONS}
                                    onChange={value => {
                                        setCommonCeiling(value);
                                        updateAll({ ceilingType: value });
                                    }}
                                />
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {rooms.map(room => (
                                    <div key={room.roomId}>
                                        <div className="mb-1 text-xs font-bold text-slate-700">
                                            {roomTitle(room)} · {(room.length * room.width).toFixed(0)} sqft
                                        </div>

                                        <SelectField
                                            label="Ceiling type"
                                            value={room.ceilingType}
                                            options={CEILING_OPTIONS}
                                            onChange={value =>
                                                updateRoom(room.roomId, 'ceilingType', value)
                                            }
                                        />
                                    </div>
                                ))}
                            </div>
                        )}
                    </Section>
                </>
            )}

            {/* SUCCESS OR ERROR MESSAGE */}
            {message && (
                <div
                    className={`rounded-lg border p-3 text-xs ${
                        error
                            ? 'border-red-200 bg-red-50 text-red-700'
                            : 'border-blue-200 bg-blue-50 text-blue-700'
                    }`}
                >
                    {message}
                </div>
            )}

            {/* NAVIGATION */}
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
                    disabled={loading || saving || rooms.length === 0}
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