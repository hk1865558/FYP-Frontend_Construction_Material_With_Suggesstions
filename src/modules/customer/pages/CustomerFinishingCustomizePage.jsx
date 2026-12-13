import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    ArrowRight,
    ChevronDown,
    Save,
    LoaderCircle,
    Home,
    CheckCircle2,
    Receipt,
} from 'lucide-react';
import api from '../../../services/api';

const FLOOR_OPTIONS = ['', 'Marble (local)', "Tile 2' × 2'", "Tile 1' × 1' anti-skid"];
const SKIRTING_OPTIONS = ['', 'Same as floor', 'Marble (local)', "Tile 2' × 2'", "Tile 1' × 1' anti-skid"];
const WALL_TILE_OPTIONS = ['', '8" × 12"', '12" × 18"'];
const PAINT_OPTIONS = ['', 'Emulsion', 'Distemper', 'Weather-shield paint'];
const DOOR_OPTIONS = ['', 'Wood', 'Aluminium'];
const DOOR_PAINT_OPTIONS = ['', 'Polish', 'Powder coat', 'Duco paint'];
const WINDOW_OPTIONS = ['', 'Aluminium', 'Wood'];
const WINDOW_PAINT_OPTIONS = ['', 'Powder coat', 'Polish', 'Duco paint'];

const CEILING_OPTIONS = ['', 'Gypsum board false ceiling', 'Plaster & fall ceiling'];
const TOILET_OPTIONS = ['', 'Western commode', 'Squat (Indian)'];
const BASIN_OPTIONS = ['', 'Wall-mounted', 'Pedestal'];
const SHOWER_OPTIONS = ['', 'Overhead shower', 'Hand shower'];
const BIDET_OPTIONS = ['', 'Standard'];
const TAP_OPTIONS = ['', 'Mixer tap', 'Standard tap'];
const SINK_OPTIONS = ['', 'Double bowl with drainboard', 'Single bowl'];
const PLATFORM_OPTIONS = ['', 'Granite', 'Marble', 'Quartz'];
const CABINET_MATERIAL_OPTIONS = ['', 'Plywood', 'MDF', 'Wood'];
const CABINET_FINISH_OPTIONS = ['', 'Laminate', 'Acrylic', 'Paint'];
const LIGHT_OPTIONS = ['', 'Panel light', 'Downlight', 'LED light'];
const WIRE_OPTIONS = ['', '3/29 (1.5 mm²)', '7/29 (2.5 mm²)', '7/36 (4 mm²)'];

function SelectField({ label, value, options, onChange }) {
    return (
        <label className="block min-w-0">
            <span className="mb-1 block text-[11px] font-medium text-slate-500">{label}</span>
            <span className="relative block">
                <select
                    value={value ?? ''}
                    onChange={(e) => onChange(e.target.value)}
                    className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                >
                    {options.map((opt) => (
                        <option key={opt || '__empty'} value={opt}>
                            {opt || 'Select...'}
                        </option>
                    ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </span>
        </label>
    );
}

function SectionCard({ number, title, unit, children }) {
    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                        {number}
                    </span>
                    <h2 className="text-sm font-bold text-slate-900">{title}</h2>
                </div>
                {unit && (
                    <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                        {unit}
                    </span>
                )}
            </div>
            {children}
        </section>
    );
}

const isBathroom = (r) =>
    `${r.roomName || ''} ${r.roomType || ''}`.toLowerCase().match(/bath|washroom|toilet/);

const isKitchen = (r) =>
    `${r.roomName || ''} ${r.roomType || ''}`.toLowerCase().includes('kitchen');

export default function CustomerFinishingCustomizePage({ floorNumber = 0 }) {
    const navigate = useNavigate();
    const { projectId } = useParams();
    const isFirstFloor = Number(floorNumber) === 1;
    const activeFloor = isFirstFloor ? 1 : 0;
    const floorTitle = isFirstFloor ? 'First Floor' : 'Ground Floor';

    const [activePart, setActivePart] = useState(1); // Part 1 (sections 1-4) | Part 2 (sections 5-7)
    const [roomsByFloor, setRoomsByFloor] = useState({ 0: [], 1: [] });
    const [finishingBoq, setFinishingBoq] = useState([]);
    const [applyAllFlooring, setApplyAllFlooring] = useState(false);
    const [applyAllPaint, setApplyAllPaint] = useState(true);
    const [applyAllDoors, setApplyAllDoors] = useState(false);
    const [applyAllElec, setApplyAllElec] = useState(false);
    const [applyAllCeiling, setApplyAllCeiling] = useState(true);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const loadFinishing = useCallback(async () => {
        try {
            setLoading(true);
            setError('');
            const [res, billRes] = await Promise.all([
                api.get(`/customer/projects/${projectId}`),
                api.get(`/customer/projects/${projectId}/bill`).catch(() => null),
            ]);
            if (!res.data?.success) throw new Error(res.data?.message || 'Unable to load project.');

            if (billRes?.data?.success && billRes.data.bill?.finishing) {
                const finItems = isFirstFloor
                    ? billRes.data.bill.finishing.firstFloor || []
                    : billRes.data.bill.finishing.groundFloor || [];
                setFinishingBoq(finItems);
            }

            const grouped = { 0: [], 1: [] };
            (res.data.roomFinishing || []).forEach((rf) => {
                const fl = Number(rf.floorNumber) === 1 ? 1 : 0;
                grouped[fl].push({
                    projectRoomId: rf.ProjectRoomID,
                    roomName: rf.roomName,
                    roomType: rf.roomType,
                    length: rf.roomLength,
                    width: rf.roomWidth,
                    flooringMaterial: rf.FlooringMaterial || "Tile 2' × 2'",
                    skirtingMaterial: rf.SkirtingMaterial || 'Same as floor',
                    wallTileMaterial: rf.WallTileMaterial || '8" × 12"',
                    wallTileHeight: rf.WallTileHeight != null ? String(rf.WallTileHeight) : isBathroom({ roomName: rf.roomName, roomType: rf.roomType }) ? '7' : isKitchen({ roomName: rf.roomName, roomType: rf.roomType }) ? '4' : '',
                    plasterRequired: rf.PlasterRequired !== false,
                    wallPaint: rf.WallPaint || 'Emulsion',
                    doorMaterial: rf.DoorMaterial || 'Wood',
                    doorPaint: rf.DoorPaint || 'Polish',
                    windowMaterial: rf.WindowMaterial || 'Aluminium',
                    windowPaint: rf.WindowPaint || 'Powder coat',
                    ceilingType: rf.CeilingType || 'Gypsum board false ceiling',
                    lights: rf.Lights ?? 4,
                    fans: rf.Fans ?? 1,
                    switches: rf.Switches ?? 6,
                    sockets: rf.Sockets ?? 4,
                    exhaustFans: rf.ExhaustFans ?? (isBathroom({ roomName: rf.roomName, roomType: rf.roomType }) || isKitchen({ roomName: rf.roomName, roomType: rf.roomType }) ? 1 : 0),
                    lightType: rf.LightType || 'Panel light',
                    lightWire: rf.LightWire || '3/29 (1.5 mm²)',
                    socketWire: rf.SocketWire || '7/29 (2.5 mm²)',
                    toiletQuantity: rf.ToiletQuantity ?? (isBathroom({ roomName: rf.roomName, roomType: rf.roomType }) ? 1 : 0),
                    toiletType: rf.ToiletType || 'Western commode',
                    washBasinQuantity: rf.WashBasinQuantity ?? (isBathroom({ roomName: rf.roomName, roomType: rf.roomType }) ? 1 : 0),
                    washBasinType: rf.WashBasinType || 'Wall-mounted',
                    showerQuantity: rf.ShowerQuantity ?? (isBathroom({ roomName: rf.roomName, roomType: rf.roomType }) ? 1 : 0),
                    showerType: rf.ShowerType || 'Overhead shower',
                    handBidetQuantity: rf.HandBidetQuantity ?? (isBathroom({ roomName: rf.roomName, roomType: rf.roomType }) ? 1 : 0),
                    handBidetType: rf.HandBidetType || 'Standard',
                    bathroomTapsQuantity: rf.BathroomTapsQuantity ?? (isBathroom({ roomName: rf.roomName, roomType: rf.roomType }) ? 2 : 0),
                    bathroomTapsType: rf.BathroomTapsType || 'Mixer tap',
                    kitchenSinkQuantity: rf.KitchenSinkQuantity ?? (isKitchen({ roomName: rf.roomName, roomType: rf.roomType }) ? 1 : 0),
                    kitchenSinkType: rf.KitchenSinkType || 'Double bowl with drainboard',
                    kitchenPlatformLength: rf.KitchenPlatformLength ?? (isKitchen({ roomName: rf.roomName, roomType: rf.roomType }) ? 10 : ''),
                    kitchenPlatformMaterial: rf.KitchenPlatformMaterial || 'Granite',
                    cabinetBaseLength: rf.CabinetBaseLength ?? (isKitchen({ roomName: rf.roomName, roomType: rf.roomType }) ? 10 : ''),
                    cabinetWallLength: rf.CabinetWallLength ?? (isKitchen({ roomName: rf.roomName, roomType: rf.roomType }) ? 8 : ''),
                    cabinetMaterial: rf.CabinetMaterial || 'Plywood',
                    cabinetFinish: rf.CabinetFinish || 'Laminate',
                    kitchenTapsQuantity: rf.KitchenTapsQuantity ?? (isKitchen({ roomName: rf.roomName, roomType: rf.roomType }) ? 1 : 0),
                    kitchenTapsType: rf.KitchenTapsType || 'Mixer tap',
                });
            });
            setRoomsByFloor(grouped);
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Unable to load finishing details.');
        } finally {
            setLoading(false);
        }
    }, [projectId, isFirstFloor]);

    useEffect(() => {
        const id = setTimeout(() => loadFinishing(), 0);
        return () => clearTimeout(id);
    }, [loadFinishing]);

    const updateRoomField = (roomId, field, value, applyAll = false) => {
        setRoomsByFloor((prev) => ({
            ...prev,
            [activeFloor]: prev[activeFloor].map((r) =>
                applyAll || r.projectRoomId === roomId ? { ...r, [field]: value } : r
            ),
        }));
        setMessage('');
    };

    const saveCurrentFloor = async () => {
        const floorRooms = roomsByFloor[activeFloor] || [];
        const res = await api.put(`/customer/projects/${projectId}/floors/${activeFloor}/finishing`, {
            rooms: floorRooms,
            updateBoq: true,
        });
        if (res.data?.bill?.finishing) {
            const finItems = isFirstFloor
                ? res.data.bill.finishing.firstFloor || []
                : res.data.bill.finishing.groundFloor || [];
            setFinishingBoq(finItems);
        }
        return res.data;
    };

    const handleSaveFloor = async () => {
        try {
            setSaving(true);
            setError('');
            await saveCurrentFloor();
            setMessage(`${floorTitle} finishing saved and Finishing BOQ updated!`);
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to save finishing.');
        } finally {
            setSaving(false);
        }
    };

    const handleNextStep = async () => {
        if (activePart === 1) {
            setActivePart(2);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }
        try {
            setSaving(true);
            setError('');
            await saveCurrentFloor();
            if (!isFirstFloor && (roomsByFloor[1] || []).length > 0) {
                navigate(`/customer/projects/${projectId}/finishing/first-floor`);
                return;
            }
            navigate(`/customer/projects/${projectId}/material-quality?scope=full`);
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to save finishing.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl bg-white shadow-sm">
                <LoaderCircle size={34} className="animate-spin text-blue-600" />
                <p className="mt-3 text-sm text-slate-500">Loading finishing customization...</p>
            </div>
        );
    }

    const rooms = roomsByFloor[activeFloor] || [];
    const firstRoom = rooms[0] || {};
    const wetRooms = rooms.filter((r) => isBathroom(r) || isKitchen(r));
    const totalFloorArea = rooms.reduce(
        (sum, r) => sum + (Number(r.length) || 0) * (Number(r.width) || 0),
        0
    );
    const hasFirstFloor = (roomsByFloor[1] || []).length > 0;
    const isFinalFinishingStep = activePart === 2 && (isFirstFloor || !hasFirstFloor);

    return (
        <div className="mx-auto max-w-6xl space-y-6 pb-12">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                    type="button"
                    onClick={() =>
                        isFirstFloor
                            ? navigate(`/customer/projects/${projectId}/finishing/ground-floor`)
                            : navigate(`/customer/projects/${projectId}/bill`)
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                    <ArrowLeft size={16} /> {isFirstFloor ? 'Ground Floor Finishing' : 'Back to Bill'}
                </button>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
                        <button
                            type="button"
                            onClick={() => navigate(`/customer/projects/${projectId}/finishing/ground-floor`)}
                            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                                !isFirstFloor ? 'bg-[#0b1d39] text-amber-400' : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            Ground Floor
                        </button>
                        {hasFirstFloor && (
                            <button
                                type="button"
                                onClick={() => navigate(`/customer/projects/${projectId}/finishing/first-floor`)}
                                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                                    isFirstFloor ? 'bg-[#0b1d39] text-amber-400' : 'text-slate-500 hover:text-slate-800'
                                }`}
                            >
                                First Floor
                            </button>
                        )}
                    </div>

                    <button
                        type="button"
                        disabled={saving}
                        onClick={handleSaveFloor}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50"
                    >
                        <Save size={15} /> {saving ? 'Saving...' : 'Save Plan'}
                    </button>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={handleNextStep}
                        className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-6 py-2.5 text-sm font-bold text-[#0b1d39] shadow-sm hover:bg-amber-300"
                    >
                        {saving
                            ? 'Updating BOQ...'
                            : activePart === 1
                            ? 'Next: Part 2'
                            : isFinalFinishingStep
                            ? 'Generate Bill'
                            : 'Next: First Floor'}
                        <ArrowRight size={17} />
                    </button>
                </div>
            </div>

            {message && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 size={16} />
                    {message}
                </div>
            )}
            {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-700">
                    {error}
                </div>
            )}

            {/* Floor Header Card + Part Toggle (matches uploaded Finishing mockup) */}
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0b1d39] text-white shadow-2xs">
                        <Home size={20} />
                    </div>
                    <div>
                        <h1 className="text-sm font-bold text-slate-900">{floorTitle} · Finishing Customization</h1>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                            CUSTOMIZING PART {activePart} OF 2 · {rooms.length} ROOMS ({totalFloorArea.toFixed(0)} SQ FT)
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap gap-2">
                    {[
                        { p: 1, label: 'Part 1: Flooring, Tiles, Paint, Doors/Windows' },
                        { p: 2, label: 'Part 2: Fittings, Electrical & Ceiling' },
                    ].map((tab) => (
                        <button
                            key={tab.p}
                            type="button"
                            onClick={() => setActivePart(tab.p)}
                            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                                activePart === tab.p
                                    ? 'bg-[#0b1d39] text-amber-400'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {finishingBoq.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="mb-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Receipt size={15} className="text-blue-600" />
                            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                                {floorTitle} Finishing BOQ Summary (Updated on Save)
                            </h2>
                        </div>
                        <span className="text-[11px] font-medium text-slate-400">
                            {finishingBoq.length} finishing items
                        </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                        {finishingBoq.slice(0, 10).map((item, idx) => (
                            <div
                                key={`${item.materialId || item.materialName}-${idx}`}
                                className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"
                            >
                                <p className="truncate text-[11px] font-medium text-slate-500">
                                    {item.itemDescription || item.materialName}
                                </p>
                                <p className="text-xs font-bold text-slate-900">
                                    {Number(item.requiredQuantity || 0).toLocaleString()} {item.unit}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activePart === 1 ? (
                <div className="space-y-5">
                    {/* 1. Flooring & Skirting */}
                    <SectionCard number={1} title="Flooring and skirting" unit="sq ft / ft">
                        <label className="mb-3 flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600">
                            <input
                                type="checkbox"
                                checked={applyAllFlooring}
                                onChange={(e) => setApplyAllFlooring(e.target.checked)}
                                className="h-4 w-4 accent-blue-600"
                            />
                            Apply the same to all rooms
                        </label>
                        {applyAllFlooring ? (
                            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 sm:grid-cols-2">
                                <SelectField
                                    label="Floor (All Rooms)"
                                    value={firstRoom.flooringMaterial}
                                    options={FLOOR_OPTIONS}
                                    onChange={(v) => updateRoomField(firstRoom.projectRoomId, 'flooringMaterial', v, true)}
                                />
                                <SelectField
                                    label="Skirting (All Rooms)"
                                    value={firstRoom.skirtingMaterial}
                                    options={SKIRTING_OPTIONS}
                                    onChange={(v) => updateRoomField(firstRoom.projectRoomId, 'skirtingMaterial', v, true)}
                                />
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                {rooms.map((r) => (
                                    <div key={r.projectRoomId} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 space-y-2">
                                        <div className="flex justify-between text-xs font-bold text-slate-800">
                                            <span>{r.roomName}</span>
                                            <span className="text-slate-400">{r.length} × {r.width} ft</span>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <SelectField
                                                label="Floor"
                                                value={r.flooringMaterial}
                                                options={FLOOR_OPTIONS}
                                                onChange={(v) => updateRoomField(r.projectRoomId, 'flooringMaterial', v)}
                                            />
                                            <SelectField
                                                label="Skirting"
                                                value={r.skirtingMaterial}
                                                options={SKIRTING_OPTIONS}
                                                onChange={(v) => updateRoomField(r.projectRoomId, 'skirtingMaterial', v)}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </SectionCard>

                    {/* 2. Wall Tiles (bathrooms and kitchen) */}
                    <SectionCard number={2} title="Wall tiles (bathrooms and kitchen)" unit="sq ft">
                        {wetRooms.length === 0 ? (
                            <p className="text-xs text-slate-400">No bathrooms or kitchens found on this floor.</p>
                        ) : (
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                {wetRooms.map((r) => (
                                    <div key={r.projectRoomId} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 space-y-2">
                                        <div className="flex justify-between text-xs font-bold text-slate-800">
                                            <span>{r.roomName}</span>
                                            <span className="text-slate-400">{r.length} × {r.width} ft</span>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <SelectField
                                                label="Wall tile"
                                                value={r.wallTileMaterial}
                                                options={WALL_TILE_OPTIONS}
                                                onChange={(v) => updateRoomField(r.projectRoomId, 'wallTileMaterial', v)}
                                            />
                                            <label className="block">
                                                <span className="mb-1 block text-[11px] font-medium text-slate-500">Height (ft)</span>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="0.5"
                                                    value={r.wallTileHeight}
                                                    onChange={(e) => updateRoomField(r.projectRoomId, 'wallTileHeight', e.target.value)}
                                                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold"
                                                />
                                            </label>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </SectionCard>

                    {/* 3. Paint */}
                    <SectionCard number={3} title="Paint" unit="sq ft">
                        <label className="mb-3 flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600">
                            <input
                                type="checkbox"
                                checked={applyAllPaint}
                                onChange={(e) => setApplyAllPaint(e.target.checked)}
                                className="h-4 w-4 accent-blue-600"
                            />
                            Apply the same to all rooms
                        </label>
                        {applyAllPaint ? (
                            <SelectField
                                label={`All ${rooms.length} rooms — Paint (choose one)`}
                                value={firstRoom.wallPaint}
                                options={PAINT_OPTIONS}
                                onChange={(v) => updateRoomField(firstRoom.projectRoomId, 'wallPaint', v, true)}
                            />
                        ) : (
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                                {rooms.map((r) => (
                                    <SelectField
                                        key={r.projectRoomId}
                                        label={r.roomName}
                                        value={r.wallPaint}
                                        options={PAINT_OPTIONS}
                                        onChange={(v) => updateRoomField(r.projectRoomId, 'wallPaint', v)}
                                    />
                                ))}
                            </div>
                        )}
                    </SectionCard>

                    {/* 4. Doors and windows */}
                    <SectionCard number={4} title="Doors and windows" unit="nos / sq ft">
                        <label className="mb-3 flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600">
                            <input
                                type="checkbox"
                                checked={applyAllDoors}
                                onChange={(e) => setApplyAllDoors(e.target.checked)}
                                className="h-4 w-4 accent-blue-600"
                            />
                            Apply the same to all rooms
                        </label>
                        {(applyAllDoors ? [firstRoom] : rooms).map((r) => (
                            <div key={r.projectRoomId || 'all'} className="mb-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                                <p className="mb-2 text-xs font-bold text-slate-800">
                                    {applyAllDoors ? `All ${rooms.length} rooms` : r.roomName}
                                </p>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                    <SelectField
                                        label="Door"
                                        value={r.doorMaterial}
                                        options={DOOR_OPTIONS}
                                        onChange={(v) => updateRoomField(r.projectRoomId, 'doorMaterial', v, applyAllDoors)}
                                    />
                                    <SelectField
                                        label="Door paint"
                                        value={r.doorPaint}
                                        options={DOOR_PAINT_OPTIONS}
                                        onChange={(v) => updateRoomField(r.projectRoomId, 'doorPaint', v, applyAllDoors)}
                                    />
                                    <SelectField
                                        label="Window"
                                        value={r.windowMaterial}
                                        options={WINDOW_OPTIONS}
                                        onChange={(v) => updateRoomField(r.projectRoomId, 'windowMaterial', v, applyAllDoors)}
                                    />
                                    <SelectField
                                        label="Window paint"
                                        value={r.windowPaint}
                                        options={WINDOW_PAINT_OPTIONS}
                                        onChange={(v) => updateRoomField(r.projectRoomId, 'windowPaint', v, applyAllDoors)}
                                    />
                                </div>
                            </div>
                        ))}
                    </SectionCard>
                </div>
            ) : (
                <div className="space-y-5">
                    {/* 5. Bathroom and kitchen fittings */}
                    <SectionCard number={5} title="Bathroom and kitchen fittings" unit="nos / ft">
                        {wetRooms.length === 0 ? (
                            <p className="text-xs text-slate-400">No bathrooms or kitchens found on this floor.</p>
                        ) : (
                            <div className="space-y-4">
                                {wetRooms.map((r) => (
                                    <div key={r.projectRoomId} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 space-y-3">
                                        <div className="flex justify-between text-xs font-bold text-slate-900">
                                            <span>{r.roomName}</span>
                                            <span className="text-slate-400">{r.length} × {r.width} ft</span>
                                        </div>
                                        {isBathroom(r) ? (
                                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                                {[
                                                    ['Toilet', 'toiletQuantity', 'toiletType', TOILET_OPTIONS],
                                                    ['Wash-basin', 'washBasinQuantity', 'washBasinType', BASIN_OPTIONS],
                                                    ['Shower', 'showerQuantity', 'showerType', SHOWER_OPTIONS],
                                                    ['Hand bidet (shataf)', 'handBidetQuantity', 'handBidetType', BIDET_OPTIONS],
                                                    ['Taps', 'bathroomTapsQuantity', 'bathroomTapsType', TAP_OPTIONS],
                                                ].map(([label, qKey, tKey, opts]) => (
                                                    <div key={qKey} className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-2">
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-xs font-bold text-slate-800">{label}</span>
                                                            <input
                                                                type="number"
                                                                min="0"
                                                                value={r[qKey]}
                                                                onChange={(e) => updateRoomField(r.projectRoomId, qKey, Number(e.target.value))}
                                                                className="h-7 w-16 rounded border border-slate-200 px-2 text-center text-xs font-bold"
                                                            />
                                                        </div>
                                                        <SelectField
                                                            label="Type"
                                                            value={r[tKey]}
                                                            options={opts}
                                                            onChange={(v) => updateRoomField(r.projectRoomId, tKey, v)}
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                                <div className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-2">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-xs font-bold text-slate-800">Kitchen sink</span>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            value={r.kitchenSinkQuantity}
                                                            onChange={(e) => updateRoomField(r.projectRoomId, 'kitchenSinkQuantity', Number(e.target.value))}
                                                            className="h-7 w-16 rounded border border-slate-200 px-2 text-center text-xs font-bold"
                                                        />
                                                    </div>
                                                    <SelectField
                                                        label="Sink type"
                                                        value={r.kitchenSinkType}
                                                        options={SINK_OPTIONS}
                                                        onChange={(v) => updateRoomField(r.projectRoomId, 'kitchenSinkType', v)}
                                                    />
                                                </div>
                                                <div className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-2">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-xs font-bold text-slate-800">Kitchen taps</span>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            value={r.kitchenTapsQuantity}
                                                            onChange={(e) => updateRoomField(r.projectRoomId, 'kitchenTapsQuantity', Number(e.target.value))}
                                                            className="h-7 w-16 rounded border border-slate-200 px-2 text-center text-xs font-bold"
                                                        />
                                                    </div>
                                                    <SelectField
                                                        label="Tap type"
                                                        value={r.kitchenTapsType}
                                                        options={TAP_OPTIONS}
                                                        onChange={(v) => updateRoomField(r.projectRoomId, 'kitchenTapsType', v)}
                                                    />
                                                </div>
                                                <div className="rounded-lg border border-slate-200 bg-white p-2.5 grid grid-cols-2 gap-2">
                                                    <label className="block">
                                                        <span className="mb-1 block text-[11px] font-medium text-slate-500">Platform Length (ft)</span>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            value={r.kitchenPlatformLength}
                                                            onChange={(e) => updateRoomField(r.projectRoomId, 'kitchenPlatformLength', e.target.value)}
                                                            className="h-9 w-full rounded-lg border border-slate-200 px-2 text-xs font-semibold"
                                                        />
                                                    </label>
                                                    <SelectField
                                                        label="Counter Top"
                                                        value={r.kitchenPlatformMaterial}
                                                        options={PLATFORM_OPTIONS}
                                                        onChange={(v) => updateRoomField(r.projectRoomId, 'kitchenPlatformMaterial', v)}
                                                    />
                                                </div>
                                                <div className="rounded-lg border border-slate-200 bg-white p-2.5 grid grid-cols-2 gap-2">
                                                    <SelectField
                                                        label="Cabinet Material"
                                                        value={r.cabinetMaterial}
                                                        options={CABINET_MATERIAL_OPTIONS}
                                                        onChange={(v) => updateRoomField(r.projectRoomId, 'cabinetMaterial', v)}
                                                    />
                                                    <SelectField
                                                        label="Cabinet Finish"
                                                        value={r.cabinetFinish}
                                                        options={CABINET_FINISH_OPTIONS}
                                                        onChange={(v) => updateRoomField(r.projectRoomId, 'cabinetFinish', v)}
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </SectionCard>

                    {/* 6. Electrical fittings and wires */}
                    <SectionCard number={6} title="Electrical fittings and wires" unit="nos / ft">
                        <label className="mb-3 flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600">
                            <input
                                type="checkbox"
                                checked={applyAllElec}
                                onChange={(e) => setApplyAllElec(e.target.checked)}
                                className="h-4 w-4 accent-blue-600"
                            />
                            Apply the same to all rooms
                        </label>
                        {(applyAllElec ? [firstRoom] : rooms).map((r) => (
                            <div key={r.projectRoomId || 'all-el'} className="mb-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 space-y-2">
                                <p className="text-xs font-bold text-slate-800">
                                    {applyAllElec ? `All ${rooms.length} rooms` : r.roomName}
                                </p>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                                    {[
                                        ['Lights', 'lights'],
                                        ['Fans', 'fans'],
                                        ['Switches', 'switches'],
                                        ['Sockets', 'sockets'],
                                        ['Exhaust fans', 'exhaustFans'],
                                    ].map(([lbl, fld]) => (
                                        <label key={fld} className="block">
                                            <span className="mb-1 block text-[11px] font-medium text-slate-500">{lbl}</span>
                                            <input
                                                type="number"
                                                min="0"
                                                value={r[fld]}
                                                onChange={(e) => updateRoomField(r.projectRoomId, fld, Number(e.target.value), applyAllElec)}
                                                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold"
                                            />
                                        </label>
                                    ))}
                                </div>
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                    <SelectField
                                        label="Light type"
                                        value={r.lightType}
                                        options={LIGHT_OPTIONS}
                                        onChange={(v) => updateRoomField(r.projectRoomId, 'lightType', v, applyAllElec)}
                                    />
                                    <SelectField
                                        label="Light wire"
                                        value={r.lightWire}
                                        options={WIRE_OPTIONS}
                                        onChange={(v) => updateRoomField(r.projectRoomId, 'lightWire', v, applyAllElec)}
                                    />
                                    <SelectField
                                        label="Socket wire"
                                        value={r.socketWire}
                                        options={WIRE_OPTIONS}
                                        onChange={(v) => updateRoomField(r.projectRoomId, 'socketWire', v, applyAllElec)}
                                    />
                                </div>
                            </div>
                        ))}
                    </SectionCard>

                    {/* 7. Ceiling */}
                    <SectionCard number={7} title="Ceiling" unit="sq ft / ft">
                        <label className="mb-3 flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600">
                            <input
                                type="checkbox"
                                checked={applyAllCeiling}
                                onChange={(e) => setApplyAllCeiling(e.target.checked)}
                                className="h-4 w-4 accent-blue-600"
                            />
                            Apply the same to all rooms
                        </label>
                        {applyAllCeiling ? (
                            <SelectField
                                label={`All ${rooms.length} rooms · ${totalFloorArea.toFixed(0)} sq ft`}
                                value={firstRoom.ceilingType}
                                options={CEILING_OPTIONS}
                                onChange={(v) => updateRoomField(firstRoom.projectRoomId, 'ceilingType', v, true)}
                            />
                        ) : (
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {rooms.map((r) => (
                                    <SelectField
                                        key={r.projectRoomId}
                                        label={r.roomName}
                                        value={r.ceilingType}
                                        options={CEILING_OPTIONS}
                                        onChange={(v) => updateRoomField(r.projectRoomId, 'ceilingType', v)}
                                    />
                                ))}
                            </div>
                        )}
                    </SectionCard>
                </div>
            )}

            {/* Bottom CTA Bar */}
            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                {activePart === 2 && (
                    <button
                        type="button"
                        onClick={() => {
                            setActivePart(1);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                    >
                        <ArrowLeft size={16} /> Back to Part 1
                    </button>
                )}
                <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveFloor}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-6 py-2.5 text-sm font-bold text-slate-800 shadow-2xs hover:bg-slate-50"
                >
                    <Save size={16} /> {saving ? 'Saving...' : 'Save Plan'}
                </button>
                <button
                    type="button"
                    disabled={saving}
                    onClick={handleNextStep}
                    className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-7 py-2.5 text-sm font-bold text-[#0b1d39] shadow-sm hover:bg-amber-300"
                >
                    {saving
                        ? 'Updating BOQ...'
                        : activePart === 1
                        ? 'Next'
                        : isFinalFinishingStep
                        ? 'Generate Bill'
                        : 'Next (First Floor)'}
                    <ArrowRight size={17} />
                </button>
            </div>
        </div>
    );
}
