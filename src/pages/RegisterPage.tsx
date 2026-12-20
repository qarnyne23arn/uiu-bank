import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function getPasswordChecks(password: string) {
  return [
    { label: '8+ chars', ok: password.length >= 8 },
    { label: 'Uppercase', ok: /[A-Z]/.test(password) },
    { label: 'Lowercase', ok: /[a-z]/.test(password) },
    { label: 'Number', ok: /[0-9]/.test(password) },
    { label: 'Symbol', ok: /[^A-Za-z0-9]/.test(password) },
  ];
}

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [enableMfa, setEnableMfa] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const allChecksPassed = getPasswordChecks(password).every((c) => c.ok);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!allChecksPassed) {
      setError('Password must be 8+ chars with uppercase, lowercase, number, and symbol.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await register({
        full_name: fullName,
        email,
        phone,
        password,
        enable_mfa: enableMfa,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDF9] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <h1 className="font-serif-display text-3xl font-bold text-[#4E3B31]">UIU Bank</h1>
        </div>

        <div className="bg-white border border-[#EAE2D9] rounded-md p-6">
          <h2 className="text-base font-semibold text-[#1B1715] mb-4">Create Account</h2>

          {error && (
            <p className="mb-3 p-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded">
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#5E4E47] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg focus:outline-none focus:border-[#C57B57]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E4E47] mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg focus:outline-none focus:border-[#C57B57]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E4E47] mb-1">Phone</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg focus:outline-none focus:border-[#C57B57]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E4E47] mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg focus:outline-none focus:border-[#C57B57]"
              />
              <p className="mt-1 text-[11px] text-[#6E5F58]">
                Use 8+ characters with upper, lower, number, and symbol.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E4E47] mb-1">Confirm Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm password"
                className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg focus:outline-none focus:border-[#C57B57]"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-[#5E4E47] pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={enableMfa}
                onChange={(e) => setEnableMfa(e.target.checked)}
                className="accent-[#C57B57]"
              />
              <span>Enable 2-step MFA verification on login</span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2 px-4 bg-[#C57B57] hover:bg-[#B46B48] disabled:opacity-60 text-white text-sm font-medium rounded-lg"
            >
              {loading ? 'Creating...' : 'Sign Up'}
            </button>
          </form>

          <p className="mt-4 text-xs text-center text-[#6E5F58]">
            Already have an account?{' '}
            <Link to="/login" className="text-[#1D5BB8] font-medium hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
