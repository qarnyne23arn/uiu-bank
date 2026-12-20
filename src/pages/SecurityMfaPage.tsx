import { useEffect, useState, type FormEvent } from 'react';
import Layout from '../components/Layout';
import { changePassword, getSecurityOverview, toggleMfa } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { getPasswordChecks } from './RegisterPage';
import type { ActiveSession, LoginEvent } from '../types/banking';

export default function SecurityMfaPage() {
  const { user, setUserDirect } = useAuth();
  const [history, setHistory] = useState<LoginEvent[]>([]);
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const loadSecurity = () => {
    getSecurityOverview()
      .then((res) => {
        setHistory(res.history);
        setSessions(res.sessions);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSecurity();
  }, []);

  const handleToggleMfa = async () => {
    if (!user) return;
    setError('');
    setMessage('');
    try {
      const res = await toggleMfa(!user.mfa_enabled);
      setUserDirect(res.user);
      setMessage(
        res.user.mfa_enabled
          ? 'Two-factor authentication (MFA) enabled.'
          : 'Two-factor authentication (MFA) disabled.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update MFA setting.');
    }
  };

  const pwValid = getPasswordChecks(newPassword).every((c) => c.ok);

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!pwValid) {
      setError('Password must be 8+ chars with uppercase, lowercase, number, and symbol.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    setSavingPw(true);
    try {
      await changePassword({ current_password: currentPassword, new_password: newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setMessage('Password updated successfully.');
      loadSecurity();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change password.');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <Layout pageLabel="Settings">
      <div className="space-y-6">
        <h1 className="font-serif-display text-3xl font-bold text-[#1B1715]">
          Security &amp; Settings
        </h1>

        {message && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
            {message}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#EAE2D9] rounded-md p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#1B1715] mb-1">Two-Factor Authentication (MFA)</h2>
              <p className="text-sm text-[#5E4E47] leading-relaxed mb-4">
                Require a 6-digit verification code whenever you sign in to UIU Bank.
              </p>
              <p className="text-sm text-[#2C221E]">
                Status:{' '}
                <strong className={user?.mfa_enabled ? 'text-emerald-700' : 'text-amber-700'}>
                  {user?.mfa_enabled ? 'Enabled' : 'Disabled'}
                </strong>
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-[#F2ECE6]">
              <button
                type="button"
                onClick={handleToggleMfa}
                className={`px-5 py-2 text-sm font-medium rounded-lg transition-colors ${
                  user?.mfa_enabled
                    ? 'border border-[#DFC6C0] text-[#2C221E] hover:bg-[#FAF6F2]'
                    : 'bg-[#C57B57] hover:bg-[#B46B48] text-white'
                }`}
              >
                {user?.mfa_enabled ? 'Disable MFA' : 'Enable MFA'}
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#EAE2D9] rounded-md p-6">
            <h2 className="text-base font-semibold text-[#1B1715] mb-1">Change Password</h2>
            <p className="text-xs text-[#6E5F58] mb-4">
              Use 8+ characters with uppercase, lowercase, number, and symbol.
            </p>

            <form onSubmit={handlePasswordChange} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#5E4E47] mb-1">Current Password</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5E4E47] mb-1">New Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5E4E47] mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg"
                />
              </div>
              <button
                type="submit"
                disabled={savingPw}
                className="px-5 py-2 bg-[#C57B57] hover:bg-[#B46B48] disabled:opacity-60 text-white text-sm font-medium rounded-lg"
              >
                {savingPw ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>

        {/* Active Sessions */}
        <div className="bg-white border border-[#EAE2D9] rounded-md overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-[#EAE2D9] bg-[#FAF7F2]">
            <h2 className="text-sm font-semibold text-[#1B1715]">Active Sessions</h2>
          </div>
          {loading ? (
            <p className="p-5 text-sm text-[#7B6960]">Loading sessions...</p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-[#6E5F58] border-b border-[#F2ECE6]">
                <tr>
                  <th className="py-2.5 px-5 font-medium">Session ID</th>
                  <th className="py-2.5 px-4 font-medium">Device</th>
                  <th className="py-2.5 px-4 font-medium">Started</th>
                  <th className="py-2.5 px-5 font-medium">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE6]">
                {sessions.map((s) => (
                  <tr key={s.session_id}>
                    <td className="py-2.5 px-5 font-mono text-xs text-[#6E5F58]">{s.session_id}</td>
                    <td className="py-2.5 px-4 text-[#2C221E]">{s.device_label}</td>
                    <td className="py-2.5 px-4 font-mono text-xs text-[#6E5F58] tabular-nums">{s.created_at}</td>
                    <td className="py-2.5 px-5 text-xs font-medium text-emerald-700">
                      {s.is_current ? 'Current session' : 'Active'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Login History */}
        <div className="bg-white border border-[#EAE2D9] rounded-md overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-[#EAE2D9] bg-[#FAF7F2]">
            <h2 className="text-sm font-semibold text-[#1B1715]">Login History</h2>
          </div>
          {loading ? (
            <p className="p-5 text-sm text-[#7B6960]">Loading history...</p>
          ) : history.length === 0 ? (
            <p className="p-5 text-sm text-[#7B6960]">No login events recorded yet.</p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-[#6E5F58] border-b border-[#F2ECE6]">
                <tr>
                  <th className="py-2.5 px-5 font-medium">Event</th>
                  <th className="py-2.5 px-4 font-medium">Device</th>
                  <th className="py-2.5 px-4 font-medium">Details</th>
                  <th className="py-2.5 px-5 font-medium text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE6]">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td
                      className={`py-2.5 px-5 text-xs font-semibold ${
                        h.status === 'Success' || h.status === 'Password Changed'
                          ? 'text-emerald-700'
                          : h.status === 'MFA Pending'
                            ? 'text-amber-700'
                            : 'text-red-700'
                      }`}
                    >
                      {h.status}
                    </td>
                    <td className="py-2.5 px-4 text-[#2C221E]">{h.device_label}</td>
                    <td className="py-2.5 px-4 text-[#5E4E47]">{h.reason || '-'}</td>
                    <td className="py-2.5 px-5 text-right font-mono text-xs text-[#6E5F58] tabular-nums">
                      {h.created_at}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </Layout>
  );
}
