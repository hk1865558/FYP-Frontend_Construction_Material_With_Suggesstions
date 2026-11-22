
import { useEffect, useState } from 'react';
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

const getRoomType = (room) => {
    if (room.roomType) return room.roomType;

    return room.name
        .split('-')
        .slice(1)
        .join('-')
        .trim() || 'Room';
};

const getThicknessValue = (value) => {
    const parsed = parseFloat(value);

    return Number.isFinite(parsed) && parsed > 0
        ? parsed
        : 9;
};

/* --------------------------------------------------
   CALCULATE OPENING POSITIONS TOGETHER
-------------------------------------------------- */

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

const createRoomsFromSpaces = (spaces = []) => {
    const generatedRooms = [];

    spaces.forEach((space) => {
        const count = Math.max(0, Number(space.count) || 0);

        for (let index = 1; index <= count; index++) {
            const label = String(space.label || 'Room').trim();

            const roomType =
                label.toLowerCase() === 'rooms'
                    ? 'Bedroom'
                    : label;

            const roomName =
                label.toLowerCase() === 'rooms'
                    ? `Bedroom ${index}`
                    : `${label} ${index}`;

            const lowerType = roomType.toLowerCase();

            const isBedroom = lowerType.includes('bedroom');
            const isBathroom = lowerType.includes('bathroom');
            const isKitchen = lowerType.includes('kitchen');

            const length = isBathroom
                ? 5
                : isKitchen
                    ? 8
                    : 12;

            const width = isBathroom
                ? 8
                : isKitchen
                    ? 10
                    : 12;

            generatedRooms.push({
                id: `new-${space.id}-${index}`,
                badge: String(generatedRooms.length + 1),
                name: roomName,
                roomType,
                length,
                width,

                walls: WALL_CODES.map((code, wallIndex) => ({
                    id: `new-${space.id}-${index}-${code}`,
                    code,

                    door: wallIndex === 3,
                    window: isBedroom && wallIndex === 1,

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

const createDefaultWalls = (roomId, roomType, length, width) => {
    const isBedroom = String(roomType || '')
        .toLowerCase()
        .includes('bedroom');

    return WALL_CODES.map((code, wallIndex) => ({
        id: `new-db-room-${roomId}-${code}`,
        code,

        door: wallIndex === 3,
        window: isBedroom && wallIndex === 1,

        sharedWall: false,
        sharedWith: '',
        sharedWithWall: '',

        length: wallIndex % 2 === 1 ? width : length,
    }));
};

export default function GroundFloorDimensionsPage() {
    const navigate = useNavigate();
    const { state } = useLocation();

    const designId = state?.designId;
    const groundFloorId = state?.groundFloorId;

    const [wallHeight, setWallHeight] = useState('10 ft');
    const [defaultThickness, setDefaultThickness] = useState('9"');

    const [rooms, setRooms] = useState(() =>
        createRoomsFromSpaces(state?.groundSpaces || [])
    );

    const [selectedRoomId, setSelectedRoomId] = useState(
        () => createRoomsFromSpaces(state?.groundSpaces || [])[0]?.id || ''
    );

    const [loadingExisting, setLoadingExisting] = useState(false);
    const [saving, setSaving] = useState(false);
    const [statusNote, setStatusNote] = useState('');

    const activeRoom =
        rooms.find((room) => room.id === selectedRoomId) ||
        rooms[0] ||
        null;

    const roomNames = rooms.map((room) => room.name);

    /* --------------------------------------------------
       LOAD EXISTING GROUND FLOOR DATA
    -------------------------------------------------- */

    useEffect(() => {
        if (!designId) return;

        let cancelled = false;

        const loadExistingData = async () => {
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

                const groundFloor = floors.find(
                    (floor) =>
                        Number(
                            read(floor, 'FloorNumber', 'floorNumber')
                        ) === 0
                );

                if (!groundFloor) {
                    const generated = createRoomsFromSpaces(
                        state?.groundSpaces || []
                    );

                    setRooms(generated);
                    setSelectedRoomId(generated[0]?.id || '');
                    return;
                }

                const savedFloorId = read(
                    groundFloor,
                    'FloorID',
                    'floorId'
                );

                const savedRooms = roomsData.filter(
                    (room) =>
                        Number(read(room, 'FloorID', 'floorId')) ===
                        Number(savedFloorId)
                );

                if (!savedRooms.length) {
                    const generated = createRoomsFromSpaces(
                        state?.groundSpaces || []
                    );

                    setRooms(generated);
                    setSelectedRoomId(generated[0]?.id || '');
                    return;
                }

                const hydratedRooms = savedRooms.map(
                    (savedRoom, index) => {
                        const roomId = read(
                            savedRoom,
                            'RoomID',
                            'roomId'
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

                        const relatedWalls = roomWallsData.filter(
                            (relation) =>
                                Number(read(relation, 'RoomID', 'roomId')) ===
                                Number(roomId)
                        );

                        const hydratedWalls = relatedWalls
                            .map((relation, wallIndex) => {
                                const wallId = read(
                                    relation,
                                    'WallID',
                                    'wallId'
                                );

                                const savedWall = wallsData.find(
                                    (wall) =>
                                        Number(read(wall, 'WallID', 'wallId')) ===
                                        Number(wallId)
                                );

                                if (!savedWall) return null;

                                const wallOpenings = openingsData.filter(
                                    (opening) =>
                                        Number(read(opening, 'WallID', 'wallId')) ===
                                        Number(wallId)
                                );

                                const door = wallOpenings.find(
                                    (opening) =>
                                        String(
                                            read(
                                                opening,
                                                'OpeningType',
                                                'openingType'
                                            )
                                        ).toLowerCase() === 'door'
                                );

                                const window = wallOpenings.find(
                                    (opening) =>
                                        String(
                                            read(
                                                opening,
                                                'OpeningType',
                                                'openingType'
                                            )
                                        ).toLowerCase() === 'window'
                                );

                                const otherRelations = roomWallsData.filter(
                                    (item) =>
                                        Number(read(item, 'WallID', 'wallId')) ===
                                            Number(wallId) &&
                                        Number(read(item, 'RoomID', 'roomId')) !==
                                            Number(roomId)
                                );

                                const otherRoomId = otherRelations.length
                                    ? read(
                                        otherRelations[0],
                                        'RoomID',
                                        'roomId'
                                    )
                                    : null;

                                const otherRoom = savedRooms.find(
                                    (room) =>
                                        Number(read(room, 'RoomID', 'roomId')) ===
                                        Number(otherRoomId)
                                );

                                const partnerRelation = otherRelations[0];

                                return {
                                    id: `db-${roomId}-${wallId}`,
                                    dbWallId: wallId,

                                    existingRoomIds: [
                                        roomId,
                                        ...otherRelations.map((item) =>
                                            read(item, 'RoomID', 'roomId')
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
                                        ? read(door, 'OpeningID', 'openingId')
                                        : null,

                                    windowId: window
                                        ? read(window, 'OpeningID', 'openingId')
                                        : null,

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
                                        read(savedWall, 'Length', 'length') || 1
                                    ),
                                };
                            })
                            .filter(Boolean);

                        const savedRoomLength = Number(
                            read(savedRoom, 'Length', 'length') || 1
                        );

                        const savedRoomWidth = Number(
                            read(savedRoom, 'Width', 'width') || 1
                        );

                        return {
                            id: `db-room-${roomId}`,
                            dbRoomId: roomId,

                            badge: String(index + 1),
                            name: roomName,
                            roomType,

                            length: savedRoomLength,
                            width: savedRoomWidth,

                            walls: hydratedWalls.length > 0
                                ? hydratedWalls
                                : createDefaultWalls(
                                    roomId,
                                    roomType,
                                    savedRoomLength,
                                    savedRoomWidth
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
                            (item) => item.code === wall.sharedWithWall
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
                        Number(read(wall, 'FloorID', 'floorId')) ===
                        Number(savedFloorId)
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
                console.error('Error loading ground floor:', error);

                if (!cancelled) {
                    setStatusNote(
                        error.response?.data?.message ||
                        'Unable to load saved ground floor details.'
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
    }, [designId, groundFloorId, state?.groundSpaces]);

    /* --------------------------------------------------
       SHARED WALL UTILITIES
    -------------------------------------------------- */

    const findPartner = (roomList, wall) => {
        if (!wall?.sharedWall || !wall.sharedWith || !wall.sharedWithWall) {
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
                    if (partnerWall.code !== wall.sharedWithWall) {
                        return partnerWall;
                    }

                    if (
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
        return clearReciprocalLink(roomList, room, wall).map((item) => {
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

    /* --------------------------------------------------
       ROOM DIMENSION HANDLERS
    -------------------------------------------------- */

    const updateRoomDimension = (field, rawValue) => {
        if (!activeRoom) return;

        const parsed = Number(rawValue);
        const safeValue = Number.isNaN(parsed)
            ? 0
            : Math.max(0, parsed);

        setRooms((previous) =>
            previous.map((room) =>
                room.id === activeRoom.id
                    ? {
                        ...room,
                        [field]: safeValue,
                    }
                    : room
            )
        );
    };

    /* --------------------------------------------------
       WALL HANDLERS
    -------------------------------------------------- */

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
                    { [optionKey]: nextValue }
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

            updated = updated.map((room) =>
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

            return updated;
        });
    };

    const handleChangeSharedWithWall = (wallId, nextWallCode) => {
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

            const refreshedPartnerWall = refreshedPartnerRoom?.walls.find(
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

            const refreshedCurrentWall = refreshedCurrentRoom?.walls.find(
                (wall) => wall.id === wallId
            );

            const refreshedTargetRoom = updated.find(
                (room) => room.id === partnerRoom.id
            );

            const refreshedTargetWall = refreshedTargetRoom?.walls.find(
                (wall) => wall.code === nextWallCode
            );

            if (!refreshedCurrentWall || !refreshedTargetWall) {
                return updated;
            }

            const sharedLength = positiveNumber(
                refreshedCurrentWall.length
            ) || positiveNumber(refreshedTargetWall.length) || 1;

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
        const safeValue = Number.isNaN(parsed)
            ? 0
            : Math.max(0, parsed);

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
                    { length: safeValue }
                );
            }

            return updated;
        });
    };

    /* --------------------------------------------------
       VALIDATE SHARED WALLS
    -------------------------------------------------- */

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
            }
        }
    };

    /* --------------------------------------------------
       SAVE ROOMS
    -------------------------------------------------- */

    const saveRooms = async () => {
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
                    `/architect/designs/floors/${groundFloorId}/rooms`,
                    payload
                );

                savedRoomId =
                    read(response.data?.room, 'RoomID', 'roomId') ||
                    read(response.data, 'RoomID', 'roomId') ||
                    read(response.data?.data, 'RoomID', 'roomId');
            }

            if (!savedRoomId) {
                throw new Error(
                    `The server did not return the ID for ${room.name}.`
                );
            }

            roomIdMap.set(room.id, savedRoomId);

            if (!room.dbRoomId) {
                setRooms((previous) =>
                    previous.map((item) =>
                        item.id === room.id
                            ? {
                                ...item,
                                dbRoomId: savedRoomId,
                            }
                            : item
                    )
                );
            }
        }

        return roomIdMap;
    };

    /* --------------------------------------------------
       SAVE WALLS, SHARED WALLS AND OPENINGS
    -------------------------------------------------- */

    const saveWallsAndOpenings = async (roomIdMap) => {
        const wallGroups = new Map();
        const usedExistingWallIds = new Set();
        const unlinkOperations = new Map();
        const updatedWallStates = new Map();

        const getMemberKey = (roomId, wallId) =>
            `${roomId}::${wallId}`;

        rooms.forEach((room) => {
            room.walls.forEach((wall) => {
                const currentRoomId = roomIdMap.get(room.id);

                if (!currentRoomId) {
                    throw new Error(
                        `Missing saved room ID for ${room.name}.`
                    );
                }

                let groupKey = `single-${room.id}-${wall.id}`;

                if (wall.sharedWall) {
                    const targetRoom = rooms.find(
                        (item) => item.name === wall.sharedWith
                    );

                    const targetWall = targetRoom?.walls.find(
                        (item) => item.code === wall.sharedWithWall
                    );

                    if (!targetRoom || !targetWall) {
                        throw new Error(
                            `Invalid shared wall selection for ${room.name}, ${wall.code}.`
                        );
                    }

                    const targetRoomId = roomIdMap.get(targetRoom.id);

                    const pairKey = [
                        `${Number(currentRoomId)}-${wall.code}`,
                        `${Number(targetRoomId)}-${targetWall.code}`,
                    ]
                        .sort()
                        .join('|');

                    groupKey = `shared-${pairKey}`;
                }

                if (!wallGroups.has(groupKey)) {
                    wallGroups.set(groupKey, {
                        members: [],
                    });
                }

                wallGroups.get(groupKey).members.push({
                    room,
                    wall,
                    roomId: Number(currentRoomId),
                });
            });
        });

        for (const group of wallGroups.values()) {
            const existingWallIds = [
                ...new Set(
                    group.members
                        .map((member) => Number(member.wall.dbWallId))
                        .filter(Boolean)
                ),
            ];

            if (existingWallIds.length > 1) {
                const configurations = group.members.map(
                    ({ wall }) =>
                        `${Boolean(wall.door)}-${Boolean(wall.window)}`
                );

                if (
                    configurations.some(
                        (configuration) =>
                            configuration !== configurations[0]
                    )
                ) {
                    throw new Error(
                        `Cannot merge ${group.members[0].room.name} and another room's wall because their door/window configurations differ. Make the configurations identical before sharing the wall.`
                    );
                }
            }
        }

        for (const group of wallGroups.values()) {
            const existingWallIds = [
                ...new Set(
                    group.members
                        .map((member) => Number(member.wall.dbWallId))
                        .filter(Boolean)
                ),
            ];

            const availableWallId = existingWallIds.find(
                (id) => !usedExistingWallIds.has(id)
            );

            group.wallId = availableWallId || null;

            if (availableWallId) {
                usedExistingWallIds.add(availableWallId);
            }

            group.sourceMember = group.members.find(
                (member) =>
                    Number(member.wall.dbWallId) ===
                    Number(group.wallId)
            ) || group.members[0];

            for (const member of group.members) {
                const oldWallId = Number(member.wall.dbWallId);

                if (
                    oldWallId &&
                    oldWallId !== Number(group.wallId)
                ) {
                    const key = `${member.roomId}-${oldWallId}`;

                    unlinkOperations.set(key, {
                        roomId: member.roomId,
                        wallId: oldWallId,
                    });
                }
            }
        }

        const wallHeightValue = parseFloat(wallHeight);
        const thicknessValue = getThicknessValue(defaultThickness);

        if (!positiveNumber(wallHeightValue)) {
            throw new Error('Enter a valid wall height.');
        }

        for (const group of wallGroups.values()) {
            const source = group.sourceMember;
            const wall = source.wall;

            const length = positiveNumber(wall.length);

            if (!length) {
                throw new Error(
                    `Enter a valid length for ${wall.code}.`
                );
            }

            const wallPayload = {
                wallName: wall.code,
                length,
                height: wallHeightValue,
                thickness: thicknessValue,
            };

            const isNewPhysicalWall = !group.wallId;

            let savedWallId = group.wallId;

            if (savedWallId) {
                await api.put(
                    `/architect/designs/walls/${savedWallId}`,
                    wallPayload
                );
            } else {
                const response = await api.post(
                    `/architect/designs/floors/${groundFloorId}/walls`,
                    wallPayload
                );

                savedWallId =
                    read(response.data?.wall, 'WallID', 'wallId') ||
                    read(response.data, 'WallID', 'wallId') ||
                    read(response.data?.data, 'WallID', 'wallId');
            }

            if (!savedWallId) {
                throw new Error(
                    `The server did not return the ID for ${wall.code}.`
                );
            }

            for (const member of group.members) {
                await api.post(
                    `/architect/designs/rooms/${member.roomId}/walls/${savedWallId}`,
                    {
                        wallCode: member.wall.code,
                    }
                );
            }

            /* PREPARE SELECTED OPENINGS */

            const openingDefinitions = [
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

            const selectedOpenings = openingDefinitions
                .filter((opening) => opening.enabled)
                .map((opening) => {
                    const width = positiveNumber(
                        opening.config.width
                    );

                    const height = positiveNumber(
                        opening.config.height
                    );

                    if (!width || width > length) {
                        throw new Error(
                            `${opening.type} on ${wall.code} cannot fit because its width exceeds the available wall length.`
                        );
                    }

                    if (!height || height > wallHeightValue) {
                        throw new Error(
                            `${opening.type} on ${wall.code} cannot fit because its height exceeds the wall height.`
                        );
                    }

                    return {
                        ...opening,
                        width,
                        height,
                        name: opening.config.name,
                    };
                });

            const positionedOpenings = getOpeningPositions(
                length,
                selectedOpenings,
                0.5
            );

            /* REMOVE OLD OPENINGS ON REUSED WALL */

            if (!isNewPhysicalWall) {
                const oldOpeningIds = [
                    ...new Set(
                        group.members.flatMap((member) => [
                            member.wall.doorId,
                            member.wall.windowId,
                        ])
                            .filter(Boolean)
                            .map(Number)
                    ),
                ];

                for (const openingId of oldOpeningIds) {
                    await api.delete(
                        `/architect/designs/openings/${openingId}`
                    );
                }
            }

            /* CREATE OPENINGS AT FINAL POSITIONS */

            const savedOpeningIds = {
                doorId: null,
                windowId: null,
            };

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

                const savedOpeningId =
                    read(
                        response.data?.opening,
                        'OpeningID',
                        'openingId'
                    ) ||
                    read(
                        response.data,
                        'OpeningID',
                        'openingId'
                    ) ||
                    read(
                        response.data?.data,
                        'OpeningID',
                        'openingId'
                    );

                if (!savedOpeningId) {
                    throw new Error(
                        `The server did not return the ID for the ${opening.type.toLowerCase()} on ${wall.code}.`
                    );
                }

                savedOpeningIds[
                    opening.key === 'door' ? 'doorId' : 'windowId'
                ] = savedOpeningId;
            }

            for (const member of group.members) {
                updatedWallStates.set(
                    getMemberKey(member.room.id, member.wall.id),
                    {
                        dbWallId: savedWallId,
                        doorId: savedOpeningIds.doorId,
                        windowId: savedOpeningIds.windowId,
                    }
                );
            }
        }

        /* REMOVE OLD ROOM-TO-WALL RELATIONSHIPS */

        for (const operation of unlinkOperations.values()) {
            await api.delete(
                `/architect/designs/rooms/${operation.roomId}/walls/${operation.wallId}`
            );
        }

        /* UPDATE LOCAL REACT STATE */

        setRooms((previous) =>
            previous.map((room) => ({
                ...room,
                walls: room.walls.map((wall) => {
                    const saved = updatedWallStates.get(
                        getMemberKey(room.id, wall.id)
                    );

                    return saved
                        ? {
                            ...wall,
                            ...saved,
                        }
                        : wall;
                }),
            }))
        );
    };

    /* --------------------------------------------------
       NEXT BUTTON
    -------------------------------------------------- */

    const handleNext = async () => {
        setStatusNote('');

        if (!designId || !groundFloorId) {
            setStatusNote(
                'Design or Ground Floor ID is missing. Please return to Add Design and try again.'
            );
            return;
        }

        if (!rooms.length) {
            setStatusNote(
                'No rooms were selected for the Ground Floor. Please return to Add Design and select at least one space.'
            );
            return;
        }

        try {
            setSaving(true);

            validateSharedWalls();

            const roomIdMap = await saveRooms();

            await saveWallsAndOpenings(roomIdMap);

            navigate('/architect/first-floor-dimensions', {
                state: {
                    ...(state || {}),

                    groundFloor: {
                        wallHeight,
                        defaultThickness,
                        rooms,
                    },

                    groundFloorSaved: true,
                },
            });
        } catch (error) {
            console.error('Ground floor save error:', error);

            setStatusNote(
                error.response?.data?.message ||
                error.message ||
                'Unable to save ground floor details.'
            );
        } finally {
            setSaving(false);
        }
    };

    /* --------------------------------------------------
       LOADING STATE
    -------------------------------------------------- */

    if (loadingExisting) {
        return (
            <div className="flex min-h-[300px] items-center justify-center">
                <div className="text-sm font-semibold text-slate-500">
                    Loading saved ground floor details...
                </div>
            </div>
        );
    }

    /* --------------------------------------------------
       MAIN UI
    -------------------------------------------------- */

    return (
        <div className="flex min-h-full flex-col justify-between gap-6 pb-2">
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,260px)_minmax(0,1fr)] xl:grid-cols-[minmax(0,285px)_minmax(0,1fr)]">

                {/* LEFT COLUMN */}
                <div className="flex min-w-0 flex-col gap-5">

                    {/* GROUND FLOOR SETTINGS */}
                    <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                        <div className="flex items-center gap-2">
                            <Lock className="h-4 w-4 text-blue-600" />

                            <h2 className="text-sm font-bold text-slate-900">
                                Ground Floor Settings
                            </h2>
                        </div>

                        <div className="mt-3.5 grid grid-cols-2 gap-3">
                            <div className="min-w-0">
                                <label
                                    htmlFor="wall-height-input"
                                    className="flex items-center gap-1 text-[11px] text-slate-400"
                                >
                                    <ArrowUpDown className="h-3 w-3 shrink-0" />

                                    <span className="truncate">
                                        Wall Height
                                    </span>
                                </label>

                                <input
                                    id="wall-height-input"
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
                                    htmlFor="wall-thickness-select"
                                    className="block truncate text-[11px] text-slate-400"
                                >
                                    Default Wall Thickness
                                </label>

                                <select
                                    id="wall-thickness-select"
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
                                    No spaces selected. Go back to Add Design and select Ground Floor spaces.
                                </div>
                            )}
                        </div>
                    </section>
                </div>

                {/* RIGHT COLUMN */}
                {activeRoom && (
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
                )}
            </div>

            {/* STATUS MESSAGE */}
            {statusNote && (
                <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                >
                    {statusNote}
                </div>
            )}

            {/* BOTTOM ACTION BAR */}
            <div className="flex items-center justify-between gap-3 border-t border-slate-200/80 pt-4">
                <button
                    type="button"
                    onClick={() =>
                        navigate('/architect/add-design', { state })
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
                    disabled={saving || !rooms.length}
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
