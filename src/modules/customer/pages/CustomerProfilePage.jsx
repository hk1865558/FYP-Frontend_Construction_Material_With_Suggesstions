import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserRound, Mail, Phone, MapPin, Save, LockKeyhole, LogOut } from 'lucide-react';
import api from '../../../services/api';

export default function CustomerProfilePage() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        phone: '',
        city: '',
        address: '',
    });
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
    const [pwMsg, setPwMsg] = useState('');
    const [pwErr, setPwErr] = useState('');

    useEffect(() => {
        api.get('/customer/profile')
            .then((res) => {
                const p = res.data?.profile;
                if (p) {
                    setFormData({
                        fullName: p.fullName || '',
                        email: p.email || '',
                        phone: p.phone || '',
                        city: p.city || '',
                        address: p.address || '',
                    });
                }
            })
            .catch((err) => setError(err.response?.data?.message || 'Unable to load profile.'))
            .finally(() => setLoading(false));
    }, []);

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            setSaving(true);
            setError('');
            setMessage('');
            const res = await api.put('/customer/profile', {
                fullName: formData.fullName,
                phone: formData.phone,
                city: formData.city,
                address: formData.address,
            });
            if (!res.data?.success) throw new Error(res.data?.message || 'Update failed.');
            setMessage('Profile updated! Nearest vendor recommendations will use your updated city.');
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Unable to update profile.');
        } finally {
            setSaving(false);
        }
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();
        setPwErr('');
        setPwMsg('');
        try {
            const res = await api.put('/auth/change-password', pw);
            if (!res.data?.success) throw new Error(res.data?.message || 'Password change failed.');
            setPwMsg(res.data.message);
            setPw({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } catch (err) {
            setPwErr(err.response?.data?.message || err.message || 'Unable to change password.');
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('buildmate_token');
        localStorage.removeItem('buildmate_user');
        navigate('/customer/login', { replace: true });
    };

    if (loading) {
        return <div className="rounded-2xl bg-white p-12 text-center text-sm text-slate-500">Loading profile...</div>;
    }

    return (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0b1d39] text-amber-400">
                        <UserRound size={22} />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-900">{formData.fullName || 'Customer'}</h2>
                        <p className="text-xs text-slate-500">Customer Account · Set your City for nearest vendor matching</p>
                    </div>
                </div>

                {message && <p className="rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">{message}</p>}
                {error && <p className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">{error}</p>}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label className="text-xs font-semibold text-slate-600">Full Name</label>
                        <input
                            type="text"
                            value={formData.fullName}
                            onChange={(e) => setFormData((p) => ({ ...p, fullName: e.target.value }))}
                            className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-600">Email</label>
                        <div className="mt-1 flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500">
                            <Mail size={15} />
                            <span className="truncate">{formData.email}</span>
                        </div>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-600">Phone</label>
                        <div className="relative mt-1">
                            <Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={formData.phone}
                                onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                                className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-600">City (e.g. Rawalpindi, Islamabad)</label>
                        <div className="relative mt-1">
                            <MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={formData.city}
                                onChange={(e) => setFormData((p) => ({ ...p, city: e.target.value }))}
                                className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm"
                            />
                        </div>
                    </div>
                </div>

                <div>
                    <label className="text-xs font-semibold text-slate-600">Site / Home Address</label>
                    <input
                        type="text"
                        value={formData.address}
                        onChange={(e) => setFormData((p) => ({ ...p, address: e.target.value }))}
                        className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                    />
                </div>

                <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-[#0b1d39] hover:bg-amber-300 disabled:opacity-60"
                >
                    <Save size={16} />
                    {saving ? 'Saving...' : 'Save Profile'}
                </button>
            </form>

            <div className="space-y-6">
                <form onSubmit={handleChangePassword} className="space-y-4 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                    <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                        <LockKeyhole size={18} className="text-[#0b1d39]" />
                        <h3 className="text-base font-bold text-slate-900">Change Password</h3>
                    </div>
                    {pwMsg && <p className="rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">{pwMsg}</p>}
                    {pwErr && <p className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">{pwErr}</p>}
                    <input
                        type="password"
                        placeholder="Current Password"
                        value={pw.currentPassword}
                        onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))}
                        className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                    />
                    <input
                        type="password"
                        placeholder="New Password"
                        value={pw.newPassword}
                        onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))}
                        className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                    />
                    <input
                        type="password"
                        placeholder="Confirm New Password"
                        value={pw.confirmPassword}
                        onChange={(e) => setPw((p) => ({ ...p, confirmPassword: e.target.value }))}
                        className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                    />
                    <button
                        type="submit"
                        className="rounded-xl bg-[#0b1d39] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#132d56]"
                    >
                        Update Password
                    </button>
                </form>

                <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-white py-3.5 text-sm font-bold text-rose-600 shadow-sm hover:bg-rose-50"
                >
                    <LogOut size={18} /> Logout
                </button>
            </div>
        </div>
    );
}
