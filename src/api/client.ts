import type {
  AccountTransaction,
  AccountType,
  ActiveSession,
  BankAccount,
  CustomerProfile,
  LoginEvent,
  User,
} from '../types/banking';

const STORAGE_KEY = 'uiu_bank_frontend_store_v1';

interface StoredUser extends User {
  password: string;
  failed_attempts: number;
  locked_until: string | null;
}

interface MfaChallenge {
  id: string;
  user_id: number;
  code: string;
  expires_at: number;
}

interface FrontendStore {
  nextUserId: number;
  nextAccountId: number;
  nextTxId: number;
  nextLogId: number;
  users: StoredUser[];
  profiles: CustomerProfile[];
  accounts: BankAccount[];
  transactions: AccountTransaction[];
  loginHistory: LoginEvent[];
}

let activeUserId: number | null = null;
let activeToken: string | null = null;
const mfaChallenges = new Map<string, MfaChallenge>();

export function setApiToken(token: string | null) {
  activeToken = token;
  if (!token) {
    activeUserId = null;
  }
}

const ACCOUNT_DEFAULTS: Record<
  AccountType,
  { min_balance: number; max_balance: number; daily_limit: number; per_tx_limit: number; interest_rate: number }
> = {
  Savings: { min_balance: 100, max_balance: 500000, daily_limit: 10000, per_tx_limit: 5000, interest_rate: 3.5 },
  Current: { min_balance: 0, max_balance: 2000000, daily_limit: 50000, per_tx_limit: 25000, interest_rate: 0.5 },
  'Fixed Deposit': { min_balance: 1000, max_balance: 5000000, daily_limit: 5000, per_tx_limit: 5000, interest_rate: 7.2 },
  'Trading Cash': { min_balance: 0, max_balance: 2000000, daily_limit: 50000, per_tx_limit: 25000, interest_rate: 0.0 },
};

function nowStamp(): string {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

function makeInitialStore(): FrontendStore {
  const created = '2026-12-01 09:00:00';
  const demoUser: StoredUser = {
    id: 1,
    full_name: 'Clara Vance',
    email: 'customer@uiubank.local',
    phone: '01700000000',
    password: '',
    role: 'customer',
    is_active: true,
    mfa_enabled: false,
    failed_attempts: 0,
    locked_until: null,
    created_at: created,
  };

  const demoProfile: CustomerProfile = {
    user_id: 1,
    dob: '1997-04-14',
    gender: 'Female',
    nationality: 'Bangladeshi',
    address: 'House 24, Road 7, Dhanmondi',
    city: 'Dhaka',
    postal_code: '1205',
    occupation: 'Equity Analyst',
    kyc_doc_type: 'National ID (NID)',
    kyc_doc_number: '1997449001234',
    kyc_expiry: '2032-04-14',
    kyc_doc_filename: 'nid-clara-vance.pdf',
    kyc_status: 'Verified',
    kyc_rejection_reason: '',
    kyc_submitted_at: created,
    kyc_reviewed_at: created,
    updated_at: created,
  };

  const starterAccounts: BankAccount[] = [
    {
      id: 1,
      user_id: 1,
      account_number: '1001-4490-01',
      account_name: 'Current Account',
      account_type: 'Current',
      currency: 'USD',
      balance: 12450.0,
      min_balance: 0,
      max_balance: 2000000,
      daily_limit: 50000,
      per_tx_limit: 25000,
      interest_rate: 0.5,
      tenure_months: 0,
      status: 'Active',
      linked_services: ['online_payments', 'debit_card'],
      linked_account_id: null,
      created_at: '2026-12-10 09:00:00',
      owner_name: 'Clara Vance',
    },
    {
      id: 2,
      user_id: 1,
      account_number: '1001-4490-02',
      account_name: 'Saving Account',
      account_type: 'Savings',
      currency: 'USD',
      balance: 38200.0,
      min_balance: 100,
      max_balance: 500000,
      daily_limit: 10000,
      per_tx_limit: 5000,
      interest_rate: 3.5,
      tenure_months: 0,
      status: 'Active',
      linked_services: ['auto_sweep'],
      linked_account_id: 1,
      created_at: '2026-12-10 09:05:00',
      owner_name: 'Clara Vance',
    },
    {
      id: 3,
      user_id: 1,
      account_number: '1001-4490-03',
      account_name: 'Trading Cash',
      account_type: 'Trading Cash',
      currency: 'USD',
      balance: 6400.0,
      min_balance: 0,
      max_balance: 2000000,
      daily_limit: 50000,
      per_tx_limit: 25000,
      interest_rate: 0.0,
      tenure_months: 0,
      status: 'Active',
      linked_services: ['trading_wallet'],
      linked_account_id: 1,
      created_at: '2026-12-11 10:00:00',
      owner_name: 'Clara Vance',
    },
  ];

  const starterTransactions: AccountTransaction[] = [
    {
      id: 1,
      account_id: 1,
      user_id: 1,
      tx_type: 'Deposit',
      amount: 5000.0,
      balance_after: 12450.0,
      reference: 'JRN-2026-00912',
      description: 'Opening cash deposit',
      related_account_number: '',
      status: 'Posted',
      created_at: '2026-12-12 09:15:00',
      account_number: '1001-4490-01',
      account_name: 'Current Account',
      currency: 'USD',
    },
    {
      id: 2,
      account_id: 1,
      user_id: 1,
      tx_type: 'Transfer Out',
      amount: 1200.0,
      balance_after: 38200.0,
      reference: 'JRN-2026-00918',
      description: 'Transfer to Savings Reserve',
      related_account_number: '1001-4490-02',
      status: 'Posted',
      created_at: '2026-12-13 11:30:00',
      account_number: '1001-4490-01',
      account_name: 'Current Account',
      currency: 'USD',
    },
    {
      id: 3,
      account_id: 3,
      user_id: 1,
      tx_type: 'Deposit',
      amount: 2500.0,
      balance_after: 6400.0,
      reference: 'JRN-2026-00924',
      description: 'Trading cash allocation',
      related_account_number: '',
      status: 'Posted',
      created_at: '2026-12-13 14:20:00',
      account_number: '1001-4490-03',
      account_name: 'Trading Cash',
      currency: 'USD',
    },
    {
      id: 4,
      account_id: 1,
      user_id: 1,
      tx_type: 'Payment',
      amount: 145.0,
      balance_after: 12305.0,
      reference: 'JRN-2026-00931',
      description: 'Utility bill settlement',
      related_account_number: '',
      status: 'Pending',
      created_at: '2026-12-14 16:05:00',
      account_number: '1001-4490-01',
      account_name: 'Current Account',
      currency: 'USD',
    },
  ];

  return {
    nextUserId: 2,
    nextAccountId: 4,
    nextTxId: 5,
    nextLogId: 2,
    users: [demoUser],
    profiles: [demoProfile],
    accounts: starterAccounts,
    transactions: starterTransactions,
    loginHistory: [
      {
        id: 1,
        user_id: 1,
        email: 'customer@uiubank.local',
        status: 'Success',
        device_label: 'Web Browser',
        reason: 'Preview workspace session',
        created_at: created,
      },
    ],
  };
}

function loadStore(): FrontendStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as FrontendStore;
    }
  } catch {
    // Fall back to fresh seed data if localStorage is unavailable or invalid
  }
  const initial = makeInitialStore();
  saveStore(initial);
  return initial;
}

function saveStore(store: FrontendStore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

function toSafeUser(u: StoredUser): User {
  return {
    id: u.id,
    full_name: u.full_name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    is_active: u.is_active,
    mfa_enabled: u.mfa_enabled,
    created_at: u.created_at,
  };
}

function checkPasswordPolicy(password: string): string | null {
  if (!password || password.length < 8) return 'Password must be at least 8 characters long.';
  if (!/[A-Z]/.test(password)) return 'Password must include at least one uppercase letter.';
  if (!/[a-z]/.test(password)) return 'Password must include at least one lowercase letter.';
  if (!/[0-9]/.test(password)) return 'Password must include at least one number.';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password must include at least one special character.';
  return null;
}

function requireUser(store: FrontendStore): StoredUser {
  const userId = activeUserId ?? (activeToken ? Number(activeToken.split(':')[0]) : null);
  const user = store.users.find((u) => u.id === userId);
  if (!user) {
    throw new Error('Authentication required. Please sign in.');
  }
  if (!user.is_active) {
    throw new Error('Your account has been suspended by an administrator.');
  }
  return user;
}

function generateReference(): string {
  const num = Math.floor(10000 + Math.random() * 90000);
  return `JRN-${new Date().getFullYear()}-${num}`;
}

function generateAccountNumber(type: AccountType, existing: BankAccount[]): string {
  const prefix = type === 'Savings' ? 'SAV' : type === 'Current' ? 'CUR' : type === 'Trading Cash' ? 'TRD' : 'FDR';
  for (let i = 0; i < 10; i++) {
    const a = Math.floor(1000 + Math.random() * 9000);
    const b = Math.floor(1000 + Math.random() * 9000);
    const candidate = `${prefix}-${a}-${b}`;
    if (!existing.some((acc) => acc.account_number === candidate)) {
      return candidate;
    }
  }
  return `${prefix}-${Date.now().toString().slice(-8)}`;
}

// Feature 1: Auth & Security
export async function createDemoSession(): Promise<{ token: string; user: User }> {
  const store = loadStore();
  const demo = store.users.find((u) => u.email === 'customer@uiubank.local') || store.users[0];
  activeUserId = demo.id;
  activeToken = `${demo.id}:demo`;
  return { token: activeToken, user: toSafeUser(demo) };
}

export async function registerCustomer(body: {
  full_name: string;
  email: string;
  phone: string;
  password: string;
  enable_mfa: boolean;
}): Promise<{ token: string; user: User }> {
  const store = loadStore();
  if (!body.full_name || body.full_name.trim().length < 2) {
    throw new Error('Full name must be at least 2 characters.');
  }
  const email = body.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  const pwErr = checkPasswordPolicy(body.password);
  if (pwErr) throw new Error(pwErr);

  if (store.users.some((u) => u.email === email)) {
    throw new Error('An account with this email already exists.');
  }

  const created = nowStamp();
  const user: StoredUser = {
    id: store.nextUserId++,
    full_name: body.full_name.trim(),
    email,
    phone: body.phone.trim(),
    password: body.password,
    role: 'customer',
    is_active: true,
    mfa_enabled: Boolean(body.enable_mfa),
    failed_attempts: 0,
    locked_until: null,
    created_at: created,
  };

  store.users.push(user);
  store.profiles.push({
    user_id: user.id,
    dob: '',
    gender: '',
    nationality: '',
    address: '',
    city: '',
    postal_code: '',
    occupation: '',
    kyc_doc_type: '',
    kyc_doc_number: '',
    kyc_expiry: '',
    kyc_doc_filename: '',
    kyc_status: 'Not Submitted',
    kyc_rejection_reason: '',
    kyc_submitted_at: null,
    kyc_reviewed_at: null,
    updated_at: created,
  });
  store.loginHistory.unshift({
    id: store.nextLogId++,
    user_id: user.id,
    email,
    status: 'Success',
    device_label: 'Web Browser',
    reason: 'Initial registration',
    created_at: created,
  });

  saveStore(store);
  activeUserId = user.id;
  activeToken = `${user.id}:session`;
  return { token: activeToken, user: toSafeUser(user) };
}

export async function loginAccount(body: { email: string; password: string }): Promise<{
  mfaRequired: boolean;
  token?: string;
  user?: User;
  challengeId?: string;
  verificationPreviewCode?: string;
  email?: string;
}> {
  const store = loadStore();
  const email = body.email.trim().toLowerCase();
  const user = store.users.find((u) => u.email === email);
  const created = nowStamp();

  if (!user) {
    store.loginHistory.unshift({
      id: store.nextLogId++,
      user_id: null,
      email,
      status: 'Failed',
      device_label: 'Web Browser',
      reason: 'Unknown email',
      created_at: created,
    });
    saveStore(store);
    throw new Error('Invalid email or password.');
  }

  if (!user.is_active) {
    throw new Error('Your account has been blocked by an administrator.');
  }

  if (user.locked_until && new Date(user.locked_until).getTime() > Date.now()) {
    throw new Error('Account temporarily locked due to failed logins.');
  }

  if (user.password !== body.password) {
    user.failed_attempts += 1;
    if (user.failed_attempts >= 5) {
      user.locked_until = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      saveStore(store);
      throw new Error('Too many failed attempts. Account locked for 15 minutes.');
    }
    saveStore(store);
    throw new Error(`Invalid email or password. ${5 - user.failed_attempts} attempt(s) remaining before lockout.`);
  }

  user.failed_attempts = 0;
  user.locked_until = null;

  if (user.mfa_enabled) {
    const challengeId = `mfa-${Date.now()}`;
    const code = String(Math.floor(100000 + Math.random() * 900000));
    mfaChallenges.set(challengeId, {
      id: challengeId,
      user_id: user.id,
      code,
      expires_at: Date.now() + 5 * 60 * 1000,
    });
    saveStore(store);
    return {
      mfaRequired: true,
      challengeId,
      verificationPreviewCode: code,
      email: user.email,
    };
  }

  store.loginHistory.unshift({
    id: store.nextLogId++,
    user_id: user.id,
    email: user.email,
    status: 'Success',
    device_label: 'Web Browser',
    reason: 'Password verified',
    created_at: created,
  });
  saveStore(store);

  activeUserId = user.id;
  activeToken = `${user.id}:session`;
  return { mfaRequired: false, token: activeToken, user: toSafeUser(user) };
}

export async function verifyMfaChallenge(body: { challengeId: string; code: string }): Promise<{ token: string; user: User }> {
  const challenge = mfaChallenges.get(body.challengeId);
  if (!challenge || challenge.expires_at < Date.now()) {
    throw new Error('MFA challenge expired or invalid.');
  }
  if (challenge.code !== body.code.trim()) {
    throw new Error('Incorrect 6-digit MFA code.');
  }
  mfaChallenges.delete(body.challengeId);
  const store = loadStore();
  const user = store.users.find((u) => u.id === challenge.user_id);
  if (!user) throw new Error('User not found.');
  activeUserId = user.id;
  activeToken = `${user.id}:session`;
  return { token: activeToken, user: toSafeUser(user) };
}

export async function logoutAccount(): Promise<{ message: string }> {
  activeUserId = null;
  activeToken = null;
  return { message: 'Signed out successfully.' };
}

export async function getCurrentUser(): Promise<{ user: User }> {
  const store = loadStore();
  const user = requireUser(store);
  return { user: toSafeUser(user) };
}

export async function getSecurityOverview(): Promise<{
  mfa_enabled: boolean;
  history: LoginEvent[];
  sessions: ActiveSession[];
}> {
  const store = loadStore();
  const user = requireUser(store);
  const history = store.loginHistory.filter((h) => h.user_id === user.id).slice(0, 20);
  const sessions: ActiveSession[] = [
    {
      session_id: 'browser-01',
      is_current: true,
      device_label: 'Current Browser Session',
      created_at: nowStamp(),
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().replace('T', ' ').slice(0, 19),
    },
  ];
  return { mfa_enabled: user.mfa_enabled, history, sessions };
}

export async function toggleMfa(enabled: boolean): Promise<{ user: User }> {
  const store = loadStore();
  const user = requireUser(store);
  user.mfa_enabled = enabled;
  saveStore(store);
  return { user: toSafeUser(user) };
}

export async function changePassword(body: { current_password: string; new_password: string }): Promise<{ message: string }> {
  const store = loadStore();
  const user = requireUser(store);
  if (user.password && user.password !== body.current_password) {
    throw new Error('Current password is incorrect.');
  }
  const pwErr = checkPasswordPolicy(body.new_password);
  if (pwErr) throw new Error(pwErr);
  user.password = body.new_password;
  store.loginHistory.unshift({
    id: store.nextLogId++,
    user_id: user.id,
    email: user.email,
    status: 'Password Changed',
    device_label: 'Web Browser',
    reason: 'Updated by user',
    created_at: nowStamp(),
  });
  saveStore(store);
  return { message: 'Password updated successfully.' };
}

// Feature 2: Customer Profile & KYC
export async function getProfileAndKyc(): Promise<{ user: User; profile: CustomerProfile }> {
  const store = loadStore();
  const user = requireUser(store);
  let profile = store.profiles.find((p) => p.user_id === user.id);
  if (!profile) {
    profile = {
      user_id: user.id,
      dob: '',
      gender: '',
      nationality: '',
      address: '',
      city: '',
      postal_code: '',
      occupation: '',
      kyc_doc_type: '',
      kyc_doc_number: '',
      kyc_expiry: '',
      kyc_doc_filename: '',
      kyc_status: 'Not Submitted',
      kyc_rejection_reason: '',
      kyc_submitted_at: null,
      kyc_reviewed_at: null,
      updated_at: nowStamp(),
    };
    store.profiles.push(profile);
    saveStore(store);
  }
  return { user: toSafeUser(user), profile };
}

export async function updateCustomerProfile(body: {
  full_name: string;
  phone: string;
  dob: string;
  gender: string;
  nationality: string;
  address: string;
  city: string;
  postal_code: string;
  occupation: string;
}): Promise<{ user: User; profile: CustomerProfile }> {
  const store = loadStore();
  const user = requireUser(store);
  if (!body.full_name || body.full_name.trim().length < 2) {
    throw new Error('Full name is required.');
  }
  if (!body.phone || body.phone.trim().length < 6) {
    throw new Error('Valid phone number is required.');
  }
  user.full_name = body.full_name.trim();
  user.phone = body.phone.trim();

  let profile = store.profiles.find((p) => p.user_id === user.id);
  if (!profile) {
    profile = (await getProfileAndKyc()).profile;
    store.profiles.push(profile);
  }
  profile.dob = body.dob.trim();
  profile.gender = body.gender.trim();
  profile.nationality = body.nationality.trim();
  profile.address = body.address.trim();
  profile.city = body.city.trim();
  profile.postal_code = body.postal_code.trim();
  profile.occupation = body.occupation.trim();
  profile.updated_at = nowStamp();

  store.accounts.forEach((acc) => {
    if (acc.user_id === user.id) acc.owner_name = user.full_name;
  });

  saveStore(store);
  return { user: toSafeUser(user), profile };
}

export async function submitKycVerification(body: {
  kyc_doc_type: string;
  kyc_doc_number: string;
  kyc_expiry: string;
  kyc_doc_filename: string;
}): Promise<{ profile: CustomerProfile }> {
  const store = loadStore();
  const user = requireUser(store);
  const profile = store.profiles.find((p) => p.user_id === user.id);
  if (!profile || !profile.address.trim() || !profile.dob.trim()) {
    throw new Error('Please complete your Date of Birth and Residential Address before submitting KYC.');
  }
  if (!body.kyc_doc_number || body.kyc_doc_number.trim().length < 5) {
    throw new Error('Document number must be at least 5 characters.');
  }

  profile.kyc_doc_type = body.kyc_doc_type;
  profile.kyc_doc_number = body.kyc_doc_number.trim();
  profile.kyc_expiry = body.kyc_expiry.trim();
  profile.kyc_doc_filename = (body.kyc_doc_filename || 'identity-document.pdf').trim().slice(0, 120);
  profile.kyc_status = 'Pending Review';
  profile.kyc_rejection_reason = '';
  profile.kyc_submitted_at = nowStamp();
  profile.updated_at = nowStamp();

  saveStore(store);
  return { profile };
}

// Feature 3: Bank Accounts, Limits & Transactions
export async function getBankAccounts(): Promise<{ accounts: BankAccount[] }> {
  const store = loadStore();
  const user = requireUser(store);
  const accounts = store.accounts.filter((a) => a.user_id === user.id);
  return { accounts };
}

export async function createBankAccount(body: {
  account_name: string;
  account_type: string;
  currency: string;
  initial_deposit: number;
  tenure_months?: number;
  linked_services: string[];
  linked_account_id?: number | null;
}): Promise<{ account: BankAccount }> {
  const store = loadStore();
  const user = requireUser(store);
  const type = body.account_type as AccountType;
  const defaults = ACCOUNT_DEFAULTS[type];
  if (!defaults) {
    throw new Error('Invalid account type.');
  }
  if (!body.account_name || body.account_name.trim().length < 2) {
    throw new Error('Account label/name is required.');
  }
  const deposit = Number(body.initial_deposit ?? 0);
  if (Number.isNaN(deposit) || deposit < defaults.min_balance) {
    throw new Error(`${type} accounts require an opening deposit of at least $${defaults.min_balance.toLocaleString()}.`);
  }
  if (deposit > defaults.max_balance) {
    throw new Error(`Opening deposit cannot exceed $${defaults.max_balance.toLocaleString()}.`);
  }

  const created = nowStamp();
  const account: BankAccount = {
    id: store.nextAccountId++,
    user_id: user.id,
    account_number: generateAccountNumber(type, store.accounts),
    account_name: body.account_name.trim(),
    account_type: type,
    currency: body.currency || 'USD',
    balance: Number(deposit.toFixed(2)),
    min_balance: defaults.min_balance,
    max_balance: defaults.max_balance,
    daily_limit: defaults.daily_limit,
    per_tx_limit: defaults.per_tx_limit,
    interest_rate: defaults.interest_rate,
    tenure_months: type === 'Fixed Deposit' ? Math.max(6, Number(body.tenure_months || 12)) : 0,
    status: 'Active',
    linked_services: body.linked_services?.length ? body.linked_services : ['online_payments'],
    linked_account_id: body.linked_account_id || null,
    created_at: created,
    owner_name: user.full_name,
  };

  store.accounts.push(account);
  if (deposit > 0) {
    store.transactions.unshift({
      id: store.nextTxId++,
      account_id: account.id,
      user_id: user.id,
      tx_type: 'Deposit',
      amount: deposit,
      balance_after: deposit,
      reference: generateReference(),
      description: 'Opening deposit',
      related_account_number: '',
      status: 'Posted',
      created_at: created,
      account_number: account.account_number,
      account_name: account.account_name,
      currency: account.currency,
    });
  }

  saveStore(store);
  return { account };
}

export async function updateAccountSettings(
  accountId: number,
  body: {
    account_name: string;
    daily_limit: number;
    per_tx_limit: number;
    linked_services: string[];
    linked_account_id: number | null;
  }
): Promise<{ account: BankAccount }> {
  const store = loadStore();
  const user = requireUser(store);
  const acc = store.accounts.find((a) => a.id === accountId && a.user_id === user.id);
  if (!acc) throw new Error('Account not found.');
  if (acc.status === 'Closed') throw new Error('Closed accounts cannot be modified.');
  if (body.daily_limit < 100 || body.daily_limit > 1000000) {
    throw new Error('Daily transaction limit must be between $100 and $1,000,000.');
  }
  if (body.per_tx_limit < 50 || body.per_tx_limit > body.daily_limit) {
    throw new Error('Per-transaction limit must be between $50 and the daily limit.');
  }
  if (body.linked_account_id === accountId) {
    throw new Error('An account cannot be linked to itself.');
  }

  acc.account_name = body.account_name.trim() || acc.account_name;
  acc.daily_limit = Number(body.daily_limit);
  acc.per_tx_limit = Number(body.per_tx_limit);
  acc.linked_services = body.linked_services;
  acc.linked_account_id = body.linked_account_id;

  saveStore(store);
  return { account: acc };
}

export async function updateAccountStatus(accountId: number, status: 'Active' | 'Frozen' | 'Closed'): Promise<{ account: BankAccount }> {
  const store = loadStore();
  const user = requireUser(store);
  const acc = store.accounts.find((a) => a.id === accountId && a.user_id === user.id);
  if (!acc) throw new Error('Account not found.');
  if (acc.status === 'Closed') throw new Error('Closed accounts cannot be reopened.');
  if (status === 'Closed' && acc.balance !== 0) {
    throw new Error('Please withdraw or transfer your remaining balance to $0 before closing this account.');
  }
  acc.status = status;
  saveStore(store);
  return { account: acc };
}

export async function transactAccount(
  accountId: number,
  body: {
    action: 'Deposit' | 'Withdrawal' | 'Transfer' | 'Payment';
    amount: number;
    target_account_id?: number;
    description?: string;
  }
): Promise<{ accounts: BankAccount[]; reference: string }> {
  const store = loadStore();
  const user = requireUser(store);
  const acc = store.accounts.find((a) => a.id === accountId && a.user_id === user.id);
  if (!acc) throw new Error('Account not found.');
  if (acc.status !== 'Active') {
    throw new Error(`Transactions are blocked while this account is ${acc.status}.`);
  }

  const amount = Number(body.amount);
  if (Number.isNaN(amount) || amount <= 0) {
    throw new Error('Amount must be greater than zero.');
  }
  if (amount > acc.per_tx_limit) {
    throw new Error(`Amount exceeds your per-transaction limit of $${acc.per_tx_limit.toLocaleString()}.`);
  }

  const ref = generateReference();
  const created = nowStamp();

  if (body.action === 'Deposit') {
    const nextBalance = Number((acc.balance + amount).toFixed(2));
    if (nextBalance > acc.max_balance) {
      throw new Error(`Deposit would exceed maximum account balance of $${acc.max_balance.toLocaleString()}.`);
    }
    acc.balance = nextBalance;
    store.transactions.unshift({
      id: store.nextTxId++,
      account_id: acc.id,
      user_id: user.id,
      tx_type: 'Deposit',
      amount,
      balance_after: nextBalance,
      reference: ref,
      description: (body.description || 'Cash deposit').trim(),
      related_account_number: '',
      status: 'Posted',
      created_at: created,
      account_number: acc.account_number,
      account_name: acc.account_name,
      currency: acc.currency,
    });
  } else {
    const nextBalance = Number((acc.balance - amount).toFixed(2));
    if (nextBalance < acc.min_balance) {
      throw new Error(
        `Insufficient available funds. Minimum required balance for this ${acc.account_type} account is $${acc.min_balance.toLocaleString()}.`
      );
    }

    if (body.action === 'Withdrawal' || body.action === 'Payment') {
      acc.balance = nextBalance;
      store.transactions.unshift({
        id: store.nextTxId++,
        account_id: acc.id,
        user_id: user.id,
        tx_type: body.action,
        amount,
        balance_after: nextBalance,
        reference: ref,
        description: (body.description || (body.action === 'Payment' ? 'Bill / merchant payment' : 'Cash withdrawal')).trim(),
        related_account_number: '',
        status: 'Posted',
        created_at: created,
        account_number: acc.account_number,
        account_name: acc.account_name,
        currency: acc.currency,
      });
    } else {
      const dest = store.accounts.find((a) => a.id === body.target_account_id && a.user_id === user.id);
      if (!dest || dest.id === acc.id) {
        throw new Error('Please select a different destination account.');
      }
      if (dest.status !== 'Active') {
        throw new Error(`Destination account is ${dest.status} and cannot receive funds.`);
      }
      const destNext = Number((dest.balance + amount).toFixed(2));
      if (destNext > dest.max_balance) {
        throw new Error('Transfer exceeds destination account maximum balance.');
      }
      acc.balance = nextBalance;
      dest.balance = destNext;

      store.transactions.unshift(
        {
          id: store.nextTxId++,
          account_id: dest.id,
          user_id: user.id,
          tx_type: 'Transfer In',
          amount,
          balance_after: destNext,
          reference: ref,
          description: (body.description || `Transfer from ${acc.account_name}`).trim(),
          related_account_number: acc.account_number,
          status: 'Posted',
          created_at: created,
          account_number: dest.account_number,
          account_name: dest.account_name,
          currency: dest.currency,
        },
        {
          id: store.nextTxId++,
          account_id: acc.id,
          user_id: user.id,
          tx_type: 'Transfer Out',
          amount,
          balance_after: nextBalance,
          reference: ref,
          description: (body.description || `Transfer to ${dest.account_name}`).trim(),
          related_account_number: dest.account_number,
          status: 'Posted',
          created_at: created,
          account_number: acc.account_number,
          account_name: acc.account_name,
          currency: acc.currency,
        }
      );
    }
  }

  saveStore(store);
  return { accounts: store.accounts.filter((a) => a.user_id === user.id), reference: ref };
}

export async function getAccountTransactions(accountId: number): Promise<{ transactions: AccountTransaction[] }> {
  const store = loadStore();
  const user = requireUser(store);
  return {
    transactions: store.transactions.filter((t) => t.account_id === accountId && t.user_id === user.id).slice(0, 50),
  };
}

export async function getRecentTransactions(): Promise<{ transactions: AccountTransaction[] }> {
  const store = loadStore();
  const user = requireUser(store);
  return {
    transactions: store.transactions.filter((t) => t.user_id === user.id).slice(0, 50),
  };
}
