
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Check,
    LayoutTemplate,
    Upload,
    Pencil,
    BedDouble,
    Bath,
    CookingPot,
    Package,
    Sofa,
    SunMedium,
    Plus,
} from 'lucide-react';

import api from '../../../services/api';
import heroImage from '../../../assets/hero1.jpg';
import SpaceCounterCard from '../../../components/architect/SpaceCounterCard';

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const IMAGE_TYPES = [
    'image/jpeg',
    'image/png',
    'image/webp',
];

const FLOOR_PLAN_TYPES = [
    ...IMAGE_TYPES,
    'application/pdf',
];

const INITIAL_GROUND_SPACES = [
    { id: 'gf-rooms', label: 'Rooms', count: 3, icon: BedDouble },
    { id: 'gf-baths', label: 'Bathrooms', count: 2, icon: Bath },
    { id: 'gf-kitchen', label: 'Kitchen', count: 1, icon: CookingPot },
    { id: 'gf-store', label: 'Store Room', count: 1, icon: Package },
];

const INITIAL_FIRST_SPACES = [
    { id: 'ff-rooms', label: 'Rooms', count: 2, icon: BedDouble },
    { id: 'ff-baths', label: 'Bathrooms', count: 2, icon: Bath },
    { id: 'ff-lounge', label: 'Living Lounge', count: 1, icon: Sofa },
    { id: 'ff-terrace', label: 'Terrace', count: 1, icon: SunMedium },
];

const getValue = (record, keys, fallback = null) => {
    if (!record) return fallback;

    for (const key of keys) {
        if (
            record[key] !== undefined &&
            record[key] !== null &&
            record[key] !== ''
        ) {
            return record[key];
        }
    }

    return fallback;
};

const getRecordId = (record, keys) => {
    const value = getValue(record, keys);

    if (value === null) return null;

    const id = Number(value);

    return Number.isInteger(id) && id > 0 ? id : null;
};

const getFloorNumber = (floor) =>
    Number(getValue(floor, ['FloorNumber', 'floorNumber', 'floor_number']));

const getFileId = (file) =>
    getRecordId(file, ['FileID', 'fileId', 'id']);

const getFilePurpose = (file) =>
    String(
        getValue(file, ['FilePurpose', 'filePurpose', 'purpose'], '')
    ).toLowerCase();

const getFileFloorNumber = (file) =>
    getValue(file, ['FloorNumber', 'floorNumber']);

const getSpaceIcon = (label) => {
    const name = label.toLowerCase();

    if (name.includes('bath') || name.includes('wash')) return Bath;
    if (name.includes('kitchen')) return CookingPot;
    if (name.includes('store')) return Package;

    if (
        name.includes('lounge') ||
        name.includes('living') ||
        name.includes('drawing')
    ) {
        return Sofa;
    }

    if (name.includes('terrace')) return SunMedium;

    return BedDouble;
};

// Restore all room categories, including custom categories.
const buildSpacesFromRooms = (rooms, floorId, floorNumber, defaults) => {
    if (!Array.isArray(rooms) || rooms.length === 0) {
        return defaults;
    }

    const floorRooms = rooms.filter((room) => {
        const roomFloorId = getRecordId(room, [
            'FloorID',
            'floorId',
            'floor_id',
        ]);

        const roomFloorNumber = getValue(room, [
            'FloorNumber',
            'floorNumber',
        ]);

        if (roomFloorId && floorId) {
            return roomFloorId === floorId;
        }

        return (
            roomFloorNumber !== null &&
            Number(roomFloorNumber) === floorNumber
        );
    });

    if (floorRooms.length === 0) return defaults;

    const groupedSpaces = new Map();

    floorRooms.forEach((room) => {
        const label = String(
            getValue(
                room,
                ['RoomType', 'roomType', 'RoomName', 'roomName'],
                'Room'
            )
        ).trim();

        const key = label.toLowerCase();

        if (!groupedSpaces.has(key)) {
            groupedSpaces.set(key, {
                id: `${floorNumber}-${key.replace(/\s+/g, '-')}`,
                label,
                count: 0,
                icon: getSpaceIcon(label),
            });
        }

        groupedSpaces.get(key).count += 1;
    });

    return Array.from(groupedSpaces.values());
};

const validateFile = (file, allowedTypes) => {
    if (!file) return 'Please select a file.';

    if (file.size > MAX_FILE_SIZE) {
        return 'File size must not exceed 10 MB.';
    }

    const extension = file.name.split('.').pop()?.toLowerCase();

    const allowedExtensions = allowedTypes.includes('application/pdf')
        ? ['jpg', 'jpeg', 'png', 'webp', 'pdf']
        : ['jpg', 'jpeg', 'png', 'webp'];

    if (!allowedExtensions.includes(extension)) {
        return 'Unsupported file format.';
    }

    if (!allowedTypes.includes(file.type)) {
        return 'Unsupported file type.';
    }

    return null;
};

export default function AddDesignPage() {
    const navigate = useNavigate();
    const location = useLocation();

    const existingDesignId = getRecordId(location.state, [
        'designId',
        'id',
        'DesignID',
    ]);

    const isEditMode = Boolean(existingDesignId);

    const groundFloorInputRef = useRef(null);
    const firstFloorInputRef = useRef(null);
    const elevationInputRef = useRef(null);

    const workflowRef = useRef({
        designId: existingDesignId,
        groundFloorId: null,
        firstFloorId: null,
    });

    const objectUrlsRef = useRef([]);

    const [plotSizes, setPlotSizes] = useState([]);
    const [selectedPlotSize, setSelectedPlotSize] = useState('');
    const [selectedDimension, setSelectedDimension] = useState('');

    const [designName, setDesignName] = useState('');

    const [loadingPlots, setLoadingPlots] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [groundPlanFile, setGroundPlanFile] = useState(null);
    const [firstPlanFile, setFirstPlanFile] = useState(null);
    const [elevationFile, setElevationFile] = useState(null);

    const [groundPlanName, setGroundPlanName] = useState('');
    const [firstPlanName, setFirstPlanName] = useState('');

    const [groundPlanPreview, setGroundPlanPreview] = useState('');
    const [firstPlanPreview, setFirstPlanPreview] = useState('');
    const [elevationImage, setElevationImage] = useState(heroImage);

    const [existingFiles, setExistingFiles] = useState({
        ground: false,
        first: false,
        elevation: false,
    });

    const [groundSpaces, setGroundSpaces] = useState(INITIAL_GROUND_SPACES);
    const [firstSpaces, setFirstSpaces] = useState(INITIAL_FIRST_SPACES);

    const [addingFloor, setAddingFloor] = useState(null);
    const [newSpaceName, setNewSpaceName] = useState('');

    const [feedbackMessage, setFeedbackMessage] = useState('');
    const [feedbackType, setFeedbackType] = useState('info');

    const selectedPlot = plotSizes.find(
        (plot) => plot.plotName === selectedPlotSize
    );

    const availableDimensions = selectedPlot?.dimensions || [];

    const selectedDimensionData = availableDimensions.find(
        (dimension) =>
            String(dimension.dimensionId) === String(selectedDimension)
    );

    const showFeedback = (message, type = 'info') => {
        setFeedbackMessage(message);
        setFeedbackType(type);
    };

    const createPreviewUrl = (file) => {
        const url = URL.createObjectURL(file);
        objectUrlsRef.current.push(url);
        return url;
    };

    useEffect(() => {
        return () => {
            objectUrlsRef.current.forEach(URL.revokeObjectURL);
            objectUrlsRef.current = [];
        };
    }, []);

    // Load an existing image preview.
    const loadExistingFilePreview = async (file, setter, isMounted) => {
        const fileId = getFileId(file);

        if (!fileId) return;

        const fileType = String(
            getValue(file, ['FileType', 'fileType'], '')
        ).toLowerCase();

        if (fileType.includes('pdf')) return;

        try {
            const response = await api.get(
                `/architect/files/${fileId}/download?inline=true`,
                { responseType: 'blob' }
            );

            if (isMounted()) {
                setter(createPreviewUrl(response.data));
            }
        } catch (error) {
            console.error(`Unable to load file ${fileId}:`, error);
        }
    };

    // Load plot options and existing design details.
    useEffect(() => {
        let mounted = true;

        const initializePage = async () => {
            try {
                setLoadingPlots(true);

                const plotResponse = await api.get(
                    '/architect/plot-options'
                );

                if (!plotResponse.data?.success) {
                    throw new Error(
                        plotResponse.data?.message ||
                        'Unable to load plot options.'
                    );
                }

                const plots = plotResponse.data.plotSizes || [];

                if (!mounted) return;

                setPlotSizes(plots);

                // New design.
                if (!existingDesignId) {
                    const defaultPlot =
                        plots.find((plot) => plot.plotName === '5 Marla') ||
                        plots[0];

                    if (defaultPlot) {
                        setSelectedPlotSize(defaultPlot.plotName);
                        setSelectedDimension(
                            String(
                                defaultPlot.dimensions?.[0]?.dimensionId || ''
                            )
                        );

                        setDesignName(
                            `${defaultPlot.plotName} House Design`
                        );
                    }

                    return;
                }

                // Existing design.
                const detailsResponse = await api.get(
                    `/architect/designs/${existingDesignId}`
                );

                if (!detailsResponse.data?.success) {
                    throw new Error(
                        detailsResponse.data?.message ||
                        'Unable to load existing design.'
                    );
                }

                if (!mounted) return;

                const data = detailsResponse.data;
                const design = data.design || {};
                const floors = data.floors || [];
                const rooms = data.rooms || [];
                const files = data.files || [];

                const groundFloor = floors.find(
                    (floor) => getFloorNumber(floor) === 0
                );

                const firstFloor = floors.find(
                    (floor) => getFloorNumber(floor) === 1
                );

                const groundFloorId = getRecordId(groundFloor, [
                    'FloorID',
                    'floorId',
                    'id',
                ]);

                const firstFloorId = getRecordId(firstFloor, [
                    'FloorID',
                    'floorId',
                    'id',
                ]);

                if (!groundFloorId || !firstFloorId) {
                    throw new Error(
                        'Ground Floor or First Floor information is missing.'
                    );
                }

                workflowRef.current = {
                    designId: existingDesignId,
                    groundFloorId,
                    firstFloorId,
                };

                const dimensionId = getRecordId(design, [
                    'DimensionID',
                    'dimensionId',
                ]);

                const plotName = getValue(
                    design,
                    ['PlotName', 'plotName'],
                    location.state?.plotSize
                );

                const matchingPlot =
                    plots.find(
                        (plot) =>
                            plot.plotName === plotName ||
                            plot.dimensions?.some(
                                (dimension) =>
                                    Number(dimension.dimensionId) ===
                                    dimensionId
                            )
                    ) || plots[0];

                if (matchingPlot) {
                    setSelectedPlotSize(matchingPlot.plotName);

                    const matchingDimension =
                        matchingPlot.dimensions?.find(
                            (dimension) =>
                                Number(dimension.dimensionId) === dimensionId
                        ) ||
                        matchingPlot.dimensions?.find(
                            (dimension) =>
                                dimension.label === location.state?.dimension
                        ) ||
                        matchingPlot.dimensions?.[0];

                    setSelectedDimension(
                        String(matchingDimension?.dimensionId || '')
                    );
                }

                setDesignName(
                    getValue(
                        design,
                        ['DesignName', 'designName', 'Name', 'name'],
                        location.state?.designName ||
                        `${matchingPlot?.plotName || 'House'} House Design`
                    )
                );

                const getLatestFile = (purpose, floorNumber = null) =>
                    files
                        .filter((file) => {
                            if (getFilePurpose(file) !== purpose.toLowerCase()) {
                                return false;
                            }

                            if (floorNumber === null) return true;

                            const fileFloor = getFileFloorNumber(file);

                            return (
                                fileFloor !== null &&
                                Number(fileFloor) === floorNumber
                            );
                        })
                        .sort(
                            (a, b) => getFileId(b) - getFileId(a)
                        )[0];

                const groundFile = getLatestFile('FloorPlan', 0);
                const firstFile = getLatestFile('FloorPlan', 1);
                const elevation = getLatestFile('FrontElevation');

                setExistingFiles({
                    ground: Boolean(groundFile),
                    first: Boolean(firstFile),
                    elevation: Boolean(elevation),
                });

                if (groundFile) {
                    setGroundPlanName(
                        getValue(groundFile, ['FileName', 'fileName'], '')
                    );

                    await loadExistingFilePreview(
                        groundFile,
                        setGroundPlanPreview,
                        () => mounted
                    );
                }

                if (firstFile) {
                    setFirstPlanName(
                        getValue(firstFile, ['FileName', 'fileName'], '')
                    );

                    await loadExistingFilePreview(
                        firstFile,
                        setFirstPlanPreview,
                        () => mounted
                    );
                }

                if (elevation) {
                    await loadExistingFilePreview(
                        elevation,
                        setElevationImage,
                        () => mounted
                    );
                }

                if (!mounted) return;

                setGroundSpaces(
                    buildSpacesFromRooms(
                        rooms,
                        groundFloorId,
                        0,
                        INITIAL_GROUND_SPACES
                    )
                );

                setFirstSpaces(
                    buildSpacesFromRooms(
                        rooms,
                        firstFloorId,
                        1,
                        INITIAL_FIRST_SPACES
                    )
                );
            } catch (error) {
                console.error('Initialize design error:', error);

                if (mounted) {
                    showFeedback(
                        error.response?.data?.message ||
                        error.message ||
                        'Unable to load design information.',
                        'error'
                    );
                }
            } finally {
                if (mounted) setLoadingPlots(false);
            }
        };

        initializePage();

        return () => {
            mounted = false;
        };
    }, [existingDesignId]);

    const handlePlotSizeChange = (plotName) => {
        const plot = plotSizes.find(
            (item) => item.plotName === plotName
        );

        const previousDefault = `${selectedPlotSize} House Design`;

        setSelectedPlotSize(plotName);

        setSelectedDimension(
            String(plot?.dimensions?.[0]?.dimensionId || '')
        );

        // Do not overwrite an existing or manually entered design name.
        if (
            !isEditMode &&
            (!designName.trim() || designName === previousDefault)
        ) {
            setDesignName(`${plotName} House Design`);
        }
    };

    const handleFloorPlanChange = (event, floor) => {
        const file = event.target.files?.[0];

        event.target.value = '';

        if (!file) return;

        const error = validateFile(file, FLOOR_PLAN_TYPES);

        if (error) {
            showFeedback(error, 'error');
            return;
        }

        const preview = file.type.startsWith('image/')
            ? createPreviewUrl(file)
            : '';

        if (floor === 'ground') {
            setGroundPlanFile(file);
            setGroundPlanName(file.name);
            setGroundPlanPreview(preview);
        } else {
            setFirstPlanFile(file);
            setFirstPlanName(file.name);
            setFirstPlanPreview(preview);
        }

        showFeedback(
            `${floor === 'ground' ? 'Ground' : 'First'} Floor Plan selected.`
        );
    };

    const handleElevationChange = (event) => {
        const file = event.target.files?.[0];

        event.target.value = '';

        if (!file) return;

        const error = validateFile(file, IMAGE_TYPES);

        if (error) {
            showFeedback(error, 'error');
            return;
        }

        setElevationFile(file);
        setElevationImage(createPreviewUrl(file));

        showFeedback('Front elevation image selected.');
    };

    const updateSpaceCount = (floor, spaceId, delta) => {
        const setter =
            floor === 'ground' ? setGroundSpaces : setFirstSpaces;

        setter((previous) =>
            previous.map((space) =>
                space.id === spaceId
                    ? {
                        ...space,
                        count: Math.max(0, space.count + delta),
                    }
                    : space
            )
        );
    };

    const removeSpace = (floor, spaceId) => {
        const setter =
            floor === 'ground' ? setGroundSpaces : setFirstSpaces;

        setter((previous) =>
            previous.filter((space) => space.id !== spaceId)
        );
    };

    const handleCreateSpace = (event, floor) => {
        event.preventDefault();

        const label = newSpaceName.trim();

        if (!label) {
            showFeedback('Please enter a space name.', 'error');
            return;
        }

        if (label.length > 50) {
            showFeedback(
                'Space name cannot exceed 50 characters.',
                'error'
            );
            return;
        }

        const currentSpaces =
            floor === 'ground' ? groundSpaces : firstSpaces;

        if (
            currentSpaces.some(
                (space) =>
                    space.label.toLowerCase() === label.toLowerCase()
            )
        ) {
            showFeedback('This space already exists on this floor.', 'error');
            return;
        }

        const setter =
            floor === 'ground' ? setGroundSpaces : setFirstSpaces;

        setter((previous) => [
            ...previous,
            {
                id: `${floor}-${Date.now()}`,
                label,
                count: 1,
                icon: getSpaceIcon(label),
            },
        ]);

        setNewSpaceName('');
        setAddingFloor(null);

        showFeedback(`${label} added successfully.`);
    };

    // Upload a newly selected file.
    const uploadDesignFile = async (
        designId,
        file,
        purpose,
        floorNumber = null
    ) => {
        if (!file) {
            throw new Error('Please select a file to upload.');
        }

        const formData = new FormData();

        formData.append('file', file);
        formData.append('purpose', purpose);

        if (purpose === 'FloorPlan') {
            formData.append('floorNumber', String(floorNumber));
        }

        const response = await api.post(
            `/architect/designs/${designId}/files`,
            formData,
            {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            }
        );

        if (!response.data?.success) {
            throw new Error(
                response.data?.message || 'Unable to upload file.'
            );
        }

        return response.data.file;
    };

    // Save the room counts for both floors before continuing.
    const synchronizeRoomCounts = async (
        designId,
        groundFloorId,
        firstFloorId
    ) => {
        if (!designId || !groundFloorId || !firstFloorId) {
            throw new Error(
                'Design or floor information is missing. Please try again.'
            );
        }

        const floors = [
            {
                floorId: groundFloorId,
                floorNumber: 0,
                spaces: groundSpaces.map(({ label, count }) => ({
                    label: label.trim(),
                    count: Number(count),
                })),
            },
            {
                floorId: firstFloorId,
                floorNumber: 1,
                spaces: firstSpaces.map(({ label, count }) => ({
                    label: label.trim(),
                    count: Number(count),
                })),
            },
        ];

        const response = await api.post(
            `/architect/designs/${designId}/synchronize-rooms`,
            { floors }
        );

        if (!response.data?.success) {
            throw new Error(
                response.data?.message ||
                'Unable to synchronize room counts.'
            );
        }

        return response.data;
    };

    const handleNext = async () => {
        if (submitting) return;

        if (!selectedPlot || !selectedDimensionData?.dimensionId) {
            showFeedback('Please select a valid plot and dimension.', 'error');
            return;
        }

        if (!designName.trim()) {
            showFeedback('Please enter a design name.', 'error');
            return;
        }

        if (designName.trim().length > 150) {
            showFeedback(
                'Design name cannot exceed 150 characters.',
                'error'
            );
            return;
        }

        if (!groundPlanFile && !existingFiles.ground) {
            showFeedback('Please upload a Ground Floor Plan.', 'error');
            return;
        }

        if (!firstPlanFile && !existingFiles.first) {
            showFeedback('Please upload a First Floor Plan.', 'error');
            return;
        }

        const hasGroundSpaces = groundSpaces.some(
            (space) => Number.isInteger(space.count) && space.count > 0
        );

        const hasFirstSpaces = firstSpaces.some(
            (space) => Number.isInteger(space.count) && space.count > 0
        );

        if (!hasGroundSpaces || !hasFirstSpaces) {
            showFeedback(
                'Please add at least one space on each floor.',
                'error'
            );
            return;
        }

        setSubmitting(true);
        setFeedbackMessage('');

        try {
            const workflow = workflowRef.current;
            let designId = workflow.designId;

            const description =
                `House design for ${selectedPlotSize} plot with dimensions ${selectedDimensionData.label}.`;

            // 1. Create the design if it does not exist.
            if (!isEditMode && !designId) {
                const response = await api.post(
                    '/architect/designs',
                    {
                        dimensionId: selectedDimensionData.dimensionId,
                        designName: designName.trim(),
                        description,
                    }
                );

                if (!response.data?.success) {
                    throw new Error(
                        response.data?.message ||
                        'Unable to create house design.'
                    );
                }

                designId = getRecordId(response.data.design, [
                    'DesignID',
                    'designId',
                    'id',
                ]);

                if (!designId) {
                    throw new Error(
                        'Design was created, but its ID was not returned.'
                    );
                }

                workflow.designId = designId;
            }

            if (!designId) {
                throw new Error('Design ID is missing.');
            }

            // 2. Update an existing design.
            if (isEditMode) {
                const response = await api.put(
                    `/architect/designs/${designId}`,
                    {
                        dimensionId: selectedDimensionData.dimensionId,
                        designName: designName.trim(),
                        description,
                    }
                );

                if (response.data?.success === false) {
                    throw new Error(
                        response.data?.message ||
                        'Unable to update design.'
                    );
                }
            }

            // 3. Create floors only for a new design.
            if (!isEditMode) {
                if (!workflow.groundFloorId) {
                    const response = await api.post(
                        `/architect/designs/${designId}/floors`,
                        {
                            floorName: 'Ground Floor',
                            floorNumber: 0,
                        }
                    );

                    if (!response.data?.success) {
                        throw new Error(
                            response.data?.message ||
                            'Unable to create Ground Floor.'
                        );
                    }

                    workflow.groundFloorId = getRecordId(
                        response.data.floor,
                        ['FloorID', 'floorId', 'id']
                    );

                    if (!workflow.groundFloorId) {
                        throw new Error(
                            'Ground Floor ID was not returned.'
                        );
                    }
                }

                if (!workflow.firstFloorId) {
                    const response = await api.post(
                        `/architect/designs/${designId}/floors`,
                        {
                            floorName: 'First Floor',
                            floorNumber: 1,
                        }
                    );

                    if (!response.data?.success) {
                        throw new Error(
                            response.data?.message ||
                            'Unable to create First Floor.'
                        );
                    }

                    workflow.firstFloorId = getRecordId(
                        response.data.floor,
                        ['FloorID', 'floorId', 'id']
                    );

                    if (!workflow.firstFloorId) {
                        throw new Error(
                            'First Floor ID was not returned.'
                        );
                    }
                }
            }

            // 4. Upload only newly selected files.
            if (groundPlanFile) {
                await uploadDesignFile(
                    designId,
                    groundPlanFile,
                    'FloorPlan',
                    0
                );
            }

            if (firstPlanFile) {
                await uploadDesignFile(
                    designId,
                    firstPlanFile,
                    'FloorPlan',
                    1
                );
            }

            if (elevationFile) {
                await uploadDesignFile(
                    designId,
                    elevationFile,
                    'FrontElevation'
                );
            }

            // 5. Synchronize both floors with the database.
            await synchronizeRoomCounts(
                designId,
                workflow.groundFloorId,
                workflow.firstFloorId
            );

            // 6. Continue only after successful synchronization.
            navigate('/architect/ground-floor-dimensions', {
                state: {
                    designId,
                    designName: designName.trim(),

                    groundFloorId: workflow.groundFloorId,
                    firstFloorId: workflow.firstFloorId,

                    plotSize: selectedPlotSize,
                    plotSizeId: selectedPlot.plotSizeId,
                    areaSqFt: selectedPlot.areaSqFt,

                    dimensionId: selectedDimensionData.dimensionId,
                    dimension: selectedDimensionData.label,
                    length: selectedDimensionData.length,
                    width: selectedDimensionData.width,

                    isEditMode,

                    groundSpaces: groundSpaces.map(
                        ({ id, label, count }) => ({
                            id,
                            label,
                            count,
                        })
                    ),

                    firstSpaces: firstSpaces.map(
                        ({ id, label, count }) => ({
                            id,
                            label,
                            count,
                        })
                    ),

                    files: {
                        groundPlanName,
                        firstPlanName,
                        elevationName: elevationFile?.name || null,
                    },
                },
            });
        } catch (error) {
            console.error('Design workflow error:', error);

            showFeedback(
                error.response?.data?.message ||
                error.message ||
                'Something went wrong while saving your design.',
                'error'
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="flex min-h-full flex-col justify-between gap-6 pb-2">
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">

                {/* PLOT & DIMENSIONS */}
                <section className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-6">
                    <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                                Plot &amp; Dimensions
                            </h2>

                            {isEditMode && (
                                <span className="rounded-full bg-blue-50 px-3 py-1 text-[10px] font-semibold text-blue-700">
                                    Editing Existing Design
                                </span>
                            )}
                        </div>

                        <div className="mt-4">
                            <p className="text-xs font-bold text-slate-800 sm:text-sm">
                                Select Plot Size
                            </p>
                            <p className="mt-0.5 text-xs text-slate-400">
                                Choose from predefined options
                            </p>

                            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-6 xl:grid-cols-3 2xl:grid-cols-6">
                                {loadingPlots ? (
                                    <p className="col-span-full py-4 text-center text-xs text-slate-400">
                                        Loading plot options...
                                    </p>
                                ) : (
                                    plotSizes.map((plot) => {
                                        const isSelected =
                                            selectedPlotSize === plot.plotName;

                                        const [numPart, ...unitParts] =
                                            plot.plotName.split(' ');

                                        return (
                                            <button
                                                key={plot.plotSizeId}
                                                type="button"
                                                disabled={submitting}
                                                onClick={() =>
                                                    handlePlotSizeChange(
                                                        plot.plotName
                                                    )
                                                }
                                                className={`relative flex min-h-[60px] cursor-pointer flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                                    isSelected
                                                        ? 'border-blue-500 bg-blue-50/40 text-blue-600 ring-1 ring-blue-500/30'
                                                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                                                }`}
                                            >
                                                {isSelected && (
                                                    <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-white shadow-2xs">
                                                        <Check
                                                            className="h-2.5 w-2.5"
                                                            strokeWidth={3}
                                                        />
                                                    </span>
                                                )}

                                                <span className="text-xs font-bold leading-tight sm:text-sm">
                                                    {numPart}
                                                </span>
                                                <span className="text-[11px] font-medium leading-tight">
                                                    {unitParts.join(' ')}
                                                </span>
                                            </button>
                                        );
                                    })
                                )}
                            </div>

                            {selectedPlot && (
                                <p className="mt-2 text-[11px] font-medium text-slate-400">
                                    Plot area: {Number(selectedPlot.areaSqFt).toLocaleString()} sq ft
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="mt-6">
                        <p className="text-xs font-bold text-slate-800 sm:text-sm">
                            Select Dimensions
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">
                            Choose one of the available dimensions
                        </p>

                        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                            {loadingPlots ? (
                                <p className="col-span-full py-3 text-center text-xs text-slate-400">
                                    Loading dimensions...
                                </p>
                            ) : (
                                availableDimensions.map((dim) => {
                                    const isSelected =
                                        String(selectedDimension) ===
                                        String(dim.dimensionId);

                                    return (
                                        <button
                                            key={dim.dimensionId}
                                            type="button"
                                            disabled={submitting}
                                            onClick={() =>
                                                setSelectedDimension(
                                                    String(dim.dimensionId)
                                                )
                                            }
                                            className={`flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm ${
                                                isSelected
                                                    ? 'border-blue-500 bg-blue-50/40 text-blue-600 ring-1 ring-blue-500/30'
                                                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                                            }`}
                                        >
                                            <span
                                                className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
                                                    isSelected
                                                        ? 'border-blue-600'
                                                        : 'border-slate-300'
                                                }`}
                                            >
                                                {isSelected && (
                                                    <span className="h-2 w-2 rounded-full bg-blue-600" />
                                                )}
                                            </span>
                                            <span className="truncate">
                                                {dim.label}
                                            </span>
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    <div className="mt-5">
                        <label className="mb-2 block text-xs font-bold text-slate-800 sm:text-sm">
                            Design Name
                        </label>
                        <input
                            type="text"
                            maxLength={150}
                            value={designName}
                            disabled={submitting}
                            onChange={(event) =>
                                setDesignName(event.target.value)
                            }
                            placeholder="Enter design name"
                            className="h-10 w-full rounded-xl border border-slate-200 px-3 text-xs text-slate-800 outline-none transition focus:border-blue-500 disabled:bg-slate-50 sm:text-sm"
                        />
                    </div>
                </section>

                {/* MEDIA & BLUEPRINTS */}
                <section className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-6">
                    <div>
                        <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                            Media &amp; Blueprints
                        </h2>

                        <div className="mt-4">
                            <p className="text-xs font-bold text-slate-800 sm:text-sm">
                                Upload Floor Plans
                            </p>
                            <p className="mt-0.5 text-xs text-slate-400">
                                Upload clear 2D floor plan images or PDF files
                            </p>

                            <input
                                ref={groundFloorInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp,application/pdf"
                                className="hidden"
                                onChange={(event) =>
                                    handleFloorPlanChange(event, 'ground')
                                }
                            />

                            <input
                                ref={firstFloorInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp,application/pdf"
                                className="hidden"
                                onChange={(event) =>
                                    handleFloorPlanChange(event, 'first')
                                }
                            />

                            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={() =>
                                        groundFloorInputRef.current?.click()
                                    }
                                    className="flex min-h-[48px] cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-sky-300 bg-sky-50/40 px-3.5 py-2.5 text-left transition hover:border-sky-400 hover:bg-sky-50/80 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <span className="flex min-w-0 items-center gap-2 text-xs font-semibold text-blue-700 sm:text-sm">
                                        <LayoutTemplate className="h-4 w-4 shrink-0 text-blue-600" />
                                        <span className="truncate">
                                            {groundPlanName || 'Upload Ground Floor'}
                                        </span>
                                    </span>
                                    <Upload className="h-4 w-4 shrink-0 text-slate-400" />
                                </button>

                                <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={() =>
                                        firstFloorInputRef.current?.click()
                                    }
                                    className="flex min-h-[48px] cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-sky-300 bg-sky-50/40 px-3.5 py-2.5 text-left transition hover:border-sky-400 hover:bg-sky-50/80 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <span className="flex min-w-0 items-center gap-2 text-xs font-semibold text-blue-700 sm:text-sm">
                                        <LayoutTemplate className="h-4 w-4 shrink-0 text-blue-600" />
                                        <span className="truncate">
                                            {firstPlanName || 'Upload First Floor'}
                                        </span>
                                    </span>
                                    <Upload className="h-4 w-4 shrink-0 text-slate-400" />
                                </button>
                            </div>

                            {(groundPlanPreview || firstPlanPreview) && (
                                <div className="mt-3 grid grid-cols-2 gap-3">
                                    {groundPlanPreview && (
                                        <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                                            <img
                                                src={groundPlanPreview}
                                                alt="Ground Floor Plan"
                                                className="h-24 w-full object-contain"
                                            />
                                            <p className="truncate border-t border-slate-200 px-2 py-1.5 text-[10px] font-medium text-slate-600">
                                                Ground Floor
                                            </p>
                                        </div>
                                    )}

                                    {firstPlanPreview && (
                                        <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                                            <img
                                                src={firstPlanPreview}
                                                alt="First Floor Plan"
                                                className="h-24 w-full object-contain"
                                            />
                                            <p className="truncate border-t border-slate-200 px-2 py-1.5 text-[10px] font-medium text-slate-600">
                                                First Floor
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {(groundPlanName.toLowerCase().endsWith('.pdf') ||
                                firstPlanName.toLowerCase().endsWith('.pdf')) && (
                                <p className="mt-2 text-[10px] text-slate-500">
                                    PDF files are uploaded successfully but do not have image previews.
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="mt-5">
                        <p className="text-xs font-bold text-slate-800 sm:text-sm">
                            Upload Front Elevation (Optional)
                        </p>

                        <input
                            ref={elevationInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={handleElevationChange}
                        />

                        <div className="mt-3 flex flex-wrap items-center gap-3">
                            <div className="h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                                <img
                                    src={elevationImage}
                                    alt="Front elevation preview"
                                    className="h-full w-full object-cover object-center"
                                />
                            </div>

                            <button
                                type="button"
                                disabled={submitting}
                                onClick={() =>
                                    elevationInputRef.current?.click()
                                }
                                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                Replace Image
                            </button>

                            <button
                                type="button"
                                disabled={submitting}
                                onClick={() =>
                                    elevationInputRef.current?.click()
                                }
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                <Pencil className="h-3.5 w-3.5 text-slate-500" />
                                <span>Edit</span>
                            </button>
                        </div>
                    </div>
                </section>

                {/* GROUND FLOOR ROOMS */}
                <section className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-6">
                    <div>
                        <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                            Ground Floor Rooms
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-400">
                            Configure and manage spaces for the ground level.
                        </p>

                        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {groundSpaces.map((space) => (
                                <SpaceCounterCard
                                    key={space.id}
                                    space={space}
                                    onDecrement={() =>
                                        updateSpaceCount('ground', space.id, -1)
                                    }
                                    onIncrement={() =>
                                        updateSpaceCount('ground', space.id, 1)
                                    }
                                    onRemove={() =>
                                        removeSpace('ground', space.id)
                                    }
                                />
                            ))}
                        </div>
                    </div>

                    <div className="mt-4">
                        {addingFloor === 'ground' ? (
                            <form
                                onSubmit={(event) =>
                                    handleCreateSpace(event, 'ground')
                                }
                                className="flex items-center gap-2"
                            >
                                <input
                                    type="text"
                                    maxLength={50}
                                    value={newSpaceName}
                                    onChange={(event) =>
                                        setNewSpaceName(event.target.value)
                                    }
                                    placeholder="Space name (e.g. Drawing Room)"
                                    autoFocus
                                    className="h-9 min-w-0 flex-1 rounded-xl border border-slate-300 px-3 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                                />
                                <button
                                    type="submit"
                                    className="h-9 cursor-pointer rounded-xl bg-[#0b1d39] px-3.5 text-xs font-semibold text-white hover:bg-[#132d56]"
                                >
                                    Add
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setAddingFloor(null);
                                        setNewSpaceName('');
                                    }}
                                    className="h-9 cursor-pointer rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
                                >
                                    Cancel
                                </button>
                            </form>
                        ) : (
                            <button
                                type="button"
                                onClick={() => {
                                    setAddingFloor('ground');
                                    setNewSpaceName('');
                                }}
                                className="flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                <span>Add Another Space</span>
                            </button>
                        )}
                    </div>
                </section>

                {/* FIRST FLOOR ROOMS */}
                <section className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-6">
                    <div>
                        <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                            First Floor Rooms
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-400">
                            Configure and manage spaces for the upper level.
                        </p>

                        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {firstSpaces.map((space) => (
                                <SpaceCounterCard
                                    key={space.id}
                                    space={space}
                                    onDecrement={() =>
                                        updateSpaceCount('first', space.id, -1)
                                    }
                                    onIncrement={() =>
                                        updateSpaceCount('first', space.id, 1)
                                    }
                                    onRemove={() =>
                                        removeSpace('first', space.id)
                                    }
                                />
                            ))}
                        </div>
                    </div>

                    <div className="mt-4">
                        {addingFloor === 'first' ? (
                            <form
                                onSubmit={(event) =>
                                    handleCreateSpace(event, 'first')
                                }
                                className="flex items-center gap-2"
                            >
                                <input
                                    type="text"
                                    maxLength={50}
                                    value={newSpaceName}
                                    onChange={(event) =>
                                        setNewSpaceName(event.target.value)
                                    }
                                    placeholder="Space name (e.g. Study Room)"
                                    autoFocus
                                    className="h-9 min-w-0 flex-1 rounded-xl border border-slate-300 px-3 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                                />
                                <button
                                    type="submit"
                                    className="h-9 cursor-pointer rounded-xl bg-[#0b1d39] px-3.5 text-xs font-semibold text-white hover:bg-[#132d56]"
                                >
                                    Add
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setAddingFloor(null);
                                        setNewSpaceName('');
                                    }}
                                    className="h-9 cursor-pointer rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
                                >
                                    Cancel
                                </button>
                            </form>
                        ) : (
                            <button
                                type="button"
                                onClick={() => {
                                    setAddingFloor('first');
                                    setNewSpaceName('');
                                }}
                                className="flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                <span>Add Another Space</span>
                            </button>
                        )}
                    </div>
                </section>
            </div>

            {feedbackMessage && (
                <div
                    className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
                        feedbackType === 'error'
                            ? 'border-red-200 bg-red-50 text-red-800'
                            : 'border-blue-200 bg-blue-50/80 text-blue-900'
                    }`}
                >
                    {feedbackMessage}
                </div>
            )}

            {/* BOTTOM ACTION FOOTER */}
            <div className="flex items-center justify-end gap-3 border-t border-slate-200/80 pt-4">
                <button
                    type="button"
                    disabled={submitting}
                    onClick={() => navigate('/architect/dashboard')}
                    className="h-10 cursor-pointer rounded-xl border border-slate-200 bg-white px-5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                >
                    Cancel
                </button>

                <button
                    type="button"
                    disabled={loadingPlots || submitting || !plotSizes.length}
                    onClick={handleNext}
                    className="inline-flex h-10 min-w-[116px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 text-xs font-bold text-white shadow-xs transition hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                >
                    {submitting ? (
                        <>
                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                            <span>Saving...</span>
                        </>
                    ) : (
                        'Next'
                    )}
                </button>
            </div>
        </div>
    );
}
