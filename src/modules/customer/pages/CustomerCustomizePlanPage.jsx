import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    ArrowRight,
    Plus,
    Trash2,
    ChevronDown,
    ChevronUp,
    Home,
    Layers,
    Save,
    LoaderCircle,
    DoorOpen,
} from 'lucide-react';
import api from '../../../services/api';

const DOOR_SIZES = ['3.5 x 7', '4 x 7', '4 x 8', '3 x 7', '2.5 x 7'];
const WINDOW_SIZES = ['4 x 4', '3 x 3', '5 x 4', '6 x 4', '2 x 3'];

const parseSize = (sizeStr) => {
    const parts = String(sizeStr || '').split('x').map((s) => Number(s.trim()));
    if (parts.length === 2 && parts[0] > 0 && parts[1] > 0) {
        return { width: parts[0], height: parts[1] };
    }
    return null;
};

const formatSizeStr = (w, h) => `${Number(w)} x ${Number(h)}`;

export default function CustomerCustomizePlanPage() {
    const navigate = useNavigate();
    const { projectId } = useParams();

    const [projectData, setProjectData] = useState(null);
    const [activeSection, setActiveSection] = useState('walls'); // 'walls' | 'roof'
    const [activeFloor, setActiveFloor] = useState(0);
    const [expandedRooms, setExpandedRooms] = useState({});
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const [newRoom, setNewRoom] = useState({ roomName: '', roomType: 'Bedroom', length: '12', width: '12' });
    const [roomEdits, setRoomEdits] = useState({});
    const [slabByFloor, setSlabByFloor] = useState({});
    const [customOpening, setCustomOpening] = useState({}); // wallId -> { type, width, height }

    const loadProject = useCallback(async () => {
        try {
            setError('');
            const res = await api.get(`/customer/projects/${projectId}`);
            if (!res.data?.success) throw new Error(res.data?.message || 'Unable to load project.');
            setProjectData(res.data);

            const rEdits = {};
            const expandedInit = {};
            (res.data.rooms || []).forEach((r, idx) => {
                rEdits[r.projectRoomId] = {
                    roomName: r.roomName,
                    roomType: r.roomType,
                    length: String(r.length),
                    width: String(r.width),
                };
                if (idx === 0) expandedInit[r.projectRoomId] = true;
            });
            setRoomEdits(rEdits);
            setExpandedRooms((prev) => (Object.keys(prev).length > 0 ? prev : expandedInit));

            const slabs = {};
            (res.data.roofSlabs || []).forEach((s) => {
                slabs[Number(s.floorNumber)] = {
                    length: String(s.length),
                    width: String(s.width),
                    slabThickness: String(s.slabThickness),
                    steelDiameter: String(s.steelDiameter),
                    steelSpacing: String(s.steelSpacing),
                };
            });
            setSlabByFloor(slabs);
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Unable to load project.');
        } finally {
            setLoading(false);
        }
    }, [projectId]);

    useEffect(() => {
        const id = setTimeout(() => loadProject(), 0);
        return () => clearTimeout(id);
    }, [loadProject]);

    const handleAddRoom = async (e) => {
        e.preventDefault();
        try {
            setBusy(true);
            setError('');
            setMessage('');
            await api.post(`/customer/projects/${projectId}/rooms`, {
                floorNumber: activeFloor,
                roomName: newRoom.roomName,
                roomType: newRoom.roomType,
                length: Number(newRoom.length),
                width: Number(newRoom.width),
            });
            setNewRoom({ roomName: '', roomType: 'Bedroom', length: '12', width: '12' });
            setMessage('Room added! Walls & openings created and BOQ will recalculate.');
            await loadProject();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to add room.');
        } finally {
            setBusy(false);
        }
    };

    const handleSaveRoom = async (roomId) => {
        const ed = roomEdits[roomId];
        if (!ed) return;
        try {
            setBusy(true);
            setError('');
            await api.put(`/customer/projects/${projectId}/rooms/${roomId}`, {
                roomName: ed.roomName,
                roomType: ed.roomType,
                length: Number(ed.length),
                width: Number(ed.width),
            });
            setMessage(`Updated "${ed.roomName}" dimensions.`);
            await loadProject();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to update room.');
        } finally {
            setBusy(false);
        }
    };

    const handleRemoveRoom = async (roomId, roomName) => {
        if (!window.confirm(`Remove "${roomName}" from this floor?`)) return;
        try {
            setBusy(true);
            await api.put(`/customer/projects/${projectId}/rooms/${roomId}`, { isActive: false });
            setMessage(`Removed "${roomName}".`);
            await loadProject();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to remove room.');
        } finally {
            setBusy(false);
        }
    };

    const handleAddOpening = async (wallId, openingType, width = null, height = null) => {
        const w = width || (openingType === 'Door' ? 3.5 : 4);
        const h = height || (openingType === 'Door' ? 7 : 4);
        try {
            setBusy(true);
            setError('');
            await api.post(`/customer/projects/${projectId}/walls/${wallId}/openings`, {
                openingType,
                width: w,
                height: h,
                openingName: `${openingType} ${w}x${h}`,
            });
            setMessage(`Added ${openingType} (${w}' × ${h}') — bricks subtracted from BOQ.`);
            await loadProject();
        } catch (err) {
            setError(err.response?.data?.message || `Unable to add ${openingType}.`);
        } finally {
            setBusy(false);
        }
    };

    const handleChangeOpeningSize = async (opening, sizeStr) => {
        const parsed = parseSize(sizeStr);
        if (!parsed) return;
        try {
            setBusy(true);
            setError('');
            await api.put(`/customer/projects/${projectId}/openings/${opening.projectOpeningId}`, {
                width: parsed.width,
                height: parsed.height,
            });
            setMessage(`Updated ${opening.openingType} size to ${parsed.width}' × ${parsed.height}'.`);
            await loadProject();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to resize opening.');
        } finally {
            setBusy(false);
        }
    };

    const handleCustomOpeningResize = async (opening, field, val) => {
        const nextW = field === 'width' ? Number(val) : Number(opening.width);
        const nextH = field === 'height' ? Number(val) : Number(opening.height);
        if (!(nextW > 0) || !(nextH > 0)) return;
        try {
            setBusy(true);
            await api.put(`/customer/projects/${projectId}/openings/${opening.projectOpeningId}`, {
                width: nextW,
                height: nextH,
            });
            setMessage(`Updated ${opening.openingType} to ${nextW}' × ${nextH}'.`);
            await loadProject();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to update size.');
        } finally {
            setBusy(false);
        }
    };

    const handleDeleteOpening = async (opening) => {
        try {
            setBusy(true);
            setError('');
            await api.delete(`/customer/projects/${projectId}/openings/${opening.projectOpeningId}`);
            setMessage(`Removed ${opening.openingType} — wall masonry restored in BOQ.`);
            await loadProject();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to remove opening.');
        } finally {
            setBusy(false);
        }
    };

    const handleWallThicknessChange = async (wall, thicknessVal, conn = null) => {
        try {
            setBusy(true);
            setError('');
            if (conn) {
                await api.put(`/customer/projects/${projectId}/shared-wall-connections`, {
                    connectionId: conn.connectionId,
                    sharedThickness: Number(thicknessVal),
                });
            } else {
                await api.put(`/customer/projects/${projectId}/walls/${wall.projectWallId}`, {
                    thickness: Number(thicknessVal),
                    sharedThickness: Number(thicknessVal),
                });
            }
            setMessage(`Wall thickness set to ${thicknessVal} inch.`);
            await loadProject();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to update wall thickness.');
        } finally {
            setBusy(false);
        }
    };

    const handleToggleOpenWall = async ({ conn = null, wall = null, isOpen }) => {
        try {
            setBusy(true);
            setError('');
            if (conn) {
                await api.put(`/customer/projects/${projectId}/shared-wall-connections`, {
                    connectionId: conn.connectionId,
                    isOpen,
                });
            } else if (wall) {
                await api.put(`/customer/projects/${projectId}/shared-wall-connections`, {
                    wall1Id: wall.projectWallId,
                    isOpen,
                });
            }
            setMessage(
                isOpen
                    ? 'Open wall checked — wall between rooms removed and bricks subtracted from BOQ!'
                    : 'Open wall unchecked — solid wall restored and bricks added back to BOQ!'
            );
            await loadProject();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to toggle open wall.');
        } finally {
            setBusy(false);
        }
    };

    const handleCreateSharedLinkAndToggle = async (room, wall, otherRoomId, isOpen, sharedThickness) => {
        if (!otherRoomId) return;
        try {
            setBusy(true);
            setError('');
            const otherWalls = (projectData?.roomWalls || []).filter(
                (rw) => rw.projectRoomId === Number(otherRoomId)
            );
            const otherWallId = otherWalls[0]?.projectWallId || wall.projectWallId;
            await api.put(`/customer/projects/${projectId}/shared-wall-connections`, {
                room1Id: room.projectRoomId,
                wall1Id: wall.projectWallId,
                room2Id: Number(otherRoomId),
                wall2Id: otherWallId,
                isOpen,
                sharedThickness: Number(sharedThickness || 9),
            });
            setMessage(
                isOpen
                    ? 'Shared wall opened — bricks subtracted from BOQ!'
                    : 'Shared wall connected as solid wall.'
            );
            await loadProject();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to save shared wall link.');
        } finally {
            setBusy(false);
        }
    };

    const handleSaveSlab = async (e) => {
        e.preventDefault();
        const s = slabByFloor[activeFloor];
        if (!s) return;
        try {
            setBusy(true);
            setError('');
            await api.put(`/customer/projects/${projectId}/floors/${activeFloor}/roof-slab`, {
                length: Number(s.length),
                width: Number(s.width),
                slabThickness: Number(s.slabThickness),
                steelDiameter: Number(s.steelDiameter),
                steelSpacing: Number(s.steelSpacing),
            });
            setMessage(`${activeFloor === 0 ? 'Ground' : 'First'} Floor roof / slab details saved!`);
            await loadProject();
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to save roof slab.');
        } finally {
            setBusy(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl bg-white shadow-sm">
                <LoaderCircle size={34} className="animate-spin text-blue-600" />
                <p className="mt-3 text-sm text-slate-500">Loading gray structure customization...</p>
            </div>
        );
    }

    const rooms = (projectData?.rooms || []).filter((r) => Number(r.floorNumber) === activeFloor);
    const walls = projectData?.walls || [];
    const openings = projectData?.openings || [];
    const roomWalls = projectData?.roomWalls || [];
    const sharedConns = projectData?.sharedWallConnections || [];

    const activeSlab = slabByFloor[activeFloor] || {
        length: String(projectData?.project?.length || 25),
        width: String(projectData?.project?.width || 50),
        slabThickness: '5',
        steelDiameter: '16',
        steelSpacing: '6',
    };

    return (
        <div className="space-y-6 pb-10">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                    type="button"
                    onClick={() => navigate(`/customer/projects/${projectId}`)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                    <ArrowLeft size={16} /> Back to Project
                </button>

                <button
                    type="button"
                    onClick={() => navigate(`/customer/projects/${projectId}/material-quality?scope=gray`)}
                    className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-6 py-2.5 text-sm font-bold text-[#0b1d39] shadow-sm hover:bg-amber-300"
                >
                    Next: Material Quality / Class <ArrowRight size={17} />
                </button>
            </div>

            {message && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-700">
                    {message}
                </div>
            )}
            {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-700">
                    {error}
                </div>
            )}

            {/* Floor + Mode Selector (Architect Style) */}
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => setActiveSection('walls')}
                        className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                            activeSection === 'walls'
                                ? 'bg-[#0b1d39] text-amber-400'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                    >
                        <DoorOpen size={15} /> Rooms, Walls, Doors/Windows &amp; Shared Walls
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveSection('roof')}
                        className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                            activeSection === 'roof'
                                ? 'bg-[#0b1d39] text-amber-400'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                    >
                        <Layers size={15} /> Roof / Slab Details
                    </button>
                </div>

                <div className="flex rounded-xl bg-slate-100 p-1">
                    {[
                        { num: 0, label: 'Ground Floor' },
                        { num: 1, label: 'First Floor' },
                    ].map((f) => (
                        <button
                            key={f.num}
                            type="button"
                            onClick={() => setActiveFloor(f.num)}
                            className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                                activeFloor === f.num
                                    ? 'bg-white text-slate-900 shadow-2xs'
                                    : 'text-slate-500'
                            }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
            </div>

            {activeSection === 'walls' ? (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
                    {/* Room Configuration List (Architect GroundFloorDimensions style) */}
                    <div className="space-y-4">
                        {rooms.map((room, rIdx) => {
                            const isOpenCard = Boolean(expandedRooms[room.projectRoomId]);
                            const ed = roomEdits[room.projectRoomId] || {};
                            const rWallsLinks = roomWalls.filter(
                                (rw) => rw.projectRoomId === room.projectRoomId
                            );
                            const rWalls = rWallsLinks
                                .map((rw) => ({
                                    link: rw,
                                    wall: walls.find((w) => w.projectWallId === rw.projectWallId),
                                }))
                                .filter((item) => item.wall);

                            return (
                                <section
                                    key={room.projectRoomId}
                                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                                >
                                    {/* Room Header */}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setExpandedRooms((p) => ({
                                                ...p,
                                                [room.projectRoomId]: !isOpenCard,
                                            }))
                                        }
                                        className="flex w-full items-center justify-between px-5 py-3.5 text-left hover:bg-slate-50"
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                                                {rIdx + 1}
                                            </span>
                                            <div>
                                                <h3 className="text-sm font-extrabold text-slate-900">
                                                    {room.roomName}
                                                </h3>
                                                <p className="text-[11px] text-slate-500">
                                                    {room.length} ft × {room.width} ft · {room.roomType} · {rWalls.length} walls
                                                </p>
                                            </div>
                                        </div>
                                        {isOpenCard ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                                    </button>

                                    {isOpenCard && (
                                        <div className="space-y-4 border-t border-slate-100 p-4">
                                            {/* Room Dimensions Row */}
                                            <div className="grid grid-cols-1 gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-5">
                                                <input
                                                    type="text"
                                                    value={ed.roomName || ''}
                                                    onChange={(e) =>
                                                        setRoomEdits((p) => ({
                                                            ...p,
                                                            [room.projectRoomId]: { ...ed, roomName: e.target.value },
                                                        }))
                                                    }
                                                    className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold sm:col-span-2"
                                                />
                                                <input
                                                    type="number"
                                                    step="0.5"
                                                    value={ed.length || ''}
                                                    onChange={(e) =>
                                                        setRoomEdits((p) => ({
                                                            ...p,
                                                            [room.projectRoomId]: { ...ed, length: e.target.value },
                                                        }))
                                                    }
                                                    placeholder="Length ft"
                                                    className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold"
                                                />
                                                <input
                                                    type="number"
                                                    step="0.5"
                                                    value={ed.width || ''}
                                                    onChange={(e) =>
                                                        setRoomEdits((p) => ({
                                                            ...p,
                                                            [room.projectRoomId]: { ...ed, width: e.target.value },
                                                        }))
                                                    }
                                                    placeholder="Width ft"
                                                    className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold"
                                                />
                                                <div className="flex gap-1.5">
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        onClick={() => handleSaveRoom(room.projectRoomId)}
                                                        className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-blue-600 px-2 text-xs font-bold text-white hover:bg-blue-700"
                                                    >
                                                        <Save size={12} /> Save
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        onClick={() => handleRemoveRoom(room.projectRoomId, room.roomName)}
                                                        className="rounded-lg border border-rose-200 bg-white px-2 text-rose-600 hover:bg-rose-50"
                                                        title="Remove room"
                                                    >
                                                        <Trash2 size={13} />
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Wall Cards (WallOpeningRow style) */}
                                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                                {rWalls.map(({ link, wall }) => {
                                                    const wOpenings = openings.filter(
                                                        (o) => o.projectWallId === wall.projectWallId
                                                    );
                                                    const doors = wOpenings.filter(
                                                        (o) => String(o.openingType).toLowerCase() === 'door'
                                                    );
                                                    const windows = wOpenings.filter(
                                                        (o) => String(o.openingType).toLowerCase() === 'window'
                                                    );
                                                    const wallConns = sharedConns.filter(
                                                        (c) =>
                                                            c.wall1Id === wall.projectWallId ||
                                                            c.wall2Id === wall.projectWallId
                                                    );
                                                    const activeThickness = String(
                                                        Number(wall.sharedThickness || wall.thickness || 9)
                                                    );
                                                    const isWallOpen =
                                                        wallConns.length > 0
                                                            ? wallConns.some((c) => c.room1IsOpen || c.room2IsOpen)
                                                            : Boolean(link.isOpen);

                                                    const customDraft = customOpening[wall.projectWallId] || {
                                                        otherRoomId: '',
                                                    };

                                                    return (
                                                        <article
                                                            key={`${room.projectRoomId}-${wall.projectWallId}`}
                                                            className={`rounded-xl border p-3 transition ${
                                                                isWallOpen
                                                                    ? 'border-amber-400 bg-amber-50/40'
                                                                    : wallConns.length > 0
                                                                      ? 'border-blue-300 bg-sky-50/50'
                                                                      : 'border-slate-200 bg-white'
                                                            }`}
                                                        >
                                                            <div className="flex items-center justify-between gap-2">
                                                                <h4 className="text-xs font-extrabold text-slate-900">
                                                                    {link.wallCode || wall.wallName}
                                                                </h4>
                                                                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                                                    Length: {wall.length} ft · {activeThickness}&quot;
                                                                </span>
                                                            </div>

                                                            {/* DOORS */}
                                                            <div className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50/80 p-2">
                                                                <div className="mb-1.5 flex items-center justify-between">
                                                                    <span className="text-[10px] font-extrabold uppercase text-blue-700">
                                                                        Doors ({doors.length})
                                                                    </span>
                                                                    <button
                                                                        type="button"
                                                                        disabled={busy}
                                                                        onClick={() => handleAddOpening(wall.projectWallId, 'Door')}
                                                                        className="inline-flex items-center gap-0.5 text-[10px] font-bold text-blue-700 hover:underline"
                                                                    >
                                                                        <Plus size={11} /> Add another door
                                                                    </button>
                                                                </div>
                                                                {doors.map((door, idx) => {
                                                                    const sizeVal = formatSizeStr(door.width, door.height);
                                                                    return (
                                                                        <div key={door.projectOpeningId} className="mb-1.5 space-y-1">
                                                                            <div className="flex items-center gap-1.5">
                                                                                <select
                                                                                    value={DOOR_SIZES.includes(sizeVal) ? sizeVal : 'custom'}
                                                                                    onChange={(e) => {
                                                                                        if (e.target.value !== 'custom') {
                                                                                            handleChangeOpeningSize(door, e.target.value);
                                                                                        }
                                                                                    }}
                                                                                    className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-800"
                                                                                >
                                                                                    {DOOR_SIZES.map((s) => (
                                                                                        <option key={s} value={s}>
                                                                                            D{idx + 1} · {s.replace(' x ', '′ × ')}′
                                                                                        </option>
                                                                                    ))}
                                                                                    {!DOOR_SIZES.includes(sizeVal) && (
                                                                                        <option value="custom">
                                                                                            D{idx + 1} · {door.width}′ × {door.height}′
                                                                                        </option>
                                                                                    )}
                                                                                </select>
                                                                                <input
                                                                                    type="number"
                                                                                    step="0.5"
                                                                                    min="1"
                                                                                    defaultValue={door.width}
                                                                                    onBlur={(e) => {
                                                                                        if (Number(e.target.value) !== Number(door.width)) {
                                                                                            handleCustomOpeningResize(door, 'width', e.target.value);
                                                                                        }
                                                                                    }}
                                                                                    title="Door width (ft)"
                                                                                    className="h-8 w-12 rounded-lg border border-slate-200 bg-white px-1.5 text-center text-[11px] font-bold"
                                                                                />
                                                                                <span className="text-[10px] text-slate-400">×</span>
                                                                                <input
                                                                                    type="number"
                                                                                    step="0.5"
                                                                                    min="1"
                                                                                    defaultValue={door.height}
                                                                                    onBlur={(e) => {
                                                                                        if (Number(e.target.value) !== Number(door.height)) {
                                                                                            handleCustomOpeningResize(door, 'height', e.target.value);
                                                                                        }
                                                                                    }}
                                                                                    title="Door height (ft)"
                                                                                    className="h-8 w-12 rounded-lg border border-slate-200 bg-white px-1.5 text-center text-[11px] font-bold"
                                                                                />
                                                                                <button
                                                                                    type="button"
                                                                                    disabled={busy}
                                                                                    onClick={() => handleDeleteOpening(door)}
                                                                                    className="rounded-md p-1.5 text-rose-500 hover:bg-rose-50"
                                                                                    title="Remove door"
                                                                                >
                                                                                    <Trash2 size={13} />
                                                                                </button>
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>

                                                            {/* WINDOWS */}
                                                            <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50/80 p-2">
                                                                <div className="mb-1.5 flex items-center justify-between">
                                                                    <span className="text-[10px] font-extrabold uppercase text-blue-700">
                                                                        Windows ({windows.length})
                                                                    </span>
                                                                    <button
                                                                        type="button"
                                                                        disabled={busy}
                                                                        onClick={() => handleAddOpening(wall.projectWallId, 'Window')}
                                                                        className="inline-flex items-center gap-0.5 text-[10px] font-bold text-blue-700 hover:underline"
                                                                    >
                                                                        <Plus size={11} /> Add another window
                                                                    </button>
                                                                </div>
                                                                {windows.map((win, idx) => {
                                                                    const sizeVal = formatSizeStr(win.width, win.height);
                                                                    return (
                                                                        <div key={win.projectOpeningId} className="mb-1.5 flex items-center gap-1.5">
                                                                            <select
                                                                                value={WINDOW_SIZES.includes(sizeVal) ? sizeVal : 'custom'}
                                                                                onChange={(e) => {
                                                                                    if (e.target.value !== 'custom') {
                                                                                        handleChangeOpeningSize(win, e.target.value);
                                                                                    }
                                                                                }}
                                                                                className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-800"
                                                                            >
                                                                                {WINDOW_SIZES.map((s) => (
                                                                                    <option key={s} value={s}>
                                                                                        W{idx + 1} · {s.replace(' x ', '′ × ')}′
                                                                                    </option>
                                                                                ))}
                                                                                {!WINDOW_SIZES.includes(sizeVal) && (
                                                                                    <option value="custom">
                                                                                        W{idx + 1} · {win.width}′ × {win.height}′
                                                                                    </option>
                                                                                )}
                                                                            </select>
                                                                            <input
                                                                                type="number"
                                                                                step="0.5"
                                                                                min="1"
                                                                                defaultValue={win.width}
                                                                                onBlur={(e) => {
                                                                                    if (Number(e.target.value) !== Number(win.width)) {
                                                                                        handleCustomOpeningResize(win, 'width', e.target.value);
                                                                                    }
                                                                                }}
                                                                                title="Window width (ft)"
                                                                                className="h-8 w-12 rounded-lg border border-slate-200 bg-white px-1.5 text-center text-[11px] font-bold"
                                                                            />
                                                                            <span className="text-[10px] text-slate-400">×</span>
                                                                            <input
                                                                                type="number"
                                                                                step="0.5"
                                                                                min="1"
                                                                                defaultValue={win.height}
                                                                                onBlur={(e) => {
                                                                                    if (Number(e.target.value) !== Number(win.height)) {
                                                                                        handleCustomOpeningResize(win, 'height', e.target.value);
                                                                                    }
                                                                                }}
                                                                                title="Window height (ft)"
                                                                                className="h-8 w-12 rounded-lg border border-slate-200 bg-white px-1.5 text-center text-[11px] font-bold"
                                                                            />
                                                                            <button
                                                                                type="button"
                                                                                disabled={busy}
                                                                                onClick={() => handleDeleteOpening(win)}
                                                                                className="rounded-md p-1.5 text-rose-500 hover:bg-rose-50"
                                                                                title="Remove window"
                                                                            >
                                                                                <Trash2 size={13} />
                                                                            </button>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>

                                                            {/* SHARED WALL THICKNESS & OPEN WALL CHECKBOX */}
                                                            <div className="mt-2 rounded-lg border border-blue-200 bg-white p-2.5">
                                                                <div className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wide text-blue-700">
                                                                    Wall / Shared Wall Thickness
                                                                </div>
                                                                <div className="flex flex-wrap gap-4 text-[11px] font-semibold text-slate-700">
                                                                    {['9', '4.5'].map((thk) => (
                                                                        <label key={thk} className="inline-flex cursor-pointer items-center gap-1.5">
                                                                            <input
                                                                                type="radio"
                                                                                name={`thk-${room.projectRoomId}-${wall.projectWallId}`}
                                                                                checked={activeThickness === thk}
                                                                                onChange={() =>
                                                                                    handleWallThicknessChange(
                                                                                        wall,
                                                                                        thk,
                                                                                        wallConns[0] || null
                                                                                    )
                                                                                }
                                                                                className="accent-blue-600"
                                                                            />
                                                                            {thk} Inch
                                                                        </label>
                                                                    ))}
                                                                </div>

                                                                {wallConns.length > 0 ? (
                                                                    <div className="mt-2 space-y-1.5 border-t border-slate-100 pt-2">
                                                                        {wallConns.map((c) => {
                                                                            const otherName =
                                                                                c.room1Id === room.projectRoomId
                                                                                    ? c.room2Name
                                                                                    : c.room1Name;
                                                                            const checkedOpen = Boolean(c.room1IsOpen || c.room2IsOpen);
                                                                            return (
                                                                                <div key={c.connectionId} className="rounded-lg bg-slate-50 p-2 text-[11px]">
                                                                                    <div className="flex items-center justify-between text-slate-600">
                                                                                        <span className="inline-flex items-center gap-1 font-semibold">
                                                                                            <Home size={11} /> Shared with: <strong>{otherName}</strong>
                                                                                        </span>
                                                                                        {c.room1SharedLength && (
                                                                                            <span>{c.room1SharedLength} ft</span>
                                                                                        )}
                                                                                    </div>
                                                                                    <label className="mt-1.5 flex cursor-pointer items-center gap-2 font-bold text-slate-800">
                                                                                        <input
                                                                                            type="checkbox"
                                                                                            checked={checkedOpen}
                                                                                            disabled={busy}
                                                                                            onChange={(e) =>
                                                                                                handleToggleOpenWall({
                                                                                                    conn: c,
                                                                                                    isOpen: e.target.checked,
                                                                                                })
                                                                                            }
                                                                                            className="h-3.5 w-3.5 rounded accent-amber-500"
                                                                                        />
                                                                                        Open wall (no wall between rooms)
                                                                                    </label>
                                                                                </div>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                ) : (
                                                                    <div className="mt-2 border-t border-slate-100 pt-2 text-[11px]">
                                                                        <div className="flex items-center gap-1.5">
                                                                            <select
                                                                                value={customDraft.otherRoomId}
                                                                                onChange={(e) =>
                                                                                    setCustomOpening((p) => ({
                                                                                        ...p,
                                                                                        [wall.projectWallId]: {
                                                                                            ...customDraft,
                                                                                            otherRoomId: e.target.value,
                                                                                        },
                                                                                    }))
                                                                                }
                                                                                className="h-7 flex-1 rounded border border-slate-200 bg-slate-50 px-2 text-[11px]"
                                                                            >
                                                                                <option value="">Share with room (optional)...</option>
                                                                                {rooms
                                                                                    .filter((or) => or.projectRoomId !== room.projectRoomId)
                                                                                    .map((or) => (
                                                                                        <option key={or.projectRoomId} value={or.projectRoomId}>
                                                                                            {or.roomName}
                                                                                        </option>
                                                                                    ))}
                                                                            </select>
                                                                            {customDraft.otherRoomId && (
                                                                                <button
                                                                                    type="button"
                                                                                    disabled={busy}
                                                                                    onClick={() =>
                                                                                        handleCreateSharedLinkAndToggle(
                                                                                            room,
                                                                                            wall,
                                                                                            customDraft.otherRoomId,
                                                                                            isWallOpen,
                                                                                            activeThickness
                                                                                        )
                                                                                    }
                                                                                    className="rounded bg-blue-600 px-2 py-1 text-[10px] font-bold text-white"
                                                                                >
                                                                                    Link
                                                                                </button>
                                                                            )}
                                                                        </div>
                                                                        <label className="mt-1.5 flex cursor-pointer items-center gap-2 font-bold text-slate-800">
                                                                            <input
                                                                                type="checkbox"
                                                                                checked={isWallOpen}
                                                                                disabled={busy}
                                                                                onChange={(e) =>
                                                                                    handleToggleOpenWall({
                                                                                        wall,
                                                                                        isOpen: e.target.checked,
                                                                                    })
                                                                                }
                                                                                className="h-3.5 w-3.5 rounded accent-amber-500"
                                                                            />
                                                                            Open wall (subtract bricks from BOQ)
                                                                        </label>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </article>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </section>
                            );
                        })}
                    </div>

                    {/* Right Sidebar: Add Another Space */}
                    <div>
                        <form onSubmit={handleAddRoom} className="sticky top-28 space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                                <Plus size={16} className="text-amber-500" /> Add Another Space
                            </h3>
                            <p className="text-xs text-slate-500">
                                Adding a space creates its walls so you can configure doors, windows, and shared walls.
                            </p>
                            <input
                                type="text"
                                required
                                value={newRoom.roomName}
                                onChange={(e) => setNewRoom((p) => ({ ...p, roomName: e.target.value }))}
                                placeholder="Room Name (e.g. Guest Room)"
                                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                            />
                            <select
                                value={newRoom.roomType}
                                onChange={(e) => setNewRoom((p) => ({ ...p, roomType: e.target.value }))}
                                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                            >
                                {['Bedroom', 'Bathroom', 'Kitchen', 'TV Lounge', 'Drawing Room', 'Store Room'].map((rt) => (
                                    <option key={rt} value={rt}>{rt}</option>
                                ))}
                            </select>
                            <div className="grid grid-cols-2 gap-3">
                                <input
                                    type="number"
                                    step="0.5"
                                    min="2"
                                    required
                                    value={newRoom.length}
                                    onChange={(e) => setNewRoom((p) => ({ ...p, length: e.target.value }))}
                                    placeholder="Length (ft)"
                                    className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                                />
                                <input
                                    type="number"
                                    step="0.5"
                                    min="2"
                                    required
                                    value={newRoom.width}
                                    onChange={(e) => setNewRoom((p) => ({ ...p, width: e.target.value }))}
                                    placeholder="Width (ft)"
                                    className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={busy}
                                className="w-full rounded-full border-2 border-amber-400 bg-white py-2.5 text-sm font-bold text-[#0b1d39] transition hover:bg-amber-50"
                            >
                                + Add Another Space
                            </button>
                        </form>
                    </div>
                </div>
            ) : (
                /* ROOF / SLAB DETAILS (22@.png & 23.png) */
                <form onSubmit={handleSaveSlab} className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0b1d39] text-amber-400">
                            <Home size={20} />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-900">
                                {activeFloor === 0 ? 'Ground Floor' : 'First Floor'} — Roof / Slab Details
                            </h2>
                            <p className="text-xs text-slate-500">
                                Add the structural details as per your engineer&apos;s specifications.
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="text-xs font-semibold text-slate-600">Roof Length (ft)</label>
                            <input
                                type="number"
                                step="0.5"
                                value={activeSlab.length}
                                onChange={(e) =>
                                    setSlabByFloor((p) => ({
                                        ...p,
                                        [activeFloor]: { ...activeSlab, length: e.target.value },
                                    }))
                                }
                                className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-semibold"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-slate-600">Roof Width (ft)</label>
                            <input
                                type="number"
                                step="0.5"
                                value={activeSlab.width}
                                onChange={(e) =>
                                    setSlabByFloor((p) => ({
                                        ...p,
                                        [activeFloor]: { ...activeSlab, width: e.target.value },
                                    }))
                                }
                                className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-semibold"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-slate-600">Slab Thickness (inches)</label>
                            <select
                                value={activeSlab.slabThickness}
                                onChange={(e) =>
                                    setSlabByFloor((p) => ({
                                        ...p,
                                        [activeFloor]: { ...activeSlab, slabThickness: e.target.value },
                                    }))
                                }
                                className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-semibold"
                            >
                                {['4', '4.5', '5', '5.5', '6', '7', '8'].map((v) => (
                                    <option key={v} value={v}>{v} inches</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-slate-600">Steel Diameter (mm)</label>
                            <select
                                value={activeSlab.steelDiameter}
                                onChange={(e) =>
                                    setSlabByFloor((p) => ({
                                        ...p,
                                        [activeFloor]: { ...activeSlab, steelDiameter: e.target.value },
                                    }))
                                }
                                className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-semibold"
                            >
                                {['10', '12', '16', '20'].map((v) => (
                                    <option key={v} value={v}>{v} mm</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-slate-600">Steel Spacing (inches)</label>
                            <select
                                value={activeSlab.steelSpacing}
                                onChange={(e) =>
                                    setSlabByFloor((p) => ({
                                        ...p,
                                        [activeFloor]: { ...activeSlab, steelSpacing: e.target.value },
                                    }))
                                }
                                className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-semibold"
                            >
                                {['4', '5', '6', '7', '8', '9', '10', '12'].map((v) => (
                                    <option key={v} value={v}>{v} inches</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={busy}
                        className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-8 py-3 text-sm font-bold text-[#0b1d39] hover:bg-amber-300"
                    >
                        <Save size={16} /> Save Roof / Slab Details
                    </button>
                </form>
            )}
        </div>
    );
}
