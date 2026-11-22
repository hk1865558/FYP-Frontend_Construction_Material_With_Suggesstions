
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Lock,
    ArrowUpDown,
    Home,
    ArrowRight,
    ArrowLeft,
} from 'lucide-react';

import api from '../../../services/api';
import WallOpeningRow from '../../../components/architect/WallOpeningRow';

const STANDARD_OPENINGS = {
    door: {
        width: 3,
        height: 7,
        type: 'Door',
        name: 'Standard Door',
    },
    window: {
        width: 4,
        height: 4,
        type: 'Window',
        name: 'Standard Window',
    },
};

const WALL_CODES = ['W1', 'W2', 'W3', 'W4'];

const read = (object, ...keys) => {
    if (!object) return undefined;

    for (const key of keys) {
        if (object[key] !== undefined && object[key] !== null) {
            return object[key];
        }
    }

    return undefined;
};

const positiveNumber = (value) => {
    const number = Number(value);

    return Number.isFinite(number) && number > 0
        ? number
        : null;
};

const getThicknessValue = (value) => {
    const parsed = parseFloat(value);

    return Number.isFinite(parsed) && parsed > 0
        ? parsed
        : 9;
};

// Calculate positions for all openings together.
const getOpeningPositions = (wallLength, openings, gap = 0.5) => {
    const totalOpeningWidth =
        openings.reduce(
            (total, opening) => total + opening.width,
            0
        ) +
        Math.max(0, openings.length - 1) * gap;

    if (totalOpeningWidth > wallLength) {
        throw new Error(
            `The wall is not long enough for all selected openings. Required: ${totalOpeningWidth.toFixed(2)} ft, available: ${wallLength} ft.`
        );
    }

    let currentPosition =
        (wallLength - totalOpeningWidth) / 2;

    return openings.map((opening) => {
        const positionedOpening = {
            ...opening,
            position: Number(currentPosition.toFixed(2)),
        };

        currentPosition += opening.width + gap;

        return positionedOpening;
    });
};

const getWallCode = (value, fallbackIndex = 0) => {
    const code = String(value || '').trim().toUpperCase();

    return WALL_CODES.includes(code)
        ? code
        : WALL_CODES[fallbackIndex] || 'W1';
};

const getRoomType = (room) => {
    if (room.roomType) return room.roomType;

    return room.name
        .split('-')
        .slice(1)
        .join('-')
        .trim() || 'Room';
};

// ---------------------------------------------------------
// NORMALIZE FIRST FLOOR CONFIGURATION
// ---------------------------------------------------------

const normalizeFirstFloorSpaces = (spaces) => {
    if (!Array.isArray(spaces)) return [];

    return spaces
        .map((space, index) => {
            const label = String(
                read(
                    space,
                    'label',
                    'Label',
                    'name',
                    'Name',
                    'roomName',
                    'RoomName',
                    'type',
                    'Type'
                ) || ''
            ).trim();

            const count = Math.max(
                0,
                Math.floor(
                    Number(
                        read(
                            space,
                            'count',
                            'Count',
                            'quantity',
                            'Quantity',
                            'numberOfRooms',
                            'NumberOfRooms'
                        )
                    ) || 0
                )
            );

            return {
                id:
                    read(space, 'id', 'ID', 'spaceId', 'SpaceID') ||
                    `first-${index}`,
                label,
                count,
            };
        })
        .filter((space) => space.label && space.count > 0);
};

// ---------------------------------------------------------
// CREATE FIRST FLOOR ROOMS
// ---------------------------------------------------------

const createRoomsFromSpaces = (spaces = []) => {
    const generatedRooms = [];

    spaces.forEach((space) => {
        const count = Math.max(0, Number(space.count) || 0);

        for (let index = 1; index <= count; index++) {
            const label = String(space.label || 'Room').trim();
            const lowerLabel = label.toLowerCase();

            const roomType =
                lowerLabel === 'rooms'
                    ? 'Bedroom'
                    : lowerLabel.includes('bedroom')
                        ? 'Bedroom'
                        : lowerLabel.includes('bath')
                            ? 'Bathroom'
                            : lowerLabel.includes('kitchen')
                                ? 'Kitchen'
                                : lowerLabel.includes('store')
                                    ? 'Store Room'
                                    : label;

            const roomName =
                lowerLabel === 'rooms'
                    ? `Bedroom ${index}`
                    : lowerLabel.includes('bedroom')
                        ? `Bedroom ${index}`
                        : lowerLabel.includes('bath')
                            ? `Bathroom ${index}`
                            : lowerLabel.includes('kitchen')
                                ? `Kitchen ${index}`
                                : lowerLabel.includes('store')
                                    ? `Store Room ${index}`
                                    : `${label} ${index}`;

            const isBedroom = roomType.toLowerCase().includes('bedroom');
            const isBathroom = roomType.toLowerCase().includes('bathroom');
            const isKitchen = roomType.toLowerCase().includes('kitchen');
            const isStore = roomType.toLowerCase().includes('store');

            const length = isBathroom
                ? 5
                : isKitchen
                    ? 8
                    : isStore
                        ? 5
                        : 12;

            const width = isBathroom
                ? 8
                : isKitchen
                    ? 10
                    : isStore
                        ? 6
                        : 12;

            const roomId = `new-${space.id}-${index}`;

            generatedRooms.push({
                id: roomId,
                dbRoomId: null,
                badge: String(generatedRooms.length + 1),
                name: roomName,
                roomType,
                length,
                width,

                walls: WALL_CODES.map((code, wallIndex) => ({
                    id: `${roomId}-${code}`,
                    dbWallId: null,
                    code,

                    door: wallIndex === 3,
                    window: isBedroom && wallIndex === 1,

                    doorId: null,
                    windowId: null,
                    openingRecords: [],

                    sharedWall: false,
                    sharedWith: '',
                    sharedWithWall: '',

                    length:
                        wallIndex % 2 === 1
                            ? width
                            : length,
                })),
            });
        }
    });

    return generatedRooms;
};

// ---------------------------------------------------------
// CREATE DEFAULT WALLS
// ---------------------------------------------------------

const createDefaultWalls = (roomId, roomType, length, width) => {
    const isBedroom = String(roomType || '')
        .toLowerCase()
        .includes('bedroom');

    return WALL_CODES.map((code, wallIndex) => ({
        id: `new-db-room-${roomId}-${code}`,
        dbWallId: null,
        code,

        door: wallIndex === 3,
        window: isBedroom && wallIndex === 1,

        doorId: null,
        windowId: null,
        openingRecords: [],

        sharedWall: false,
        sharedWith: '',
        sharedWithWall: '',

        length: wallIndex % 2 === 1 ? width : length,
    }));
};

// ---------------------------------------------------------
// EXTRACT DATABASE ENTITY ID
// ---------------------------------------------------------

const getEntityId = (response, entityName) => {
    const data = response?.data || response;

    const capitalized =
        entityName.charAt(0).toUpperCase() + entityName.slice(1);

    const keys = [
        `${entityName}ID`,
        `${entityName}Id`,
        `${capitalized}ID`,
        `${capitalized}Id`,
        'ID',
        'Id',
        'id',
    ];

    const entities = [
        data?.[entityName],
        data,
        data?.data?.[entityName],
        data?.data,
        data?.recordset?.[0],
        data?.data?.recordset?.[0],
    ];

    for (const entity of entities) {
        if (!entity) continue;

        for (const key of keys) {
            const value = entity[key];

            if (
                value !== undefined &&
                value !== null &&
                Number.isFinite(Number(value)) &&
                Number(value) > 0
            ) {
                return Number(value);
            }
        }
    }

    return null;
};

// ---------------------------------------------------------
// NORMALIZE OPENING RECORDS
// ---------------------------------------------------------

const normalizeOpeningRecords = (records = []) => {
    return records.map((opening) => ({
        id: Number(read(opening, 'OpeningID', 'openingId', 'id')),
        type: read(opening, 'OpeningType', 'openingType', 'type'),
        name: read(opening, 'OpeningName', 'openingName', 'name'),
        width: Number(read(opening, 'Width', 'width')),
        height: Number(read(opening, 'Height', 'height')),
        position: Number(read(opening, 'Position', 'position')),
    })).filter((opening) => opening.id);
};

// =========================================================
// FIRST FLOOR DIMENSIONS PAGE
// =========================================================

export default function FirstFloorDimensionsPage() {
    const navigate = useNavigate();
    const { state } = useLocation();

    const designId = state?.designId;
    const firstFloorId = state?.firstFloorId;

    const isEditMode = Boolean(state?.isEditMode && designId);

    const firstFloorSpaces = useMemo(
        () => normalizeFirstFloorSpaces(state?.firstSpaces),
        [state?.firstSpaces]
    );

    const configuredRooms = useMemo(
        () => createRoomsFromSpaces(firstFloorSpaces),
        [firstFloorSpaces]
    );

    const [wallHeight, setWallHeight] = useState('10 ft');
    const [defaultThickness, setDefaultThickness] = useState('9"');

    const [rooms, setRooms] = useState(configuredRooms);

    const [selectedRoomId, setSelectedRoomId] = useState(
        configuredRooms[0]?.id || ''
    );

    const [loadingExisting, setLoadingExisting] = useState(Boolean(designId));
    const [saving, setSaving] = useState(false);
    const [statusNote, setStatusNote] = useState('');

    const activeRoom =
        rooms.find((room) => room.id === selectedRoomId) ||
        rooms[0] ||
        null;

    const roomNames = rooms.map((room) => room.name);

    // =====================================================
    // LOAD EXISTING FIRST FLOOR DATA
    // =====================================================

    useEffect(() => {
        let cancelled = false;

        const loadExistingData = async () => {
            if (!designId) {
                setRooms(configuredRooms);
                setSelectedRoomId(configuredRooms[0]?.id || '');
                setLoadingExisting(false);
                return;
            }

            try {
                setLoadingExisting(true);
                setStatusNote('');

                const response = await api.get(
                    `/architect/designs/${designId}`
                );

                if (cancelled) return;

                const data = response.data;

                const floors = data.floors || [];
                const roomsData = data.rooms || [];
                const wallsData = data.walls || [];
                const roomWallsData = data.roomWalls || [];
                const openingsData = data.openings || [];

                const firstFloor = floors.find(
                    (floor) =>
                        Number(
                            read(floor, 'FloorNumber', 'floorNumber')
                        ) === 1
                );

                if (!firstFloor) {
                    throw new Error(
                        'First Floor was not found for this design.'
                    );
                }

                const savedFloorId = Number(
                    read(firstFloor, 'FloorID', 'floorId')
                );

                if (
                    firstFloorId &&
                    Number(firstFloorId) !== savedFloorId
                ) {
                    console.warn(
                        'The supplied First Floor ID differs from the saved FloorNumber 1 ID.'
                    );
                }

                const savedRooms = roomsData.filter(
                    (room) =>
                        Number(
                            read(room, 'FloorID', 'floorId')
                        ) === savedFloorId
                );

                if (!savedRooms.length) {
                    setRooms(configuredRooms);
                    setSelectedRoomId(configuredRooms[0]?.id || '');
                    return;
                }

                const hydratedRooms = savedRooms.map(
                    (savedRoom, index) => {
                        const roomId = Number(
                            read(savedRoom, 'RoomID', 'roomId')
                        );

                        const roomName = read(
                            savedRoom,
                            'RoomName',
                            'roomName'
                        );

                        const roomType = read(
                            savedRoom,
                            'RoomType',
                            'roomType'
                        );

                        const roomRelations = roomWallsData.filter(
                            (relation) =>
                                Number(
                                    read(relation, 'RoomID', 'roomId')
                                ) === roomId
                        );

                        const hydratedWalls = roomRelations
                            .map((relation, wallIndex) => {
                                const wallId = Number(
                                    read(relation, 'WallID', 'wallId')
                                );

                                const savedWall = wallsData.find(
                                    (wall) =>
                                        Number(
                                            read(wall, 'WallID', 'wallId')
                                        ) === wallId
                                );

                                if (!savedWall) return null;

                                const wallOpenings = openingsData.filter(
                                    (opening) =>
                                        Number(
                                            read(opening, 'WallID', 'wallId')
                                        ) === wallId
                                );

                                const door = wallOpenings.find(
                                    (opening) =>
                                        String(
                                            read(
                                                opening,
                                                'OpeningType',
                                                'openingType'
                                            ) || ''
                                        ).toLowerCase() === 'door'
                                );

                                const window = wallOpenings.find(
                                    (opening) =>
                                        String(
                                            read(
                                                opening,
                                                'OpeningType',
                                                'openingType'
                                            ) || ''
                                        ).toLowerCase() === 'window'
                                );

                                const otherRelations = roomWallsData.filter(
                                    (item) =>
                                        Number(
                                            read(item, 'WallID', 'wallId')
                                        ) === wallId &&
                                        Number(
                                            read(item, 'RoomID', 'roomId')
                                        ) !== roomId
                                );

                                const partnerRelation = otherRelations[0];

                                const otherRoomId = partnerRelation
                                    ? Number(
                                        read(
                                            partnerRelation,
                                            'RoomID',
                                            'roomId'
                                        )
                                    )
                                    : null;

                                const otherRoom = savedRooms.find(
                                    (room) =>
                                        Number(
                                            read(room, 'RoomID', 'roomId')
                                        ) === otherRoomId
                                );

                                return {
                                    id: `db-${roomId}-${wallId}`,
                                    dbWallId: wallId,

                                    existingRoomIds: [
                                        roomId,
                                        ...otherRelations.map((item) =>
                                            Number(
                                                read(
                                                    item,
                                                    'RoomID',
                                                    'roomId'
                                                )
                                            )
                                        ),
                                    ],

                                    code: getWallCode(
                                        read(
                                            relation,
                                            'WallCode',
                                            'wallCode'
                                        ),
                                        wallIndex
                                    ),

                                    door: Boolean(door),
                                    window: Boolean(window),

                                    doorId: door
                                        ? Number(
                                            read(
                                                door,
                                                'OpeningID',
                                                'openingId'
                                            )
                                        )
                                        : null,

                                    windowId: window
                                        ? Number(
                                            read(
                                                window,
                                                'OpeningID',
                                                'openingId'
                                            )
                                        )
                                        : null,

                                    openingRecords:
                                        normalizeOpeningRecords(wallOpenings),

                                    sharedWall: otherRelations.length > 0,

                                    sharedWith: otherRoom
                                        ? read(
                                            otherRoom,
                                            'RoomName',
                                            'roomName'
                                        )
                                        : '',

                                    sharedWithWall: partnerRelation
                                        ? getWallCode(
                                            read(
                                                partnerRelation,
                                                'WallCode',
                                                'wallCode'
                                            )
                                        )
                                        : '',

                                    length: Number(
                                        read(
                                            savedWall,
                                            'Length',
                                            'length'
                                        ) || 1
                                    ),
                                };
                            })
                            .filter(Boolean);

                        const roomLength = Number(
                            read(savedRoom, 'Length', 'length') || 1
                        );

                        const roomWidth = Number(
                            read(savedRoom, 'Width', 'width') || 1
                        );

                        return {
                            id: `db-room-${roomId}`,
                            dbRoomId: roomId,

                            badge: String(index + 1),
                            name: roomName || `Room ${index + 1}`,
                            roomType: roomType || 'Other',

                            length: roomLength,
                            width: roomWidth,

                            walls: hydratedWalls.length
                                ? hydratedWalls
                                : createDefaultWalls(
                                    roomId,
                                    roomType,
                                    roomLength,
                                    roomWidth
                                ),
                        };
                    }
                );

                if (cancelled) return;

                const normalizedRooms = hydratedRooms.map((room) => ({
                    ...room,

                    walls: room.walls.map((wall) => {
                        if (!wall.sharedWall || !wall.sharedWith) {
                            return wall;
                        }

                        const partner = hydratedRooms.find(
                            (item) => item.name === wall.sharedWith
                        );

                        if (!partner || !wall.sharedWithWall) {
                            return wall;
                        }

                        const partnerWall = partner.walls.find(
                            (item) =>
                                item.code === wall.sharedWithWall
                        );

                        if (!partnerWall) return wall;

                        return {
                            ...wall,
                            length: partnerWall.length || wall.length,
                        };
                    }),
                }));

                setRooms(normalizedRooms);
                setSelectedRoomId(normalizedRooms[0]?.id || '');

                const firstWall = wallsData.find(
                    (wall) =>
                        Number(
                            read(wall, 'FloorID', 'floorId')
                        ) === savedFloorId
                );

                if (firstWall) {
                    const savedHeight = read(
                        firstWall,
                        'Height',
                        'height'
                    );

                    const savedThickness = read(
                        firstWall,
                        'Thickness',
                        'thickness'
                    );

                    if (savedHeight) {
                        setWallHeight(`${savedHeight} ft`);
                    }

                    if (savedThickness) {
                        setDefaultThickness(`${savedThickness}"`);
                    }
                }
            } catch (error) {
                console.error(
                    'Error loading First Floor:',
                    error
                );

                if (!cancelled) {
                    setStatusNote(
                        error.response?.data?.message ||
                        error.message ||
                        'Unable to load saved First Floor details.'
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoadingExisting(false);
                }
            }
        };

        loadExistingData();

        return () => {
            cancelled = true;
        };
    }, [
        designId,
        firstFloorId,
        isEditMode,
        configuredRooms,
    ]);

    // =====================================================
    // SHARED WALL UTILITIES
    // =====================================================

    const findPartner = (roomList, wall) => {
        if (
            !wall?.sharedWall ||
            !wall.sharedWith ||
            !wall.sharedWithWall
        ) {
            return null;
        }

        const partnerRoom = roomList.find(
            (room) => room.name === wall.sharedWith
        );

        if (!partnerRoom) return null;

        const partnerWall = partnerRoom.walls.find(
            (item) => item.code === wall.sharedWithWall
        );

        if (!partnerWall) return null;

        return {
            room: partnerRoom,
            wall: partnerWall,
        };
    };

    const clearReciprocalLink = (roomList, room, wall) => {
        if (!wall?.sharedWith || !wall?.sharedWithWall) {
            return roomList;
        }

        const partnerRoom = roomList.find(
            (item) => item.name === wall.sharedWith
        );

        if (!partnerRoom) return roomList;

        return roomList.map((item) => {
            if (item.id !== partnerRoom.id) return item;

            return {
                ...item,

                walls: item.walls.map((partnerWall) => {
                    if (
                        partnerWall.code !== wall.sharedWithWall ||
                        partnerWall.sharedWith !== room.name ||
                        partnerWall.sharedWithWall !== wall.code
                    ) {
                        return partnerWall;
                    }

                    return {
                        ...partnerWall,
                        sharedWall: false,
                        sharedWith: '',
                        sharedWithWall: '',
                    };
                }),
            };
        });
    };

    const clearWallRelationship = (roomList, room, wall) => {
        return clearReciprocalLink(
            roomList,
            room,
            wall
        ).map((item) => {
            if (item.id !== room.id) return item;

            return {
                ...item,

                walls: item.walls.map((currentWall) =>
                    currentWall.id === wall.id
                        ? {
                            ...currentWall,
                            sharedWall: false,
                            sharedWith: '',
                            sharedWithWall: '',
                        }
                        : currentWall
                ),
            };
        });
    };

    const updatePartnerWall = (
        roomList,
        room,
        wall,
        changes
    ) => {
        const partner = findPartner(roomList, wall);

        if (!partner) return roomList;

        return roomList.map((item) => {
            if (item.id !== partner.room.id) return item;

            return {
                ...item,

                walls: item.walls.map((partnerWall) =>
                    partnerWall.id === partner.wall.id
                        ? {
                            ...partnerWall,
                            ...changes,
                        }
                        : partnerWall
                ),
            };
        });
    };

    // =====================================================
    // ROOM DIMENSIONS
    // =====================================================

    const updateRoomDimension = (field, rawValue) => {
        if (!activeRoom) return;

        const parsed = Number(rawValue);

        const safeValue = Number.isFinite(parsed)
            ? Math.max(0, parsed)
            : 0;

        setRooms((previous) => {
            const currentRoom = previous.find(
                (room) => room.id === activeRoom.id
            );

            if (!currentRoom) return previous;

            const updatedRoom = {
                ...currentRoom,
                [field]: safeValue,
            };

            const updatedWalls = updatedRoom.walls.map((wall) => ({
                ...wall,

                length:
                    wall.code === 'W1' || wall.code === 'W3'
                        ? updatedRoom.length
                        : wall.code === 'W2' || wall.code === 'W4'
                            ? updatedRoom.width
                            : wall.length,
            }));

            let updated = previous.map((room) =>
                room.id === currentRoom.id
                    ? {
                        ...updatedRoom,
                        walls: updatedWalls,
                    }
                    : room
            );

            for (const updatedWall of updatedWalls) {
                if (!updatedWall.sharedWall) continue;

                const partner = findPartner(updated, updatedWall);

                if (!partner) continue;

                updated = updated.map((room) =>
                    room.id === partner.room.id
                        ? {
                            ...room,
                            walls: room.walls.map((wall) =>
                                wall.id === partner.wall.id
                                    ? {
                                        ...wall,
                                        length: updatedWall.length,
                                    }
                                    : wall
                            ),
                        }
                        : room
                );
            }

            return updated;
        });
    };

    // =====================================================
    // WALL HANDLERS
    // =====================================================

    const handleToggleWallOption = (wallId, optionKey) => {
        if (!activeRoom) return;

        setRooms((previous) => {
            const currentRoom = previous.find(
                (room) => room.id === activeRoom.id
            );

            const currentWall = currentRoom?.walls.find(
                (wall) => wall.id === wallId
            );

            if (!currentRoom || !currentWall) return previous;

            if (optionKey === 'sharedWall') {
                const nextValue = !currentWall.sharedWall;

                if (!nextValue) {
                    return clearWallRelationship(
                        previous,
                        currentRoom,
                        currentWall
                    );
                }

                return previous.map((room) =>
                    room.id === currentRoom.id
                        ? {
                            ...room,

                            walls: room.walls.map((wall) =>
                                wall.id === wallId
                                    ? {
                                        ...wall,
                                        sharedWall: true,
                                        sharedWith: '',
                                        sharedWithWall: '',
                                    }
                                    : wall
                            ),
                        }
                        : room
                );
            }

            const nextValue = !currentWall[optionKey];

            let updated = previous.map((room) =>
                room.id === currentRoom.id
                    ? {
                        ...room,

                        walls: room.walls.map((wall) =>
                            wall.id === wallId
                                ? {
                                    ...wall,
                                    [optionKey]: nextValue,
                                }
                                : wall
                        ),
                    }
                    : room
            );

            if (currentWall.sharedWall) {
                updated = updatePartnerWall(
                    updated,
                    currentRoom,
                    currentWall,
                    {
                        [optionKey]: nextValue,
                    }
                );
            }

            return updated;
        });
    };

    const handleChangeSharedWith = (wallId, nextRoomName) => {
        if (!activeRoom) return;

        setRooms((previous) => {
            const currentRoom = previous.find(
                (room) => room.id === activeRoom.id
            );

            const currentWall = currentRoom?.walls.find(
                (wall) => wall.id === wallId
            );

            if (!currentRoom || !currentWall) return previous;

            let updated = clearReciprocalLink(
                previous,
                currentRoom,
                currentWall
            );

            return updated.map((room) =>
                room.id === currentRoom.id
                    ? {
                        ...room,

                        walls: room.walls.map((wall) =>
                            wall.id === wallId
                                ? {
                                    ...wall,
                                    sharedWall: true,
                                    sharedWith: nextRoomName,
                                    sharedWithWall: '',
                                }
                                : wall
                        ),
                    }
                    : room
            );
        });
    };

    const handleChangeSharedWithWall = (
        wallId,
        nextWallCode
    ) => {
        if (!activeRoom) return;

        setRooms((previous) => {
            const currentRoom = previous.find(
                (room) => room.id === activeRoom.id
            );

            const currentWall = currentRoom?.walls.find(
                (wall) => wall.id === wallId
            );

            if (!currentRoom || !currentWall) return previous;

            const partnerRoom = previous.find(
                (room) => room.name === currentWall.sharedWith
            );

            if (!partnerRoom) return previous;

            const partnerWall = partnerRoom.walls.find(
                (wall) => wall.code === nextWallCode
            );

            if (!partnerWall) return previous;

            if (
                partnerRoom.id === currentRoom.id ||
                partnerWall.id === currentWall.id
            ) {
                return previous;
            }

            let updated = clearReciprocalLink(
                previous,
                currentRoom,
                currentWall
            );

            const refreshedPartnerRoom = updated.find(
                (room) => room.id === partnerRoom.id
            );

            const refreshedPartnerWall =
                refreshedPartnerRoom?.walls.find(
                    (wall) => wall.code === nextWallCode
                );

            if (refreshedPartnerWall?.sharedWall) {
                updated = clearWallRelationship(
                    updated,
                    refreshedPartnerRoom,
                    refreshedPartnerWall
                );
            }

            const refreshedCurrentRoom = updated.find(
                (room) => room.id === currentRoom.id
            );

            const refreshedCurrentWall =
                refreshedCurrentRoom?.walls.find(
                    (wall) => wall.id === wallId
                );

            const refreshedTargetRoom = updated.find(
                (room) => room.id === partnerRoom.id
            );

            const refreshedTargetWall =
                refreshedTargetRoom?.walls.find(
                    (wall) => wall.code === nextWallCode
                );

            if (
                !refreshedCurrentWall ||
                !refreshedTargetWall
            ) {
                return updated;
            }

            const sharedLength =
                positiveNumber(refreshedCurrentWall.length) ||
                positiveNumber(refreshedTargetWall.length) ||
                1;

            return updated.map((room) => {
                if (room.id === refreshedCurrentRoom.id) {
                    return {
                        ...room,

                        walls: room.walls.map((wall) =>
                            wall.id === wallId
                                ? {
                                    ...wall,
                                    sharedWall: true,
                                    sharedWith: refreshedTargetRoom.name,
                                    sharedWithWall: nextWallCode,
                                    length: sharedLength,
                                }
                                : wall
                        ),
                    };
                }

                if (room.id === refreshedTargetRoom.id) {
                    return {
                        ...room,

                        walls: room.walls.map((wall) =>
                            wall.code === nextWallCode
                                ? {
                                    ...wall,
                                    sharedWall: true,
                                    sharedWith: refreshedCurrentRoom.name,
                                    sharedWithWall: refreshedCurrentWall.code,
                                    length: sharedLength,
                                }
                                : wall
                        ),
                    };
                }

                return room;
            });
        });
    };

    const handleChangeWallLength = (wallId, rawValue) => {
        if (!activeRoom) return;

        const parsed = Number(rawValue);

        const safeValue = Number.isFinite(parsed)
            ? Math.max(0, parsed)
            : 0;

        setRooms((previous) => {
            const currentRoom = previous.find(
                (room) => room.id === activeRoom.id
            );

            const currentWall = currentRoom?.walls.find(
                (wall) => wall.id === wallId
            );

            if (!currentRoom || !currentWall) return previous;

            let updated = previous.map((room) =>
                room.id === currentRoom.id
                    ? {
                        ...room,

                        walls: room.walls.map((wall) =>
                            wall.id === wallId
                                ? {
                                    ...wall,
                                    length: safeValue,
                                }
                                : wall
                        ),
                    }
                    : room
            );

            if (currentWall.sharedWall) {
                updated = updatePartnerWall(
                    updated,
                    currentRoom,
                    currentWall,
                    {
                        length: safeValue,
                    }
                );
            }

            return updated;
        });
    };

    // =====================================================
    // VALIDATE SHARED WALLS
    // =====================================================

    const validateSharedWalls = () => {
        for (const room of rooms) {
            for (const wall of room.walls) {
                if (!wall.sharedWall) continue;

                if (!wall.sharedWith || !wall.sharedWithWall) {
                    throw new Error(
                        `Complete the shared wall selection for ${room.name}, ${wall.code}. Select both the partner room and partner wall.`
                    );
                }

                const partner = rooms.find(
                    (item) => item.name === wall.sharedWith
                );

                if (!partner) {
                    throw new Error(
                        `The selected partner room for ${room.name}, ${wall.code} no longer exists.`
                    );
                }

                const partnerWall = partner.walls.find(
                    (item) => item.code === wall.sharedWithWall
                );

                if (!partnerWall) {
                    throw new Error(
                        `The selected partner wall ${wall.sharedWithWall} does not exist in ${partner.name}.`
                    );
                }

                if (
                    !partnerWall.sharedWall ||
                    partnerWall.sharedWith !== room.name ||
                    partnerWall.sharedWithWall !== wall.code
                ) {
                    throw new Error(
                        `The shared wall relationship between ${room.name} ${wall.code} and ${partner.name} ${partnerWall.code} is incomplete. Re-select the partner wall.`
                    );
                }

                if (
                    Number(partnerWall.length) !== Number(wall.length)
                ) {
                    throw new Error(
                        `The shared wall length must be the same in ${room.name} and ${partner.name}.`
                    );
                }

                if (
                    Boolean(partnerWall.door) !== Boolean(wall.door) ||
                    Boolean(partnerWall.window) !== Boolean(wall.window)
                ) {
                    throw new Error(
                        `The door and window selections must match on both sides of a shared wall between ${room.name} and ${partner.name}.`
                    );
                }
            }
        }
    };

    // =====================================================
    // SAVE ROOMS
    // =====================================================

    const saveRooms = async () => {
        if (!firstFloorId) {
            throw new Error(
                'First Floor ID is missing. Please return to Add Design and try again.'
            );
        }

        const roomIdMap = new Map();

        for (const room of rooms) {
            const length = positiveNumber(room.length);
            const width = positiveNumber(room.width);

            if (!length || !width) {
                throw new Error(
                    `Enter valid dimensions for ${room.name}.`
                );
            }

            let savedRoomId = room.dbRoomId;

            const payload = {
                roomName: room.name,
                length,
                width,
                roomType: getRoomType(room),
            };

            if (savedRoomId) {
                await api.put(
                    `/architect/designs/rooms/${savedRoomId}`,
                    payload
                );
            } else {
                const response = await api.post(
                    `/architect/designs/floors/${firstFloorId}/rooms`,
                    payload
                );

                savedRoomId = getEntityId(response, 'room');
            }

            if (!savedRoomId) {
                throw new Error(
                    `The server did not return the ID for ${room.name}.`
                );
            }

            roomIdMap.set(room.id, Number(savedRoomId));
        }

        return roomIdMap;
    };

    // =====================================================
    // SAVE WALLS, SHARED WALLS AND OPENINGS
    // =====================================================

    const saveWallsAndOpenings = async (roomIdMap) => {
        const wallGroups = new Map();

        // Build groups using CURRENT sharing selections.
        rooms.forEach((room) => {
            const currentRoomId = roomIdMap.get(room.id);

            if (!currentRoomId) {
                throw new Error(
                    `Missing saved room ID for ${room.name}.`
                );
            }

            room.walls.forEach((wall) => {
                let targetRoom = null;
                let targetWall = null;

                if (wall.sharedWall) {
                    targetRoom = rooms.find(
                        (item) => item.name === wall.sharedWith
                    );

                    targetWall = targetRoom?.walls.find(
                        (item) => item.code === wall.sharedWithWall
                    );
                }

                const targetRoomId = targetRoom
                    ? roomIdMap.get(targetRoom.id)
                    : null;

                const sharedPairKey =
                    targetRoomId && targetWall
                        ? [
                            `${Number(currentRoomId)}-${wall.code}`,
                            `${Number(targetRoomId)}-${targetWall.code}`,
                        ].sort().join('|')
                        : null;

                const groupKey = sharedPairKey
                    ? `shared-${sharedPairKey}`
                    : `single-${currentRoomId}-${wall.code}`;

                if (!wallGroups.has(groupKey)) {
                    wallGroups.set(groupKey, {
                        wall,
                        candidateWallIds: [],
                        linkedRooms: new Map(),
                        memberWalls: [],
                    });
                }

                const group = wallGroups.get(groupKey);

                group.memberWalls.push({
                    room,
                    wall,
                    roomId: Number(currentRoomId),
                });

                group.linkedRooms.set(
                    Number(currentRoomId),
                    wall.code
                );

                if (wall.dbWallId) {
                    const candidateId = Number(wall.dbWallId);

                    if (!group.candidateWallIds.includes(candidateId)) {
                        group.candidateWallIds.push(candidateId);
                    }
                }

                if (targetRoomId && targetWall) {
                    group.linkedRooms.set(
                        Number(targetRoomId),
                        targetWall.code
                    );
                }
            });
        });

        const wallHeightValue = parseFloat(wallHeight);
        const thicknessValue = getThicknessValue(defaultThickness);

        if (!positiveNumber(wallHeightValue)) {
            throw new Error('Enter a valid wall height.');
        }

        const savedWallIds = new Map();
        const savedOpeningRecords = new Map();

        const claimedWallIds = new Set();
        const desiredRelationships = new Map();

        for (const group of wallGroups.values()) {
            const wall = group.wall;
            const length = positiveNumber(wall.length);

            if (!length) {
                throw new Error(
                    `Enter a valid length for ${wall.code}.`
                );
            }

            // Check opening selections across merged walls.
            for (const member of group.memberWalls) {
                if (
                    Boolean(member.wall.door) !== Boolean(wall.door) ||
                    Boolean(member.wall.window) !== Boolean(wall.window)
                ) {
                    throw new Error(
                        'The opening selections conflict between the walls being shared. Make the door and window selections match before saving.'
                    );
                }
            }

            const wallPayload = {
                wallName: wall.code,
                length,
                height: wallHeightValue,
                thickness: thicknessValue,
            };

            // Reuse an existing physical wall only once.
            let savedWallId = group.candidateWallIds.find(
                (id) => !claimedWallIds.has(id)
            );

            const reusedExistingWall = Boolean(savedWallId);

            if (savedWallId) {
                savedWallId = Number(savedWallId);
                claimedWallIds.add(savedWallId);

                await api.put(
                    `/architect/designs/walls/${savedWallId}`,
                    wallPayload
                );
            } else {
                const response = await api.post(
                    `/architect/designs/floors/${firstFloorId}/walls`,
                    wallPayload
                );

                savedWallId = getEntityId(response, 'wall');
            }

            if (!savedWallId) {
                throw new Error(
                    `The server did not return the ID for ${wall.code}.`
                );
            }

            savedWallId = Number(savedWallId);

            // Save every desired room-wall relationship.
            for (const [roomId, wallCode] of group.linkedRooms.entries()) {
                await api.post(
                    `/architect/designs/rooms/${roomId}/walls/${savedWallId}`,
                    { wallCode }
                );
            }

            // Store the saved wall ID for all UI wall objects.
            group.memberWalls.forEach(({ wall: memberWall, roomId }) => {
                savedWallIds.set(memberWall.id, savedWallId);

                desiredRelationships.set(
                    `${roomId}-${memberWall.code}`,
                    savedWallId
                );
            });

            // -------------------------------------------------
            // SAVE OPENINGS
            // -------------------------------------------------

            const sourceRecords = normalizeOpeningRecords(
                wall.openingRecords || []
            );

            const savedRecords = [];

            const openingTypes = [
                {
                    key: 'door',
                    type: 'Door',
                    enabled: Boolean(wall.door),
                    config: STANDARD_OPENINGS.door,
                },
                {
                    key: 'window',
                    type: 'Window',
                    enabled: Boolean(wall.window),
                    config: STANDARD_OPENINGS.window,
                },
            ];

            const openingDefinitions = openingTypes.map((openingType) => {
                const matchingRecords = sourceRecords.filter(
                    (opening) =>
                        String(opening.type).toLowerCase() ===
                        openingType.type.toLowerCase()
                );

                return {
                    ...openingType,
                    matchingRecords,
                    existing: matchingRecords[0] || null,
                };
            });

            // Prepare and validate all selected openings first.
            const selectedOpenings = openingDefinitions
                .filter((definition) => definition.enabled)
                .map((definition) => {
                    const existing = definition.existing;
                    const config = definition.config;

                    const width = positiveNumber(
                        existing?.width ?? config.width
                    );

                    const height = positiveNumber(
                        existing?.height ?? config.height
                    );

                    if (!width || width > length) {
                        throw new Error(
                            `${definition.type} on ${wall.code} cannot fit because its width exceeds the available wall length.`
                        );
                    }

                    if (!height || height > wallHeightValue) {
                        throw new Error(
                            `${definition.type} on ${wall.code} cannot fit because its height exceeds the wall height.`
                        );
                    }

                    return {
                        ...definition,
                        width,
                        height,
                        name: existing?.name || config.name,
                    };
                });

            // Calculate positions together to prevent overlap.
            const positionedOpenings = getOpeningPositions(
                length,
                selectedOpenings
            );

            // When reusing an existing wall, remove its previous
            // openings before recreating them at their new positions.
            // This avoids temporary overlap during sequential updates.
            if (reusedExistingWall) {
                for (const opening of sourceRecords) {
                    await api.delete(
                        `/architect/designs/openings/${opening.id}`
                    );
                }
            }

            // Create all selected openings at their calculated positions.
            for (const opening of positionedOpenings) {
                const openingPayload = {
                    openingType: opening.type,
                    openingName: opening.name,
                    width: opening.width,
                    height: opening.height,
                    position: opening.position,
                };

                const response = await api.post(
                    `/architect/designs/walls/${savedWallId}/openings`,
                    openingPayload
                );

                const newOpeningId = getEntityId(
                    response,
                    'opening'
                );

                if (!newOpeningId) {
                    throw new Error(
                        `The server did not return the ID for the ${opening.type.toLowerCase()} on ${wall.code}.`
                    );
                }

                savedRecords.push({
                    id: Number(newOpeningId),
                    type: opening.type,
                    name: opening.name,
                    width: opening.width,
                    height: opening.height,
                    position: opening.position,
                });
            }

            // Assign the saved opening records to every UI wall
            // object representing this physical wall.
            group.memberWalls.forEach(({ wall: memberWall }) => {
                savedOpeningRecords.set(
                    memberWall.id,
                    savedRecords.map((opening) => ({
                        ...opening,
                    }))
                );
            });
        }

        // -----------------------------------------------------
        // REMOVE OLD ROOM-WALL RELATIONSHIPS
        // -----------------------------------------------------

        const processedOldLinks = new Set();

        for (const room of rooms) {
            const roomId = roomIdMap.get(room.id);

            for (const wall of room.walls) {
                if (!wall.dbWallId) continue;

                const oldWallId = Number(wall.dbWallId);

                const desiredWallId = desiredRelationships.get(
                    `${Number(roomId)}-${wall.code}`
                );

                if (
                    !desiredWallId ||
                    desiredWallId === oldWallId
                ) {
                    continue;
                }

                const unlinkKey = `${roomId}-${oldWallId}`;

                if (processedOldLinks.has(unlinkKey)) continue;

                processedOldLinks.add(unlinkKey);

                await api.delete(
                    `/architect/designs/rooms/${roomId}/walls/${oldWallId}`
                );
            }
        }

        return {
            savedWallIds,
            savedOpeningRecords,
        };
    };

    // =====================================================
    // NEXT BUTTON
    // =====================================================

    const handleNext = async () => {
        if (saving || loadingExisting) return;

        if (!designId || !firstFloorId) {
            setStatusNote(
                'Design or First Floor ID is missing. Please return to Add Design and try again.'
            );
            return;
        }

        if (!firstFloorSpaces.length && !isEditMode) {
            setStatusNote(
                'No First Floor rooms were selected. Please return to Add Design and configure First Floor rooms.'
            );
            return;
        }

        if (!rooms.length) {
            setStatusNote(
                'No First Floor rooms were configured. Please return to Add Design and select at least one space.'
            );
            return;
        }

        try {
            setSaving(true);

            setStatusNote(
                'Saving First Floor rooms, walls and openings...'
            );

            validateSharedWalls();

            const roomIdMap = await saveRooms();

            const {
                savedWallIds,
                savedOpeningRecords,
            } = await saveWallsAndOpenings(roomIdMap);

            const savedRooms = rooms.map((room) => ({
                ...room,
                dbRoomId: roomIdMap.get(room.id),

                walls: room.walls.map((wall) => {
                    const updatedOpeningRecords =
                        savedOpeningRecords.get(wall.id) ||
                        wall.openingRecords ||
                        [];

                    const doorRecord = updatedOpeningRecords.find(
                        (opening) =>
                            String(opening.type).toLowerCase() === 'door'
                    );

                    const windowRecord = updatedOpeningRecords.find(
                        (opening) =>
                            String(opening.type).toLowerCase() === 'window'
                    );

                    return {
                        ...wall,

                        dbWallId:
                            savedWallIds.get(wall.id) ||
                            wall.dbWallId ||
                            null,

                        openingRecords: updatedOpeningRecords,

                        doorId: doorRecord?.id || null,
                        windowId: windowRecord?.id || null,
                    };
                }),
            }));

            const updatedFirstFloor = {
                wallHeight,
                defaultThickness,
                rooms: savedRooms,
                saved: true,
            };

            setRooms(savedRooms);

            setStatusNote(
                'First Floor details saved successfully.'
            );

            navigate('/architect/roof-slab-details', {
                state: {
                    ...(state || {}),
                    firstFloorId,
                    firstFloor: updatedFirstFloor,
                    firstFloorSaved: true,
                },
            });
        } catch (error) {
            console.error(
                'First Floor save error:',
                error
            );

            setStatusNote(
                error.response?.data?.message ||
                error.message ||
                'Unable to save First Floor details.'
            );
        } finally {
            setSaving(false);
        }
    };

    // =====================================================
    // LOADING STATE
    // =====================================================

    if (loadingExisting) {
        return (
            <div className="flex min-h-[300px] items-center justify-center">
                <div className="text-center">
                    <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />

                    <p className="mt-3 text-sm font-semibold text-slate-500">
                        Loading saved First Floor details...
                    </p>
                </div>
            </div>
        );
    }

    // =====================================================
    // MAIN UI
    // =====================================================

    return (
        <div className="flex min-h-full flex-col justify-between gap-6 pb-2">

            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,260px)_minmax(0,1fr)] xl:grid-cols-[minmax(0,285px)_minmax(0,1fr)]">

                {/* LEFT COLUMN */}
                <div className="flex min-w-0 flex-col gap-5">

                    {/* FIRST FLOOR SETTINGS */}
                    <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">

                        <div className="flex items-center gap-2">
                            <Lock className="h-4 w-4 text-blue-600" />

                            <h2 className="text-sm font-bold text-slate-900">
                                First Floor Settings
                            </h2>
                        </div>

                        <div className="mt-3.5 grid grid-cols-2 gap-3">

                            <div className="min-w-0">
                                <label
                                    htmlFor="first-wall-height-input"
                                    className="flex items-center gap-1 text-[11px] text-slate-400"
                                >
                                    <ArrowUpDown className="h-3 w-3 shrink-0" />

                                    <span className="truncate">
                                        Wall Height
                                    </span>
                                </label>

                                <input
                                    id="first-wall-height-input"
                                    type="text"
                                    value={wallHeight}
                                    onChange={(e) =>
                                        setWallHeight(e.target.value)
                                    }
                                    className="mt-1 h-9 w-full rounded-lg border border-transparent bg-transparent text-xs font-extrabold text-slate-900 focus:border-slate-200 focus:bg-slate-50 focus:px-2 focus:outline-none sm:text-sm"
                                />
                            </div>

                            <div className="min-w-0">
                                <label
                                    htmlFor="first-wall-thickness-select"
                                    className="block truncate text-[11px] text-slate-400"
                                >
                                    Default Wall Thickness
                                </label>

                                <select
                                    id="first-wall-thickness-select"
                                    value={defaultThickness}
                                    onChange={(e) =>
                                        setDefaultThickness(e.target.value)
                                    }
                                    className="mt-1 h-9 w-full cursor-pointer rounded-lg border border-transparent bg-transparent text-xs font-extrabold text-slate-900 focus:border-slate-200 focus:bg-slate-50 focus:px-1 focus:outline-none sm:text-sm"
                                >
                                    <option value='9"'>9&quot;</option>
                                    <option value='4.5"'>4.5&quot;</option>
                                    <option value='13.5"'>13.5&quot;</option>
                                </select>
                            </div>

                        </div>
                    </section>

                    {/* ROOMS CONFIGURATION */}
                    <section className="space-y-2.5">

                        <div className="flex items-center gap-2 px-1">
                            <Home className="h-4 w-4 text-blue-600" />

                            <h2 className="text-sm font-bold text-slate-900">
                                Rooms Configuration
                            </h2>
                        </div>

                        <div className="space-y-2">

                            {rooms.map((room) => {
                                const isSelected =
                                    room.id === activeRoom?.id;

                                return (
                                    <button
                                        key={room.id}
                                        type="button"
                                        onClick={() =>
                                            setSelectedRoomId(room.id)
                                        }
                                        className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-xs transition sm:text-sm ${
                                            isSelected
                                                ? 'border-blue-400/90 bg-sky-50/90 font-bold text-slate-900 shadow-2xs'
                                                : 'border-slate-200/80 bg-white font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                                        }`}
                                    >
                                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                                            {room.badge}
                                        </span>

                                        <span className="truncate">
                                            {room.name}
                                        </span>
                                    </button>
                                );
                            })}

                            {!rooms.length && (
                                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-500">
                                    No First Floor spaces selected. Go back to Add Design and configure First Floor rooms.
                                </div>
                            )}

                        </div>
                    </section>

                </div>

                {/* RIGHT COLUMN */}
                {activeRoom ? (
                    <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-6">

                        <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                            Room Configuration: {activeRoom.name}
                        </h2>

                        {/* DIMENSIONS */}
                        <div className="mt-4">

                            <h3 className="text-xs font-bold text-slate-800 sm:text-sm">
                                Dimensions
                            </h3>

                            <div className="mt-2.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">

                                <div className="flex h-11 items-center justify-between rounded-xl border border-slate-200/90 bg-white px-3.5 focus-within:border-blue-400">

                                    <span className="flex shrink-0 items-center gap-1 text-xs text-slate-400 sm:text-sm">
                                        <span>Length:</span>

                                        <input
                                            type="number"
                                            min="0"
                                            value={activeRoom.length}
                                            onChange={(e) =>
                                                updateRoomDimension(
                                                    'length',
                                                    e.target.value
                                                )
                                            }
                                            aria-label="Room length in feet"
                                            className="w-12 bg-transparent font-extrabold text-slate-900 focus:outline-none"
                                        />
                                    </span>

                                    <span className="text-xs text-slate-400">
                                        ft
                                    </span>
                                </div>

                                <div className="flex h-11 items-center justify-between rounded-xl border border-slate-200/90 bg-white px-3.5 focus-within:border-blue-400">

                                    <span className="flex shrink-0 items-center gap-1 text-xs text-slate-400 sm:text-sm">
                                        <span>Width:</span>

                                        <input
                                            type="number"
                                            min="0"
                                            value={activeRoom.width}
                                            onChange={(e) =>
                                                updateRoomDimension(
                                                    'width',
                                                    e.target.value
                                                )
                                            }
                                            aria-label="Room width in feet"
                                            className="w-12 bg-transparent font-extrabold text-slate-900 focus:outline-none"
                                        />
                                    </span>

                                    <span className="text-xs text-slate-400">
                                        ft
                                    </span>
                                </div>

                            </div>
                        </div>

                        {/* WALLS AND OPENINGS */}
                        <div className="mt-6">

                            <h3 className="text-xs font-bold text-slate-800 sm:text-sm">
                                Walls &amp; Openings
                            </h3>

                            <div className="mt-3 space-y-2.5">

                                {activeRoom.walls.map((wall) => (
                                    <WallOpeningRow
                                        key={wall.id}
                                        wall={wall}
                                        availableRooms={roomNames.filter(
                                            (name) =>
                                                name !== activeRoom.name
                                        )}
                                        availableWallCodes={WALL_CODES}
                                        onToggleOption={
                                            handleToggleWallOption
                                        }
                                        onChangeSharedWith={
                                            handleChangeSharedWith
                                        }
                                        onChangeSharedWithWall={
                                            handleChangeSharedWithWall
                                        }
                                        onChangeLength={
                                            handleChangeWallLength
                                        }
                                    />
                                ))}

                            </div>
                        </div>

                    </section>
                ) : (
                    <section className="flex min-h-[300px] items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 text-center">
                        <p className="text-sm text-slate-500">
                            Configure First Floor rooms to continue.
                        </p>
                    </section>
                )}

            </div>

            {/* STATUS MESSAGE */}
            {statusNote && (
                <div
                    className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
                        statusNote.toLowerCase().includes('success')
                            ? 'border-green-200 bg-green-50 text-green-800'
                            : statusNote.toLowerCase().includes('saving')
                                ? 'border-blue-200 bg-blue-50 text-blue-900'
                                : 'border-amber-200 bg-amber-50 text-amber-900'
                    }`}
                >
                    {statusNote}
                </div>
            )}

            {/* BOTTOM ACTION BAR */}
            <div className="flex items-center justify-between gap-3 border-t border-slate-200/80 pt-4">

                <button
                    type="button"
                    onClick={() =>
                        navigate(
                            '/architect/ground-floor-dimensions',
                            { state }
                        )
                    }
                    disabled={saving}
                    className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                >
                    <ArrowLeft className="h-4 w-4" />

                    <span>Back</span>
                </button>

                <button
                    type="button"
                    onClick={handleNext}
                    disabled={saving || loadingExisting || !rooms.length}
                    className="inline-flex h-10 min-w-[116px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-6 text-xs font-bold text-white shadow-xs transition hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                >
                    <span>
                        {saving ? 'Saving...' : 'Next'}
                    </span>

                    {!saving && (
                        <ArrowRight className="h-4 w-4" />
                    )}
                </button>

            </div>
        </div>
    );
}
