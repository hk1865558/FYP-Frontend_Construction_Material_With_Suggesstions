
import {
    Building2,
    CalendarDays,
    Layers3,
    Ruler,
    ChevronRight,
} from 'lucide-react';

export default function CustomerProjectCard({
    project,
    onClick,
}) {
    const formatDate = (date) => {
        if (!date) return 'Not available';

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return 'Not available';
        }

        return parsedDate.toLocaleDateString('en-PK', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    };

    const status = project?.projectStatus || 'In Progress';

    return (
        <button
            type="button"
            onClick={() => onClick?.(project)}
            className="w-full rounded-2xl border border-gray-100 bg-white p-4 text-left shadow-sm transition hover:border-blue-200 hover:shadow-md"
        >
            <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <Building2 size={25} />
                    </div>

                    <div className="min-w-0">
                        <h3 className="truncate font-semibold text-gray-900">
                            {project?.projectName || 'Untitled Project'}
                        </h3>

                        <p className="mt-1 truncate text-xs text-gray-500">
                            {project?.designName || 'House Design'}
                        </p>
                    </div>
                </div>

                <ChevronRight
                    size={20}
                    className="shrink-0 text-gray-400"
                />
            </div>

            <div className="my-4 flex flex-wrap gap-x-5 gap-y-3">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Layers3 size={16} className="text-blue-500" />
                    <span>
                        {project?.totalFloors ?? 0} Floors
                    </span>
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Ruler size={16} className="text-blue-500" />
                    <span>
                        {project?.areaSqFt != null
                            ? `${project.areaSqFt} sq ft`
                            : 'Area unavailable'}
                    </span>
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                    <CalendarDays size={15} />
                    <span>
                        Updated {formatDate(
                            project?.updatedAt || project?.createdAt
                        )}
                    </span>
                </div>

                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                    {status}
                </span>
            </div>
        </button>
    );
}
