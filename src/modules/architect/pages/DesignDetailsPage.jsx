
import { useEffect, useState } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import {
    Wrench,
    LoaderCircle,
    AlertCircle,
    RefreshCw,
} from 'lucide-react';

import api from '../../../services/api';
import FloorPlanBoqCard from '../../../components/architect/FloorPlanBoqCard';

function getValue(row, ...keys) {
    if (!row) return undefined;

    for (const key of keys) {
        const actualKey = Object.keys(row).find(
            (item) => item.toLowerCase() === key.toLowerCase()
        );

        if (
            actualKey &&
            row[actualKey] !== null &&
            row[actualKey] !== undefined
        ) {
            return row[actualKey];
        }
    }

    return undefined;
}

function getFileId(file) {
    const value = getValue(file, 'FileID', 'fileId', 'id');
    const number = Number(value);

    return Number.isInteger(number) && number > 0 ? number : 0;
}

// Select the newest file using UploadedAt, with FileID as fallback.
function getLatestFile(files) {
    if (!files.length) return null;

    return [...files].sort((a, b) => {
        const dateA = new Date(
            getValue(a, 'UploadedAt', 'uploadedAt') || 0
        ).getTime();

        const dateB = new Date(
            getValue(b, 'UploadedAt', 'uploadedAt') || 0
        ).getTime();

        if (
            Number.isFinite(dateA) &&
            Number.isFinite(dateB) &&
            dateA !== dateB
        ) {
            return dateB - dateA;
        }

        return getFileId(b) - getFileId(a);
    })[0];
}

function formatQuantity(value) {
    if (value === null || value === undefined) return '';
    return Number(value).toLocaleString('en-US');
}

function DarkHouseBadgeGraphic() {
    return (
        <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 p-2 sm:h-[68px] sm:w-24">
            <svg
                viewBox="0 0 96 68"
                className="h-full w-full"
                aria-hidden="true"
            >
                <path
                    d="M12 32L48 10L84 32"
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <rect
                    x="20"
                    y="30"
                    width="56"
                    height="28"
                    rx="4"
                    fill="#1e293b"
                />
                <rect
                    x="28"
                    y="37"
                    width="16"
                    height="12"
                    rx="2"
                    fill="#f59e0b"
                    opacity="0.85"
                />
                <rect
                    x="52"
                    y="37"
                    width="16"
                    height="21"
                    rx="2"
                    fill="#334155"
                />
            </svg>
        </div>
    );
}

export default function DesignDetailsPage() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const params = useParams();

    const designId = state?.designId || state?.id || params.designId;

    const [designData, setDesignData] = useState(null);
    const [boqData, setBoqData] = useState(null);

    const [floorPlanImages, setFloorPlanImages] = useState({
        ground: null,
        first: null,
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchDesignDetails = async () => {
        if (!designId) {
            setError(
                'Design ID is missing. Please open this page from My Designs.'
            );
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError('');

            const [detailsResponse, boqResponse] = await Promise.all([
                api.get(`/architect/designs/${designId}`),
                api.get(`/architect/designs/${designId}/boq`),
            ]);

            if (!detailsResponse.data?.success) {
                throw new Error(
                    detailsResponse.data?.message ||
                    'Unable to retrieve design details.'
                );
            }

            if (!boqResponse.data?.success) {
                throw new Error(
                    boqResponse.data?.message ||
                    'Unable to retrieve design BOQ.'
                );
            }

            setDesignData(detailsResponse.data);
            setBoqData(boqResponse.data);
        } catch (err) {
            console.error('Design details error:', err);

            setError(
                err.response?.data?.message ||
                err.message ||
                'Unable to load design details. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDesignDetails();
    }, [designId]);

    // Load the latest Ground and First Floor Plan images.
    useEffect(() => {
        let cancelled = false;
        const createdUrls = [];

        setFloorPlanImages({
            ground: null,
            first: null,
        });

        const loadFloorPlanImage = async (file) => {
            if (!file) return null;

            const fileId = getFileId(file);

            if (!fileId) return null;

            const fileType = String(
                getValue(file, 'FileType', 'fileType') || ''
            ).toLowerCase();

            // PDFs cannot be displayed as ordinary image previews.
            if (fileType.includes('pdf')) return null;

            try {
                const response = await api.get(
                    `/architect/files/${fileId}/download?inline=true`,
                    {
                        responseType: 'blob',
                    }
                );

                const objectUrl = URL.createObjectURL(response.data);

                createdUrls.push(objectUrl);

                return objectUrl;
            } catch (err) {
                console.error(
                    `Unable to load floor plan image ${fileId}:`,
                    err
                );

                return null;
            }
        };

        const loadImages = async () => {
            if (!designData) return;

            const files = designData.files || [];

            const floorPlanFiles = files.filter((file) => {
                const purpose = getValue(
                    file,
                    'FilePurpose',
                    'purpose'
                );

                return String(purpose || '').toLowerCase() === 'floorplan';
            });

            const groundFloorFiles = floorPlanFiles.filter(
                (file) =>
                    Number(getValue(file, 'FloorNumber')) === 0
            );

            const firstFloorFiles = floorPlanFiles.filter(
                (file) =>
                    Number(getValue(file, 'FloorNumber')) === 1
            );

            const groundFloorFile = getLatestFile(groundFloorFiles);
            const firstFloorFile = getLatestFile(firstFloorFiles);

            const [groundImage, firstImage] = await Promise.all([
                loadFloorPlanImage(groundFloorFile),
                loadFloorPlanImage(firstFloorFile),
            ]);

            if (cancelled) {
                createdUrls.forEach((url) =>
                    URL.revokeObjectURL(url)
                );
                return;
            }

            setFloorPlanImages({
                ground: groundImage,
                first: firstImage,
            });
        };

        loadImages();

        return () => {
            cancelled = true;

            createdUrls.forEach((url) =>
                URL.revokeObjectURL(url)
            );
        };
    }, [designData]);

    const convertBoqItems = (items = []) => {
        return items.map((item) => ({
            material:
                getValue(item, 'material', 'MaterialName') || 'Material',
            qty: formatQuantity(
                getValue(item, 'quantity', 'RequiredQuantity')
            ),
            unit: getValue(item, 'unit', 'Unit') || '',
        }));
    };

    if (loading) {
        return (
            <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3">
                <LoaderCircle className="h-9 w-9 animate-spin text-blue-600" />
                <p className="text-sm font-semibold text-slate-500">
                    Loading design details...
                </p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex min-h-[55vh] items-center justify-center px-4">
                <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500">
                        <AlertCircle className="h-6 w-6" />
                    </div>

                    <h2 className="mt-4 text-base font-extrabold text-slate-900">
                        Unable to Load Design
                    </h2>

                    <p className="mt-2 break-words text-sm leading-6 text-slate-500">
                        {error}
                    </p>

                    <button
                        type="button"
                        onClick={fetchDesignDetails}
                        className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-xs font-bold text-white transition hover:bg-blue-700"
                    >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    const design = designData?.design || {};
    const floors = designData?.floors || [];

    const designTitle =
        getValue(design, 'DesignName', 'designName') ||
        state?.designName ||
        'Untitled Design';

    const length = getValue(design, 'Length', 'length');
    const width = getValue(design, 'Width', 'width');

    const dimensions =
        length !== undefined && width !== undefined
            ? `${length} ft x ${width} ft`
            : state?.dimension || 'Dimensions not specified';

    // These values are passed to AddDesignPage.
    const plotSize =
        getValue(design, 'PlotName', 'plotName') ||
        state?.plotSize ||
        '';

    const dimensionId =
        getValue(design, 'DimensionID', 'dimensionId') ||
        state?.dimensionId ||
        null;

    const groundFloorItems = convertBoqItems(
        boqData?.boq?.groundFloor || []
    );

    const firstFloorItems = convertBoqItems(
        boqData?.boq?.firstFloor || []
    );

    const floorsLabel = `${floors.length} ${
        floors.length === 1 ? 'Floor' : 'Floors'
    }`;

    const handleEditProject = () => {
        navigate('/architect/add-design', {
            state: {
                designId,
                designName: designTitle,
                dimension: dimensions,
                dimensionId,
                plotSize,
                floorsLabel,
            },
        });
    };

    return (
        <div className="flex min-h-full flex-col justify-between gap-6 pb-2">
            <div className="space-y-5">
                {/* TOP HOUSE SUMMARY BANNER */}
                <section className="flex items-center gap-4 rounded-2xl border border-slate-200/75 bg-white p-4 shadow-2xs sm:p-5">
                    <DarkHouseBadgeGraphic />

                    <div className="min-w-0 flex-1">
                        <h2 className="break-words text-base font-extrabold text-slate-900 sm:text-lg">
                            {designTitle}
                        </h2>

                        <p className="mt-0.5 break-words text-xs text-slate-400">
                            {dimensions}
                        </p>

                        <div className="mt-2">
                            <span className="inline-flex items-center rounded-md bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-600">
                                {floorsLabel}
                            </span>
                        </div>
                    </div>
                </section>

                {/* FLOOR PLAN & BOQ CARDS */}
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                    <FloorPlanBoqCard
                        cardTitle="Ground Floor Plan & BOQ"
                        boqTitle="Ground Floor BOQ"
                        variant="ground"
                        items={groundFloorItems}
                        imageUrl={floorPlanImages.ground}
                    />

                    <FloorPlanBoqCard
                        cardTitle="First Floor Plan & BOQ"
                        boqTitle="First Floor BOQ"
                        variant="first"
                        items={firstFloorItems}
                        imageUrl={floorPlanImages.first}
                    />
                </div>
            </div>

            {/* BOTTOM RIGHT EDIT PROJECT BUTTON */}
            <div className="flex items-center justify-end border-t border-slate-200/80 pt-4">
                <button
                    type="button"
                    onClick={handleEditProject}
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 text-xs font-bold text-white shadow-xs transition hover:bg-amber-500 sm:text-sm"
                >
                    <Wrench className="h-3.5 w-3.5 shrink-0" />
                    <span className="break-words">Edit Project</span>
                </button>
            </div>
        </div>
    );
}
