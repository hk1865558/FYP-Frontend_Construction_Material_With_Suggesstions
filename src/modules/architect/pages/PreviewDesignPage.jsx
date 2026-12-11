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
    LoaderCircle,
    Eye,
    Package,
} from 'lucide-react';

import api from '../../../services/api';

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const TOTAL_SECTIONS = 9;

const displayValue = (value, suffix = '') => {
    if (value === null || value === undefined || value === '') {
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
    if (item?.FloorNumber !== undefined && item?.FloorNumber !== null) {
        return Number(item.FloorNumber);
    }

    if (item?.floorNumber !== undefined && item?.floorNumber !== null) {
        return Number(item.floorNumber);
    }

    const floorId = item?.FloorID ?? item?.floorId;

    const matchingFloor = floors.find(
        (floor) =>
            Number(floor.FloorID ?? floor.floorId) === Number(floorId)
    );

    return Number(
        matchingFloor?.FloorNumber ??
        matchingFloor?.floorNumber ??
        -1
    );
};

const isMissing = (value) => {
    return (
        value === null ||
        value === undefined ||
        (typeof value === 'string' && value.trim() === '')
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

const isValidNonNegativeNumber = (value) => {
    return (
        value !== null &&
        value !== undefined &&
        value !== '' &&
        Number.isFinite(Number(value)) &&
        Number(value) >= 0
    );
};

const isValidBoolean = (value) => {
    return (
        value === true ||
        value === false ||
        value === 1 ||
        value === 0 ||
        value === '1' ||
        value === '0'
    );
};

const getFileName = (file) =>
    file.FileName || file.fileName || 'Uploaded file';

const getFilePurpose = (file) =>
    file.FilePurpose || file.filePurpose || 'Design file';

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

const getPart1Value = (room, key) => {
    const pascalKey = key.charAt(0).toUpperCase() + key.slice(1);

    return room?.[key] ?? room?.[pascalKey];
};

const getPart2Value = (room, key) => {
    const pascalKey = key.charAt(0).toUpperCase() + key.slice(1);

    return room?.[key] ?? room?.[pascalKey];
};

const isBathroomRoom = (room) => {
    const type = String(
        room.roomType || room.RoomType || ''
    ).toLowerCase();

    return (
        type.includes('bathroom') ||
        type.includes('washroom') ||
        type.includes('toilet')
    );
};

const isKitchenRoom = (room) => {
    const type = String(
        room.roomType || room.RoomType || ''
    ).toLowerCase();

    return type.includes('kitchen');
};

// --------------------------------------------------
// FINISHING PART 1 VALIDATION
// --------------------------------------------------

const validateFinishingPart1Room = (room) => {
    const requiredFields = [
        'flooringMaterial',
        'skirtingMaterial',
        'ceilingType',
        'wallPaint',
        'doorMaterial',
        'doorPaint',
        'windowMaterial',
        'windowPaint',
    ];

    for (const field of requiredFields) {
        if (isMissing(getPart1Value(room, field))) {
            return false;
        }
    }

    // windowGrid and glassType are not universally required.

    const wallTileMaterial = getPart1Value(
        room,
        'wallTileMaterial'
    );

    const wallTileHeight = getPart1Value(
        room,
        'wallTileHeight'
    );

    if (
        !isMissing(wallTileMaterial) &&
        !isValidPositiveNumber(wallTileHeight)
    ) {
        return false;
    }

    const plasterRequired = getPart1Value(
        room,
        'plasterRequired'
    );

    if (!isValidBoolean(plasterRequired)) {
        return false;
    }

    const plasterEnabled =
        plasterRequired === true ||
        plasterRequired === 1 ||
        plasterRequired === '1';

    if (
        plasterEnabled &&
        !isValidPositiveNumber(
            getPart1Value(room, 'plasterHeight')
        )
    ) {
        return false;
    }

    return true;
};

const validateFinishingPart1 = (response) => {
    if (!response?.success || !Array.isArray(response.rooms)) {
        return false;
    }

    if (response.rooms.length === 0) {
        return false;
    }

    const settings = response.settings;

    if (
        !settings ||
        !isValidPositiveNumber(settings.wallHeight) ||
        !isValidPositiveNumber(settings.defaultWallThickness)
    ) {
        return false;
    }

    return response.rooms.every(validateFinishingPart1Room);
};

// --------------------------------------------------
// FINISHING PART 2 VALIDATION
// --------------------------------------------------

const validateBathroomFittings = (room) => {
    const requiredFields = [
        ['ToiletQuantity', 'ToiletType'],
        ['WashBasinQuantity', 'WashBasinType'],
        ['ShowerQuantity', 'ShowerType'],
        ['HandBidetQuantity', 'HandBidetType'],
        ['BathroomTapsQuantity', 'BathroomTapsType'],
    ];

    return requiredFields.every(([quantityField, typeField]) => {
        return (
            isValidNonNegativeNumber(
                getPart2Value(room, quantityField)
            ) &&
            !isMissing(getPart2Value(room, typeField))
        );
    });
};

const validateKitchenFittings = (room) => {
    const requiredFields = [
        'KitchenSinkQuantity',
        'KitchenPlatformLength',
        'CabinetBaseLength',
        'CabinetWallLength',
        'KitchenTapsQuantity',
    ];

    if (
        !requiredFields.every((field) =>
            isValidNonNegativeNumber(getPart2Value(room, field))
        )
    ) {
        return false;
    }

    const requiredTextFields = [
        'KitchenSinkType',
        'KitchenPlatformMaterial',
        'CabinetMaterial',
        'CabinetFinish',
        'KitchenTapsType',
    ];

    return requiredTextFields.every(
        (field) => !isMissing(getPart2Value(room, field))
    );
};

const validateElectricalFittings = (room) => {
    const quantityFields = [
        'Lights',
        'Fans',
        'Switches',
        'Sockets',
        'ExhaustFans',
    ];

    const requiredTextFields = [
        'LightType',
        'LightWire',
        'SocketWire',
    ];

    const quantitiesValid = quantityFields.every((field) =>
        isValidNonNegativeNumber(getPart2Value(room, field))
    );

    const textValid = requiredTextFields.every(
        (field) => !isMissing(getPart2Value(room, field))
    );

    return quantitiesValid && textValid;
};

const validateFinishingPart2Room = (room) => {
    if (!validateElectricalFittings(room)) {
        return false;
    }

    if (isBathroomRoom(room) && !validateBathroomFittings(room)) {
        return false;
    }

    if (isKitchenRoom(room) && !validateKitchenFittings(room)) {
        return false;
    }

    return true;
};

const validateFinishingPart2 = (response) => {
    if (!response?.success || !Array.isArray(response.rooms)) {
        return false;
    }

    if (response.rooms.length === 0) {
        return false;
    }

    return response.rooms.every(validateFinishingPart2Room);
};

// --------------------------------------------------
// BOQ VALIDATION
// --------------------------------------------------

const validBoqItem = (item) => {
    return (
        Boolean(getBoqMaterial(item)) &&
        isValidPositiveNumber(getBoqQuantity(item)) &&
        Boolean(getBoqUnit(item))
    );
};

const getFinishingBoqFloorItems = (items, floorNumber) => {
    if (!Array.isArray(items)) return [];

    return items.filter(
        (item) =>
            Number(item.floorNumber ?? item.FloorNumber) === floorNumber
    );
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
    const [files, setFiles] = useState([]);

    const [roofSlab, setRoofSlab] = useState(null);
    const [boq, setBoq] = useState(null);

    const [finishingPart1, setFinishingPart1] = useState({
        groundFloor: null,
        firstFloor: null,
    });

    const [finishingPart2, setFinishingPart2] = useState({
        groundFloor: null,
        firstFloor: null,
    });

    const [finishingBoq, setFinishingBoq] = useState(null);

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
                setError(
                    'Design ID is missing. Please return to My Designs.'
                );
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

                    api.get(
                        `/architect/designs/${designId}/floors/0/finishing`
                    ),

                    api.get(
                        `/architect/designs/${designId}/floors/1/finishing`
                    ),

                    api.get(
                        `/architect/designs/${designId}/floors/0/finishing-part2`
                    ),

                    api.get(
                        `/architect/designs/${designId}/floors/1/finishing-part2`
                    ),

                    api.post(
                        `/architect/designs/${designId}/finishing-boq/recalculate`
                    ),
                ]);

                if (!mounted) return;

                const [
                    designResult,
                    roofResult,
                    boqResult,
                    groundPart1Result,
                    firstPart1Result,
                    groundPart2Result,
                    firstPart2Result,
                    finishingBoqResult,
                ] = results;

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
                setFiles(designResponse.files || []);

                // Roof slab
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

                // Construction BOQ (validation only; not displayed)
                if (boqResult.status === 'fulfilled') {
                    setBoq(boqResult.value.data?.boq || null);
                } else {
                    console.error(
                        'Construction BOQ could not be loaded:',
                        boqResult.reason
                    );
                    setBoq(null);
                }

                // Ground Floor Finishing Part 1
                setFinishingPart1((previous) => ({
                    ...previous,
                    groundFloor:
                        groundPart1Result.status === 'fulfilled'
                            ? groundPart1Result.value.data
                            : null,
                }));

                if (groundPart1Result.status === 'rejected') {
                    console.error(
                        'Ground Floor Finishing Part 1 could not be loaded:',
                        groundPart1Result.reason
                    );
                }

                // First Floor Finishing Part 1
                setFinishingPart1((previous) => ({
                    ...previous,
                    firstFloor:
                        firstPart1Result.status === 'fulfilled'
                            ? firstPart1Result.value.data
                            : null,
                }));

                if (firstPart1Result.status === 'rejected') {
                    console.error(
                        'First Floor Finishing Part 1 could not be loaded:',
                        firstPart1Result.reason
                    );
                }

                // Ground Floor Finishing Part 2
                setFinishingPart2((previous) => ({
                    ...previous,
                    groundFloor:
                        groundPart2Result.status === 'fulfilled'
                            ? groundPart2Result.value.data
                            : null,
                }));

                if (groundPart2Result.status === 'rejected') {
                    console.error(
                        'Ground Floor Finishing Part 2 could not be loaded:',
                        groundPart2Result.reason
                    );
                }

                // First Floor Finishing Part 2
                setFinishingPart2((previous) => ({
                    ...previous,
                    firstFloor:
                        firstPart2Result.status === 'fulfilled'
                            ? firstPart2Result.value.data
                            : null,
                }));

                if (firstPart2Result.status === 'rejected') {
                    console.error(
                        'First Floor Finishing Part 2 could not be loaded:',
                        firstPart2Result.reason
                    );
                }

                // Finishing BOQ (validation only; not displayed)
                if (finishingBoqResult.status === 'fulfilled') {
                    const response = finishingBoqResult.value.data;

                    setFinishingBoq(
                        response?.success ? response : null
                    );
                } else {
                    console.error(
                        'Finishing BOQ could not be loaded:',
                        finishingBoqResult.reason
                    );
                    setFinishingBoq(null);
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

    // --------------------------------------------------
    // FLOOR DATA
    // --------------------------------------------------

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
    // CONSTRUCTION BOQ VALIDATION
    // --------------------------------------------------

    const groundBoq = Array.isArray(boq?.groundFloor)
        ? boq.groundFloor
        : [];

    const firstBoq = Array.isArray(boq?.firstFloor)
        ? boq.firstFloor
        : [];

    const groundBoqComplete =
        groundBoq.length > 0 &&
        groundBoq.every(validBoqItem);

    const firstBoqComplete =
        firstBoq.length > 0 &&
        firstBoq.every(validBoqItem);

    const constructionBoqComplete =
        groundBoqComplete && firstBoqComplete;

    // --------------------------------------------------
    // FINISHING VALIDATION
    // --------------------------------------------------

    const groundPart1Complete =
        validateFinishingPart1(finishingPart1.groundFloor);

    const firstPart1Complete =
        validateFinishingPart1(finishingPart1.firstFloor);

    const groundPart2Complete =
        validateFinishingPart2(finishingPart2.groundFloor);

    const firstPart2Complete =
        validateFinishingPart2(finishingPart2.firstFloor);

    // --------------------------------------------------
    // FINISHING BOQ VALIDATION
    // --------------------------------------------------

    const finishingBoqItems = Array.isArray(finishingBoq?.items)
        ? finishingBoq.items
        : [];

    const groundFinishingBoq = getFinishingBoqFloorItems(
        finishingBoqItems,
        0
    );

    const firstFinishingBoq = getFinishingBoqFloorItems(
        finishingBoqItems,
        1
    );

    const finishingBoqComplete =
        Boolean(finishingBoq?.success) &&
        groundFinishingBoq.length > 0 &&
        firstFinishingBoq.length > 0 &&
        finishingBoqItems.every(validBoqItem);

    // --------------------------------------------------
    // PLOT AND FLOOR PLAN VALIDATION
    // --------------------------------------------------

    const isRequiredTextMissing = (value) =>
        isMissing(value) || String(value).includes('Not entered yet');

    const plotComplete =
        !isRequiredTextMissing(designName) &&
        !isRequiredTextMissing(plotSize) &&
        !isRequiredTextMissing(dimension);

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
                id: 'ground-finishing-part1',
                title: 'Ground Floor Finishing – Part 1',
                description: 'Flooring, walls, paint, doors and windows',
                icon: Layers,
                complete: groundPart1Complete,
                completePath: '/architect/ground-floor-finishing',
                modalItems: [
                    {
                        label: 'Floor',
                        value: 'Ground Floor',
                    },
                    {
                        label: 'Rooms',
                        value: finishingPart1.groundFloor?.rooms?.length
                            ? `${finishingPart1.groundFloor.rooms.length} Rooms`
                            : 'Not entered yet',
                    },
                    {
                        label: 'Finishing selections',
                        value: groundPart1Complete
                            ? 'All required fields completed'
                            : 'Required fields are missing',
                    },
                ],
            },
            {
                id: 'ground-finishing-part2',
                title: 'Ground Floor Finishing – Part 2',
                description: 'Bathroom, kitchen and electrical fittings',
                icon: Package,
                complete: groundPart2Complete,
                completePath: '/architect/ground-floor-finishing-part2',
                modalItems: [
                    {
                        label: 'Floor',
                        value: 'Ground Floor',
                    },
                    {
                        label: 'Rooms',
                        value: finishingPart2.groundFloor?.rooms?.length
                            ? `${finishingPart2.groundFloor.rooms.length} Rooms`
                            : 'Not entered yet',
                    },
                    {
                        label: 'Fittings',
                        value: groundPart2Complete
                            ? 'All applicable fields completed'
                            : 'Required fields are missing',
                    },
                ],
            },
            {
                id: 'first-finishing-part1',
                title: 'First Floor Finishing – Part 1',
                description: 'Flooring, walls, paint, doors and windows',
                icon: Layers,
                complete: firstPart1Complete,
                completePath: '/architect/first-floor-finishing',
                modalItems: [
                    {
                        label: 'Floor',
                        value: 'First Floor',
                    },
                    {
                        label: 'Rooms',
                        value: finishingPart1.firstFloor?.rooms?.length
                            ? `${finishingPart1.firstFloor.rooms.length} Rooms`
                            : 'Not entered yet',
                    },
                    {
                        label: 'Finishing selections',
                        value: firstPart1Complete
                            ? 'All required fields completed'
                            : 'Required fields are missing',
                    },
                ],
            },
            {
                id: 'first-finishing-part2',
                title: 'First Floor Finishing – Part 2',
                description: 'Bathroom, kitchen and electrical fittings',
                icon: Package,
                complete: firstPart2Complete,
                completePath: '/architect/first-floor-finishing-part2',
                modalItems: [
                    {
                        label: 'Floor',
                        value: 'First Floor',
                    },
                    {
                        label: 'Rooms',
                        value: finishingPart2.firstFloor?.rooms?.length
                            ? `${finishingPart2.firstFloor.rooms.length} Rooms`
                            : 'Not entered yet',
                    },
                    {
                        label: 'Fittings',
                        value: firstPart2Complete
                            ? 'All applicable fields completed'
                            : 'Required fields are missing',
                    },
                ],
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
        plotComplete,
        floorPlansComplete,
        groundPart1Complete,
        firstPart1Complete,
        groundPart2Complete,
        firstPart2Complete,
        finishingPart1,
        finishingPart2,
    ]);

    // --------------------------------------------------
    // COMPLETION VALIDATION
    // --------------------------------------------------

    const incompleteSections = detailCards.filter(
        (card) => !card.complete
    );

    const boqComplete =
        constructionBoqComplete && finishingBoqComplete;

    const allSectionsComplete =
        !loading &&
        !error &&
        detailCards.length === TOTAL_SECTIONS &&
        incompleteSections.length === 0 &&
        boqComplete;

    const completedCount = detailCards.filter(
        (card) => card.complete
    ).length;

    const completionPercentage = Math.round(
        (completedCount / TOTAL_SECTIONS) * 100
    );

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

        if (!constructionBoqComplete) {
            setPublishValidationError(
                'Please complete the Construction Bill of Quantities before publishing.'
            );
            return;
        }

        if (!finishingBoqComplete) {
            setPublishValidationError(
                'Please complete the Finishing Bill of Quantities before publishing.'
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
                        {completedCount} of {TOTAL_SECTIONS} Sections Completed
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
                        {completionPercentage}%
                    </span>
                </div>

                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                        className="h-full rounded-full bg-blue-600 transition-all duration-500"
                        style={{
                            width: `${completionPercentage}%`,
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
                                    onClick={() => setActiveSection(section)}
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
                                Complete all nine preview sections before
                                publishing.

                                {incompleteSections.length > 0 && (
                                    <>
                                        {' '}Missing sections:{' '}
                                        {incompleteSections
                                            .map((section) => section.title)
                                            .join(', ')}
                                    </>
                                )}

                                {!constructionBoqComplete && (
                                    <>
                                        {' '}Construction BOQ is also
                                        incomplete.
                                    </>
                                )}

                                {!finishingBoqComplete && (
                                    <>
                                        {' '}Finishing BOQ is also
                                        incomplete.
                                    </>
                                )}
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
                        navigate('/architect/finishing-boq', {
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