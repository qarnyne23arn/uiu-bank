import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LOGIN_DISABLED } from '../config';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, verifyMfa } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [mfaChallengeId, setMfaChallengeId] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [previewCode, setPreviewCode] = useState('');

  if (LOGIN_DISABLED) {
    return (
      <div className="min-h-screen bg-[#FFFDF9] flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white border border-[#EAE2D9] rounded-md p-6 text-center space-y-4">
          <h1 className="font-serif-display text-2xl font-bold text-[#1B1715]">UIU Bank</h1>
          <p className="text-sm text-[#6E5F58]">
            Login is currently disabled. You can open the dashboard directly.
          </p>
          <Link
            to="/dashboard"
            className="block w-full py-2 px-4 bg-[#C57B57] hover:bg-[#B46B48] text-white text-sm font-medium rounded-lg"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const outcome = await login(email, password);
      if (outcome.mfaRequired && outcome.challengeId) {
        setMfaChallengeId(outcome.challengeId);
        setPreviewCode(outcome.verificationPreviewCode || '');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyMfa = async (e: FormEvent) => {
    e.preventDefault();
    if (!mfaChallengeId) return;
    setError('');
    setLoading(true);
    try {
      await verifyMfa(mfaChallengeId, mfaCode);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid verification code.');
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
          {!mfaChallengeId ? (
            <>
              <h2 className="text-base font-semibold text-[#1B1715] mb-4">Sign In</h2>

              {error && (
                <p className="mb-3 p-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded">
                  {error}
                </p>
              )}

              <form onSubmit={handleLogin} className="space-y-3">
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
                  <label className="block text-xs font-medium text-[#5E4E47] mb-1">Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg focus:outline-none focus:border-[#C57B57]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2 px-4 bg-[#C57B57] hover:bg-[#B46B48] disabled:opacity-60 text-white text-sm font-medium rounded-lg"
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </button>
              </form>

              <p className="mt-4 text-xs text-center text-[#6E5F58]">
                Don&apos;t have an account?{' '}
                <Link to="/register" className="text-[#1D5BB8] font-medium hover:underline">
                  Sign Up
                </Link>
              </p>
            </>
          ) : (
            <>
              <h2 className="text-base font-semibold text-[#1B1715] mb-1">Enter MFA Code</h2>
              <p className="text-xs text-[#6E5F58] mb-4">
                Enter the 6-digit code to finish signing in.
              </p>

              {previewCode && (
                <p className="mb-3 p-2.5 text-xs bg-[#FAF7F2] border border-[#EAE2D9] rounded text-[#2C221E]">
                  Your code: <strong className="font-mono">{previewCode}</strong>
                </p>
              )}

              {error && (
                <p className="mb-3 p-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded">
                  {error}
                </p>
              )}

              <form onSubmit={handleVerifyMfa} className="space-y-3">
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="6-digit code"
                  className="w-full px-3 py-2 text-center font-mono text-base tracking-widest border border-[#DFC6C0] rounded-lg focus:outline-none focus:border-[#C57B57]"
                />

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMfaChallengeId(null);
                      setMfaCode('');
                      setError('');
                    }}
                    className="flex-1 py-2 text-sm border border-[#DFC6C0] text-[#2C221E] rounded-lg hover:bg-[#FAF6F2]"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading || mfaCode.length !== 6}
                    className="flex-1 py-2 bg-[#C57B57] hover:bg-[#B46B48] disabled:opacity-60 text-white text-sm font-medium rounded-lg"
                  >
                    {loading ? 'Checking...' : 'Verify'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
