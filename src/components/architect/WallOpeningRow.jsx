
import { Link2, Home, ArrowLeftRight } from 'lucide-react';

export default function WallOpeningRow({
    wall,
    availableRooms = [],
    availableWallCodes = ['W1', 'W2', 'W3', 'W4'],
    onToggleOption,
    onChangeSharedWith,
    onChangeSharedWithWall,
    onChangeLength,
}) {
    return (
        <div
            className={`rounded-xl border px-3.5 py-3 transition ${
                wall.sharedWall
                    ? 'border-blue-200/90 bg-sky-50/75'
                    : 'border-slate-200/80 bg-white'
            }`}
        >
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-3 sm:gap-5">
                    <span className="w-7 shrink-0 text-xs font-extrabold text-slate-900 sm:text-sm">
                        {wall.code}
                    </span>

                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600 select-none">
                        <input
                            type="checkbox"
                            checked={Boolean(wall.door)}
                            onChange={() => onToggleOption(wall.id, 'door')}
                            className="h-3.5 w-3.5 cursor-pointer rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span>Door</span>
                    </label>

                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600 select-none">
                        <input
                            type="checkbox"
                            checked={Boolean(wall.window)}
                            onChange={() => onToggleOption(wall.id, 'window')}
                            className="h-3.5 w-3.5 cursor-pointer rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span>Window</span>
                    </label>

                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-700 select-none">
                        <input
                            type="checkbox"
                            checked={Boolean(wall.sharedWall)}
                            onChange={() => onToggleOption(wall.id, 'sharedWall')}
                            className="h-3.5 w-3.5 cursor-pointer rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className={wall.sharedWall ? 'font-semibold text-blue-900' : ''}>
                            Shared Wall
                        </span>
                    </label>
                </div>

                <div className="flex shrink-0 items-center justify-end gap-1.5 rounded-lg border border-slate-200/90 bg-slate-50/80 px-2.5 py-1 text-xs text-slate-500">
                    <span>Length:</span>
                    <input
                        type="number"
                        min="1"
                        max="200"
                        value={wall.length}
                        onChange={(e) => onChangeLength(wall.id, e.target.value)}
                        aria-label={`${wall.code} length in feet`}
                        className="w-11 bg-transparent text-right font-bold text-slate-800 focus:outline-none"
                    />
                    <span className="text-[11px] text-slate-400">ft</span>
                </div>
            </div>

            {wall.sharedWall && (
                <div className="mt-3 space-y-2 border-t border-blue-200/60 pt-2.5">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div>
                            <label className="mb-1 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600">
                                <Link2 className="h-3.5 w-3.5" />
                                Shared With Room
                            </label>

                            <div className="relative">
                                <Home className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                                <select
                                    value={wall.sharedWith || ''}
                                    onChange={(e) =>
                                        onChangeSharedWith(wall.id, e.target.value)
                                    }
                                    aria-label={`${wall.code} shared with room`}
                                    className="h-9 w-full cursor-pointer rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none"
                                >
                                    <option value="">Select room</option>
                                    {availableRooms.map((roomName) => (
                                        <option key={roomName} value={roomName}>
                                            {roomName}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="mb-1 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600">
                                <ArrowLeftRight className="h-3.5 w-3.5" />
                                Partner Room Wall
                            </label>

                            <select
                                value={wall.sharedWithWall || ''}
                                onChange={(e) =>
                                    onChangeSharedWithWall(wall.id, e.target.value)
                                }
                                disabled={!wall.sharedWith}
                                aria-label={`${wall.code} partner room wall`}
                                className="h-9 w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                            >
                                <option value="">Select wall</option>
                                {availableWallCodes.map((wallCode) => (
                                    <option key={wallCode} value={wallCode}>
                                        {wallCode}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {wall.sharedWith && wall.sharedWithWall && (
                        <p className="text-[11px] font-medium text-blue-700">
                            {wall.code} is shared with {wall.sharedWith} ({wall.sharedWithWall}).
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
