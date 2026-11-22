
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Check,
    ExternalLink,
    Plus,
    AlertCircle,
    LoaderCircle,
} from 'lucide-react';

import publishedHouseImage from '../../../assets/ahero.png';
import api from '../../../services/api';

export default function DesignPublishedPage() {
    const navigate = useNavigate();
    const { state } = useLocation();

    const designId = state?.designId || state?.id;
    const requestStarted = useRef(false);

    const [publishStatus, setPublishStatus] = useState('loading');
    const [publishMessage, setPublishMessage] = useState(
        'Checking your design status...'
    );

    const projectName =
        state?.projectName || state?.designName || 'House Design';

    const dimensions = state?.dimension || 'Not provided';
    const floors = state?.floorsLabel || 'Not provided';
    const totalRooms = state?.totalRooms ?? 'Not provided';

    const previewImg = state?.elevationImage || publishedHouseImage;

    // Check the actual publication status returned by the backend.
    const verifyPublishedStatus = async () => {
        const response = await api.get(
            `/architect/designs/${designId}`,
            { timeout: 10000 }
        );

        const design = response.data?.design;

        const published =
            design?.IsPublished === true ||
            design?.IsPublished === 1 ||
            design?.IsPublished === '1' ||
            design?.isPublished === true ||
            design?.isPublished === 1 ||
            design?.isPublished === '1';

        return published;
    };

    const publishDesign = async () => {
        if (!designId || !Number.isInteger(Number(designId)) ||
            Number(designId) <= 0) {
            setPublishStatus('error');
            setPublishMessage(
                'Design ID is missing or invalid. Return to the preview page and try again.'
            );
            return;
        }

        setPublishStatus('loading');
        setPublishMessage('Checking your design status...');

        try {
            // FIRST: Check whether the design is already published.
            const alreadyPublished = await verifyPublishedStatus();

            if (alreadyPublished) {
                setPublishStatus('success');
                setPublishMessage('Your design is already published.');
                return;
            }

            // SECOND: Publish only if it is not already published.
            setPublishMessage('Publishing your house design...');

            try {
                await api.patch(
                    `/architect/designs/${designId}/publish`,
                    {},
                    { timeout: 15000 }
                );
            } catch (publishError) {
                console.error(
                    'Publish request error:',
                    publishError.response?.data || publishError
                );

                // The database may have been updated even if the
                // publish request did not return a response.
            }

            // THIRD: Verify the final status from the database.
            setPublishMessage('Verifying publication status...');

            const isPublished = await verifyPublishedStatus();

            if (isPublished) {
                setPublishStatus('success');
                setPublishMessage(
                    'Your house design has been published successfully.'
                );
            } else {
                setPublishStatus('error');
                setPublishMessage(
                    'The design is not published yet. Please try again.'
                );
            }
        } catch (error) {
            console.error(
                'Publication verification error:',
                error.response?.data || error
            );

            setPublishStatus('error');
            setPublishMessage(
                error.response?.data?.message ||
                'Unable to verify publication status. Please check your backend connection.'
            );
        }
    };

    useEffect(() => {
        if (requestStarted.current) return;

        requestStarted.current = true;
        publishDesign();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [designId]);

    const detailsList = [
        { label: 'Project Name:', value: projectName },
        { label: 'Dimensions:', value: dimensions },
        { label: 'Floors:', value: floors },
        { label: 'Total Rooms:', value: totalRooms },
        {
            label: 'Status:',
            value:
                publishStatus === 'success'
                    ? 'Live and Customer-Facing'
                    : publishStatus === 'loading'
                        ? 'Publishing...'
                        : 'Not Published',
        },
    ];

    const handleRetry = () => {
        if (publishStatus === 'loading') return;
        publishDesign();
    };

    return (
        <div className="flex min-h-full flex-col gap-5 pb-4">
            <p className="break-words text-xs text-slate-400 sm:text-sm">
                {publishStatus === 'success'
                    ? 'Your house design is now available for customers.'
                    : publishStatus === 'loading'
                        ? 'Your house design is being submitted for publication.'
                        : 'Your house design has not been published yet.'}
            </p>

            <section className="rounded-2xl border border-slate-200/75 bg-white p-4 shadow-2xs sm:p-6">
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">

                    {/* HOUSE IMAGE */}
                    <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100">
                        <img
                            src={previewImg}
                            alt={projectName}
                            className="h-56 w-full object-cover object-center sm:h-72 lg:h-[340px]"
                        />
                    </div>

                    {/* DESIGN DETAILS */}
                    <div className="flex min-w-0 flex-col justify-between">
                        <div>
                            <h2 className="break-words text-base font-extrabold text-slate-900 sm:text-lg">
                                Design Details
                            </h2>

                            <dl className="mt-3.5 space-y-2.5">
                                {detailsList.map((row) => (
                                    <div
                                        key={row.label}
                                        className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs sm:text-sm"
                                    >
                                        <dt className="break-words font-medium text-slate-400">
                                            {row.label}
                                        </dt>

                                        <dd className="break-words font-bold text-slate-900">
                                            {row.value}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </div>

                        {/* LOADING */}
                        {publishStatus === 'loading' && (
                            <div className="mt-5 flex items-center justify-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3.5 text-blue-700">
                                <LoaderCircle className="h-5 w-5 shrink-0 animate-spin" />

                                <span className="break-words text-xs font-bold sm:text-sm">
                                    {publishMessage}
                                </span>
                            </div>
                        )}

                        {/* SUCCESS */}
                        {publishStatus === 'success' && (
                            <div className="mt-5 flex items-center justify-center gap-2.5 rounded-xl border border-emerald-200/75 bg-emerald-50/75 px-4 py-3.5 text-emerald-700">
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                                    <Check
                                        className="h-3.5 w-3.5"
                                        strokeWidth={3}
                                    />
                                </span>

                                <span className="break-words text-xs font-extrabold sm:text-sm">
                                    Design Published Successfully!
                                </span>
                            </div>
                        )}

                        {/* ERROR */}
                        {publishStatus === 'error' && (
                            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-red-700">
                                <div className="flex items-start gap-2.5">
                                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

                                    <p className="break-words text-xs font-semibold sm:text-sm">
                                        {publishMessage}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleRetry}
                                    className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-red-700"
                                >
                                    Try Again
                                </button>
                            </div>
                        )}

                        {/* ACTION BUTTONS */}
                        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <button
                                type="button"
                                disabled={publishStatus !== 'success'}
                                onClick={() =>
                                    navigate('/architect/my-designs')
                                }
                                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-bold text-white shadow-2xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 sm:text-sm"
                            >
                                <span>View My Designs</span>
                                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                            </button>

                            <button
                                type="button"
                                disabled={publishStatus !== 'success'}
                                onClick={() =>
                                    navigate('/architect/add-design')
                                }
                                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-bold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                            >
                                <Plus className="h-4 w-4 shrink-0 text-slate-700" />
                                <span>Create Another Project</span>
                            </button>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
