import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Lock, ArrowUpDown, Home, ArrowRight, ArrowLeft
} from 'lucide-react';
import api from '../../../services/api';
import WallOpeningRow from '../../../components/architect/WallOpeningRow';
import StaircaseConfiguration from '../../../components/architect/StaircaseConfiguration';
const WALL_CODES = ['W1', 'W2', 'W3', 'W4'];
const CORNER_CODES = ['C1', 'C2', 'C3', 'C4'];
const ALLOWED_WALL_THICKNESSES = [9, 4.5];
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
const getRoomType = (room) =>
    room.roomType ||
    room.name?.split('-').slice(1).join('-').trim() ||
    'Room';
const getThicknessValue = (value) => {
    const number = parseFloat(
        String(value ?? '').replace('"', '').trim()
    );
    return ALLOWED_WALL_THICKNESSES.includes(number)
        ? number
        : 9;
};
const getWallCode = (value, index = 0) => {
    const code = String(value || '').trim().toUpperCase();
    return WALL_CODES.includes(code)
        ? code
        : WALL_CODES[index] || 'W1';
};
const isCornerPillar = (pillar) => {
    const cornerCode = String(
        pillar?.cornerCode ?? pillar?.CornerCode ?? ''
    ).trim().toUpperCase();
    const pillarType = String(
        pillar?.type ?? pillar?.PillarType ?? ''
    ).trim().toLowerCase();
    return (
        CORNER_CODES.includes(cornerCode) ||
        (pillarType === 'corner' && !pillar?.wallRef)
    );
};
const createSharedEntry = (
    roomName = '',
    wallCode = '',
    sharedLength = '',
    isOpen = false
) => ({
    id: `shared-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    roomName,
    wallCode,
    sharedLength,
    isOpen,
});
const getSharedEntries = (wall) => {
    if (Array.isArray(wall.sharedWithRooms)) {
        return wall.sharedWithRooms;
    }
    if (wall.sharedWith) {
        return [
            createSharedEntry(
                wall.sharedWith,
                wall.sharedWithWall || '',
                wall.sharedLength ?? null,
                Boolean(wall.isOpen)
            ),
        ];
    }
    return [];
};
const getRelationKey = (roomId, wallId) =>
    `${Number(roomId)}::${Number(wallId)}`;
const createRoomsFromSpaces = (spaces = []) => {
    const result = [];
    spaces.forEach((space) => {
        const count = Math.max(0, Number(space.count) || 0);
        for (let i = 1; i <= count; i++) {
            const label = String(space.label || 'Room').trim();
            const roomType =
                label.toLowerCase() === 'rooms' ? 'Bedroom' : label;
            const name =
                label.toLowerCase() === 'rooms'
                    ? `Bedroom ${i}`
                    : `${label} ${i}`;
            result.push({
                id: `new-${space.id}-${i}`,
                badge: String(result.length + 1),
                name,
                roomType,
                length: '',
                width: '',
                cornerPillarsEnabled: false,
                cornerPillarWidth: '',
                cornerPillarDepth: '',
                walls: WALL_CODES.map((code, wi) => ({
                    id: `new-${space.id}-${i}-${code}`,
                    code,
                    door: false,
                    window: false,
                    pillar: false,
                    beam: false,
                    doors: [],
                    windows: [],
                    sharedWall: false,
                    sharedWith: '',
                    sharedWithWall: '',
                    sharedWithRooms: [],
                    sharedThickness: '',
                    savedSharedLength: null,
                    isOpen: false,
                    length: '',
                })),
            });
        }
    });
    return result;
};
const createDefaultWalls = (roomId, roomType, length, width) =>
    WALL_CODES.map((code, wi) => ({
        id: `new-db-room-${roomId}-${code}`,
        code,
        door: false,
        window: false,
        pillar: false,
        beam: false,
        doors: [],
        windows: [],
        sharedWall: false,
        sharedWith: '',
        sharedWithWall: '',
        sharedWithRooms: [],
        sharedThickness: '',
        savedSharedLength: null,
        isOpen: false,
        length: wi % 2 ? (width ?? '') : (length ?? ''),
    }));
export default function FirstFloorDimensionsPage() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const designId = state?.designId;
    const providedFirstFloorId = state?.firstFloorId;
    const [resolvedFirstFloorId, setResolvedFirstFloorId] = useState(
        providedFirstFloorId ? Number(providedFirstFloorId) : null
    );
    const [floorIdVerified, setFloorIdVerified] = useState(
        !designId && Boolean(providedFirstFloorId)
    );
    const [wallHeight, setWallHeight] = useState('');
    const [defaultThickness, setDefaultThickness] = useState('');
    const [rooms, setRooms] = useState(() =>
        createRoomsFromSpaces(state?.firstSpaces || [])
    );
    const [selectedRoomId, setSelectedRoomId] = useState(() =>
        createRoomsFromSpaces(state?.firstSpaces || [])[0]?.id || ''
    );
    const [pillars, setPillars] = useState([]);
    const [beams, setBeams] = useState([]);
    const [staircases, setStaircases] = useState([]);
    const [pendingUnlinkKeys, setPendingUnlinkKeys] = useState(() => new Set());
    const [removedPillarIds, setRemovedPillarIds] = useState([]);
    const [removedBeamIds, setRemovedBeamIds] = useState([]);
    const [removedStaircaseIds, setRemovedStaircaseIds] = useState([]);
    // Original database relationships are retained for comparison
    // while the architect edits the current screen.
    const [originalRoomWallRelations, setOriginalRoomWallRelations] =
        useState([]);
    // Original opening rows are retained so deleted or replaced openings can be removed after save.
    const [originalOpenings, setOriginalOpenings] = useState([]);
    // Only relationships explicitly unchecked by the architect are
    // placed here. The other room's existing physical wall is retained.
    const [pendingUnlinks, setPendingUnlinks] = useState([]);
    const [loadingExisting, setLoadingExisting] = useState(false);
    const [saving, setSaving] = useState(false);
    const [statusNote, setStatusNote] = useState('');
    const activeRoom =
        rooms.find((room) => room.id === selectedRoomId) ||
        rooms[0] ||
        null;
    const availableRooms = useMemo(
        () => rooms.map((room) => ({
            id: room.id,
            name: room.name,
            roomType: room.roomType,
            walls: room.walls,
        })),
        [rooms]
    );
    // LOAD EXISTING FIRST FLOOR
    useEffect(() => {
        if (!designId) {
            setLoadingExisting(false);
            setFloorIdVerified(Boolean(providedFirstFloorId));
            if (providedFirstFloorId) {
                setResolvedFirstFloorId(Number(providedFirstFloorId));
            }
            return;
        }
        setFloorIdVerified(false);
        let cancelled = false;
const load = async () => {
    try {
        setLoadingExisting(true);
        setStatusNote('');
        const { data } = await api.get(
            `/architect/designs/${designId}`
        );
        if (cancelled) return;
        const floors = data.floors || [];
        const roomsData = data.rooms || [];
        const wallsData = data.walls || [];
        const relations = data.roomWalls || [];
        const openings = data.openings || [];
        const sharedWallConnections =
            data.sharedWallConnections || [];
        const floor = floors.find(
            (item) =>
                Number(read(item, 'FloorNumber', 'floorNumber')) === 1
        );
        if (!floor) {
            throw new Error(
                'First Floor was not found for this design. The First Floor cannot be saved using the Ground Floor ID.'
            );
        }
        const floorId = Number(read(floor, 'FloorID', 'floorId'));
        if (!Number.isInteger(floorId) || floorId <= 0) {
            throw new Error('The saved First Floor has an invalid FloorID.');
        }
        if (
            providedFirstFloorId &&
            Number(providedFirstFloorId) !== floorId
        ) {
            throw new Error(
                'The supplied First Floor ID does not match the First Floor record for this design. Saving has been stopped to protect Ground Floor data.'
            );
        }
        setResolvedFirstFloorId(floorId);
        setFloorIdVerified(true);
        const savedRooms = roomsData.filter(
            (room) =>
                Number(read(room, 'FloorID', 'floorId')) ===
                Number(floorId)
        );
        const savedRoomIds = new Set(
            savedRooms.map((room) =>
                Number(read(room, 'RoomID', 'roomId'))
            )
        );
        const floorRelations = relations.filter((relation) => {
            const roomId = Number(
                read(relation, 'RoomID', 'roomId')
            );
            return savedRoomIds.has(roomId);
        });
        const originalRelations = floorRelations.map((relation) => ({
            roomId: Number(read(relation, 'RoomID', 'roomId')),
            wallId: Number(read(relation, 'WallID', 'wallId')),
            wallCode: read(relation, 'WallCode', 'wallCode'),
            sharedLength:
                read(relation, 'SharedLength', 'sharedLength') ?? null,
            isOpen: Boolean(
                read(relation, 'IsOpen', 'isOpen')
            ),
        }));
        setOriginalRoomWallRelations(originalRelations);
        setPendingUnlinks([]);
        const firstFloorOpeningWallIds = new Set(
            floorRelations.map((relation) =>
                Number(read(relation, 'WallID', 'wallId'))
            )
        );
        setOriginalOpenings(
            openings.filter((opening) =>
                firstFloorOpeningWallIds.has(
                    Number(read(opening, 'WallID', 'wallId'))
                )
            )
        );
        const hasSavedWallConfiguration =
            floorRelations.length > 0 ||
            wallsData.some((wall) =>
                Number(read(wall, 'FloorID', 'floorId')) === Number(floorId)
            );
        // synchronizeDesignRooms creates database room records with preset
        // dimensions. If no First Floor walls have been configured yet,
        // treat this as a new dimensions screen and show blank inputs.
        if (savedRooms.length && !hasSavedWallConfiguration) {
            setOriginalOpenings([]);
            const generated = createRoomsFromSpaces(
                savedRooms.map((savedRoom, index) => ({
                    id: read(savedRoom, 'RoomID', 'roomId') ?? index,
                    label: read(savedRoom, 'RoomType', 'roomType') || 'Room',
                    count: 1,
                }))
            ).map((room, index) => ({
                ...room,
                id: `db-room-${read(savedRooms[index], 'RoomID', 'roomId')}`,
                dbRoomId: read(savedRooms[index], 'RoomID', 'roomId'),
                name: read(savedRooms[index], 'RoomName', 'roomName') || room.name,
                roomType: read(savedRooms[index], 'RoomType', 'roomType') || room.roomType,
            }));
            setRooms(generated);
            setSelectedRoomId(generated[0]?.id || '');
            setPillars([]);
            setBeams([]);
            setStaircases([]);
            const savedHeight = floor
                ? read(floor, 'WallHeight', 'wallHeight')
                : undefined;
            const savedThickness = floor
                ? read(floor, 'NormalWallThickness', 'normalWallThickness')
                : undefined;
            setWallHeight(savedHeight ? String(savedHeight) : '');
            setDefaultThickness(
                savedThickness !== undefined && savedThickness !== null && savedThickness !== ''
                    ? `${Number(savedThickness)}"`
                    : ''
            );
            return;
        }
        if (!savedRooms.length) {
            setOriginalOpenings([]);
            const generated = createRoomsFromSpaces(
                state?.firstSpaces || []
            );
            setRooms(generated);
            setSelectedRoomId(generated[0]?.id || '');
            setPillars([]);
            setBeams([]);
            setStaircases([]);
            setWallHeight('');
            setDefaultThickness('');
            return;
        }
        const hydrated = savedRooms.map((room, index) => {
            const id = read(room, 'RoomID', 'roomId');
            const roomName = read(room, 'RoomName', 'roomName');
            const roomType = read(room, 'RoomType', 'roomType');
            const savedRoomLength = read(room, 'Length', 'length');
            const savedRoomWidth = read(room, 'Width', 'width');
            const roomLength = savedRoomLength === undefined || savedRoomLength === null
                ? ''
                : Number(savedRoomLength);
            const roomWidth = savedRoomWidth === undefined || savedRoomWidth === null
                ? ''
                : Number(savedRoomWidth);
            const linked = floorRelations.filter(
                (relation) =>
                    Number(read(relation, 'RoomID', 'roomId')) ===
                    Number(id)
            );
            const walls = linked.map((relation, wallIndex) => {
                const wallId = read(
                    relation,
                    'WallID',
                    'wallId'
                );
                const currentRoomId = Number(id);
                const currentWallId = Number(wallId);
                const dbWall = wallsData.find(
                    (item) =>
                        Number(read(item, 'WallID', 'wallId')) ===
                            currentWallId &&
                        Number(read(item, 'FloorID', 'floorId')) ===
                            Number(floorId)
                );
                if (!dbWall) return null;
                const wallOpenings = openings.filter(
                    (opening) =>
                        Number(read(opening, 'WallID', 'wallId')) ===
                        currentWallId
                );
                const doorRows = wallOpenings.filter(
                    (opening) =>
                        String(
                            read(opening, 'OpeningType', 'openingType')
                        ).toLowerCase() === 'door'
                );
                const windowRows = wallOpenings.filter(
                    (opening) =>
                        String(
                            read(opening, 'OpeningType', 'openingType')
                        ).toLowerCase() === 'window'
                );
                // Find all new connection records involving this
                // exact room and physical wall.
                const relatedConnections = sharedWallConnections.filter(
                    (connection) => {
                        const room1Id = Number(
                            read(connection, 'Room1ID', 'room1Id')
                        );
                        const wall1Id = Number(
                            read(connection, 'Wall1ID', 'wall1Id')
                        );
                        const room2Id = Number(
                            read(connection, 'Room2ID', 'room2Id')
                        );
                        const wall2Id = Number(
                            read(connection, 'Wall2ID', 'wall2Id')
                        );
                        const isCurrentRoom1 =
                            room1Id === currentRoomId &&
                            wall1Id === currentWallId;
                        const isCurrentRoom2 =
                            room2Id === currentRoomId &&
                            wall2Id === currentWallId;
                        if (!isCurrentRoom1 && !isCurrentRoom2) {
                            return false;
                        }
                        // Both connected rooms must belong to this floor.
                        const partnerRoomId = isCurrentRoom1
                            ? room2Id
                            : room1Id;
                        return savedRoomIds.has(partnerRoomId);
                    }
                );
                // Convert connection records into this room's
                // connected-room entries.
                const connectionEntries = relatedConnections
                    .map((connection, sharedIndex) => {
                        const room1Id = Number(
                            read(connection, 'Room1ID', 'room1Id')
                        );
                        const wall1Id = Number(
                            read(connection, 'Wall1ID', 'wall1Id')
                        );
                        const room2Id = Number(
                            read(connection, 'Room2ID', 'room2Id')
                        );
                        const wall2Id = Number(
                            read(connection, 'Wall2ID', 'wall2Id')
                        );
                        const isRoom1 =
                            room1Id === currentRoomId &&
                            wall1Id === currentWallId;
                        const partnerRoomId = isRoom1
                            ? room2Id
                            : room1Id;
                        const partnerWallId = isRoom1
                            ? wall2Id
                            : wall1Id;
                        const partnerRoom = savedRooms.find(
                            (item) =>
                                Number(
                                    read(item, 'RoomID', 'roomId')
                                ) === partnerRoomId
                        );
                        const partnerRelation = floorRelations.find(
                            (item) =>
                                Number(
                                    read(item, 'RoomID', 'roomId')
                                ) === partnerRoomId &&
                                Number(
                                    read(item, 'WallID', 'wallId')
                                ) === partnerWallId
                        );
                        // Get the current room's saved settings.
                        const currentSharedLength = isRoom1
                            ? read(
                                  connection,
                                  'Room1SharedLength',
                                  'room1SharedLength'
                              )
                            : read(
                                  connection,
                                  'Room2SharedLength',
                                  'room2SharedLength'
                              );
                        const partnerSharedLength = isRoom1
                            ? read(
                                  connection,
                                  'Room2SharedLength',
                                  'room2SharedLength'
                              )
                            : read(
                                  connection,
                                  'Room1SharedLength',
                                  'room1SharedLength'
                              );
                        const currentIsOpen = isRoom1
                            ? read(
                                  connection,
                                  'Room1IsOpen',
                                  'room1IsOpen'
                              )
                            : read(
                                  connection,
                                  'Room2IsOpen',
                                  'room2IsOpen'
                              );
                        const connectionId = read(
                            connection,
                            'ConnectionID',
                            'connectionId'
                        );
                        return {
                            id: `saved-connection-${
                                connectionId ??
                                `${currentRoomId}-${currentWallId}-${partnerRoomId}-${partnerWallId}-${sharedIndex}`
                            }`,
                            roomName: partnerRoom
                                ? read(
                                      partnerRoom,
                                      'RoomName',
                                      'roomName'
                                  )
                                : '',
                            wallCode: partnerRelation
                                ? getWallCode(
                                      read(
                                          partnerRelation,
                                          'WallCode',
                                          'wallCode'
                                      )
                                  )
                                : '',
                            // Current room's own connection value.
                            sharedLength:
                                currentSharedLength ?? '',
                            // Partner's value is retained for display.
                            otherSharedLength:
                                partnerSharedLength ?? null,
                            isOpen: Boolean(currentIsOpen),
                        };
                    })
                    .filter(
                        (entry) =>
                            entry.roomName && entry.wallCode
                    );
                // Legacy fallback:
                // Use DesignRoomWalls only when no new connection
                // records exist for this physical room-wall pair.
                const other = floorRelations.filter(
                    (item) =>
                        Number(
                            read(item, 'WallID', 'wallId')
                        ) === currentWallId &&
                        Number(
                            read(item, 'RoomID', 'roomId')
                        ) !== currentRoomId
                );
                const legacyEntries = other.map(
                    (otherRelation, sharedIndex) => {
                        const partnerRoomId = Number(
                            read(
                                otherRelation,
                                'RoomID',
                                'roomId'
                            )
                        );
                        const partnerRoom = savedRooms.find(
                            (item) =>
                                Number(
                                    read(item, 'RoomID', 'roomId')
                                ) === partnerRoomId
                        );
                        return {
                            id: `legacy-shared-${currentWallId}-${partnerRoomId}-${sharedIndex}`,
                            roomName: partnerRoom
                                ? read(
                                      partnerRoom,
                                      'RoomName',
                                      'roomName'
                                  )
                                : '',
                            wallCode: getWallCode(
                                read(
                                    otherRelation,
                                    'WallCode',
                                    'wallCode'
                                )
                            ),
                            // Read this room's own old value.
                            sharedLength:
                                read(
                                    relation,
                                    'SharedLength',
                                    'sharedLength'
                                ) ?? '',
                            otherSharedLength:
                                read(
                                    otherRelation,
                                    'SharedLength',
                                    'sharedLength'
                                ) ?? null,
                            isOpen: Boolean(
                                read(
                                    relation,
                                    'IsOpen',
                                    'isOpen'
                                )
                            ),
                        };
                    }
                );
                const finalSharedEntries =
                    connectionEntries.length > 0
                        ? connectionEntries
                        : legacyEntries;
                return {
                    id: `db-${id}-${wallId}`,
                    dbWallId: wallId,
                    code: getWallCode(
                        read(relation, 'WallCode', 'wallCode'),
                        wallIndex
                    ),
                    door: Boolean(doorRows.length),
                    window: Boolean(windowRows.length),
                    pillar: false,
                    beam: false,
                    doors: doorRows.map((opening, openingIndex) => ({
                        id: `db-opening-${read(
                            opening,
                            'OpeningID',
                            'openingId'
                        )}`,
                        dbId: read(
                            opening,
                            'OpeningID',
                            'openingId'
                        ),
                        size: `${read(opening, 'Width', 'width')} x ${read(opening, 'Height', 'height')}`,
                        name: `Door ${openingIndex + 1}`,
                    })),
                    windows: windowRows.map(
                        (opening, openingIndex) => ({
                            id: `db-opening-${read(
                                opening,
                                'OpeningID',
                                'openingId'
                            )}`,
                            dbId: read(
                                opening,
                                'OpeningID',
                                'openingId'
                            ),
                            size: `${read(opening, 'Width', 'width')} x ${read(opening, 'Height', 'height')}`,
                            name: `Window ${openingIndex + 1}`,
                        })
                    ),
                    sharedWall: finalSharedEntries.length > 0,
                    sharedWithRooms: finalSharedEntries,
                    sharedWith:
                        finalSharedEntries[0]?.roomName || '',
                    sharedWithWall:
                        finalSharedEntries[0]?.wallCode || '',
                    sharedThickness: String(
                        getThicknessValue(
                            read(
                                dbWall,
                                'SharedThickness',
                                'sharedThickness'
                            ) ?? 9
                        )
                    ),
                    // Retain old properties for compatibility.
                    savedSharedLength:
                        read(
                            relation,
                            'SharedLength',
                            'sharedLength'
                        ) ?? null,
                    isOpen: Boolean(
                        read(relation, 'IsOpen', 'isOpen')
                    ),
                    length: read(dbWall, 'Length', 'length') === undefined
                        ? ''
                        : Number(read(dbWall, 'Length', 'length')),
                };
            }).filter(Boolean);
            return {
                id: `db-room-${id}`,
                dbRoomId: id,
                badge: String(index + 1),
                name: roomName,
                roomType,
                length: roomLength,
                width: roomWidth,
                cornerPillarsEnabled: false,
                cornerPillarWidth: '',
                cornerPillarDepth: '',
                walls: walls.length
                    ? walls
                    : createDefaultWalls(
                          id,
                          roomType,
                          roomLength,
                          roomWidth
                      ),
            };
        });
        if (cancelled) return;
        const firstFloorWallIds = new Set(
            wallsData
                .filter(
                    (wall) =>
                        Number(read(wall, 'FloorID', 'floorId')) ===
                        Number(floorId)
                )
                .map((wall) => Number(read(wall, 'WallID', 'wallId')))
        );
        const pillarRows = (data.pillars || []).filter((pillar) => {
            const roomId = Number(read(pillar, 'RoomID', 'roomId'));
            const wallId = Number(read(pillar, 'WallID', 'wallId'));
            return savedRoomIds.has(roomId) || firstFloorWallIds.has(wallId);
        });
        const beamRows = (data.beams || []).filter((beam) =>
            firstFloorWallIds.has(
                Number(read(beam, 'WallID', 'wallId'))
            )
        );
        // LOAD CORNER PILLARS AND WALL PILLAR / BEAM CHECKBOXES
        hydrated.forEach((room) => {
            const roomCornerPillars = pillarRows.filter((pillar) => {
                const roomId = Number(
                    read(pillar, 'RoomID', 'roomId')
                );
                const cornerCode = String(
                    read(
                        pillar,
                        'CornerCode',
                        'cornerCode'
                    ) || ''
                ).trim().toUpperCase();
                return (
                    roomId === Number(room.dbRoomId) &&
                    CORNER_CODES.includes(cornerCode)
                );
            });
            const uniqueCornerCodes = new Set(
                roomCornerPillars.map((pillar) =>
                    String(
                        read(pillar, 'CornerCode', 'cornerCode')
                    ).toUpperCase()
                )
            );
            room.cornerPillarsEnabled =
                CORNER_CODES.every((code) =>
                    uniqueCornerCodes.has(code)
                );
            const firstCorner = roomCornerPillars[0];
            room.cornerPillarWidth = firstCorner
                ? Number(read(firstCorner, 'WidthInches', 'widthInches'))
                : '';
            room.cornerPillarDepth = firstCorner
                ? Number(read(firstCorner, 'DepthInches', 'depthInches'))
                : '';
            room.walls.forEach((wall) => {
                const physicalId = Number(wall.dbWallId);
                wall.pillar = pillarRows.some(
                    (pillar) =>
                        Number(
                            read(pillar, 'WallID', 'wallId')
                        ) === physicalId &&
                        !isCornerPillar({
                            cornerCode: read(
                                pillar,
                                'CornerCode',
                                'cornerCode'
                            ),
                        })
                );
                wall.beam = beamRows.some(
                    (beam) =>
                        Number(
                            read(beam, 'WallID', 'wallId')
                        ) === physicalId
                );
            });
        });
        setRooms(hydrated);
        setSelectedRoomId(hydrated[0]?.id || '');
        if (floor) {
            const savedHeight = read(
                floor,
                'WallHeight',
                'wallHeight'
            );
            const savedThickness = read(
                floor,
                'NormalWallThickness',
                'normalWallThickness'
            );
            if (savedHeight) {
                setWallHeight(String(savedHeight));
            }
            if (savedThickness !== undefined && savedThickness !== null && savedThickness !== '') {
                setDefaultThickness(`${Number(savedThickness)}"`);
            }
        } else {
            const firstWall = wallsData.find(
                (item) =>
                    Number(read(item, 'FloorID', 'floorId')) ===
                    Number(floorId)
            );
            if (firstWall) {
                const height = read(
                    firstWall,
                    'Height',
                    'height'
                );
                if (height) setWallHeight(String(height));
                const thickness = read(
                    firstWall,
                    'Thickness',
                    'thickness'
                );
                if (thickness !== undefined && thickness !== null && thickness !== '') {
                    setDefaultThickness(`${Number(thickness)}"`);
                }
            }
        }
        setPillars(
            pillarRows.map((pillar, index) => ({
                id: `db-pillar-${read(
                    pillar,
                    'PillarID',
                    'pillarId'
                )}`,
                dbId: read(
                    pillar,
                    'PillarID',
                    'pillarId'
                ),
                roomRef: `db-room-${read(
                    pillar,
                    'RoomID',
                    'roomId'
                )}`,
                wallRef: (() => {
                    const roomId = Number(
                        read(pillar, 'RoomID', 'roomId')
                    );
                    const wallId = Number(
                        read(pillar, 'WallID', 'wallId')
                    );
                    const room = hydrated.find(
                        (item) =>
                            Number(item.dbRoomId) === roomId
                    );
                    const wall = room?.walls.find(
                        (item) =>
                            Number(item.dbWallId) === wallId
                    );
                    return room && wall
                        ? `${room.id}::${wall.id}`
                        : '';
                })(),
                type: read(
                    pillar,
                    'PillarType',
                    'pillarType'
                ) || 'Wall',
                width: Number(
                    read(
                        pillar,
                        'WidthInches',
                        'widthInches'
                    ) || 9
                ),
                depth: Number(
                    read(
                        pillar,
                        'DepthInches',
                        'depthInches'
                    ) || 9
                ),
                position: read(
                    pillar,
                    'PositionFromWallStart',
                    'positionFromWallStart'
                ) ?? '',
                cornerCode: String(
                    read(
                        pillar,
                        'CornerCode',
                        'cornerCode'
                    ) || ''
                ).toUpperCase(),
                label: `Pillar ${index + 1}`,
            }))
        );
        setBeams(
            beamRows.map((beam, index) => {
                const originalWallId = Number(
                    read(beam, 'WallID', 'wallId')
                );
                return {
                    id: `db-beam-${read(
                        beam,
                        'BeamID',
                        'beamId'
                    )}`,
                    dbId: read(
                        beam,
                        'BeamID',
                        'beamId'
                    ),
                    originalWallId,
                    wallRef: (() => {
                        for (const room of hydrated) {
                            const wall = room.walls.find(
                                (item) =>
                                    Number(item.dbWallId) ===
                                    originalWallId
                            );
                            if (wall) {
                                return `${room.id}::${wall.id}`;
                            }
                        }
                        return '';
                    })(),
                    width: Number(
                        read(
                            beam,
                            'WidthInches',
                            'widthInches'
                        ) || 9
                    ),
                    depth: Number(
                        read(
                            beam,
                            'DepthInches',
                            'depthInches'
                        ) || 12
                    ),
                    length: Number(read(beam, 'EndPosition', 'endPosition') ?? 0) -
                        Number(read(beam, 'StartPosition', 'startPosition') ?? 0),
                    label: `Beam ${index + 1}`,
                };
            })
        );
        const firstFloorStaircases = (data.staircases || []).filter(
            (stair) =>
                Number(read(stair, 'FloorID', 'floorId')) ===
                Number(floorId)
        );
        setStaircases(
            firstFloorStaircases.map((stair, index) => ({
                id: `db-stair-${read(
                    stair,
                    'StaircaseID',
                    'staircaseId'
                )}`,
                dbId: read(
                    stair,
                    'StaircaseID',
                    'staircaseId'
                ),
                type: read(
                    stair,
                    'StairType',
                    'stairType'
                ) || 'Straight',
                length: Number(
                    read(stair, 'Length', 'length') || 10
                ),
                width: Number(
                    read(stair, 'Width', 'width') || 3
                ),
                flights: (data.stairFlights || [])
                    .filter(
                        (flight) =>
                            Number(
                                read(
                                    flight,
                                    'StaircaseID',
                                    'staircaseId'
                                )
                            ) ===
                            Number(
                                read(
                                    stair,
                                    'StaircaseID',
                                    'staircaseId'
                                )
                            )
                    )
                    .map((flight) => ({
                        id: `db-flight-${read(
                            flight,
                            'FlightID',
                            'flightId'
                        )}`,
                        dbId: read(
                            flight,
                            'FlightID',
                            'flightId'
                        ),
                        steps: Number(
                            read(flight, 'Steps', 'steps') || 12
                        ),
                        width: Number(
                            read(
                                flight,
                                'FlightWidth',
                                'flightWidth'
                            ) || 3
                        ),
                        landingLength: Number(
                            read(
                                flight,
                                'LandingLength',
                                'landingLength'
                            ) || 0
                        ),
                        landingWidth: Number(
                            read(
                                flight,
                                'LandingWidth',
                                'landingWidth'
                            ) || 0
                        ),
                    })),
            }))
        );
    } catch (error) {
        console.error('Error loading First Floor:', error);
        if (!cancelled) {
            setFloorIdVerified(false);
            setStatusNote(
                error.response?.data?.message ||
                error.message ||
                'Unable to load saved First Floor details.'
            );
        }
    } finally {
        if (!cancelled) setLoadingExisting(false);
    }
};
        load();
        return () => {
            cancelled = true;
        };
    }, [designId, providedFirstFloorId, state?.firstSpaces]);
    // CORNER PILLARS
    const toggleFourCornerPillars = (enabled) => {
        if (!activeRoom) return;
        const existing = pillars.filter(
            (pillar) =>
                pillar.roomRef === activeRoom.id &&
                isCornerPillar(pillar)
        );
        if (enabled) {
            const additions = CORNER_CODES
                .filter(
                    (code) =>
                        !existing.some(
                            (pillar) =>
                                String(pillar.cornerCode).toUpperCase() ===
                                code
                        )
                )
                .map((code, index) => ({
                    id: `corner-${activeRoom.id}-${code}-${Date.now()}-${index}`,
                    roomRef: activeRoom.id,
                    wallRef: '',
                    type: 'Corner',
                    cornerCode: code,
                    width: activeRoom.cornerPillarWidth ?? '',
                    depth: activeRoom.cornerPillarDepth ?? '',
                    position: null,
                    label: `Corner pillar ${code}`,
                }));
            setPillars((items) => [...items, ...additions]);
        } else {
            setPillars((items) =>
                items.filter(
                    (pillar) =>
                        !(
                            pillar.roomRef === activeRoom.id &&
                            isCornerPillar(pillar)
                        )
                )
            );
        }
        setRooms((items) =>
            items.map((room) =>
                room.id === activeRoom.id
                    ? { ...room, cornerPillarsEnabled: enabled }
                    : room
            )
        );
    };
    const updateCornerPillarDimension = (field, raw) => {
        if (!activeRoom) return;
        const value = raw === ''
            ? ''
            : Math.max(1, Number(raw) || 1);
        setRooms((items) =>
            items.map((room) =>
                room.id === activeRoom.id
                    ? { ...room, [field]: value }
                    : room
            )
        );
        const pillarField =
            field === 'cornerPillarWidth' ? 'width' : 'depth';
        setPillars((items) =>
            items.map((pillar) =>
                pillar.roomRef === activeRoom.id &&
                isCornerPillar(pillar)
                    ? { ...pillar, [pillarField]: value }
                    : pillar
            )
        );
    };
    // ROOM DIMENSIONS
    const updateRoomDimension = (field, raw) => {
        if (!activeRoom) return;
        const value = raw === '' ? '' : Math.max(0, Number(raw) || 0);
        setRooms((previous) =>
            previous.map((room) =>
                room.id === activeRoom.id
                    ? { ...room, [field]: value }
                    : room
            )
        );
        if (field === 'length' || field === 'width') {
            setRooms((previous) =>
                previous.map((room) =>
                    room.id === activeRoom.id
                        ? {
                            ...room,
                            walls: room.walls.map((wall, index) => ({
                                ...wall,
                                length:
                                    index % 2
                                        ? field === 'width'
                                            ? value
                                            : wall.length
                                        : field === 'length'
                                            ? value
                                            : wall.length,
                            })),
                        }
                        : room
                )
            );
        }
    };
    // SHARED WALL HANDLERS
const handleChangeSharedWithRooms = (wallId, sharedWithRooms) => {
    if (!activeRoom) return;
    setRooms((previous) => {
        const nextRooms = previous.map((room) => ({
            ...room,
            walls: room.walls.map((wall) => ({
                ...wall,
                sharedWithRooms: getSharedEntries(wall).map(
                    (entry) => ({ ...entry })
                ),
            })),
        }));
        const currentRoom = nextRooms.find(
            (room) => room.id === activeRoom.id
        );
        if (!currentRoom) return previous;
        const currentWall = currentRoom.walls.find(
            (wall) => wall.id === wallId
        );
        if (!currentWall) return previous;
        const oldEntries = getSharedEntries(currentWall);
        // Preserve existing settings for unchanged connections.
        const updatedEntries = sharedWithRooms.map((entry) => {
            const existing = oldEntries.find(
                (item) =>
                    item.roomName === entry.roomName &&
                    item.wallCode === entry.wallCode
            );
            return {
                ...(existing || createSharedEntry()),
                ...entry,
                sharedLength:
                    entry.sharedLength !== undefined
                        ? entry.sharedLength
                        : existing?.sharedLength ?? '',
                isOpen:
                    entry.isOpen !== undefined
                        ? Boolean(entry.isOpen)
                        : Boolean(existing?.isOpen),
            };
        });
        // Update current room's wall.
        currentWall.sharedWall = updatedEntries.length > 0;
        currentWall.sharedWithRooms = updatedEntries;
        currentWall.sharedWith =
            updatedEntries[0]?.roomName || '';
        currentWall.sharedWithWall =
            updatedEntries[0]?.wallCode || '';
        // Remove reciprocal links that no longer exist.
        oldEntries.forEach((oldEntry) => {
            const stillLinked = updatedEntries.some(
                (entry) =>
                    entry.roomName === oldEntry.roomName &&
                    entry.wallCode === oldEntry.wallCode
            );
            if (stillLinked) return;
            const partnerRoom = nextRooms.find(
                (room) => room.name === oldEntry.roomName
            );
            const partnerWall = partnerRoom?.walls.find(
                (wall) => wall.code === oldEntry.wallCode
            );
            if (!partnerWall) return;
            const remaining = getSharedEntries(
                partnerWall
            ).filter(
                (entry) =>
                    !(
                        entry.roomName === currentRoom.name &&
                        entry.wallCode === currentWall.code
                    )
            );
            partnerWall.sharedWithRooms = remaining;
            partnerWall.sharedWall = remaining.length > 0;
            partnerWall.sharedWith =
                remaining[0]?.roomName || '';
            partnerWall.sharedWithWall =
                remaining[0]?.wallCode || '';
        });
        // Create or update reciprocal connections.
        updatedEntries.forEach((entry) => {
            if (!entry.roomName || !entry.wallCode) return;
            const partnerRoom = nextRooms.find(
                (room) => room.name === entry.roomName
            );
            const partnerWall = partnerRoom?.walls.find(
                (wall) => wall.code === entry.wallCode
            );
            if (!partnerRoom || !partnerWall) return;
            // Prevent a room from connecting a wall to itself.
            if (
                partnerRoom.id === currentRoom.id &&
                partnerWall.id === currentWall.id
            ) {
                return;
            }
            const partnerEntries = getSharedEntries(
                partnerWall
            );
            const reciprocalIndex = partnerEntries.findIndex(
                (item) =>
                    item.roomName === currentRoom.name &&
                    item.wallCode === currentWall.code
            );
            // Both sides receive matching settings.
            const reciprocalEntry = {
                ...(reciprocalIndex >= 0
                    ? partnerEntries[reciprocalIndex]
                    : createSharedEntry()),
                roomName: currentRoom.name,
                wallCode: currentWall.code,
                sharedLength: entry.sharedLength ?? '',
                isOpen: Boolean(entry.isOpen),
                otherSharedLength:
                    entry.sharedLength === ''
                        ? null
                        : entry.sharedLength,
            };
            if (reciprocalIndex >= 0) {
                partnerEntries[reciprocalIndex] =
                    reciprocalEntry;
            } else {
                partnerEntries.push(reciprocalEntry);
            }
            partnerWall.sharedWithRooms = partnerEntries;
            partnerWall.sharedWall = true;
            partnerWall.sharedWith =
                partnerEntries[0]?.roomName || '';
            partnerWall.sharedWithWall =
                partnerEntries[0]?.wallCode || '';
        });
        return nextRooms;
    });
};
    // Unsharing removes only the selected room's relationship.
    // The partner room keeps its existing physical wall and relationship.
    const handleToggleWallOption = (wallId, key) => {
        if (!activeRoom) return;
        const currentWall = activeRoom.walls.find(
            (wall) => wall.id === wallId
        );
        if (!currentWall) return;
        if (key === 'sharedWall' && currentWall.sharedWall) {
            const oldEntries = getSharedEntries(currentWall);
            if (activeRoom.dbRoomId && currentWall.dbWallId) {
                const unlinkKey = getRelationKey(
                    activeRoom.dbRoomId,
                    currentWall.dbWallId
                );
                setPendingUnlinks((previous) =>
                    previous.includes(unlinkKey)
                        ? previous
                        : [...previous, unlinkKey]
                );
            }
            setRooms((previous) =>
                previous.map((room) => {
                    if (room.id === activeRoom.id) {
                        return {
                            ...room,
                            walls: room.walls.map((wall) =>
                                wall.id === wallId
                                    ? {
                                        ...wall,
                                        sharedWall: false,
                                        sharedWithRooms: [],
                                        sharedWith: '',
                                        sharedWithWall: '',
                                    }
                                    : wall
                            ),
                        };
                    }
                    return {
                        ...room,
                        walls: room.walls.map((partnerWall) => {
                            const isPartnerWall = oldEntries.some(
                                (entry) =>
                                    entry.roomName === room.name &&
                                    entry.wallCode === partnerWall.code
                            );
                            if (!isPartnerWall) return partnerWall;
                            const remaining = getSharedEntries(
                                partnerWall
                            ).filter(
                                (entry) =>
                                    !(
                                        entry.roomName === activeRoom.name &&
                                        entry.wallCode === currentWall.code
                                    )
                            );
                            return {
                                ...partnerWall,
                                sharedWithRooms: remaining,
                                sharedWall: remaining.length > 0,
                                sharedWith:
                                    remaining[0]?.roomName || '',
                                sharedWithWall:
                                    remaining[0]?.wallCode || '',
                            };
                        }),
                    };
                })
            );
            return;
        }
        setRooms((previous) =>
            previous.map((room) => {
                if (room.id !== activeRoom.id) return room;
                return {
                    ...room,
                    walls: room.walls.map((wall) => {
                        if (wall.id !== wallId) return wall;
                        if (key === 'sharedWall') {
                            return {
                                ...wall,
                                sharedWall: true,
                                sharedWithRooms:
                                    wall.sharedWithRooms?.length
                                        ? wall.sharedWithRooms
                                        : [createSharedEntry()],
                            };
                        }
                        return {
                            ...wall,
                            [key]: !wall[key],
                        };
                    }),
                };
            })
        );
    };
const handleChangeSharedWith = (wallId, name) => {
    if (!activeRoom) return;
    setRooms((previous) => {
        const nextRooms = previous.map((room) => ({
            ...room,
            walls: room.walls.map((wall) => ({
                ...wall,
                sharedWithRooms: getSharedEntries(wall).map(
                    (entry) => ({ ...entry })
                ),
            })),
        }));
        const currentRoom = nextRooms.find(
            (room) => room.id === activeRoom.id
        );
        const currentWall = currentRoom?.walls.find(
            (wall) => wall.id === wallId
        );
        if (!currentRoom || !currentWall) return previous;
        const oldEntries = getSharedEntries(currentWall);
        // Remove previous reciprocal connections.
        oldEntries.forEach((entry) => {
            const oldPartnerRoom = nextRooms.find(
                (room) => room.name === entry.roomName
            );
            const oldPartnerWall = oldPartnerRoom?.walls.find(
                (wall) => wall.code === entry.wallCode
            );
            if (!oldPartnerWall) return;
            const remaining = getSharedEntries(
                oldPartnerWall
            ).filter(
                (item) =>
                    !(
                        item.roomName === currentRoom.name &&
                        item.wallCode === currentWall.code
                    )
            );
            oldPartnerWall.sharedWithRooms = remaining;
            oldPartnerWall.sharedWall = remaining.length > 0;
            oldPartnerWall.sharedWith =
                remaining[0]?.roomName || '';
            oldPartnerWall.sharedWithWall =
                remaining[0]?.wallCode || '';
        });
        const first = {
            ...(oldEntries[0] || createSharedEntry()),
            roomName: name,
            wallCode: '',
        };
        currentWall.sharedWall = Boolean(name);
        currentWall.sharedWithRooms = name ? [first] : [];
        currentWall.sharedWith = name || '';
        currentWall.sharedWithWall = '';
        return nextRooms;
    });
};
const handleChangeSharedWithWall = (wallId, code) => {
    if (!activeRoom) return;
    setRooms((previous) => {
        const nextRooms = previous.map((room) => ({
            ...room,
            walls: room.walls.map((wall) => ({
                ...wall,
                sharedWithRooms: getSharedEntries(wall).map(
                    (entry) => ({ ...entry })
                ),
            })),
        }));
        const currentRoom = nextRooms.find(
            (room) => room.id === activeRoom.id
        );
        const currentWall = currentRoom?.walls.find(
            (wall) => wall.id === wallId
        );
        if (!currentRoom || !currentWall) return previous;
        const entries = getSharedEntries(currentWall);
        const firstEntry = entries[0];
        if (!firstEntry?.roomName || !code) return previous;
        // Remove the old reciprocal connection if its wall changes.
        if (firstEntry.wallCode && firstEntry.wallCode !== code) {
            const oldPartnerRoom = nextRooms.find(
                (room) => room.name === firstEntry.roomName
            );
            const oldPartnerWall = oldPartnerRoom?.walls.find(
                (wall) => wall.code === firstEntry.wallCode
            );
            if (oldPartnerWall) {
                const remaining = getSharedEntries(
                    oldPartnerWall
                ).filter(
                    (entry) =>
                        !(
                            entry.roomName === currentRoom.name &&
                            entry.wallCode === currentWall.code
                        )
                );
                oldPartnerWall.sharedWithRooms = remaining;
                oldPartnerWall.sharedWall = remaining.length > 0;
                oldPartnerWall.sharedWith =
                    remaining[0]?.roomName || '';
                oldPartnerWall.sharedWithWall =
                    remaining[0]?.wallCode || '';
            }
        }
        // Preserve this connection's settings.
        const updatedEntry = {
            ...firstEntry,
            wallCode: code,
        };
        const updatedEntries = [
            updatedEntry,
            ...entries.slice(1),
        ];
        currentWall.sharedWall = true;
        currentWall.sharedWithRooms = updatedEntries;
        currentWall.sharedWith = updatedEntry.roomName;
        currentWall.sharedWithWall = code;
        // Find reciprocal room and wall.
        const partnerRoom = nextRooms.find(
            (room) => room.name === updatedEntry.roomName
        );
        const partnerWall = partnerRoom?.walls.find(
            (wall) => wall.code === code
        );
        if (!partnerWall) return nextRooms;
        const partnerEntries = getSharedEntries(partnerWall);
        const existingReciprocal = partnerEntries.find(
            (entry) =>
                entry.roomName === currentRoom.name &&
                entry.wallCode === currentWall.code
        );
        // Both sides start with matching connection settings.
        const reciprocal = {
            ...(existingReciprocal || createSharedEntry()),
            roomName: currentRoom.name,
            wallCode: currentWall.code,
            sharedLength: updatedEntry.sharedLength ?? '',
            otherSharedLength: updatedEntry.sharedLength ?? null,
            isOpen: Boolean(updatedEntry.isOpen),
        };
        const remaining = partnerEntries.filter(
            (entry) =>
                !(
                    entry.roomName === currentRoom.name &&
                    entry.wallCode === currentWall.code
                )
        );
        const finalEntries = [
            ...remaining,
            reciprocal,
        ];
        partnerWall.sharedWall = true;
        partnerWall.sharedWithRooms = finalEntries;
        partnerWall.sharedWith = finalEntries[0]?.roomName || '';
        partnerWall.sharedWithWall =
            finalEntries[0]?.wallCode || '';
        return nextRooms;
    });
};
const handleChangeWallLength = (wallId, raw) => {
    if (!activeRoom) return;
    const value = raw === '' ? '' : Math.max(0, Number(raw) || 0);
    setRooms((previous) =>
        previous.map((room) =>
            room.id !== activeRoom.id
                ? room
                : {
                    ...room,
                    walls: room.walls.map((wall) =>
                        wall.id === wallId
                            ? { ...wall, length: value }
                            : wall
                    ),
                }
        )
    );
};
const handleChangeOpenWall = (
    wallId,
    roomName,
    wallCode,
    checked
) => {
    if (!activeRoom) return;
    setRooms((previous) => {
        const nextRooms = previous.map((room) => ({
            ...room,
            walls: room.walls.map((wall) => ({
                ...wall,
                sharedWithRooms: getSharedEntries(wall).map(
                    (entry) => ({ ...entry })
                ),
            })),
        }));
        const currentRoom = nextRooms.find(
            (room) => room.id === activeRoom.id
        );
        const currentWall = currentRoom?.walls.find(
            (wall) => wall.id === wallId
        );
        if (!currentRoom || !currentWall) return previous;
        // Do not allow Open Wall for bathroom connections.
        const partnerRoom = nextRooms.find(
            (room) => room.name === roomName
        );
        const isBathroom = (item) => {
            const type = String(
                item?.roomType || ''
            ).toLowerCase();
            const name = String(
                item?.name || item?.roomName || ''
            ).toLowerCase();
            return (
                type.includes('bathroom') ||
                type.includes('washroom') ||
                name.includes('bathroom') ||
                name.includes('washroom')
            );
        };
        if (
            isBathroom(currentRoom) ||
            isBathroom(partnerRoom)
        ) {
            return previous;
        }
        // Update current room.
        currentWall.sharedWithRooms = getSharedEntries(
            currentWall
        ).map((entry) =>
            entry.roomName === roomName &&
            entry.wallCode === wallCode
                ? {
                    ...entry,
                    isOpen: checked,
                }
                : entry
        );
        // Update reciprocal room.
        const partnerWall = partnerRoom?.walls.find(
            (wall) => wall.code === wallCode
        );
        if (partnerWall) {
            partnerWall.sharedWithRooms = getSharedEntries(
                partnerWall
            ).map((entry) =>
                entry.roomName === currentRoom.name &&
                entry.wallCode === currentWall.code
                    ? {
                        ...entry,
                        isOpen: checked,
                    }
                    : entry
            );
        }
        return nextRooms;
    });
};
const handleChangeSharedLength = (
    wallId,
    roomName,
    wallCode,
    value
) => {
    if (!activeRoom) return;
    // Keep the input value as a string while editing.
    const normalizedValue =
        value === '' ? '' : value;
    setRooms((previous) => {
        const nextRooms = previous.map((room) => ({
            ...room,
            walls: room.walls.map((wall) => ({
                ...wall,
                sharedWithRooms: getSharedEntries(wall).map(
                    (entry) => ({ ...entry })
                ),
            })),
        }));
        const currentRoom = nextRooms.find(
            (room) => room.id === activeRoom.id
        );
        const currentWall = currentRoom?.walls.find(
            (wall) => wall.id === wallId
        );
        if (!currentRoom || !currentWall) return previous;
        // Update the current room's connection.
        currentWall.sharedWithRooms = getSharedEntries(
            currentWall
        ).map((entry) =>
            entry.roomName === roomName &&
            entry.wallCode === wallCode
                ? {
                    ...entry,
                    sharedLength: normalizedValue,
                }
                : entry
        );
        // Update the reciprocal room's connection.
        const partnerRoom = nextRooms.find(
            (room) => room.name === roomName
        );
        const partnerWall = partnerRoom?.walls.find(
            (wall) => wall.code === wallCode
        );
        if (partnerWall) {
            partnerWall.sharedWithRooms = getSharedEntries(
                partnerWall
            ).map((entry) =>
                entry.roomName === currentRoom.name &&
                entry.wallCode === currentWall.code
                    ? {
                        ...entry,
                        sharedLength: normalizedValue,
                        otherSharedLength:
                            normalizedValue === ''
                                ? null
                                : normalizedValue,
                    }
                    : entry
            );
        }
        return nextRooms;
    });
};
// DOORS, WINDOWS AND THICKNESS
const handleChangeOpening = (
    wallId,
    kind,
    itemId,
    key,
    value
) => {
    if (!activeRoom) return;
    // ==========================================
    // SHARED WALL THICKNESS
    // ==========================================
    if (kind === 'shared' && key === 'thickness') {
        const thickness = Number(
            String(value).replace('"', '').trim()
        );
        if (![9, 4.5].includes(thickness)) {
            return;
        }
        setRooms((previous) => {
            // Clone rooms, walls and shared connections.
            const nextRooms = previous.map((room) => ({
                ...room,
                walls: room.walls.map((wall) => ({
                    ...wall,
                    sharedWithRooms: getSharedEntries(wall).map(
                        (entry) => ({ ...entry })
                    ),
                })),
            }));
            const findWall = (roomName, wallCode) => {
                const room = nextRooms.find(
                    (item) => item.name === roomName
                );
                const wall = room?.walls.find(
                    (item) => item.code === wallCode
                );
                return room && wall
                    ? { room, wall }
                    : null;
            };
            // Find the selected wall.
            const startRoom = nextRooms.find(
                (room) => room.id === activeRoom.id
            );
            const startWall = startRoom?.walls.find(
                (wall) => wall.id === wallId
            );
            if (!startRoom || !startWall) {
                return previous;
            }
            // Traverse the complete connected physical-wall group.
            const queue = [
                {
                    room: startRoom,
                    wall: startWall,
                },
            ];
            const visited = new Set();
            while (queue.length > 0) {
                const current = queue.shift();
                const currentKey =
                    `${current.room.id}::${current.wall.id}`;
                if (visited.has(currentKey)) {
                    continue;
                }
                visited.add(currentKey);
                // Apply the same thickness to this wall.
                current.wall.sharedThickness = String(thickness);
                // Follow outgoing shared-wall connections.
                for (const entry of getSharedEntries(current.wall)) {
                    const partner = findWall(
                        entry.roomName,
                        entry.wallCode
                    );
                    if (partner) {
                        queue.push(partner);
                    }
                }
                // Also follow incoming connections.
                // This handles connections that are not represented
                // in the current wall's own sharedWithRooms array.
                for (const candidateRoom of nextRooms) {
                    for (const candidateWall of candidateRoom.walls) {
                        const hasConnection = getSharedEntries(
                            candidateWall
                        ).some(
                            (entry) =>
                                entry.roomName === current.room.name &&
                                entry.wallCode === current.wall.code
                        );
                        if (hasConnection) {
                            queue.push({
                                room: candidateRoom,
                                wall: candidateWall,
                            });
                        }
                    }
                }
            }
            return nextRooms;
        });
        return;
    }
    // ==========================================
    // DOORS AND WINDOWS
    // ==========================================
    setRooms((previous) =>
        previous.map((room) =>
            room.id !== activeRoom.id
                ? room
                : {
                    ...room,
                    walls: room.walls.map((wall) => {
                        if (wall.id !== wallId) return wall;
                        const property =
                            kind === 'door' ? 'doors' : 'windows';
                        const rows = wall[property] || [];
                        // Add door/window.
                        if (key === 'add') {
                            return {
                                ...wall,
                                [property]: [
                                    ...rows,
                                    {
                                        id: `${kind}-${Date.now()}-${rows.length}`,
                                        size: '',
                                    },
                                ],
                                [kind]: true,
                            };
                        }
                        // Remove door/window.
                        if (key === 'remove') {
                            const updated = rows.filter(
                                (item) => item.id !== itemId
                            );
                            return {
                                ...wall,
                                [property]: updated,
                                [kind]: updated.length > 0,
                            };
                        }
                        // Update door/window properties.
                        return {
                            ...wall,
                            [property]: rows.map((item) =>
                                item.id === itemId
                                    ? {
                                        ...item,
                                        [key]: value,
                                    }
                                    : item
                            ),
                        };
                    }),
                }
        )
    );
};
    // VALIDATION
const validate = () => {
    const wallHeightValue = positiveNumber(
        parseFloat(String(wallHeight).trim())
    );
    if (!wallHeightValue) {
        throw new Error('Enter a valid wall height.');
    }
    const thicknessValue = Number(
        String(defaultThickness ?? '').replace('"', '').trim()
    );
    if (!ALLOWED_WALL_THICKNESSES.includes(thicknessValue)) {
        throw new Error(
            'Select a normal wall thickness of 9 inches or 4.5 inches.'
        );
    }
    const EPSILON = 0.001;
    const getWallRef = (room, wall) =>
        `${room.id}::${wall.id}`;
    // Supports dropdown values such as "3.5 x 7" and "4 × 4".
    const getOpeningDimensions = (opening) => {
        const size =
            opening?.size ??
            opening?.value ??
            opening?.label ??
            '';
        const dimensions = String(size)
            .trim()
            .toLowerCase()
            .split(/[x×]/)
            .map((part) => Number(part.trim()));
        if (
            dimensions.length !== 2 ||
            !Number.isFinite(dimensions[0]) ||
            dimensions[0] <= 0 ||
            !Number.isFinite(dimensions[1]) ||
            dimensions[1] <= 0
        ) {
            return {
                width: NaN,
                height: NaN,
            };
        }
        return {
            width: dimensions[0],
            height: dimensions[1],
        };
    };
    const parent = new Map();
    const find = (key) => {
        if (!parent.has(key)) {
            parent.set(key, key);
        }
        if (parent.get(key) !== key) {
            parent.set(key, find(parent.get(key)));
        }
        return parent.get(key);
    };
    const union = (a, b) => {
        const rootA = find(a);
        const rootB = find(b);
        if (rootA !== rootB) {
            parent.set(rootB, rootA);
        }
    };
    const allMembers = [];
    // --------------------------------------------------
    // 1. VALIDATE ROOMS AND WALLS
    // --------------------------------------------------
    for (const room of rooms) {
        const roomLength = positiveNumber(room.length);
        const roomWidth = positiveNumber(room.width);
        if (!roomLength || !roomWidth) {
            throw new Error(
                `Enter valid dimensions for ${room.name}.`
            );
        }
        if (room.cornerPillarsEnabled) {
            const pillarWidth = positiveNumber(
                room.cornerPillarWidth
            );
            const pillarDepth = positiveNumber(
                room.cornerPillarDepth
            );
            if (!pillarWidth || !pillarDepth) {
                throw new Error(
                    `Enter valid width and depth for the four corner pillars in ${room.name}.`
                );
            }
            if (
                pillarWidth / 12 > roomLength ||
                pillarDepth / 12 > roomWidth
            ) {
                throw new Error(
                    `Corner pillar dimensions cannot exceed the room dimensions in ${room.name}.`
                );
            }
        }
        for (const wall of room.walls) {
            const wallLength = positiveNumber(wall.length);
            if (!wallLength) {
                throw new Error(
                    `Enter a valid length for ${room.name}, ${wall.code}.`
                );
            }
            const key = getWallRef(room, wall);
            find(key);
            allMembers.push({
                room,
                wall,
                key,
                wallLength,
            });
            // ------------------------------------------
            // SHARED WALL VALIDATION
            // ------------------------------------------
            if (wall.sharedWall) {
                const entries = getSharedEntries(wall);
                if (!entries.length) {
                    throw new Error(
                        `Add at least one connected room for ${room.name}, ${wall.code}.`
                    );
                }
                const totalSharedLength = entries.reduce(
                    (sum, entry) => {
                        const sharedLength = positiveNumber(
                            entry.sharedLength
                        );
                        if (
                            !entry.roomName ||
                            !entry.wallCode ||
                            !sharedLength
                        ) {
                            throw new Error(
                                `Complete the shared-room details for ${room.name}, ${wall.code}.`
                            );
                        }
                        const partner = rooms.find(
                            (item) =>
                                item.name === entry.roomName
                        );
                        const partnerWall = partner?.walls.find(
                            (item) =>
                                item.code === entry.wallCode
                        );
                        if (
                            !partner ||
                            partner.id === room.id ||
                            !partnerWall
                        ) {
                            throw new Error(
                                `Select a valid connected room and wall for ${room.name}, ${wall.code}.`
                            );
                        }
                        if (
                            entry.isOpen &&
                            String(partner.roomType || '')
                                .toLowerCase()
                                .includes('bathroom')
                        ) {
                            throw new Error(
                                'Bathroom walls cannot be configured as open walls.'
                            );
                        }
                        union(
                            key,
                            getWallRef(partner, partnerWall)
                        );
                        return sum + sharedLength;
                    },
                    0
                );
                if (
                    totalSharedLength >
                    wallLength + EPSILON
                ) {
                    throw new Error(
                        `Shared lengths for ${room.name}, ${wall.code} exceed its total wall length.`
                    );
                }
                const sharedThickness = Number(
                    String(wall.sharedThickness ?? '')
                        .replace('"', '')
                        .trim()
                );
                if (
                    !ALLOWED_WALL_THICKNESSES.includes(
                        sharedThickness
                    )
                ) {
                    throw new Error(
                        `Select 9 or 4.5 inches for the shared-wall thickness of ${room.name}, ${wall.code}.`
                    );
                }
            }
        }
    }
    // --------------------------------------------------
    // 2. GROUP CONNECTED WALLS
    // --------------------------------------------------
    const groups = new Map();
    for (const member of allMembers) {
        const root = find(member.key);
        if (!groups.has(root)) {
            groups.set(root, []);
        }
        groups.get(root).push(member);
    }
    // --------------------------------------------------
    // 3. VALIDATE CAPACITY PER PHYSICAL WALL GROUP
    // --------------------------------------------------
    for (const members of groups.values()) {
        const memberKeys = new Set(
            members.map((member) => member.key)
        );
        const sharedSegmentLengths = [];
        for (const member of members) {
            if (!member.wall.sharedWall) continue;
            for (const entry of getSharedEntries(member.wall)) {
                const partnerRoom = rooms.find(
                    (room) => room.name === entry.roomName
                );
                const partnerWall = partnerRoom?.walls.find(
                    (wall) => wall.code === entry.wallCode
                );
                if (!partnerRoom || !partnerWall) continue;
                const partnerKey = getWallRef(
                    partnerRoom,
                    partnerWall
                );
                if (!memberKeys.has(partnerKey)) continue;
                const sharedLength = positiveNumber(
                    entry.sharedLength
                );
                if (sharedLength) {
                    sharedSegmentLengths.push(sharedLength);
                }
            }
        }
        const physicalLength = sharedSegmentLengths.length
            ? Math.min(...sharedSegmentLengths)
            : Math.min(
                ...members.map((member) => member.wallLength)
            );
        // ----------------------------------------------
        // DOORS AND WINDOWS
        // ----------------------------------------------
        const openingKeys = new Set();
        const openingsForWall = [];
        for (const member of members) {
            const { room, wall, key } = member;
            const definitions = [
                ...(wall.door
                    ? (wall.doors || []).map((item) => ({
                        kind: 'Door',
                        source: item,
                    }))
                    : []),
                ...(wall.window
                    ? (wall.windows || []).map((item) => ({
                        kind: 'Window',
                        source: item,
                    }))
                    : []),
            ];
            for (const item of definitions) {
                const savedId = item.source?.dbId;
                const openingKey = savedId
                    ? `saved-opening-${savedId}`
                    : `${key}-${item.kind}-${item.source?.id}`;
                // Avoid counting the same saved opening twice
                // when it appears on multiple linked room walls.
                if (openingKeys.has(openingKey)) {
                    continue;
                }
                openingKeys.add(openingKey);
                const { width, height } =
                    getOpeningDimensions(item.source);
                if (
                    !Number.isFinite(width) ||
                    width <= 0 ||
                    !Number.isFinite(height) ||
                    height <= 0
                ) {
                    throw new Error(
                        `Enter a valid ${item.kind.toLowerCase()} width and height for ${room.name}, ${wall.code}.`
                    );
                }
                if (height > wallHeightValue) {
                    throw new Error(
                        `${item.kind} height cannot exceed the wall height on ${room.name}, ${wall.code}.`
                    );
                }
                openingsForWall.push({
                    width,
                    kind: item.kind,
                });
            }
        }
        const totalOpeningWidth =
            openingsForWall.reduce(
                (sum, item) => sum + item.width,
                0
            ) +
            Math.max(
                0,
                openingsForWall.length - 1
            ) * 0.5;
        // ----------------------------------------------
        // WALL PILLARS
        // ----------------------------------------------
        let totalPillarWidth = 0;
        for (const member of members) {
            const wallRef = member.key;
            const wallPillars = pillars.filter(
                (pillar) =>
                    pillar.wallRef === wallRef &&
                    !isCornerPillar(pillar)
            );
            for (const pillar of wallPillars) {
                const width = positiveNumber(pillar.width);
                const depth = positiveNumber(pillar.depth);
                if (!width || !depth) {
                    throw new Error(
                        `Enter valid width and depth for ${pillar.label || 'a pillar'} on ${member.room.name}, ${member.wall.code}.`
                    );
                }
                // Pillar width is stored in inches.
                totalPillarWidth += width / 12;
            }
        }
        // ----------------------------------------------
        // BEAMS
        // ----------------------------------------------
        let totalBeamLength = 0;
        for (const member of members) {
            const wallBeams = beams.filter(
                (beam) => beam.wallRef === member.key
            );
            for (const beam of wallBeams) {
                const length = positiveNumber(beam.length);
                const width = positiveNumber(beam.width);
                const depth = positiveNumber(beam.depth);
                if (!length || !width || !depth) {
                    throw new Error(
                        `Enter valid beam length, width, and depth for ${beam.label || 'a beam'} on ${member.room.name}, ${member.wall.code}.`
                    );
                }
                if (
                    length >
                    member.wallLength + EPSILON
                ) {
                    throw new Error(
                        `${beam.label || 'Beam'} length cannot exceed the full wall length of ${member.room.name}, ${member.wall.code}.`
                    );
                }
                totalBeamLength += length;
            }
        }
        // ----------------------------------------------
        // TOTAL WALL CAPACITY
        // ----------------------------------------------
        const totalUsedLength =
            totalOpeningWidth +
            totalPillarWidth +
            totalBeamLength;
        if (
            totalUsedLength >
            physicalLength + EPSILON
        ) {
            const affectedWalls = members
                .map(
                    (member) =>
                        `${member.room.name}, ${member.wall.code}`
                )
                .join(' and ');
            throw new Error(
                `Wall capacity exceeded for ${affectedWalls}. ` +
                `The combined door widths, window widths, pillar widths, ` +
                `beam lengths, and 0.5 ft opening spacing require ` +
                `${totalUsedLength.toFixed(2)} ft, but only ` +
                `${physicalLength.toFixed(2)} ft is available.`
            );
        }
    }
};
    // SAVE ROOMS
    const saveRooms = async () => {
        const map = new Map();
        for (const room of rooms) {
            const payload = {
                floorId: Number(resolvedFirstFloorId),
                roomName: room.name,
                length: positiveNumber(room.length),
                width: positiveNumber(room.width),
                roomType: getRoomType(room),
            };
            let id = room.dbRoomId;
            if (id) {
                await api.put(
                    `/architect/designs/rooms/${id}`,
                    payload
                );
            } else {
                const response = await api.post(
                    `/architect/designs/floors/${resolvedFirstFloorId}/rooms`,
                    payload
                );
                id =
                    read(response.data?.room, 'RoomID', 'roomId') ||
                    read(response.data, 'RoomID', 'roomId') ||
                    read(response.data?.data, 'RoomID', 'roomId');
            }
            if (!id) {
                throw new Error(
                    `The server did not return the ID for ${room.name}.`
                );
            }
            map.set(room.id, Number(id));
        }
        return map;
    };
    // SAVE WALLS AND OPENINGS
const saveWallsAndOpenings = async (
    roomIdMap,
    originalOpenings = []
) => {
    const wallIdMap = new Map();
    const processedMembers = new Set();
    const savedConnections = new Set();
    const updatedOpeningIds = new Set();
    const getMemberKey = (room, wall) =>
        `${room.id}::${wall.id}`;
    const getSavedOpeningId = (opening) =>
        Number(
            opening.dbId ??
            opening.OpeningID ??
            opening.openingId ??
            opening.openingID ??
            0
        ) || null;
    const getOpeningNumber = (opening, ...keys) => {
        for (const key of keys) {
            if (
                opening[key] !== undefined &&
                opening[key] !== null &&
                opening[key] !== ''
            ) {
                const value = Number(opening[key]);
                if (Number.isFinite(value)) return value;
            }
        }
        return null;
    };
    const parseSize = (size) =>
        String(size ?? '')
            .toLowerCase()
            .split('x')
            .map(value => Number(value.trim()));
    const normalizeSharedLength = (value) => {
        if (
            value === null ||
            value === undefined ||
            value === ''
        ) {
            return null;
        }
        const number = Number(value);
        if (!Number.isFinite(number) || number <= 0) {
            throw new Error(
                'Every partial shared-wall length must be greater than zero.'
            );
        }
        return Number(number.toFixed(2));
    };
    const createPhysicalWall = async (
        wall,
        sharedThickness
    ) => {
        const response = await api.post(
            `/architect/designs/floors/${resolvedFirstFloorId}/walls`,
            {
                wallName: wall.code,
                length: positiveNumber(wall.length),
                height: parseFloat(wallHeight),
                thickness: getThicknessValue(defaultThickness),
                sharedThickness
            }
        );
        const id =
            read(response.data?.wall, 'WallID', 'wallId') ||
            read(response.data, 'WallID', 'wallId') ||
            read(response.data?.data, 'WallID', 'wallId');
        if (!id) {
            throw new Error(
                `The server did not return a WallID for ${wall.code}.`
            );
        }
        return Number(id);
    };
    // --------------------------------------------------
    // OPENING DEFINITIONS
    // --------------------------------------------------
    const getOpeningDefinitions = (wall) => [
        ...(wall.door
            ? (wall.doors || []).map((opening, index) => {
                const [width, height] = parseSize(opening.size);
                return {
                    openingType: 'Door',
                    openingName: `Door ${index + 1}`,
                    width: getOpeningNumber(
                        opening,
                        'width',
                        'Width',
                        'openingWidth'
                    ) ?? width,
                    height: getOpeningNumber(
                        opening,
                        'height',
                        'Height',
                        'openingHeight'
                    ) ?? height,
                    source: opening
                };
            })
            : []),
        ...(wall.window
            ? (wall.windows || []).map((opening, index) => {
                const [width, height] = parseSize(opening.size);
                return {
                    openingType: 'Window',
                    openingName: `Window ${index + 1}`,
                    width: getOpeningNumber(
                        opening,
                        'width',
                        'Width',
                        'openingWidth'
                    ) ?? width,
                    height: getOpeningNumber(
                        opening,
                        'height',
                        'Height',
                        'openingHeight'
                    ) ?? height,
                    source: opening
                };
            })
            : [])
    ];
    // --------------------------------------------------
    // SAVE OPENINGS
    // --------------------------------------------------
    const saveWallOpenings = async (
        wallId,
        wall,
        isNewPhysicalWall
    ) => {
        const definitions = getOpeningDefinitions(wall);
        for (const opening of definitions) {
            if (
                !Number.isFinite(opening.width) ||
                opening.width <= 0 ||
                !Number.isFinite(opening.height) ||
                opening.height <= 0
            ) {
                throw new Error(
                    `Invalid ${opening.openingType.toLowerCase()} dimensions on wall ${wall.code}.`
                );
            }
            if (opening.width > positiveNumber(wall.length)) {
                throw new Error(
                    `The ${opening.openingType.toLowerCase()} on wall ${wall.code} exceeds the wall length.`
                );
            }
            if (opening.height > parseFloat(wallHeight)) {
                throw new Error(
                    `The ${opening.openingType.toLowerCase()} on wall ${wall.code} exceeds the wall height.`
                );
            }
            const openingId = getSavedOpeningId(
                opening.source
            );
            const payload = {
                wallId: Number(wallId),
                openingType: opening.openingType,
                openingName: opening.openingName,
                width: opening.width,
                height: opening.height,
                position: 0
            };
            if (openingId && !isNewPhysicalWall) {
                await api.put(
                    `/architect/designs/openings/${openingId}`,
                    payload
                );
                updatedOpeningIds.add(openingId);
            } else {
                await api.post(
                    `/architect/designs/walls/${wallId}/openings`,
                    payload
                );
            }
        }
    };
    // --------------------------------------------------
    // SHARED CONNECTION HELPERS
    // --------------------------------------------------
    const findPartner = (entry) => {
        const partnerRoom = rooms.find(
            item => item.name === entry.roomName
        );
        const partnerWall = partnerRoom?.walls.find(
            item => item.code === entry.wallCode
        );
        if (!partnerRoom || !partnerWall) {
            throw new Error(
                `Invalid shared-wall connection: ${entry.roomName}, ${entry.wallCode}.`
            );
        }
        return {
            room: partnerRoom,
            wall: partnerWall
        };
    };
    const getConnectionKey = (
        roomA,
        wallA,
        roomB,
        wallB
    ) => [
        getMemberKey(roomA, wallA),
        getMemberKey(roomB, wallB)
    ].sort().join('||');
    // --------------------------------------------------
    // STEP 1: VALIDATE NORMAL WALL THICKNESS
    // --------------------------------------------------
    const normalThickness =
        getThicknessValue(defaultThickness);
    if (![9, 4.5].includes(normalThickness)) {
        throw new Error(
            'Normal wall thickness must be 9 or 4.5 inches.'
        );
    }
    // --------------------------------------------------
    // STEP 2: BUILD CONNECTED SHARED-WALL GROUPS
    // --------------------------------------------------
    const sharedWallGraph = new Map();
    const sharedWallMembers = new Map();
    const addSharedWallMember = (room, wall) => {
        const key = getMemberKey(room, wall);
        if (!sharedWallGraph.has(key)) {
            sharedWallGraph.set(key, new Set());
            sharedWallMembers.set(key, { room, wall });
        }
        return key;
    };
    for (const room of rooms) {
        for (const wall of room.walls) {
            if (!wall.sharedWall) continue;
            const currentKey = addSharedWallMember(room, wall);
            for (const entry of getSharedEntries(wall)) {
                const partner = findPartner(entry);
                const partnerKey = addSharedWallMember(
                    partner.room,
                    partner.wall
                );
                // Connections are bidirectional.
                sharedWallGraph.get(currentKey).add(partnerKey);
                sharedWallGraph.get(partnerKey).add(currentKey);
            }
        }
    }
    // Store the validated thickness for every member.
    const sharedThicknessByMember = new Map();
    const visitedSharedMembers = new Set();
    for (const [startKey] of sharedWallGraph) {
        if (visitedSharedMembers.has(startKey)) continue;
        const queue = [startKey];
        const groupMembers = [];
        while (queue.length > 0) {
            const currentKey = queue.shift();
            if (visitedSharedMembers.has(currentKey)) {
                continue;
            }
            visitedSharedMembers.add(currentKey);
            const member = sharedWallMembers.get(currentKey);
            if (!member) continue;
            groupMembers.push({
                key: currentKey,
                ...member
            });
            for (const partnerKey of (
                sharedWallGraph.get(currentKey) || []
            )) {
                if (!visitedSharedMembers.has(partnerKey)) {
                    queue.push(partnerKey);
                }
            }
        }
        if (!groupMembers.length) continue;
        // All connected members must use one thickness.
        const groupThicknesses = new Set(
            groupMembers.map(({ wall }) =>
                Number(
                    String(wall.sharedThickness ?? '')
                        .replace('"', '')
                        .trim()
                )
            )
        );
        if (
            groupThicknesses.size !== 1 ||
            ![9, 4.5].includes([...groupThicknesses][0])
        ) {
            const groupNames = groupMembers
                .map(({ room, wall }) =>
                    `${room.name} (${wall.code})`
                )
                .join(', ');
            throw new Error(
                `Shared-wall thickness mismatch between ${groupNames}. All connected walls must use the same thickness: 9 or 4.5 inches.`
            );
        }
        const groupThickness = [...groupThicknesses][0];
        // Assign one validated value to every group member.
        for (const member of groupMembers) {
            sharedThicknessByMember.set(
                member.key,
                groupThickness
            );
        }
    }
    // --------------------------------------------------
    // STEP 3: COUNT OLD PHYSICAL WALL IDS
    // --------------------------------------------------
    const oldWallIdCounts = new Map();
    for (const room of rooms) {
        for (const wall of room.walls) {
            const oldId = Number(wall.dbWallId);
            if (Number.isInteger(oldId) && oldId > 0) {
                oldWallIdCounts.set(
                    oldId,
                    (oldWallIdCounts.get(oldId) || 0) + 1
                );
            }
        }
    }
    // --------------------------------------------------
    // STEP 4: CHOOSE A LEGACY WALL KEEPER
    // --------------------------------------------------
    const legacyWallKeeper = new Map();
    for (const room of rooms) {
        for (const wall of room.walls) {
            const oldId = Number(wall.dbWallId);
            if (!Number.isInteger(oldId) || oldId <= 0) {
                continue;
            }
            const roomId = roomIdMap.get(room.id);
            const relationRoomId = Number(
                room.dbRoomId || roomId
            );
            const relationKey = getRelationKey(
                relationRoomId,
                oldId
            );
            const isExplicitlyUnlinked =
                pendingUnlinks.includes(relationKey);
            const existingKeeper =
                legacyWallKeeper.get(oldId);
            if (
                !existingKeeper ||
                (!existingKeeper.preferred && !isExplicitlyUnlinked)
            ) {
                legacyWallKeeper.set(oldId, {
                    memberKey: getMemberKey(room, wall),
                    preferred: !isExplicitlyUnlinked
                });
            }
        }
    }
    for (const room of rooms) {
        for (const wall of room.walls) {
            const oldId = Number(wall.dbWallId);
            if (
                Number.isInteger(oldId) &&
                oldId > 0 &&
                !legacyWallKeeper.has(oldId)
            ) {
                legacyWallKeeper.set(oldId, {
                    memberKey: getMemberKey(room, wall),
                    preferred: false
                });
            }
        }
    }
    // --------------------------------------------------
    // STEP 5: SAVE PHYSICAL WALLS AND MEMBERSHIPS
    // --------------------------------------------------
    for (const room of rooms) {
        for (const wall of room.walls) {
            const memberKey = getMemberKey(room, wall);
            if (processedMembers.has(memberKey)) {
                continue;
            }
            processedMembers.add(memberKey);
            const length = positiveNumber(wall.length);
            if (!length) {
                throw new Error(
                    `Enter a valid length for ${room.name}, ${wall.code}.`
                );
            }
            const isShared = Boolean(
                wall.sharedWall &&
                getSharedEntries(wall).length > 0
            );
            // Use the common thickness validated for this group.
            const sharedThickness = isShared
                ? sharedThicknessByMember.get(memberKey)
                : null;
            if (
                isShared &&
                ![9, 4.5].includes(sharedThickness)
            ) {
                throw new Error(
                    `Invalid shared thickness on ${room.name}, ${wall.code}.`
                );
            }
            const roomId = roomIdMap.get(room.id);
            if (!roomId) {
                throw new Error(
                    `Room ID not found for ${room.name}.`
                );
            }
            const oldWallId =
                Number(wall.dbWallId) || null;
            const relationRoomId = Number(
                room.dbRoomId || roomId
            );
            const currentRelationKey =
                oldWallId && relationRoomId
                    ? getRelationKey(
                        relationRoomId,
                        oldWallId
                    )
                    : null;
            const isExplicitlyUnlinked =
                Boolean(
                    currentRelationKey &&
                    pendingUnlinks.includes(currentRelationKey)
                );
            const isDuplicateLegacyWall =
                oldWallId &&
                oldWallIdCounts.get(oldWallId) > 1 &&
                legacyWallKeeper.get(oldWallId)?.memberKey !== memberKey;
            const mustCreateNewWall =
                !oldWallId ||
                isExplicitlyUnlinked ||
                isDuplicateLegacyWall;
            let savedWallId;
            if (mustCreateNewWall) {
                savedWallId = await createPhysicalWall(
                    wall,
                    sharedThickness
                );
            } else {
                savedWallId = oldWallId;
                await api.put(
                    `/architect/designs/walls/${savedWallId}`,
                    {
                        wallName: wall.code,
                        length,
                        height: parseFloat(wallHeight),
                        thickness: normalThickness,
                        sharedThickness
                    }
                );
            }
            if (!savedWallId) {
                throw new Error(
                    `Unable to save physical wall ${room.name}, ${wall.code}.`
                );
            }
            if (oldWallId) {
                await api.delete(
                    `/architect/designs/rooms/${roomId}/walls/${oldWallId}`
                );
            }
            await api.post(
                `/architect/designs/rooms/${roomId}/walls/${savedWallId}`,
                {
                    wallCode: wall.code
                }
            );
            wallIdMap.set(
                memberKey,
                Number(savedWallId)
            );
            await saveWallOpenings(
                savedWallId,
                wall,
                mustCreateNewWall
            );
        }
    }
    // --------------------------------------------------
    // STEP 6: COLLECT UNIQUE SHARED CONNECTIONS
    // --------------------------------------------------
    const connectionsToSave = new Map();
    for (const room of rooms) {
        for (const wall of room.walls) {
            const entries = wall.sharedWall
                ? getSharedEntries(wall)
                : [];
            for (const entry of entries) {
                const partner = findPartner(entry);
                const partnerRoom = partner.room;
                const partnerWall = partner.wall;
                if (
                    room.id === partnerRoom.id &&
                    wall.id === partnerWall.id
                ) {
                    throw new Error(
                        `A wall cannot be connected to itself: ${room.name}, ${wall.code}.`
                    );
                }
                const connectionKey = getConnectionKey(
                    room,
                    wall,
                    partnerRoom,
                    partnerWall
                );
                const ownSharedLength =
                    normalizeSharedLength(entry.sharedLength);
                const partnerEntries =
                    getSharedEntries(partnerWall);
                const reciprocalEntry = partnerEntries.find(
                    item =>
                        item.roomName === room.name &&
                        item.wallCode === wall.code
                );
                if (!reciprocalEntry) {
                    throw new Error(
                        `Missing reciprocal shared-wall connection for ${partnerRoom.name}, ${partnerWall.code}.`
                    );
                }
                const reciprocalLength =
                    normalizeSharedLength(
                        reciprocalEntry.sharedLength
                    );
                if (
                    entry.otherSharedLength !== undefined &&
                    entry.otherSharedLength !== null &&
                    entry.otherSharedLength !== ''
                ) {
                    const storedOtherLength =
                        normalizeSharedLength(
                            entry.otherSharedLength
                        );
                    if (
                        storedOtherLength !== reciprocalLength
                    ) {
                        throw new Error(
                            `The shared length for ${partnerRoom.name}, ${partnerWall.code} does not match its reciprocal connection.`
                        );
                    }
                }
                const ownIsOpen = Boolean(entry.isOpen);
                const partnerIsOpen =
                    Boolean(reciprocalEntry.isOpen);
                const existing =
                    connectionsToSave.get(connectionKey);
                if (existing) {
                    const existingOwnIsSource =
                        existing.room1.id === room.id &&
                        existing.wall1.id === wall.id;
                    const existingOwnLength =
                        existingOwnIsSource
                            ? existing.room1SharedLength
                            : existing.room2SharedLength;
                    const existingPartnerLength =
                        existingOwnIsSource
                            ? existing.room2SharedLength
                            : existing.room1SharedLength;
                    const existingOwnIsOpen =
                        existingOwnIsSource
                            ? existing.room1IsOpen
                            : existing.room2IsOpen;
                    const existingPartnerIsOpen =
                        existingOwnIsSource
                            ? existing.room2IsOpen
                            : existing.room1IsOpen;
                    if (
                        existingOwnLength !== ownSharedLength ||
                        existingPartnerLength !== reciprocalLength
                    ) {
                        throw new Error(
                            `The shared lengths between ${room.name}, ${wall.code} and ${partnerRoom.name}, ${partnerWall.code} are inconsistent.`
                        );
                    }
                    if (
                        existingOwnIsOpen !== ownIsOpen ||
                        existingPartnerIsOpen !== partnerIsOpen
                    ) {
                        throw new Error(
                            `The Open Wall settings between ${room.name}, ${wall.code} and ${partnerRoom.name}, ${partnerWall.code} are inconsistent.`
                        );
                    }
                    continue;
                }
                connectionsToSave.set(connectionKey, {
                    room1: room,
                    wall1: wall,
                    room2: partnerRoom,
                    wall2: partnerWall,
                    room1SharedLength: ownSharedLength,
                    room2SharedLength: reciprocalLength,
                    room1IsOpen: ownIsOpen,
                    room2IsOpen: partnerIsOpen
                });
            }
        }
    }
    // --------------------------------------------------
    // STEP 7: VALIDATE TOTAL SHARED LENGTH PER WALL
    // --------------------------------------------------
    const sharedLengthsByWall = new Map();
    for (const connection of connectionsToSave.values()) {
        const sides = [
            {
                room: connection.room1,
                wall: connection.wall1,
                length: connection.room1SharedLength
            },
            {
                room: connection.room2,
                wall: connection.wall2,
                length: connection.room2SharedLength
            }
        ];
        for (const side of sides) {
            const memberKey = getMemberKey(
                side.room,
                side.wall
            );
            const physicalLength = positiveNumber(
                side.wall.length
            );
            if (!physicalLength) {
                throw new Error(
                    `Enter a valid physical wall length for ${side.room.name}, ${side.wall.code}.`
                );
            }
            if (
                side.length !== null &&
                side.length > physicalLength + 0.001
            ) {
                throw new Error(
                    `Shared length on ${side.room.name}, ${side.wall.code} exceeds its physical wall length.`
                );
            }
            if (!sharedLengthsByWall.has(memberKey)) {
                sharedLengthsByWall.set(memberKey, []);
            }
            sharedLengthsByWall.get(memberKey).push(
                side.length
            );
        }
    }
    for (const [memberKey, lengths] of sharedLengthsByWall) {
        const hasFullWallConnection =
            lengths.some(value => value === null);
        const partialLengths =
            lengths.filter(value => value !== null);
        if (
            hasFullWallConnection &&
            lengths.length > 1
        ) {
            throw new Error(
                `Wall ${memberKey}: full-wall sharing cannot coexist with another shared connection.`
            );
        }
        const totalSharedLength = partialLengths.reduce(
            (total, value) => total + value,
            0
        );
        const [roomId, wallId] = memberKey.split('::');
        const room = rooms.find(
            item => String(item.id) === roomId
        );
        const wall = room?.walls.find(
            item => String(item.id) === wallId
        );
        const physicalLength = positiveNumber(
            wall?.length
        );
        if (
            physicalLength &&
            totalSharedLength > physicalLength + 0.001
        ) {
            throw new Error(
                `Wall ${wall?.code || wallId}: total shared length is ${totalSharedLength.toFixed(2)} ft, but its physical wall is only ${physicalLength.toFixed(2)} ft.`
            );
        }
    }
    // --------------------------------------------------
    // STEP 8: SAVE EACH UNIQUE SHARED CONNECTION ONCE
    // --------------------------------------------------
    for (const [connectionKey, connection] of connectionsToSave) {
        if (savedConnections.has(connectionKey)) {
            continue;
        }
        const room1Id = roomIdMap.get(
            connection.room1.id
        );
        const room2Id = roomIdMap.get(
            connection.room2.id
        );
        const wall1Id = wallIdMap.get(
            getMemberKey(
                connection.room1,
                connection.wall1
            )
        );
        const wall2Id = wallIdMap.get(
            getMemberKey(
                connection.room2,
                connection.wall2
            )
        );
        if (!room1Id || !room2Id || !wall1Id || !wall2Id) {
            throw new Error(
                `Unable to resolve saved room or wall IDs for the connection between ${connection.room1.name} and ${connection.room2.name}.`
            );
        }
        const payload = {
            room1Id: Number(room1Id),
            wall1Id: Number(wall1Id),
            room2Id: Number(room2Id),
            wall2Id: Number(wall2Id),
            room1SharedLength: connection.room1SharedLength,
            room1IsOpen: connection.room1IsOpen,
            room2SharedLength: connection.room2SharedLength,
            room2IsOpen: connection.room2IsOpen
        };
        try {
            const response = await api.put(
                '/architect/designs/shared-wall-connections',
                payload
            );
            console.log('SHARED WALL SAVED:', response.data);
        } catch (error) {
            console.error('SHARED WALL REQUEST FAILED');
            console.log('REQUEST PAYLOAD:', payload);
            console.log('HTTP STATUS:', error.response?.status);
            console.log('BACKEND MESSAGE:', error.response?.data);
            throw error;
        }
        savedConnections.add(connectionKey);
    }
    // --------------------------------------------------
    // STEP 9: DELETE REMOVED OR REPLACED OPENINGS
    // --------------------------------------------------
    for (const opening of originalOpenings) {
        const openingId = getSavedOpeningId(opening);
        if (!openingId) {
            continue;
        }
        if (!updatedOpeningIds.has(openingId)) {
            await api.delete(
                `/architect/designs/openings/${openingId}`
            );
        }
    }
    return wallIdMap;
};
    // SAVE PILLARS
    const savePillars = async (roomIdMap, wallIdMap) => {
        for (const room of rooms) {
            const roomId = roomIdMap.get(room.id);
            if (!roomId) {
                throw new Error(
                    `Unable to find the saved room ID for ${room.name}.`
                );
            }
            const cornerPayload = {
                roomId: Number(roomId),
                createFourCornerPillars: Boolean(room.cornerPillarsEnabled),
            };
            if (room.cornerPillarsEnabled) {
                cornerPayload.widthInches = Number(room.cornerPillarWidth);
                cornerPayload.depthInches = Number(room.cornerPillarDepth);
            }
            // false removes any previously saved corner pillars for this room.
            await api.post('/architect/designs/pillars', cornerPayload);
        }
        const wallPillars = pillars.filter(
            (pillar) => !isCornerPillar(pillar)
        );
        for (const pillar of wallPillars) {
            const wallId = pillar.wallRef
                ? wallIdMap.get(pillar.wallRef)
                : null;
            if (!wallId) {
                throw new Error(
                    `Select a valid wall for ${pillar.label || 'the wall pillar'}.`
                );
            }
            // The API requires exactly one of roomId or wallId.
            const payload = {
                wallId: Number(wallId),
                pillarType: pillar.type || 'Wall',
                cornerCode: null,
                widthInches: Number(pillar.width),
                depthInches: Number(pillar.depth),
                positionFromWallStart:
                    pillar.position === '' ||
                    pillar.position === null ||
                    pillar.position === undefined
                        ? null
                        : Number(pillar.position),
            };
            if (pillar.dbId) {
                await api.put(
                    `/architect/designs/pillars/${pillar.dbId}`,
                    payload
                );
            } else {
                await api.post('/architect/designs/pillars', payload);
            }
        }
        for (const id of removedPillarIds) {
            await api.delete(`/architect/designs/pillars/${id}`);
        }
    };
    // SAVE BEAMS
const saveBeams = async (wallIdMap) => {
    for (const beam of beams) {
        const wallId =
            wallIdMap.get(beam.wallRef) ||
            beam.originalWallId;
        if (!wallId) {
            throw new Error(`Select a valid wall for ${beam.label || 'the beam'}.`);
        }
        const beamLength = Number(beam.length);
        const payload = {
            wallId: Number(wallId),
            widthInches: Number(beam.width),
            depthInches: Number(beam.depth),
            // Preserve the existing backend/DB interval contract.
            startPosition: 0,
            endPosition: beamLength,
        };
        if (beam.dbId) {
            await api.put(
                `/architect/designs/beams/${beam.dbId}`,
                payload
            );
        } else {
            await api.post('/architect/designs/beams', payload);
        }
    }
    for (const id of removedBeamIds) {
        await api.delete(`/architect/designs/beams/${id}`);
    }
};
    // SAVE STAIRCASES
    const saveStaircases = async () => {
        for (const stair of staircases) {
            const payload = {
                stairType: stair.type,
                length: Number(stair.length),
                width: Number(stair.width),
            };
            let staircaseId = stair.dbId;
            if (staircaseId) {
                await api.put(
                    `/architect/designs/staircases/${staircaseId}`,
                    payload
                );
            } else {
                const response = await api.post(
                    `/architect/designs/floors/${resolvedFirstFloorId}/staircases`,
                    payload
                );
                staircaseId =
                    read(
                        response.data?.staircase,
                        'StaircaseID',
                        'staircaseId'
                    ) ||
                    read(
                        response.data,
                        'StaircaseID',
                        'staircaseId'
                    );
            }
            if (!staircaseId) {
                throw new Error(
                    'The server did not return a staircase ID.'
                );
            }
            for (let index = 0; index < stair.flights.length; index++) {
                const flight = stair.flights[index];
                const flightPayload = {
                    flightNumber: index + 1,
                    steps: Number(flight.steps),
                    flightWidth: Number(flight.width),
                    landingLength:
                        stair.type === 'Straight'
                            ? null
                            : Number(flight.landingLength) || null,
                    landingWidth:
                        stair.type === 'Straight'
                            ? null
                            : Number(flight.landingWidth) || null,
                };
                if (flight.dbId) {
                    await api.put(
                        `/architect/designs/stair-flights/${flight.dbId}`,
                        flightPayload
                    );
                } else {
                    await api.post(
                        `/architect/designs/staircases/${staircaseId}/flights`,
                        flightPayload
                    );
                }
            }
        }
        for (const id of removedStaircaseIds) {
            await api.delete(
                `/architect/designs/staircases/${id}`
            );
        }
    };
    // NEXT
    const handleNext = async () => {
        setStatusNote('');
        if (!designId || !resolvedFirstFloorId || !floorIdVerified) {
            setStatusNote(
                'The First Floor ID could not be verified for this design. Return to Add Design and confirm the First Floor selection before saving.'
            );
            return;
        }
        if (!rooms.length) {
            setStatusNote(
                'Select at least one First Floor room.'
            );
            return;
        }
        try {
            setSaving(true);
            validate();
            const roomMap = await saveRooms();
            const wallMap = await saveWallsAndOpenings(roomMap, originalOpenings);
            await savePillars(roomMap, wallMap);
            await saveBeams(wallMap);
            await saveStaircases();
            navigate(
                '/architect/roof-slab-details',
                {
                    state: {
                        ...(state || {}),
                        firstFloorId: resolvedFirstFloorId,
                        firstFloor: {
                            wallHeight,
                            defaultThickness,
                            rooms,
                        },
                        firstFloorSaved: true,
                    },
                }
            );
        } catch (error) {
            console.error('First Floor save error:', error);
            setStatusNote(
                error.response?.data?.message ||
                error.message ||
                'Unable to save First Floor details.'
            );
        } finally {
            setSaving(false);
        }
    };
    if (loadingExisting) {
        return (
            <div className="flex min-h-[300px] items-center justify-center text-sm font-semibold text-slate-500">
                Loading saved First Floor details...
            </div>
        );
    }
    return (
        <div className="flex min-h-full flex-col gap-6 pb-2">
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,260px)_minmax(0,1fr)] xl:grid-cols-[minmax(0,285px)_minmax(0,1fr)]">
                {/* LEFT SIDE */}
                <div className="flex min-w-0 flex-col gap-5">
                    <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
                        <div className="flex items-center gap-2">
                            <Lock className="h-4 w-4 text-blue-600" />
                            <h2 className="text-sm font-bold text-slate-900">
                                First Floor Settings
                            </h2>
                        </div>
                        <div className="mt-3.5 grid grid-cols-2 gap-3">
                            <label className="min-w-0 text-[11px] text-slate-400">
                                <span className="flex items-center gap-1">
                                    <ArrowUpDown className="h-3 w-3" />
                                    Wall Height
                                </span>
                                <input
                                    type="number"
                                    min="0"
                                    value={wallHeight}
                                    onChange={(event) =>
                                        setWallHeight(event.target.value)
                                    }
                                    className="mt-1 h-9 w-full rounded-lg bg-slate-50 px-2 text-sm font-bold text-slate-900"
                                />
                            </label>
                            <label className="min-w-0 text-[11px] text-slate-400">
                                Default Wall Thickness
                                <select
                                    value={defaultThickness}
                                    onChange={(event) =>
                                        setDefaultThickness(event.target.value)
                                    }
                                    className="mt-1 h-9 w-full rounded-lg bg-slate-50 px-2 text-sm font-bold text-slate-900"
                                >
                                    <option value="">Select thickness</option>
                                    <option value={'9"'}>9"</option>
                                    <option value={'4.5"'}>4.5"</option>
                                </select>
                            </label>
                        </div>
                    </section>
                    <section className="space-y-2.5">
                        <div className="flex items-center gap-2 px-1">
                            <Home className="h-4 w-4 text-blue-600" />
                            <h2 className="text-sm font-bold text-slate-900">
                                Rooms Configuration
                            </h2>
                        </div>
                        <div className="space-y-2">
                            {rooms.map((room) => (
                                <button
                                    key={room.id}
                                    type="button"
                                    onClick={() =>
                                        setSelectedRoomId(room.id)
                                    }
                                    className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-sm ${
                                        room.id === activeRoom?.id
                                            ? 'border-blue-400 bg-sky-50 font-bold text-slate-900'
                                            : 'border-slate-200 bg-white font-semibold text-slate-700 hover:bg-slate-50'
                                    }`}
                                >
                                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[11px] text-white">
                                        {room.badge}
                                    </span>
                                    <span className="truncate">
                                        {room.name}
                                    </span>
                                </button>
                            ))}
                        </div>
                        {!rooms.length && (
                            <div className="rounded-xl border border-dashed p-4 text-center text-xs text-slate-500">
                                No First Floor rooms selected. Return to Add Design to select spaces.
                            </div>
                        )}
                    </section>
                </div>
                {/* RIGHT SIDE */}
                {activeRoom && (
                    <div className="min-w-0 space-y-5">
                        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                                Room Configuration: {activeRoom.name}
                            </h2>
                            {/* ROOM DIMENSIONS */}
                            <div className="mt-4">
                                <h3 className="text-sm font-bold text-slate-800">
                                    Room Dimensions
                                </h3>
                                <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    {['length', 'width'].map((field) => (
                                        <label
                                            key={field}
                                            className="flex h-11 items-center justify-between rounded-xl border border-slate-200 px-3.5 text-sm text-slate-500"
                                        >
                                            {field === 'length'
                                                ? 'Length'
                                                : 'Width'}
                                            <span className="flex items-center gap-2">
                                                <input
                                                    type="number"
                                                    min="0"
                                                    value={activeRoom[field]}
                                                    onChange={(event) =>
                                                        updateRoomDimension(
                                                            field,
                                                            event.target.value
                                                        )
                                                    }
                                                    className="w-16 text-right font-extrabold text-slate-900 outline-none"
                                                />
                                                ft
                                            </span>
                                        </label>
                                    ))}
                                </div>
                                {/* FOUR CORNER PILLARS */}
                                <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                                    <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                                        <input
                                            type="checkbox"
                                            checked={Boolean(
                                                activeRoom.cornerPillarsEnabled
                                            )}
                                            onChange={(event) =>
                                                toggleFourCornerPillars(
                                                    event.target.checked
                                                )
                                            }
                                            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                        />
                                        Pillars at all four corners
                                    </label>
                                    {activeRoom.cornerPillarsEnabled && (
                                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            <label className="text-[10px] font-medium text-slate-500">
                                                Corner pillar width (inches)
                                                <input
                                                    type="number"
                                                    min="1"
                                                    value={
                                                        activeRoom.cornerPillarWidth ?? ''
                                                    }
                                                    onChange={(event) =>
                                                        updateCornerPillarDimension(
                                                            'cornerPillarWidth',
                                                            event.target.value
                                                        )
                                                    }
                                                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 outline-none focus:border-blue-400"
                                                />
                                            </label>
                                            <label className="text-[10px] font-medium text-slate-500">
                                                Corner pillar depth (inches)
                                                <input
                                                    type="number"
                                                    min="1"
                                                    value={
                                                        activeRoom.cornerPillarDepth ?? ''
                                                    }
                                                    onChange={(event) =>
                                                        updateCornerPillarDimension(
                                                            'cornerPillarDepth',
                                                            event.target.value
                                                        )
                                                    }
                                                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 outline-none focus:border-blue-400"
                                                />
                                            </label>
                                        </div>
                                    )}
                                </div>
                            </div>
                            {/* WALLS */}
                            <div className="mt-6">
                                <h3 className="text-sm font-bold text-slate-800">
                                    Walls &amp; Openings
                                </h3>
                                <div className="mt-3 flex flex-col gap-3">
                                    {activeRoom.walls
                                        .slice()
                                        .sort(
                                            (a, b) =>
                                                WALL_CODES.indexOf(a.code) -
                                                WALL_CODES.indexOf(b.code)
                                        )
                                        .map((wall) => (
                                            <WallOpeningRow
                                                key={wall.id}
                                                wall={wall}
                                                room={activeRoom}
                                                availableRooms={availableRooms.filter(
                                                    (item) => item.id !== activeRoom.id
                                                )}
                                                availableWallCodes={WALL_CODES}
                                                onToggleOption={handleToggleWallOption}
                                                onChangeSharedWith={handleChangeSharedWith}
                                                onChangeSharedWithWall={handleChangeSharedWithWall}
                                                onChangeSharedWithRooms={handleChangeSharedWithRooms}
                                                onChangeSharedLength={handleChangeSharedLength}
                                                onChangeOpenWall={handleChangeOpenWall}
                                                onChangeLength={handleChangeWallLength}
                                                onChangeOpening={handleChangeOpening}
                                                pillars={pillars}
                                                setPillars={setPillars}
                                                beams={beams}
                                                setBeams={setBeams}
                                                // Keep your existing onRemovePillar and onRemoveBeam callbacks here.
                                            />
                                        ))}
                                </div>
                            </div>
                        </section>
                        {/* STAIRCASES */}
                        <StaircaseConfiguration
                            staircases={staircases}
                            setStaircases={setStaircases}
                            onRemove={(item) => {
                                if (item.dbId) {
                                    setRemovedStaircaseIds((previous) =>
                                        previous.includes(item.dbId)
                                            ? previous
                                            : [...previous, item.dbId]
                                    );
                                }
                                setStaircases((previous) =>
                                    previous.filter(
                                        (stair) => stair.id !== item.id
                                    )
                                );
                            }}
                        />
                    </div>
                )}
            </div>
            {/* STATUS */}
            {statusNote && (
                <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                >
                    {statusNote}
                </div>
            )}
            {/* NAVIGATION */}
            <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-4">
                <button
                    type="button"
                    onClick={() =>
                        navigate('/architect/ground-floor-dimensions', { state })
                    }
                    disabled={saving}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                </button>
                <button
                    type="button"
                    onClick={handleNext}
                    disabled={saving || !rooms.length}
                    className="inline-flex h-10 min-w-[116px] items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-6 text-sm font-bold text-white hover:bg-amber-500 disabled:opacity-60"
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

