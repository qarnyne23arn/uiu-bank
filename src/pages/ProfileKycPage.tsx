import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import Layout from '../components/Layout';
import { getProfileAndKyc, submitKycVerification, updateCustomerProfile } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { CustomerProfile } from '../types/banking';

export default function ProfileKycPage() {
  const { user, setUserDirect } = useAuth();
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Personal & Contact Info form
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [nationality, setNationality] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [occupation, setOccupation] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // KYC Form
  const [docType, setDocType] = useState('National ID (NID)');
  const [docNumber, setDocNumber] = useState('');
  const [docExpiry, setDocExpiry] = useState('');
  const [docFilename, setDocFilename] = useState('');
  const [savingKyc, setSavingKyc] = useState(false);

  useEffect(() => {
    getProfileAndKyc()
      .then((res) => {
        setUserDirect(res.user);
        setProfile(res.profile);
        setFullName(res.user.full_name);
        setPhone(res.user.phone);
        setDob(res.profile.dob || '');
        setGender(res.profile.gender || '');
        setNationality(res.profile.nationality || '');
        setAddress(res.profile.address || '');
        setCity(res.profile.city || '');
        setPostalCode(res.profile.postal_code || '');
        setOccupation(res.profile.occupation || '');
        if (res.profile.kyc_doc_type) setDocType(res.profile.kyc_doc_type);
        setDocNumber(res.profile.kyc_doc_number || '');
        setDocExpiry(res.profile.kyc_expiry || '');
        setDocFilename(res.profile.kyc_doc_filename || '');
      })
      .finally(() => setLoading(false));
  }, [setUserDirect]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSavingProfile(true);
    try {
      const res = await updateCustomerProfile({
        full_name: fullName,
        phone,
        dob,
        gender,
        nationality,
        address,
        city,
        postal_code: postalCode,
        occupation,
      });
      setUserDirect(res.user);
      setProfile(res.profile);
      setMessage('Personal and contact information saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setDocFilename(file.name);
  };

  const handleSubmitKyc = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSavingKyc(true);
    try {
      const res = await submitKycVerification({
        kyc_doc_type: docType,
        kyc_doc_number: docNumber,
        kyc_expiry: docExpiry,
        kyc_doc_filename: docFilename || 'identity-document.pdf',
      });
      setProfile(res.profile);
      setMessage('KYC documents submitted for verification.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit KYC.');
    } finally {
      setSavingKyc(false);
    }
  };

  return (
    <Layout pageLabel="Profile">
      <div className="space-y-6">
        <h1 className="font-serif-display text-3xl font-bold text-[#1B1715]">
          Customer Profile &amp; KYC
        </h1>

        {loading ? (
          <div className="h-64 bg-white border border-[#EAE2D9] rounded-md animate-pulse" />
        ) : (
          <>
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

            <div className="bg-white border border-[#EAE2D9] rounded-md p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-[#6E5F58]">Identity Verification Status</p>
                <p
                  className={`text-lg font-semibold mt-0.5 ${
                    profile?.kyc_status === 'Verified'
                      ? 'text-emerald-700'
                      : profile?.kyc_status === 'Rejected'
                        ? 'text-red-700'
                        : 'text-amber-700'
                  }`}
                >
                  {profile?.kyc_status}
                </p>
                {profile?.kyc_status === 'Rejected' && profile.kyc_rejection_reason && (
                  <p className="text-xs text-red-600 mt-1">Reason: {profile.kyc_rejection_reason}</p>
                )}
              </div>
              <div className="text-xs text-[#6E5F58] space-y-1 sm:text-right">
                <p>
                  Customer Status: <span className="font-semibold text-emerald-700">{user?.is_active ? 'Active' : 'Blocked'}</span>
                </p>
                <p className="font-mono">Email: {user?.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Personal Info */}
              <div className="bg-white border border-[#EAE2D9] rounded-md p-6">
                <h2 className="text-base font-semibold text-[#1B1715] mb-1">Personal &amp; Contact Info</h2>
                <p className="text-xs text-[#6E5F58] mb-5">
                  Save your Date of Birth and Address before submitting KYC.
                </p>

                <form onSubmit={handleSaveProfile} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-[#5E4E47] mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5E4E47] mb-1">Phone</label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-[#5E4E47] mb-1">Date of Birth</label>
                      <input
                        type="date"
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5E4E47] mb-1">Gender</label>
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg bg-white"
                      >
                        <option value="">Select</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5E4E47] mb-1">Nationality</label>
                      <input
                        type="text"
                        value={nationality}
                        onChange={(e) => setNationality(e.target.value)}
                        placeholder="Bangladeshi"
                        className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#5E4E47] mb-1">Address</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Street, House / Apartment"
                      className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-[#5E4E47] mb-1">City</label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5E4E47] mb-1">Postal Code</label>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5E4E47] mb-1">Occupation</label>
                      <input
                        type="text"
                        value={occupation}
                        onChange={(e) => setOccupation(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-5 py-2 bg-[#C57B57] hover:bg-[#B46B48] disabled:opacity-60 text-white text-sm font-medium rounded-lg"
                  >
                    {savingProfile ? 'Saving...' : 'Save Profile'}
                  </button>
                </form>
              </div>

              {/* KYC Submission */}
              <div className="bg-white border border-[#EAE2D9] rounded-md p-6">
                <h2 className="text-base font-semibold text-[#1B1715] mb-1">KYC &amp; Identity Verification</h2>
                <p className="text-xs text-[#6E5F58] mb-5">
                  Submit a valid government-issued ID for verification.
                </p>

                <form onSubmit={handleSubmitKyc} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#5E4E47] mb-1">Document Type</label>
                    <select
                      value={docType}
                      onChange={(e) => setDocType(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg bg-white"
                    >
                      <option value="National ID (NID)">National ID (NID)</option>
                      <option value="Passport">Passport</option>
                      <option value="Driver's License">Driver&apos;s License</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-[#5E4E47] mb-1">Document Number</label>
                      <input
                        type="text"
                        required
                        value={docNumber}
                        onChange={(e) => setDocNumber(e.target.value)}
                        placeholder="ID-98451230"
                        className="w-full px-3 py-2 text-sm font-mono border border-[#DFC6C0] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5E4E47] mb-1">Expiry Date</label>
                      <input
                        type="date"
                        required
                        value={docExpiry}
                        onChange={(e) => setDocExpiry(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#5E4E47] mb-1">ID Document File</label>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleFilePick}
                      className="block w-full text-xs text-[#5E4E47] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-[#DFC6C0] file:text-xs file:font-medium file:bg-[#FAF7F2] file:text-[#2C221E]"
                    />
                    {docFilename && <p className="text-xs font-mono text-[#6E5F58] mt-1.5">File: {docFilename}</p>}
                  </div>

                  <button
                    type="submit"
                    disabled={savingKyc || profile?.kyc_status === 'Verified'}
                    className="px-5 py-2 bg-[#C57B57] hover:bg-[#B46B48] disabled:opacity-60 text-white text-sm font-medium rounded-lg"
                  >
                    {profile?.kyc_status === 'Verified'
                      ? 'Identity Verified'
                      : savingKyc
                        ? 'Submitting...'
                        : 'Submit KYC'}
                  </button>
                </form>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
