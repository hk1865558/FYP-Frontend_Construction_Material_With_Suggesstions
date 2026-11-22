
import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowRight, ArrowLeft } from 'lucide-react';

import FloorRoofSlabCard from '../../../components/architect/FloorRoofSlabCard';
import api from '../../../services/api';

const DEFAULT_FLOOR_SLAB = {
    length: 0,
    width: 0,
    steelDiameter: '16',
    slabThickness: 5,
    steelSpacing: 6,
};

const getFloorSlabData = (savedData, designDimensions) => ({
    // Previously saved slab dimensions take priority.
    // Otherwise, use the selected design's actual plot dimensions.
    length:
        savedData?.length != null
            ? Number(savedData.length)
            : Number(designDimensions?.length ?? 0),

    width:
        savedData?.width != null
            ? Number(savedData.width)
            : Number(designDimensions?.width ?? 0),

    steelDiameter: String(
        savedData?.steelDiameter ?? DEFAULT_FLOOR_SLAB.steelDiameter
    ),

    slabThickness:
        savedData?.slabThickness ?? DEFAULT_FLOOR_SLAB.slabThickness,

    steelSpacing:
        savedData?.steelSpacing ?? DEFAULT_FLOOR_SLAB.steelSpacing,
});

export default function RoofSlabDetailsPage() {
    const navigate = useNavigate();
    const { state } = useLocation();

    const designId = state?.designId || state?.id;

    const [groundFloorSlab, setGroundFloorSlab] = useState({
        ...DEFAULT_FLOOR_SLAB,
    });

    const [firstFloorSlab, setFirstFloorSlab] = useState({
        ...DEFAULT_FLOOR_SLAB,
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [statusNote, setStatusNote] = useState('');
    const [statusType, setStatusType] = useState('info');

    // Load actual plot dimensions and saved roof slab details.
    useEffect(() => {
        let isMounted = true;

        const fetchRoofSlabs = async () => {
            if (!designId) {
                setStatusNote(
                    'Design ID is missing. Please return to the design setup page.'
                );
                setStatusType('error');
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setStatusNote('');

                const response = await api.get(
                    `/architect/designs/${designId}/roof-slabs`
                );

                const data = response.data;

                if (!isMounted) return;

                const designDimensions = data?.designDimensions;

                if (
                    !designDimensions ||
                    !Number.isFinite(Number(designDimensions.length)) ||
                    !Number.isFinite(Number(designDimensions.width)) ||
                    Number(designDimensions.length) <= 0 ||
                    Number(designDimensions.width) <= 0
                ) {
                    throw new Error(
                        'Valid plot dimensions were not returned by the server.'
                    );
                }

                const groundFloor = data?.roofSlab?.groundFloor;
                const firstFloor = data?.roofSlab?.firstFloor;

                if (!groundFloor || !firstFloor) {
                    throw new Error(
                        'Ground floor or first floor details were not returned.'
                    );
                }

                setGroundFloorSlab(
                    getFloorSlabData(
                        groundFloor,
                        designDimensions
                    )
                );

                setFirstFloorSlab(
                    getFloorSlabData(
                        firstFloor,
                        designDimensions
                    )
                );

            } catch (error) {
                if (!isMounted) return;

                console.error(
                    'Error loading roof slab details:',
                    error
                );

                setStatusNote(
                    error.response?.data?.message ||
                    error.message ||
                    'Unable to load saved roof slab details.'
                );

                setStatusType('error');

            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchRoofSlabs();

        return () => {
            isMounted = false;
        };
    }, [designId]);

    // Update individual floor fields.
    const updateFloorField = (floor, field, rawValue) => {
        const setter =
            floor === 'ground'
                ? setGroundFloorSlab
                : setFirstFloorSlab;

        const value =
            field === 'steelDiameter'
                ? rawValue
                : Number.isNaN(Number(rawValue))
                  ? 0
                  : Math.max(0, Number(rawValue));

        setter((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    // Save both floors before navigating to BOQ.
    const handleNext = async () => {
        if (!designId) {
            setStatusNote(
                'Design ID is missing. Cannot save roof slab details.'
            );
            setStatusType('error');
            return;
        }

        try {
            setSaving(true);
            setStatusNote('');

            await api.put(
                `/architect/designs/${designId}/roof-slabs`,
                {
                    groundFloor: groundFloorSlab,
                    firstFloor: firstFloorSlab,
                }
            );

            navigate('/architect/house-construction-boq', {
                state: {
                    ...(state || {}),
                    designId,
                },
            });

        } catch (error) {
            console.error(
                'Error saving roof slab details:',
                error
            );

            setStatusNote(
                error.response?.data?.message ||
                'Unable to save roof slab details. Please try again.'
            );

            setStatusType('error');

        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="flex min-h-full flex-col justify-between gap-6 pb-2">

            <div>
                <p className="mb-4 text-xs text-slate-400 sm:text-sm">
                    Add the structural details as per your engineer&apos;s specifications.
                </p>

                {loading ? (
                    <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-slate-200 bg-white">
                        <div className="flex flex-col items-center gap-3">
                            <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-amber-400" />

                            <p className="text-sm font-medium text-slate-500">
                                Loading roof slab details...
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">

                        <FloorRoofSlabCard
                            floorTitle="Ground Floor"
                            data={groundFloorSlab}
                            onChangeField={(field, value) =>
                                updateFloorField(
                                    'ground',
                                    field,
                                    value
                                )
                            }
                        />

                        <FloorRoofSlabCard
                            floorTitle="First Floor"
                            data={firstFloorSlab}
                            onChangeField={(field, value) =>
                                updateFloorField(
                                    'first',
                                    field,
                                    value
                                )
                            }
                        />

                    </div>
                )}
            </div>

            {statusNote && (
                <div
                    className={`rounded-xl border px-4 py-2.5 text-xs font-medium sm:text-sm ${
                        statusType === 'error'
                            ? 'border-red-200 bg-red-50 text-red-700'
                            : statusType === 'success'
                              ? 'border-green-200 bg-green-50 text-green-700'
                              : 'border-blue-200 bg-blue-50/80 text-blue-900'
                    }`}
                >
                    {statusNote}
                </div>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-slate-200/80 pt-4">

                <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                        navigate(
                            '/architect/first-floor-dimensions',
                            { state }
                        )
                    }
                    className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                </button>

                <button
                    type="button"
                    disabled={loading || saving || !designId}
                    onClick={handleNext}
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
