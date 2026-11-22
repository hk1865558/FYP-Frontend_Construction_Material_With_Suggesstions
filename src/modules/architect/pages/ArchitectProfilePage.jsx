
import { useEffect, useState } from 'react';
import {
    HardHat,
    Mail,
    Phone,
    GraduationCap,
    MapPin,
    Save,
    RefreshCw,
    LockKeyhole,
    KeyRound,
    ShieldCheck,
} from 'lucide-react';

import api from '../../../services/api';

export default function ArchitectProfilePage() {
    // ==========================================
    // PROFILE STATE
    // ==========================================

    const [profile, setProfile] = useState(null);

    const [formData, setFormData] = useState({
        qualification: '',
        officeAddress: '',
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // ==========================================
    // PASSWORD STATE
    // ==========================================

    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    });

    const [passwordSaving, setPasswordSaving] = useState(false);
    const [passwordError, setPasswordError] = useState('');
    const [passwordSuccess, setPasswordSuccess] = useState('');

    // ==========================================
    // FETCH PROFILE
    // ==========================================

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await api.get('/architect/profile');

            if (!response.data?.success || !response.data?.profile) {
                throw new Error(
                    response.data?.message ||
                    'Unable to load architect profile.'
                );
            }

            const data = response.data.profile;

            setProfile({
                name: data.FullName || data.fullName || 'Architect',
                email: data.Email || data.email || '',
                phone: data.Phone || data.phone || '',
                architectId: data.ArchitectID || data.architectId || '',
            });

            setFormData({
                qualification:
                    data.Qualification || data.qualification || '',
                officeAddress:
                    data.OfficeAddress || data.officeAddress || '',
            });

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Unable to retrieve your profile. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    // ==========================================
    // PROFILE FORM HANDLER
    // ==========================================

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

        setSuccess('');
        setError('');
    };

    // ==========================================
    // SAVE PROFILE
    // ==========================================

    const handleSave = async (e) => {
        e.preventDefault();

        if (formData.qualification.trim().length > 150) {
            setError('Qualification cannot exceed 150 characters.');
            return;
        }

        if (formData.officeAddress.trim().length > 300) {
            setError('Office address cannot exceed 300 characters.');
            return;
        }

        try {
            setSaving(true);
            setError('');
            setSuccess('');

            const response = await api.put('/architect/profile', {
                qualification: formData.qualification.trim(),
                officeAddress: formData.officeAddress.trim(),
            });

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || 'Unable to save profile.'
                );
            }

            setSuccess(
                response.data.message || 'Profile updated successfully.'
            );

            await fetchProfile();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Unable to update your profile. Please try again.'
            );
        } finally {
            setSaving(false);
        }
    };

    // ==========================================
    // PASSWORD FORM HANDLER
    // ==========================================

    const handlePasswordInput = (e) => {
        const { name, value } = e.target;

        setPasswordData((prev) => ({
            ...prev,
            [name]: value,
        }));

        setPasswordError('');
        setPasswordSuccess('');
    };

    // ==========================================
    // CHANGE PASSWORD
    // ==========================================

    const handlePasswordChange = async (e) => {
        e.preventDefault();

        setPasswordError('');
        setPasswordSuccess('');

        const {
            currentPassword,
            newPassword,
            confirmPassword,
        } = passwordData;

        if (!currentPassword || !newPassword || !confirmPassword) {
            setPasswordError('Please complete all password fields.');
            return;
        }

        if (newPassword.length < 8) {
            setPasswordError(
                'New password must contain at least 8 characters.'
            );
            return;
        }

        const passwordPattern =
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/;

        if (!passwordPattern.test(newPassword)) {
            setPasswordError(
                'Password must contain uppercase, lowercase, a number, and a special character.'
            );
            return;
        }

        if (newPassword !== confirmPassword) {
            setPasswordError(
                'New password and confirmation do not match.'
            );
            return;
        }

        try {
            setPasswordSaving(true);

            const response = await api.put(
                '/auth/change-password',
                passwordData
            );

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message ||
                    'Unable to change password.'
                );
            }

            setPasswordSuccess(
                response.data.message ||
                'Password changed successfully.'
            );

            setPasswordData({
                currentPassword: '',
                newPassword: '',
                confirmPassword: '',
            });

        } catch (err) {
            setPasswordError(
                err.response?.data?.message ||
                err.message ||
                'Unable to change password. Please try again.'
            );
        } finally {
            setPasswordSaving(false);
        }
    };

    // ==========================================
    // LOADING SCREEN
    // ==========================================

    if (loading) {
        return (
            <div className="flex min-h-[350px] items-center justify-center">
                <div className="text-center">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-700" />

                    <p className="mt-4 text-sm font-medium text-slate-500">
                        Loading your profile...
                    </p>
                </div>
            </div>
        );
    }

    // ==========================================
    // PROFILE ERROR SCREEN
    // ==========================================

    if (!profile) {
        return (
            <div className="rounded-2xl border border-rose-200 bg-white p-6 text-center">
                <p className="text-sm font-semibold text-rose-600">
                    {error || 'Unable to load your profile.'}
                </p>

                <button
                    type="button"
                    onClick={fetchProfile}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
                >
                    <RefreshCw className="h-4 w-4" />
                    Try Again
                </button>
            </div>
        );
    }

    // ==========================================
    // MAIN PROFILE PAGE
    // ==========================================

    return (
        <div className="flex min-h-full flex-col gap-5 pb-4">

            {/* ==========================================
                PROFILE INFORMATION
            ========================================== */}

            <section className="rounded-2xl border border-slate-200/75 bg-white px-4 py-8 shadow-2xs sm:px-8 sm:py-10">

                {/* PROFILE HEADER */}

                <div className="flex flex-col items-center text-center">

                    <div className="flex h-24 w-24 items-center justify-center rounded-full border border-slate-200 bg-sky-50 text-amber-500 shadow-sm sm:h-28 sm:w-28">
                        <HardHat
                            className="h-10 w-10 sm:h-12 sm:w-12"
                            strokeWidth={2}
                        />
                    </div>

                    <h2 className="mt-4 break-words text-lg font-extrabold text-slate-900 sm:text-xl">
                        {profile.name}
                    </h2>

                    <p className="mt-1 text-xs font-medium text-slate-400 sm:text-sm">
                        Architect
                    </p>

                    {profile.architectId && (
                        <span className="mt-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                            Architect ID: {profile.architectId}
                        </span>
                    )}
                </div>

                {/* PROFILE FORM */}

                <form onSubmit={handleSave}>

                    <div className="mx-auto mt-9 grid max-w-4xl grid-cols-1 gap-6 lg:grid-cols-2">

                        {/* CONTACT INFORMATION */}

                        <div className="min-w-0">

                            <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">
                                Contact Information
                            </h3>

                            <div className="mt-3 divide-y divide-slate-200/75 rounded-xl border border-slate-200/80 bg-white">

                                {/* EMAIL */}

                                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs sm:text-sm">

                                    <span className="flex items-center gap-2.5 text-slate-500">
                                        <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                                        Email
                                    </span>

                                    <span className="break-all text-right font-semibold text-slate-800">
                                        {profile.email || 'Not provided'}
                                    </span>

                                </div>

                                {/* PHONE */}

                                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs sm:text-sm">

                                    <span className="flex items-center gap-2.5 text-slate-500">
                                        <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                                        Phone
                                    </span>

                                    <span className="break-words text-right font-semibold text-slate-800">
                                        {profile.phone || 'Not provided'}
                                    </span>

                                </div>

                            </div>
                        </div>

                        {/* PROFESSIONAL INFORMATION */}

                        <div className="min-w-0">

                            <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">
                                Professional Information
                            </h3>

                            <div className="mt-3 space-y-4">

                                {/* QUALIFICATION */}

                                <div>

                                    <label
                                        htmlFor="qualification"
                                        className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-600"
                                    >
                                        <GraduationCap className="h-4 w-4 text-slate-400" />
                                        Qualification
                                    </label>

                                    <input
                                        id="qualification"
                                        name="qualification"
                                        type="text"
                                        maxLength={150}
                                        value={formData.qualification}
                                        onChange={handleChange}
                                        placeholder="e.g. B.Arch, M.Arch"
                                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                    />

                                </div>

                                {/* OFFICE ADDRESS */}

                                <div>

                                    <label
                                        htmlFor="officeAddress"
                                        className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-600"
                                    >
                                        <MapPin className="h-4 w-4 text-slate-400" />
                                        Office Address
                                    </label>

                                    <textarea
                                        id="officeAddress"
                                        name="officeAddress"
                                        rows={3}
                                        maxLength={300}
                                        value={formData.officeAddress}
                                        onChange={handleChange}
                                        placeholder="Enter your office or studio address"
                                        className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                    />

                                    <p className="mt-1 text-right text-[11px] text-slate-400">
                                        {formData.officeAddress.length}/300
                                    </p>

                                </div>

                            </div>
                        </div>

                    </div>

                    {/* PROFILE FEEDBACK */}

                    {error && (
                        <div className="mx-auto mt-6 max-w-4xl rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="mx-auto mt-6 max-w-4xl rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700">
                            {success}
                        </div>
                    )}

                    {/* SAVE PROFILE BUTTON */}

                    <div className="mx-auto mt-7 flex max-w-4xl justify-end border-t border-slate-100 pt-5">

                        <button
                            type="submit"
                            disabled={saving}
                            className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                        >
                            {saving ? (
                                <>
                                    <RefreshCw className="h-4 w-4 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <Save className="h-4 w-4" />
                                    Save Changes
                                </>
                            )}
                        </button>

                    </div>

                </form>
            </section>

            {/* ==========================================
                CHANGE PASSWORD SECTION
            ========================================== */}

            <section className="rounded-2xl border border-slate-200/75 bg-white p-4 shadow-2xs sm:p-6">

                {/* SECTION HEADER */}

                <div className="flex items-start gap-3">

                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                        <LockKeyhole className="h-5 w-5" />
                    </div>

                    <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900">
                            Account Security
                        </h3>

                        <p className="mt-1 text-xs leading-5 text-slate-500">
                            Update your password to keep your architect account secure.
                        </p>
                    </div>

                </div>

                {/* PASSWORD FORM */}

                <form
                    onSubmit={handlePasswordChange}
                    className="mt-6"
                >

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                        {/* CURRENT PASSWORD */}

                        <div className="md:col-span-2">

                            <label
                                htmlFor="currentPassword"
                                className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-600"
                            >
                                <KeyRound className="h-4 w-4 text-slate-400" />
                                Current Password
                            </label>

                            <input
                                id="currentPassword"
                                name="currentPassword"
                                type="password"
                                autoComplete="current-password"
                                value={passwordData.currentPassword}
                                onChange={handlePasswordInput}
                                placeholder="Enter your current password"
                                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />

                        </div>

                        {/* NEW PASSWORD */}

                        <div>

                            <label
                                htmlFor="newPassword"
                                className="mb-1.5 block text-xs font-semibold text-slate-600"
                            >
                                New Password
                            </label>

                            <input
                                id="newPassword"
                                name="newPassword"
                                type="password"
                                autoComplete="new-password"
                                value={passwordData.newPassword}
                                onChange={handlePasswordInput}
                                placeholder="Enter new password"
                                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />

                        </div>

                        {/* CONFIRM PASSWORD */}

                        <div>

                            <label
                                htmlFor="confirmPassword"
                                className="mb-1.5 block text-xs font-semibold text-slate-600"
                            >
                                Confirm New Password
                            </label>

                            <input
                                id="confirmPassword"
                                name="confirmPassword"
                                type="password"
                                autoComplete="new-password"
                                value={passwordData.confirmPassword}
                                onChange={handlePasswordInput}
                                placeholder="Confirm new password"
                                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />

                        </div>

                    </div>

                    {/* PASSWORD REQUIREMENTS */}

                    <div className="mt-3 flex items-start gap-2">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />

                        <p className="text-[11px] leading-5 text-slate-400">
                            Use at least 8 characters, including uppercase and lowercase letters, a number, and a special character.
                        </p>
                    </div>

                    {/* PASSWORD ERROR */}

                    {passwordError && (
                        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                            {passwordError}
                        </div>
                    )}

                    {/* PASSWORD SUCCESS */}

                    {passwordSuccess && (
                        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700">
                            {passwordSuccess}
                        </div>
                    )}

                    {/* CHANGE PASSWORD BUTTON */}

                    <div className="mt-5 flex justify-end border-t border-slate-100 pt-5">

                        <button
                            type="submit"
                            disabled={passwordSaving}
                            className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                        >
                            {passwordSaving ? (
                                <>
                                    <RefreshCw className="h-4 w-4 animate-spin" />
                                    Updating Password...
                                </>
                            ) : (
                                <>
                                    <LockKeyhole className="h-4 w-4" />
                                    Change Password
                                </>
                            )}
                        </button>

                    </div>

                </form>
            </section>

        </div>
    );
}
