
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

import {
    CheckCircle2,
    AlertCircle,
    Pencil,
    ArrowRight,
    X,
    Home,
    FileText,
    DoorOpen,
    Ruler,
    Layers,
    ClipboardList,
    LoaderCircle,
    Eye,
} from 'lucide-react';

import api from '../../../services/api';

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const displayValue = (value, suffix = '') => {
    if (
        value === null ||
        value === undefined ||
        value === ''
    ) {
        return 'Not entered yet';
    }

    return `${value}${suffix}`;
};

const formatDimension = (length, width) => {
    if (
        length === null ||
        length === undefined ||
        width === null ||
        width === undefined ||
        length === '' ||
        width === ''
    ) {
        return 'Not entered yet';
    }

    return `${length} ft x ${width} ft`;
};

const getFloorNumber = (item, floors = []) => {
    if (
        item?.FloorNumber !== undefined &&
        item?.FloorNumber !== null
    ) {
        return Number(item.FloorNumber);
    }

    if (
        item?.floorNumber !== undefined &&
        item?.floorNumber !== null
    ) {
        return Number(item.floorNumber);
    }

    const floorId = item?.FloorID ?? item?.floorId;

    const matchingFloor = floors.find(
        (floor) =>
            Number(floor.FloorID ?? floor.floorId) ===
            Number(floorId)
    );

    return Number(
        matchingFloor?.FloorNumber ??
        matchingFloor?.floorNumber ??
        -1
    );
};

const isMissing = (value) => {
    return (
        typeof value !== 'string' ||
        value.trim() === '' ||
        value.includes('Not entered yet')
    );
};

const isValidPositiveNumber = (value) => {
    return (
        value !== null &&
        value !== undefined &&
        value !== '' &&
        Number.isFinite(Number(value)) &&
        Number(value) > 0
    );
};

const getFileName = (file) =>
    file.FileName || file.fileName || 'Uploaded file';

const getFilePurpose = (file) =>
    file.FilePurpose || file.filePurpose || 'Design file';

const getRoomName = (room) =>
    room.RoomName || room.roomName || 'Unnamed room';

const getWallName = (wall) =>
    wall.WallName || wall.wallName || 'Unnamed wall';

const getBoqMaterial = (item) =>
    item.material || item.MaterialName || item.Material || '';

const getBoqQuantity = (item) =>
    item.quantity ?? item.RequiredQuantity ?? item.Quantity;

const getBoqUnit = (item) =>
    item.unit || item.Unit || '';

const getRoofValue = (roof, key) => {
    if (!roof) return undefined;

    const pascalKey = key.charAt(0).toUpperCase() + key.slice(1);

    return roof[key] ?? roof[pascalKey];
};

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export default function PreviewDesignPage() {
    const navigate = useNavigate();
    const { state } = useLocation();

    const designId = state?.designId || state?.id;

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [design, setDesign] = useState(null);
    const [floors, setFloors] = useState([]);
    const [rooms, setRooms] = useState([]);
    const [walls, setWalls] = useState([]);
    const [roomWalls, setRoomWalls] = useState([]);
    const [openings, setOpenings] = useState([]);
    const [files, setFiles] = useState([]);

    const [roofSlab, setRoofSlab] = useState(null);
    const [boq, setBoq] = useState(null);

    const [activeSection, setActiveSection] = useState(null);
    const [publishValidationError, setPublishValidationError] =
        useState('');

    // --------------------------------------------------
    // FETCH DESIGN DATA
    // --------------------------------------------------

    useEffect(() => {
        let mounted = true;

        const fetchDesignData = async () => {
            if (!designId) {
                setError('Design ID is missing. Please return to My Designs.');
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError('');

                const results = await Promise.allSettled([
                    api.get(`/architect/designs/${designId}`),
                    api.get(`/architect/designs/${designId}/roof-slabs`),
                    api.get(`/architect/designs/${designId}/boq`),
                ]);

                if (!mounted) return;

                const designResult = results[0];
                const roofResult = results[1];
                const boqResult = results[2];

                if (designResult.status === 'rejected') {
                    throw designResult.reason;
                }

                const designResponse = designResult.value.data;

                if (!designResponse?.success) {
                    throw new Error(
                        designResponse?.message ||
                        'Unable to retrieve design details.'
                    );
                }

                const designData = designResponse.design || {};

                setDesign(designData);
                setFloors(designResponse.floors || []);
                setRooms(designResponse.rooms || []);
                setWalls(designResponse.walls || []);
                setRoomWalls(designResponse.roomWalls || []);
                setOpenings(designResponse.openings || []);
                setFiles(designResponse.files || []);

                if (roofResult.status === 'fulfilled') {
                    setRoofSlab(
                        roofResult.value.data?.roofSlab || null
                    );
                } else {
                    console.error(
                        'Roof details could not be loaded:',
                        roofResult.reason
                    );
                    setRoofSlab(null);
                }

                if (boqResult.status === 'fulfilled') {
                    setBoq(
                        boqResult.value.data?.boq || null
                    );
                } else {
                    console.error(
                        'BOQ details could not be loaded:',
                        boqResult.reason
                    );
                    setBoq(null);
                }
            } catch (err) {
                console.error(
                    'Preview design error:',
                    err.response?.data || err
                );

                if (mounted) {
                    setError(
                        err.response?.data?.message ||
                        err.message ||
                        'Unable to load design details.'
                    );
                }
            } finally {
                if (mounted) {
                    setLoading(false);
                }
            }
        };

        fetchDesignData();

        return () => {
            mounted = false;
        };
    }, [designId]);

    // --------------------------------------------------
    // DESIGN INFORMATION
    // --------------------------------------------------

    const designName =
        design?.DesignName ||
        design?.designName ||
        state?.designName ||
        state?.projectName ||
        'House Design';

    const plotSize =
        design?.PlotSize ||
        design?.plotSize ||
        state?.plotSize ||
        'Not entered yet';

    const designLength =
        design?.Length ??
        design?.PlotLength ??
        design?.length;

    const designWidth =
        design?.Width ??
        design?.PlotWidth ??
        design?.width;

    const dimension =
        formatDimension(designLength, designWidth) !== 'Not entered yet'
            ? formatDimension(designLength, designWidth)
            : state?.dimension || 'Not entered yet';

    const floorsLabel =
        floors.length > 0
            ? `${floors.length} Floors`
            : 'Not entered yet';

    const totalRooms = rooms.length;

    const totalWalls = walls.length;

    // --------------------------------------------------
    // FLOOR DATA
    // --------------------------------------------------

    const groundFloor = floors.find(
        (floor) =>
            Number(floor.FloorNumber ?? floor.floorNumber) === 0
    );

    const firstFloor = floors.find(
        (floor) =>
            Number(floor.FloorNumber ?? floor.floorNumber) === 1
    );

    const groundRooms = rooms.filter(
        (room) => getFloorNumber(room, floors) === 0
    );

    const firstRooms = rooms.filter(
        (room) => getFloorNumber(room, floors) === 1
    );

    const groundWalls = walls.filter(
        (wall) => getFloorNumber(wall, floors) === 0
    );

    const firstWalls = walls.filter(
        (wall) => getFloorNumber(wall, floors) === 1
    );

    const validRoom = (room) =>
        isValidPositiveNumber(room.Length ?? room.length) &&
        isValidPositiveNumber(room.Width ?? room.width);

    const validWall = (wall) =>
        isValidPositiveNumber(wall.Length ?? wall.length) &&
        isValidPositiveNumber(wall.Height ?? wall.height) &&
        isValidPositiveNumber(wall.Thickness ?? wall.thickness);

    const groundRoomsComplete =
        groundRooms.length > 0 &&
        groundRooms.every(validRoom);

    const firstRoomsComplete =
        firstRooms.length > 0 &&
        firstRooms.every(validRoom);

    const groundWallsComplete =
        groundWalls.length > 0 &&
        groundWalls.every(validWall);

    const firstWallsComplete =
        firstWalls.length > 0 &&
        firstWalls.every(validWall);

    // --------------------------------------------------
    // ROOF DATA
    // --------------------------------------------------

    const groundRoof = roofSlab?.groundFloor;
    const firstRoof = roofSlab?.firstFloor;

    const roofIsSaved = (roof) =>
        roof?.isSaved === true ||
        roof?.isSaved === 1 ||
        roof?.isSaved === '1';

    const roofHasValidValues = (roof) => {
        if (!roof || !roofIsSaved(roof)) return false;

        return (
            isValidPositiveNumber(getRoofValue(roof, 'length')) &&
            isValidPositiveNumber(getRoofValue(roof, 'width')) &&
            isValidPositiveNumber(getRoofValue(roof, 'steelDiameter')) &&
            isValidPositiveNumber(getRoofValue(roof, 'slabThickness')) &&
            isValidPositiveNumber(getRoofValue(roof, 'steelSpacing'))
        );
    };

    const roofComplete =
        roofHasValidValues(groundRoof) &&
        roofHasValidValues(firstRoof);

    // --------------------------------------------------
    // BOQ DATA
    // --------------------------------------------------

    const groundBoq = Array.isArray(boq?.groundFloor)
        ? boq.groundFloor
        : [];

    const firstBoq = Array.isArray(boq?.firstFloor)
        ? boq.firstFloor
        : [];

    const validBoqItem = (item) => {
        return (
            Boolean(getBoqMaterial(item)) &&
            isValidPositiveNumber(getBoqQuantity(item)) &&
            Boolean(getBoqUnit(item))
        );
    };

    const groundBoqComplete =
        groundBoq.length > 0 &&
        groundBoq.every(validBoqItem);

    const firstBoqComplete =
        firstBoq.length > 0 &&
        firstBoq.every(validBoqItem);

    const boqComplete =
        groundBoqComplete && firstBoqComplete;

    // --------------------------------------------------
    // PLOT AND FLOOR PLAN VALIDATION
    // --------------------------------------------------

    const plotComplete =
        !isMissing(designName) &&
        !isMissing(plotSize) &&
        !isMissing(dimension);

    const floorPlansComplete = files.length > 0;

    // --------------------------------------------------
    // SECTION CARDS
    // --------------------------------------------------

    const detailCards = useMemo(() => {
        const floorPlanItems = files.length > 0
            ? files.map((file, index) => ({
                label: `File ${index + 1}`,
                value: `${getFileName(file)} (${getFilePurpose(file)})`,
            }))
            : [
                {
                    label: 'Uploaded Floor Plans',
                    value: 'Not entered yet',
                },
            ];

        const roomItems = [
            {
                label: 'Ground Floor Rooms',
                value: groundRooms.length
                    ? `${groundRooms.length} Rooms`
                    : 'Not entered yet',
            },
            {
                label: 'First Floor Rooms',
                value: firstRooms.length
                    ? `${firstRooms.length} Rooms`
                    : 'Not entered yet',
            },
            {
                label: 'Ground Floor Room Dimensions',
                value: groundRoomsComplete
                    ? 'Completed'
                    : 'Not entered yet',
            },
            {
                label: 'First Floor Room Dimensions',
                value: firstRoomsComplete
                    ? 'Completed'
                    : 'Not entered yet',
            },
        ];

        const wallItems = [
            {
                label: 'Ground Floor Walls',
                value: groundWalls.length
                    ? `${groundWalls.length} Walls`
                    : 'Not entered yet',
            },
            {
                label: 'First Floor Walls',
                value: firstWalls.length
                    ? `${firstWalls.length} Walls`
                    : 'Not entered yet',
            },
            {
                label: 'Ground Floor Wall Dimensions',
                value: groundWallsComplete
                    ? 'Completed'
                    : 'Not entered yet',
            },
            {
                label: 'First Floor Wall Dimensions',
                value: firstWallsComplete
                    ? 'Completed'
                    : 'Not entered yet',
            },
            {
                label: 'Room-Wall Connections',
                value: roomWalls.length
                    ? `${roomWalls.length} Connections`
                    : 'Not entered yet',
            },
        ];

        const roofItems = [
            {
                label: 'Ground Floor Roof Slab',
                value: roofIsSaved(groundRoof)
                    ? 'Saved'
                    : 'Not entered yet',
            },
            {
                label: 'First Floor Roof Slab',
                value: roofIsSaved(firstRoof)
                    ? 'Saved'
                    : 'Not entered yet',
            },
            {
                label: 'Ground Floor Slab Dimensions',
                value: roofHasValidValues(groundRoof)
                    ? 'Completed'
                    : 'Not entered yet',
            },
            {
                label: 'First Floor Slab Dimensions',
                value: roofHasValidValues(firstRoof)
                    ? 'Completed'
                    : 'Not entered yet',
            },
        ];

        const boqItems = [
            {
                label: 'Ground Floor BOQ',
                value: groundBoq.length
                    ? `${groundBoq.length} Materials`
                    : 'Not entered yet',
            },
            {
                label: 'First Floor BOQ',
                value: firstBoq.length
                    ? `${firstBoq.length} Materials`
                    : 'Not entered yet',
            },
        ];

        return [
            {
                id: 'plot',
                title: 'Plot Details',
                description: 'House design and plot information',
                icon: Home,
                complete: plotComplete,
                completePath: '/architect/add-design',
                modalItems: [
                    {
                        label: 'Design Name',
                        value: displayValue(designName),
                    },
                    {
                        label: 'Plot Size',
                        value: displayValue(plotSize),
                    },
                    {
                        label: 'Dimensions',
                        value: displayValue(dimension),
                    },
                    {
                        label: 'Description',
                        value: displayValue(
                            design?.Description || design?.description
                        ),
                    },
                ],
            },
            {
                id: 'floor-plans',
                title: 'Floor Plans',
                description: 'Uploaded house floor plan files',
                icon: FileText,
                complete: floorPlansComplete,
                completePath: '/architect/add-design',
                modalItems: floorPlanItems,
            },
            {
                id: 'room-details',
                title: 'Room Details',
                description: 'Room dimensions and floor information',
                icon: DoorOpen,
                complete:
                    groundRoomsComplete && firstRoomsComplete,
                completePath: '/architect/ground-floor-dimensions',
                modalItems: roomItems,
            },
            {
                id: 'wall-details',
                title: 'Wall Details',
                description: 'Wall dimensions and room connections',
                icon: Ruler,
                complete:
                    groundWallsComplete &&
                    firstWallsComplete &&
                    roomWalls.length > 0,
                completePath: '/architect/ground-floor-dimensions',
                modalItems: wallItems,
            },
            {
                id: 'roof-details',
                title: 'Roof Details',
                description: 'Roof slab and steel specifications',
                icon: Layers,
                complete: roofComplete,
                completePath: '/architect/roof-slab-details',
                modalItems: roofItems,
            },
            {
                id: 'boq-summary',
                title: 'BOQ Summary',
                description: 'Construction materials and quantities',
                icon: ClipboardList,
                complete: boqComplete,
                completePath: '/architect/house-construction-boq',
                modalItems: boqItems,
            },
        ];
    }, [
        design,
        designName,
        plotSize,
        dimension,
        files,
        groundRooms,
        firstRooms,
        groundWalls,
        firstWalls,
        groundRoomsComplete,
        firstRoomsComplete,
        groundWallsComplete,
        firstWallsComplete,
        roomWalls,
        groundRoof,
        firstRoof,
        roofComplete,
        boq,
        groundBoq,
        firstBoq,
        boqComplete,
        plotComplete,
        floorPlansComplete,
    ]);

    // --------------------------------------------------
    // COMPLETION VALIDATION
    // --------------------------------------------------

    const incompleteSections = detailCards.filter(
        (card) => !card.complete
    );

    const allSectionsComplete =
        !loading &&
        !error &&
        detailCards.length === 6 &&
        incompleteSections.length === 0;

    const completedCount = detailCards.filter(
        (card) => card.complete
    ).length;

    // --------------------------------------------------
    // NAVIGATION
    // --------------------------------------------------

    const handleSectionNavigation = (section) => {
        navigate(section.completePath, {
            state: {
                ...state,
                designId,
                id: designId,
            },
        });
    };

    const handlePublish = () => {
        if (loading) return;

        if (error) {
            setPublishValidationError(
                'Design information could not be loaded. Please reload the page before publishing.'
            );
            return;
        }

        const incomplete = detailCards.filter(
            (card) => !card.complete
        );

        if (incomplete.length > 0) {
            setPublishValidationError(
                `Please complete the following sections: ${incomplete
                    .map((section) => section.title)
                    .join(', ')}.`
            );
            return;
        }

        setPublishValidationError('');

        navigate('/architect/design-published', {
            state: {
                ...state,
                designId,
                id: designId,
                designName,
                dimension,
                floorsLabel,
                totalRooms,
            },
        });
    };

    // --------------------------------------------------
    // LOADING STATE
    // --------------------------------------------------

    if (loading) {
        return (
            <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
                <LoaderCircle className="h-9 w-9 animate-spin text-blue-600" />
                <p className="text-sm font-semibold text-slate-500">
                    Loading design preview...
                </p>
            </div>
        );
    }

    // --------------------------------------------------
    // ERROR STATE
    // --------------------------------------------------

    if (error) {
        return (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
                <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />

                    <div>
                        <h2 className="font-bold text-red-800">
                            Unable to Load Design
                        </h2>

                        <p className="mt-1 text-sm text-red-700">
                            {error}
                        </p>

                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
                        >
                            Reload Page
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // --------------------------------------------------
    // MAIN UI
    // --------------------------------------------------

    return (
        <div className="flex min-h-full flex-col gap-5 pb-5">

            {/* HEADER */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                        Preview Your Design
                    </h1>

                    <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                        Review all design information before publishing.
                    </p>
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />

                    <span className="text-xs font-bold text-slate-700">
                        {completedCount} of 6 Sections Completed
                    </span>
                </div>
            </div>

            {/* COMPLETION PROGRESS */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                <div className="mb-2 flex items-center justify-between gap-3">
                    <span className="text-sm font-bold text-slate-800">
                        Design Completion
                    </span>

                    <span className="text-sm font-extrabold text-blue-700">
                        {Math.round((completedCount / 6) * 100)}%
                    </span>
                </div>

                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                        className="h-full rounded-full bg-blue-600 transition-all duration-500"
                        style={{
                            width: `${(completedCount / 6) * 100}%`,
                        }}
                    />
                </div>
            </div>

            {/* DESIGN OVERVIEW */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-base font-extrabold text-slate-900">
                            {designName}
                        </h2>

                        <p className="mt-1 text-xs text-slate-500">
                            {plotSize} · {dimension}
                        </p>
                    </div>

                    <span className="w-fit rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                        Design Preview
                    </span>
                </div>
            </section>

            {/* SECTION CARDS */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {detailCards.map((section) => {
                    const Icon = section.icon;

                    return (
                        <section
                            key={section.id}
                            className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:shadow-md sm:p-5"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                                        <Icon className="h-5 w-5" />
                                    </div>

                                    <div className="min-w-0">
                                        <h3 className="break-words text-sm font-extrabold text-slate-900">
                                            {section.title}
                                        </h3>

                                        <p className="mt-0.5 text-xs text-slate-400">
                                            {section.description}
                                        </p>
                                    </div>
                                </div>

                                {section.complete ? (
                                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                                ) : (
                                    <AlertCircle className="h-5 w-5 shrink-0 text-amber-500" />
                                )}
                            </div>

                            <div className="mt-4 flex items-center justify-between gap-2">
                                <span
                                    className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                                        section.complete
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : 'bg-amber-50 text-amber-700'
                                    }`}
                                >
                                    {section.complete
                                        ? 'Completed'
                                        : 'Incomplete'}
                                </span>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setActiveSection(section)
                                    }
                                    className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:text-blue-900"
                                >
                                    <Eye className="h-3.5 w-3.5" />
                                    View Details
                                </button>
                            </div>

                            <div className="mt-4 border-t border-slate-100 pt-4">
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleSectionNavigation(section)
                                    }
                                    className={`inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg px-4 text-xs font-bold transition sm:text-sm ${
                                        section.complete
                                            ? 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                                            : 'bg-blue-600 text-white hover:bg-blue-700'
                                    }`}
                                >
                                    {section.complete ? (
                                        <>
                                            <Pencil className="h-4 w-4" />
                                            Edit Section
                                        </>
                                    ) : (
                                        <>
                                            Complete Section
                                            <ArrowRight className="h-4 w-4" />
                                        </>
                                    )}
                                </button>
                            </div>
                        </section>
                    );
                })}
            </div>

            {/* PUBLISH VALIDATION MESSAGE */}
            {publishValidationError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-700">
                    <div className="flex items-start gap-2.5">
                        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

                        <p className="font-semibold">
                            {publishValidationError}
                        </p>
                    </div>
                </div>
            )}

            {/* INCOMPLETE SECTIONS WARNING */}
            {!allSectionsComplete && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5">
                    <div className="flex items-start gap-2.5">
                        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />

                        <div>
                            <p className="text-sm font-bold text-amber-800">
                                Your design is not ready for publication.
                            </p>

                            <p className="mt-1 text-xs text-amber-700">
                                Complete all six sections before publishing.
                                Missing sections:{' '}
                                {incompleteSections
                                    .map((section) => section.title)
                                    .join(', ')}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* BOTTOM ACTIONS */}
            <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                    type="button"
                    onClick={() =>
                        navigate('/architect/house-construction-boq', {
                            state: {
                                ...state,
                                designId,
                                id: designId,
                            },
                        })
                    }
                    className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-200 bg-white px-5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                >
                    Back
                </button>

                <button
                    type="button"
                    disabled={!allSectionsComplete}
                    onClick={handlePublish}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 text-sm font-bold text-white shadow-2xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                    <CheckCircle2 className="h-4 w-4" />
                    Publish Design
                </button>
            </div>

            {/* SECTION DETAILS MODAL */}
            {activeSection && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-5"
                    onClick={() => setActiveSection(null)}
                >
                    <div
                        className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
                            <div>
                                <h2 className="text-base font-extrabold text-slate-900">
                                    {activeSection.title}
                                </h2>

                                <p className="mt-1 text-xs text-slate-500">
                                    {activeSection.description}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setActiveSection(null)}
                                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="space-y-3 p-5">
                            {activeSection.modalItems.map((item, index) => {
                                const missing = isMissing(item.value);

                                return (
                                    <div
                                        key={`${item.label}-${index}`}
                                        className="flex flex-col gap-1 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                                    >
                                        <span className="text-xs font-semibold text-slate-500">
                                            {item.label}
                                        </span>

                                        <span
                                            className={`break-words text-xs font-bold sm:text-right ${
                                                missing
                                                    ? 'text-amber-600'
                                                    : 'text-slate-900'
                                            }`}
                                        >
                                            {item.value}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="flex flex-col gap-2 border-t border-slate-100 p-5 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={() => setActiveSection(null)}
                                className="h-10 rounded-lg border border-slate-200 px-5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                            >
                                Close
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    handleSectionNavigation(activeSection);
                                }}
                                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-xs font-bold text-white hover:bg-blue-700"
                            >
                                <Pencil className="h-4 w-4" />

                                {activeSection.complete
                                    ? 'Edit Section'
                                    : 'Complete Section'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
