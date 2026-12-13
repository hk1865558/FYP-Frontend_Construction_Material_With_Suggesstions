import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    ArrowRight,
    Plus,
    Trash2,
    ChevronDown,
    ChevronUp,
    Lock,
    Save,
    CheckCircle2,
    LoaderCircle,
    Receipt,
} from 'lucide-react';
import api from '../../../services/api';

const DOOR_SIZES = ['3 x 7', '3.5 x 7', '4 x 7', '4 x 8', '2.5 x 7'];
const WINDOW_SIZES = ['4 x 4', '3 x 3', '5 x 4', '6 x 4', '2 x 3'];

const parseSize = (str) => {
    const parts = String(str || '').split('x').map((s) => Number(s.trim()));
    if (parts.length === 2 && parts[0] > 0 && parts[1] > 0) {
        return { width: parts[0], height: parts[1] };
    }
    return { width: 3, height: 7 };
};

const sizeToStr = (w, h) => `${Number(w)} x ${Number(h)}`;

export default function CustomerFloorCustomizePage({ floorNumber = 0 }) {
    const navigate = useNavigate();
    const { projectId } = useParams();
    const isFirstFloor = Number(floorNumber) === 1;
    const floorTitle = isFirstFloor ? 'First Floor' : 'Ground Floor';

    const [project, setProject] = useState(null);
    const [floorMeta, setFloorMeta] = useState(null);
    const [rooms, setRooms] = useState([]);
    const [selectedRoomId, setSelectedRoomId] = useState(null);

    // Local editable state per wall on this floor (doors, windows, sharedThickness, sharedConnections / isOpen)
    const [wallStates, setWallStates] = useState({});
    const [roomWallLinks, setRoomWallLinks] = useState([]);
    const [floorBoq, setFloorBoq] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const loadFloorData = useCallback(async () => {
        try {
            setError('');
            const [projRes, billRes] = await Promise.all([
                api.get(`/customer/projects/${projectId}`),
                api.get(`/customer/projects/${projectId}/bill`).catch(() => null),
            ]);

            if (!projRes.data?.success) {
                throw new Error(projRes.data?.message || 'Unable to load project.');
            }

            const data = projRes.data;
            setProject(data.project);

            const fl = (data.floors || []).find((f) => Number(f.floorNumber) === Number(floorNumber));
            setFloorMeta(fl || null);

            const flRooms = (data.rooms || []).filter((r) => Number(r.floorNumber) === Number(floorNumber));
            setRooms(flRooms);
            setSelectedRoomId((prev) =>
                flRooms.some((r) => r.projectRoomId === prev) ? prev : flRooms[0]?.projectRoomId || null
            );

            const flRoomWallLinks = (data.roomWalls || []).filter(
                (rw) => Number(rw.floorNumber) === Number(floorNumber)
            );
            setRoomWallLinks(flRoomWallLinks);

            const flWalls = (data.walls || []).filter((w) => Number(w.floorNumber) === Number(floorNumber));
            const allOpenings = data.openings || [];
            const flConns = (data.sharedWallConnections || []).filter(
                (c) => Number(c.floorNumber) === Number(floorNumber)
            );

            const map = {};
            for (const w of flWalls) {
                const wOpenings = allOpenings
                    .filter((o) => o.projectWallId === w.projectWallId)
                    .map((o) => ({
                        localId: `op-${o.projectOpeningId}`,
                        openingType: o.openingType,
                        width: Number(o.width),
                        height: Number(o.height),
                        openingName: o.openingName,
                    }));

                const wConns = flConns
                    .filter((c) => c.wall1Id === w.projectWallId || c.wall2Id === w.projectWallId)
                    .map((c) => ({
                        connectionId: c.connectionId,
                        room1Id: c.room1Id,
                        room2Id: c.room2Id,
                        room1Name: c.room1Name,
                        room2Name: c.room2Name,
                        sharedLength: c.room1SharedLength || c.room2SharedLength,
                        isOpen: Boolean(c.room1IsOpen || c.room2IsOpen),
                    }));

                const rwLink = flRoomWallLinks.find((rw) => rw.projectWallId === w.projectWallId);

                map[w.projectWallId] = {
                    projectWallId: w.projectWallId,
                    wallName: w.wallName,
                    length: Number(w.length),
                    thickness: Number(w.thickness || 9),
                    sharedThickness: String(Number(w.sharedThickness || w.thickness || 9)),
                    isSharedWall: wConns.length > 0,
                    sharedConnections: wConns,
                    isOpen: wConns.length > 0 ? wConns.some((c) => c.isOpen) : Boolean(rwLink?.isOpen),
                    openings: wOpenings,
                };
            }
            setWallStates(map);

            if (billRes?.data?.success && billRes.data.bill) {
                const items = isFirstFloor
                    ? billRes.data.bill.grayStructure?.firstFloor || []
                    : billRes.data.bill.grayStructure?.groundFloor || [];
                setFloorBoq(items);
            }
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Unable to load customization data.');
        } finally {
            setLoading(false);
        }
    }, [projectId, floorNumber, isFirstFloor]);

    useEffect(() => {
        const id = setTimeout(() => loadFloorData(), 0);
        return () => clearTimeout(id);
    }, [loadFloorData]);

    const toggleOpeningType = (wallId, type) => {
        setWallStates((prev) => {
            const w = prev[wallId];
            if (!w) return prev;
            const hasAny = w.openings.some((o) => o.openingType === type);
            let nextOpenings;
            if (hasAny) {
                nextOpenings = w.openings.filter((o) => o.openingType !== type);
            } else {
                const def = type === 'Door' ? { width: 3, height: 7 } : { width: 4, height: 4 };
                nextOpenings = [
                    ...w.openings,
                    {
                        localId: `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                        openingType: type,
                        width: def.width,
                        height: def.height,
                        openingName: `${type} ${def.width}x${def.height}`,
                    },
                ];
            }
            return { ...prev, [wallId]: { ...w, openings: nextOpenings } };
        });
        setMessage('');
    };

    const addOpening = (wallId, type) => {
        const def = type === 'Door' ? { width: 3, height: 7 } : { width: 4, height: 4 };
        setWallStates((prev) => {
            const w = prev[wallId];
            if (!w) return prev;
            return {
                ...prev,
                [wallId]: {
                    ...w,
                    openings: [
                        ...w.openings,
                        {
                            localId: `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                            openingType: type,
                            width: def.width,
                            height: def.height,
                            openingName: `${type} ${def.width}x${def.height}`,
                        },
                    ],
                },
            };
        });
        setMessage('');
    };

    const updateOpeningSize = (wallId, localId, sizeStr) => {
        const parsed = parseSize(sizeStr);
        setWallStates((prev) => {
            const w = prev[wallId];
            if (!w) return prev;
            return {
                ...prev,
                [wallId]: {
                    ...w,
                    openings: w.openings.map((o) =>
                        o.localId === localId
                            ? {
                                  ...o,
                                  width: parsed.width,
                                  height: parsed.height,
                                  openingName: `${o.openingType} ${parsed.width}x${parsed.height}`,
                              }
                            : o
                    ),
                },
            };
        });
        setMessage('');
    };

    const removeOpening = (wallId, localId) => {
        setWallStates((prev) => {
            const w = prev[wallId];
            if (!w) return prev;
            return {
                ...prev,
                [wallId]: {
                    ...w,
                    openings: w.openings.filter((o) => o.localId !== localId),
                },
            };
        });
        setMessage('');
    };

    const updateSharedThickness = (wallId, thickness) => {
        setWallStates((prev) => {
            const w = prev[wallId];
            if (!w) return prev;
            return {
                ...prev,
                [wallId]: {
                    ...w,
                    sharedThickness: thickness,
                },
            };
        });
        setMessage('');
    };

    const toggleOpenWall = (wallId, connectionId, checked) => {
        setWallStates((prev) => {
            const w = prev[wallId];
            if (!w) return prev;
            const updatedConns = w.sharedConnections.map((c) =>
                c.connectionId === connectionId ? { ...c, isOpen: checked } : c
            );
            return {
                ...prev,
                [wallId]: {
                    ...w,
                    isOpen: updatedConns.length > 0 ? updatedConns.some((c) => c.isOpen) : checked,
                    sharedConnections: updatedConns,
                },
            };
        });
        setMessage('');
    };

    const saveCurrentFloorPlan = async () => {
        const wallsPayload = Object.values(wallStates).map((w) => ({
            projectWallId: w.projectWallId,
            sharedThickness: w.isSharedWall ? Number(w.sharedThickness) : undefined,
            sharedConnections: w.sharedConnections.map((c) => ({
                connectionId: c.connectionId,
                isOpen: c.isOpen,
            })),
            isOpen: w.isOpen,
            openings: w.openings.map((o) => ({
                openingType: o.openingType,
                openingName: o.openingName,
                width: o.width,
                height: o.height,
            })),
        }));

        const res = await api.put(
            `/customer/projects/${projectId}/floors/${floorNumber}/save-plan`,
            { walls: wallsPayload, billScope: 'gray' }
        );
        if (!res.data?.success) {
            throw new Error(res.data?.message || 'Unable to save floor plan.');
        }
        if (res.data.bill) {
            const items = isFirstFloor
                ? res.data.bill.grayStructure?.firstFloor || []
                : res.data.bill.grayStructure?.groundFloor || [];
            setFloorBoq(items);
        }
        return res.data;
    };

    const handleSavePlanClick = async () => {
        try {
            setSaving(true);
            setError('');
            setMessage('');
            const res = await saveCurrentFloorPlan();
            setMessage(res.message || `${floorTitle} plan saved and BOQ updated!`);
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Save failed.');
        } finally {
            setSaving(false);
        }
    };

    const handleNextOrGenerate = async () => {
        try {
            setSaving(true);
            setError('');
            await saveCurrentFloorPlan();
            if (!isFirstFloor) {
                navigate(`/customer/projects/${projectId}/customize/first-floor`);
            } else {
                navigate(`/customer/projects/${projectId}/material-quality?scope=gray`);
            }
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Unable to proceed.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl bg-white shadow-sm">
                <LoaderCircle size={34} className="animate-spin text-blue-600" />
                <p className="mt-3 text-sm text-slate-500">Loading {floorTitle} customization...</p>
            </div>
        );
    }

    const activeRoom = rooms.find((r) => r.projectRoomId === selectedRoomId) || rooms[0];
    const activeRoomWalls = activeRoom
        ? roomWallLinks
              .filter((rw) => rw.projectRoomId === activeRoom.projectRoomId)
              .map((rw) => ({
                  wallCode: rw.wallCode || `W${rw.projectWallId}`,
                  wall: wallStates[rw.projectWallId],
              }))
              .filter((x) => x.wall)
        : [];

    return (
        <div className="space-y-6 pb-10">
            {/* Top Breadcrumb + Floor Switch */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                    type="button"
                    onClick={() =>
                        isFirstFloor
                            ? navigate(`/customer/projects/${projectId}/customize/ground-floor`)
                            : navigate(`/customer/projects/${projectId}`)
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                    <ArrowLeft size={16} />
                    {isFirstFloor ? 'Back to Ground Floor' : 'Back to Project'}
                </button>

                <div className="flex items-center gap-2 rounded-xl bg-white p-1 border border-slate-200 shadow-2xs">
                    <button
                        type="button"
                        onClick={() => navigate(`/customer/projects/${projectId}/customize/ground-floor`)}
                        className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                            !isFirstFloor ? 'bg-[#0b1d39] text-amber-400' : 'text-slate-600 hover:bg-slate-50'
                        }`}
                    >
                        Ground Floor
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate(`/customer/projects/${projectId}/customize/first-floor`)}
                        className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                            isFirstFloor ? 'bg-[#0b1d39] text-amber-400' : 'text-slate-600 hover:bg-slate-50'
                        }`}
                    >
                        First Floor
                    </button>
                </div>
            </div>

            {message && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-semibold text-emerald-700">
                    <CheckCircle2 size={18} />
                    <span>{message}</span>
                </div>
            )}
            {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-semibold text-rose-700">
                    {error}
                </div>
            )}

            {/* 1. Locked Floor Settings Card (matches screenshot) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h2 className="text-base font-bold text-slate-900">{floorTitle} Settings</h2>
                        <p className="text-xs text-slate-400">
                            {project?.projectName} · {project?.plotName} ({project?.length} × {project?.width} ft)
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-6">
                        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2">
                            <span className="text-xs text-slate-500">Wall Height</span>
                            <span className="inline-flex items-center gap-1 rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                                <Lock size={10} /> Locked
                            </span>
                            <span className="text-sm font-extrabold text-slate-900">
                                {Number(floorMeta?.wallHeight || 10)} ft
                            </span>
                        </div>
                        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2">
                            <span className="text-xs text-slate-500">Outer Wall Thickness</span>
                            <span className="inline-flex items-center gap-1 rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                                <Lock size={10} /> Locked
                            </span>
                            <span className="text-sm font-extrabold text-slate-900">
                                {Number(floorMeta?.normalWallThickness || 9)}&quot;
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* 2. Desktop Split: Interactive Blueprint + Live Floor BOQ (left) | Wall Customizations (right) */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
                {/* Left Column: Select Customizations Room Grid + Live BOQ */}
                <div className="space-y-5">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <h3 className="text-sm font-bold text-blue-700">Select Customizations</h3>
                        <p className="mt-1 text-[11px] text-slate-500">
                            Click any room below to customize its doors, windows, and shared walls.
                        </p>

                        {/* Visual Room Plan Grid (matching screenshot) */}
                        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border-2 border-slate-800 bg-slate-50 p-3">
                            {rooms.map((r) => {
                                const isSel = activeRoom?.projectRoomId === r.projectRoomId;
                                const rt = String(r.roomType || '').toLowerCase();
                                const tintClass = isSel
                                    ? 'border-blue-600 bg-amber-100 ring-2 ring-amber-300'
                                    : rt.includes('bath')
                                      ? 'border-slate-300 bg-indigo-50/70 hover:bg-indigo-100/70'
                                      : rt.includes('kitchen') || rt.includes('lawn')
                                        ? 'border-slate-300 bg-emerald-50/80 hover:bg-emerald-100/80'
                                        : 'border-slate-300 bg-white hover:bg-slate-100';
                                return (
                                    <button
                                        key={r.projectRoomId}
                                        type="button"
                                        onClick={() => setSelectedRoomId(r.projectRoomId)}
                                        className={`flex min-h-[72px] flex-col items-center justify-center rounded-lg border p-2 text-center transition ${tintClass}`}
                                    >
                                        <span className="text-xs font-extrabold text-slate-900">{r.roomName}</span>
                                        <span className="mt-0.5 text-[10px] font-medium text-slate-500">
                                            {r.length} × {r.width} ft
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        <p className="mt-3 text-center text-[11px] text-slate-400">
                            {floorTitle} Plan ({project?.length}ft × {project?.width}ft) · Only doors, windows and shared walls can be changed.
                        </p>
                    </div>

                    {/* Live Floor BOQ Card */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="mb-3 flex items-center justify-between">
                            <h3 className="text-sm font-bold text-slate-900">{floorTitle} Gray BOQ</h3>
                            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-700">
                                Live Quantities
                            </span>
                        </div>
                        <table className="w-full text-left text-xs">
                            <thead className="border-b border-slate-100 text-slate-400">
                                <tr>
                                    <th className="py-2">Material</th>
                                    <th className="py-2 text-right">Qty</th>
                                    <th className="py-2 text-right">Unit</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {floorBoq.length === 0 ? (
                                    <tr>
                                        <td colSpan={3} className="py-4 text-center text-slate-400">
                                            Click &quot;Save Plan&quot; to update BOQ.
                                        </td>
                                    </tr>
                                ) : (
                                    floorBoq.map((item) => (
                                        <tr key={item.materialName}>
                                            <td className="py-2 font-semibold text-slate-800">{item.materialName}</td>
                                            <td className="py-2 text-right font-bold text-[#0b1d39]">
                                                {Number(item.requiredQuantity).toLocaleString()}
                                            </td>
                                            <td className="py-2 text-right text-slate-500">{item.unit}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Right Column: Room Accordion & Wall Cards (W1, W2, W3, W4) */}
                <div className="space-y-4">
                    {rooms.map((room, rIdx) => {
                        const isExpanded = activeRoom?.projectRoomId === room.projectRoomId;
                        return (
                            <section
                                key={room.projectRoomId}
                                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                            >
                                <button
                                    type="button"
                                    onClick={() =>
                                        setSelectedRoomId(isExpanded ? null : room.projectRoomId)
                                    }
                                    className="flex w-full items-center justify-between px-5 py-3.5 text-left hover:bg-slate-50"
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                                            {rIdx + 1}
                                        </span>
                                        <span className="text-sm font-extrabold text-slate-900">
                                            {room.roomName}
                                        </span>
                                        <span className="text-xs text-slate-400">
                                            ({room.length} × {room.width} ft)
                                        </span>
                                    </div>
                                    {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                                </button>

                                {isExpanded && (
                                    <div className="grid grid-cols-1 gap-4 border-t border-slate-100 p-4 md:grid-cols-2">
                                        {activeRoomWalls.map(({ wallCode, wall }) => {
                                            const doors = wall.openings.filter((o) => o.openingType === 'Door');
                                            const windows = wall.openings.filter((o) => o.openingType === 'Window');

                                            return (
                                                <article
                                                    key={wall.projectWallId}
                                                    className={`rounded-xl border p-3.5 ${
                                                        wall.isSharedWall
                                                            ? 'border-blue-300 bg-sky-50/40'
                                                            : 'border-slate-200 bg-white'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <h4 className="text-xs font-extrabold text-slate-900">
                                                            {wallCode}
                                                            {wall.isSharedWall ? ' (shared wall)' : ''}
                                                        </h4>
                                                        <span className="text-[11px] font-semibold text-slate-500">
                                                            {wall.length} ft
                                                        </span>
                                                    </div>

                                                    {/* Door & Window Checkboxes ONLY */}
                                                    <div className="mt-2 flex items-center gap-4">
                                                        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-700">
                                                            <input
                                                                type="checkbox"
                                                                checked={doors.length > 0}
                                                                onChange={() => toggleOpeningType(wall.projectWallId, 'Door')}
                                                                className="h-3.5 w-3.5 rounded accent-blue-600"
                                                            />
                                                            Door
                                                        </label>
                                                        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-700">
                                                            <input
                                                                type="checkbox"
                                                                checked={windows.length > 0}
                                                                onChange={() => toggleOpeningType(wall.projectWallId, 'Window')}
                                                                className="h-3.5 w-3.5 rounded accent-blue-600"
                                                            />
                                                            Window
                                                        </label>
                                                    </div>

                                                    {/* DOORS BOX */}
                                                    {doors.length > 0 && (
                                                        <div className="mt-2.5 rounded-lg border border-blue-100 bg-sky-50/60 p-2.5">
                                                            <span className="mb-1.5 block text-[10px] font-extrabold uppercase text-blue-700">
                                                                Door ({doors.length})
                                                            </span>
                                                            <div className="space-y-1.5">
                                                                {doors.map((d) => {
                                                                    const val = sizeToStr(d.width, d.height);
                                                                    return (
                                                                        <div key={d.localId} className="flex items-center gap-1.5">
                                                                            <select
                                                                                value={DOOR_SIZES.includes(val) ? val : '3 x 7'}
                                                                                onChange={(e) =>
                                                                                    updateOpeningSize(wall.projectWallId, d.localId, e.target.value)
                                                                                }
                                                                                className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-800"
                                                                            >
                                                                                {DOOR_SIZES.map((s) => (
                                                                                    <option key={s} value={s}>
                                                                                        {s.replace(' x ', "' × ")}&apos;
                                                                                    </option>
                                                                                ))}
                                                                            </select>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => removeOpening(wall.projectWallId, d.localId)}
                                                                                className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-500 hover:bg-rose-50"
                                                                                title="Remove door"
                                                                            >
                                                                                <Trash2 size={13} />
                                                                            </button>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                            <button
                                                                type="button"
                                                                onClick={() => addOpening(wall.projectWallId, 'Door')}
                                                                className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-blue-300 bg-white py-1.5 text-[11px] font-bold text-blue-700 hover:bg-blue-50"
                                                            >
                                                                <Plus size={12} /> Add another door
                                                            </button>
                                                        </div>
                                                    )}

                                                    {/* WINDOWS BOX */}
                                                    {windows.length > 0 && (
                                                        <div className="mt-2.5 rounded-lg border border-blue-100 bg-sky-50/60 p-2.5">
                                                            <span className="mb-1.5 block text-[10px] font-extrabold uppercase text-blue-700">
                                                                Window ({windows.length})
                                                            </span>
                                                            <div className="space-y-1.5">
                                                                {windows.map((win) => {
                                                                    const val = sizeToStr(win.width, win.height);
                                                                    return (
                                                                        <div key={win.localId} className="flex items-center gap-1.5">
                                                                            <select
                                                                                value={WINDOW_SIZES.includes(val) ? val : '4 x 4'}
                                                                                onChange={(e) =>
                                                                                    updateOpeningSize(wall.projectWallId, win.localId, e.target.value)
                                                                                }
                                                                                className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-800"
                                                                            >
                                                                                {WINDOW_SIZES.map((s) => (
                                                                                    <option key={s} value={s}>
                                                                                        {s.replace(' x ', "' × ")}&apos;
                                                                                    </option>
                                                                                ))}
                                                                            </select>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => removeOpening(wall.projectWallId, win.localId)}
                                                                                className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-500 hover:bg-rose-50"
                                                                                title="Remove window"
                                                                            >
                                                                                <Trash2 size={13} />
                                                                            </button>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                            <button
                                                                type="button"
                                                                onClick={() => addOpening(wall.projectWallId, 'Window')}
                                                                className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-blue-300 bg-white py-1.5 text-[11px] font-bold text-blue-700 hover:bg-blue-50"
                                                            >
                                                                <Plus size={12} /> Add another window
                                                            </button>
                                                        </div>
                                                    )}

                                                    {/* SHARED WALL BOX (if this wall is shared) */}
                                                    {wall.isSharedWall && (
                                                        <div className="mt-2.5 rounded-lg border border-blue-200 bg-sky-50/70 p-2.5 space-y-2.5">
                                                            {wall.sharedConnections.map((c) => {
                                                                const otherRoomName =
                                                                    c.room1Id === room.projectRoomId
                                                                        ? c.room2Name
                                                                        : c.room1Name;
                                                                return (
                                                                    <div key={c.connectionId} className="space-y-2">
                                                                        <div className="flex items-center justify-between">
                                                                            <span className="text-[10px] font-extrabold uppercase text-blue-700">
                                                                                Shared With
                                                                            </span>
                                                                            <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[9px] font-bold text-slate-600">
                                                                                Wall connection locked
                                                                            </span>
                                                                        </div>
                                                                        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800">
                                                                            {otherRoomName}
                                                                            {c.sharedLength ? ` · ${c.sharedLength} ft` : ` · ${wall.length} ft`}
                                                                        </div>

                                                                        <div>
                                                                            <span className="mb-1 block text-[10px] font-extrabold uppercase text-blue-700">
                                                                                Shared Wall Thickness
                                                                            </span>
                                                                            <div className="flex gap-4 text-xs font-semibold text-slate-700">
                                                                                {['9', '4.5'].map((thk) => (
                                                                                    <label key={thk} className="inline-flex cursor-pointer items-center gap-1.5">
                                                                                        <input
                                                                                            type="radio"
                                                                                            name={`thk-${wall.projectWallId}`}
                                                                                            checked={wall.sharedThickness === thk}
                                                                                            onChange={() => updateSharedThickness(wall.projectWallId, thk)}
                                                                                            className="accent-blue-600"
                                                                                        />
                                                                                        {thk} inch
                                                                                    </label>
                                                                                ))}
                                                                            </div>
                                                                        </div>

                                                                        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800">
                                                                            <input
                                                                                type="checkbox"
                                                                                checked={c.isOpen}
                                                                                onChange={(e) =>
                                                                                    toggleOpenWall(
                                                                                        wall.projectWallId,
                                                                                        c.connectionId,
                                                                                        e.target.checked
                                                                                    )
                                                                                }
                                                                                className="h-3.5 w-3.5 rounded accent-amber-500"
                                                                            />
                                                                            Open wall (no wall between the rooms)
                                                                        </label>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </article>
                                            );
                                        })}
                                    </div>
                                )}
                            </section>
                        );
                    })}

                    {/* Bottom Action Buttons (Save Plan + Next / Generate Bill) */}
                    <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
                        <button
                            type="button"
                            disabled={saving}
                            onClick={handleSavePlanClick}
                            className="inline-flex min-w-[200px] items-center justify-center gap-2 rounded-full bg-amber-400 px-8 py-3.5 text-sm font-bold text-[#0b1d39] shadow-md transition hover:bg-amber-300 disabled:opacity-60"
                        >
                            <Save size={17} />
                            {saving ? 'Saving Plan...' : 'Save Plan'}
                        </button>

                        <button
                            type="button"
                            disabled={saving}
                            onClick={handleNextOrGenerate}
                            className="inline-flex min-w-[200px] items-center justify-center gap-2 rounded-full bg-[#0b1d39] px-8 py-3.5 text-sm font-bold text-amber-400 shadow-md transition hover:bg-[#132d56] disabled:opacity-60"
                        >
                            {isFirstFloor ? (
                                <>
                                    <Receipt size={17} /> Generate Bill →
                                </>
                            ) : (
                                <>
                                    Next (First Floor) <ArrowRight size={17} />
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
