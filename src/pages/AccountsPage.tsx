import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpDown, CheckCircle2, Clock, Download, Lock } from 'lucide-react';
import Layout from '../components/Layout';
import {
  createBankAccount,
  getAccountTransactions,
  getBankAccounts,
  updateAccountSettings,
  updateAccountStatus,
} from '../api/client';
import type { AccountTransaction, AccountType, BankAccount } from '../types/banking';

const SERVICE_OPTIONS = [
  { id: 'trading_wallet', label: 'Trading Wallet Link' },
  { id: 'online_payments', label: 'Online Payments' },
  { id: 'international_transfers', label: 'International Transfers' },
  { id: 'debit_card', label: 'Debit / ATM Card' },
  { id: 'auto_sweep', label: 'Auto-Sweep Savings' },
];

const TYPE_INFO: Record<AccountType, { min: number }> = {
  Savings: { min: 100 },
  Current: { min: 0 },
  'Fixed Deposit': { min: 1000 },
  'Trading Cash': { min: 0 },
};

export default function AccountsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [transactions, setTransactions] = useState<AccountTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'all' | 'active' | 'pending'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'number' | 'holder' | 'balance'>('number');
  const [sortAsc, setSortAsc] = useState(true);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Open Account Form
  const [showCreate, setShowCreate] = useState(searchParams.get('new') === '1');
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<AccountType>('Savings');
  const [newCurrency, setNewCurrency] = useState('USD');
  const [newDeposit, setNewDeposit] = useState('100');
  const [newTenure, setNewTenure] = useState('12');
  const [newServices, setNewServices] = useState<string[]>(['online_payments']);
  const [creating, setCreating] = useState(false);

  // Settings Form for selected row
  const [editName, setEditName] = useState('');
  const [editDailyLimit, setEditDailyLimit] = useState('');
  const [editPerTxLimit, setEditPerTxLimit] = useState('');
  const [editServices, setEditServices] = useState<string[]>([]);
  const [editLinkedAccountId, setEditLinkedAccountId] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  const selectedAccount = accounts.find((a) => a.id === selectedId) || null;

  const loadAccounts = async (preferId?: number) => {
    const res = await getBankAccounts();
    setAccounts(res.accounts);
    if (preferId !== undefined) {
      setSelectedId(preferId);
    }
  };

  useEffect(() => {
    loadAccounts()
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedAccount) {
      setTransactions([]);
      return;
    }
    setEditName(selectedAccount.account_name);
    setEditDailyLimit(String(selectedAccount.daily_limit));
    setEditPerTxLimit(String(selectedAccount.per_tx_limit));
    setEditServices(selectedAccount.linked_services || []);
    setEditLinkedAccountId(selectedAccount.linked_account_id ? String(selectedAccount.linked_account_id) : '');

    getAccountTransactions(selectedAccount.id)
      .then((res) => setTransactions(res.transactions))
      .catch(() => setTransactions([]));
  }, [selectedAccount]);

  const handleCreateAccount = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setCreating(true);
    try {
      const res = await createBankAccount({
        account_name: newName,
        account_type: newType,
        currency: newCurrency,
        initial_deposit: Number(newDeposit),
        tenure_months: newType === 'Fixed Deposit' ? Number(newTenure) : 0,
        linked_services: newServices,
      });
      await loadAccounts(res.account.id);
      setShowCreate(false);
      setSearchParams({});
      setNewName('');
      setMessage(`Account ${res.account.account_number} opened.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open account.');
    } finally {
      setCreating(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAccount) return;
    setError('');
    setMessage('');
    setSavingSettings(true);
    try {
      await updateAccountSettings(selectedAccount.id, {
        account_name: editName,
        daily_limit: Number(editDailyLimit),
        per_tx_limit: Number(editPerTxLimit),
        linked_services: editServices,
        linked_account_id: editLinkedAccountId ? Number(editLinkedAccountId) : null,
      });
      await loadAccounts(selectedAccount.id);
      setMessage('Account limits and linked services saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save limits.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleStatusChange = async (status: 'Active' | 'Frozen' | 'Closed') => {
    if (!selectedAccount) return;
    setError('');
    setMessage('');
    try {
      await updateAccountStatus(selectedAccount.id, status);
      await loadAccounts(selectedAccount.id);
      setMessage(`Account status updated to ${status}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update status.');
    }
  };

  const toggleService = (list: string[], setter: (v: string[]) => void, id: string) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const toggleSort = (col: 'number' | 'holder' | 'balance') => {
    if (sortBy === col) {
      setSortAsc((v) => !v);
    } else {
      setSortBy(col);
      setSortAsc(true);
    }
  };

  const filteredAccounts = accounts
    .filter((a) => {
      if (tab === 'active' && a.status !== 'Active') return false;
      if (tab === 'pending' && a.status !== 'Pending Approval') return false;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        a.account_number.toLowerCase().includes(q) ||
        a.account_name.toLowerCase().includes(q) ||
        a.account_type.toLowerCase().includes(q) ||
        (a.owner_name || '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'number') cmp = a.account_number.localeCompare(b.account_number);
      if (sortBy === 'holder') cmp = (a.owner_name || '').localeCompare(b.owner_name || '');
      if (sortBy === 'balance') cmp = Number(a.balance) - Number(b.balance);
      return sortAsc ? cmp : -cmp;
    });

  const exportCsv = () => {
    if (!selectedAccount || transactions.length === 0) return;
    const rows = [
      ['Reference', 'Type', 'Amount', 'Balance After', 'Description', 'Date'],
      ...transactions.map((t) => [
        t.reference,
        t.tx_type,
        String(t.amount),
        String(t.balance_after),
        t.description.replace(/,/g, ' '),
        t.created_at,
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${selectedAccount.account_number}-statement.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Layout pageLabel="Accounts" searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      <div className="space-y-6">
        {/* Title + Open Account Button */}
        <div className="flex items-center justify-between gap-4">
          <h1 className="font-serif-display text-3xl font-bold text-[#1B1715]">Accounts</h1>
          <button
            type="button"
            onClick={() => {
              setError('');
              setMessage('');
              setShowCreate((v) => !v);
            }}
            className="px-6 py-2 bg-[#C57B57] hover:bg-[#B46B48] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            {showCreate ? 'Close Form' : 'Open Account'}
          </button>
        </div>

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

        {/* Open New Account Form */}
        {showCreate && (
          <form onSubmit={handleCreateAccount} className="bg-white border border-[#EAE2D9] rounded-md p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#1B1715]">Open New Bank Account</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#5E4E47] mb-1">Account Label</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Savings Reserve"
                  className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5E4E47] mb-1">Type</label>
                <select
                  value={newType}
                  onChange={(e) => {
                    const t = e.target.value as AccountType;
                    setNewType(t);
                    setNewDeposit(String(TYPE_INFO[t].min));
                  }}
                  className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg bg-white"
                >
                  <option value="Current">Current</option>
                  <option value="Savings">Savings</option>
                  <option value="Trading Cash">Trading Cash</option>
                  <option value="Fixed Deposit">Fixed Deposit</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5E4E47] mb-1">Currency</label>
                <select
                  value={newCurrency}
                  onChange={(e) => setNewCurrency(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg bg-white"
                >
                  <option value="USD">USD</option>
                  <option value="GHC">GHC</option>
                  <option value="BDT">BDT</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5E4E47] mb-1">
                  Opening Deposit (Min ${TYPE_INFO[newType].min})
                </label>
                <input
                  type="number"
                  min={TYPE_INFO[newType].min}
                  step="0.01"
                  required
                  value={newDeposit}
                  onChange={(e) => setNewDeposit(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-[#DFC6C0] rounded-lg"
                />
              </div>
            </div>

            {newType === 'Fixed Deposit' && (
              <div className="max-w-xs">
                <label className="block text-xs font-medium text-[#5E4E47] mb-1">Tenure</label>
                <select
                  value={newTenure}
                  onChange={(e) => setNewTenure(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg bg-white"
                >
                  <option value="6">6 Months</option>
                  <option value="12">12 Months</option>
                  <option value="24">24 Months</option>
                </select>
              </div>
            )}

            <div>
              <p className="text-xs font-medium text-[#5E4E47] mb-2">Linked Services</p>
              <div className="flex flex-wrap gap-2.5">
                {SERVICE_OPTIONS.map((svc) => (
                  <label
                    key={svc.id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 text-xs border border-[#EAE2D9] rounded-lg cursor-pointer hover:bg-[#FAF6F2]"
                  >
                    <input
                      type="checkbox"
                      checked={newServices.includes(svc.id)}
                      onChange={() => toggleService(newServices, setNewServices, svc.id)}
                      className="accent-[#C57B57]"
                    />
                    <span>{svc.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2 bg-[#C57B57] hover:bg-[#B46B48] disabled:opacity-60 text-white text-sm font-medium rounded-lg"
              >
                {creating ? 'Opening...' : 'Create Account'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCreate(false);
                  setSearchParams({});
                }}
                className="px-4 py-2 border border-[#DFC6C0] text-sm rounded-lg text-[#5E4E47]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Underline Filter Tabs matching Screenshot */}
        <div className="border-b border-[#E5DDD5] flex items-center gap-10">
          {[
            { id: 'all', label: 'All Accounts' },
            { id: 'active', label: 'Active' },
            { id: 'pending', label: 'Pending Approval' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as 'all' | 'active' | 'pending')}
              className={`pb-3 text-sm transition-colors border-b-2 -mb-px whitespace-nowrap ${
                tab === item.id
                  ? 'border-[#4E3B31] font-semibold text-[#1B1715]'
                  : 'border-transparent text-[#5E4E47] hover:text-[#1B1715]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Accounts Table */}
        <div className="bg-white border border-[#EAE2D9] rounded-md overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FAF7F2] text-xs text-[#6E5F58] border-b border-[#EAE2D9]">
              <tr>
                <th className="py-3 px-5 font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort('number')}
                    className="inline-flex items-center gap-1 hover:text-[#1B1715]"
                  >
                    <span>Account number</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort('holder')}
                    className="inline-flex items-center gap-1 hover:text-[#1B1715]"
                  >
                    <span>Holder</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 font-medium">Type</th>
                <th className="py-3 px-4 font-medium">Currency</th>
                <th className="py-3 px-4 font-medium text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('balance')}
                    className="inline-flex items-center gap-1 hover:text-[#1B1715]"
                  >
                    <ArrowUpDown className="w-3 h-3" />
                    <span>Balance</span>
                  </button>
                </th>
                <th className="py-3 px-5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2ECE6]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-[#7B6960]">
                    Loading accounts...
                  </td>
                </tr>
              ) : filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-[#7B6960]">
                    No accounts in this view.
                  </td>
                </tr>
              ) : (
                filteredAccounts.map((acc) => {
                  const isSelected = acc.id === selectedId;
                  return (
                    <tr
                      key={acc.id}
                      onClick={() => setSelectedId(isSelected ? null : acc.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#FAF4EE]' : 'hover:bg-[#FCF9F5]'
                      }`}
                    >
                      <td className="py-3.5 px-5 font-mono text-xs text-[#2C221E] whitespace-nowrap">
                        {acc.account_number}
                      </td>
                      <td className="py-3.5 px-4 text-[#2C221E] whitespace-nowrap">
                        {acc.owner_name || 'Customer'}
                      </td>
                      <td className="py-3.5 px-4 text-[#5E4E47] whitespace-nowrap">{acc.account_type}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#6E5F58] whitespace-nowrap">
                        {acc.currency}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-[#1B1715] whitespace-nowrap">
                        ${Number(acc.balance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        {acc.status === 'Active' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Active</span>
                          </span>
                        ) : acc.status === 'Pending Approval' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded">
                            <Clock className="w-3 h-3" />
                            <span>Pending</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded">
                            <Lock className="w-3 h-3" />
                            <span>{acc.status}</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-[#7B6960]">
          Click any account row above to manage limits, linked services, freeze/close controls, or view its statement.
        </p>

        {/* Expandable Selected Account Management Panel */}
        {selectedAccount && (
          <div className="space-y-6 pt-2">
            <div className="bg-white border border-[#EAE2D9] rounded-md p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#F2ECE6]">
                <div>
                  <p className="text-xs font-mono text-[#6E5F58]">
                    {selectedAccount.account_number} · {selectedAccount.account_type} · {selectedAccount.interest_rate}% APY
                  </p>
                  <h2 className="text-lg font-bold text-[#1B1715] mt-0.5">{selectedAccount.account_name}</h2>
                </div>

                <div className="flex flex-wrap gap-2">
                  {selectedAccount.status === 'Active' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange('Frozen')}
                      className="px-3 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100"
                    >
                      Freeze Account
                    </button>
                  )}
                  {selectedAccount.status === 'Frozen' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange('Active')}
                      className="px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
                    >
                      Unfreeze Account
                    </button>
                  )}
                  {selectedAccount.status !== 'Closed' && selectedAccount.status !== 'Suspended' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange('Closed')}
                      className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100"
                    >
                      Close Account
                    </button>
                  )}
                </div>
              </div>

              <form onSubmit={handleSaveSettings} className="mt-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#5E4E47] mb-1">Account Name</label>
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5E4E47] mb-1">Daily Limit ($)</label>
                    <input
                      type="number"
                      min="100"
                      max="1000000"
                      required
                      value={editDailyLimit}
                      onChange={(e) => setEditDailyLimit(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-[#DFC6C0] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5E4E47] mb-1">Per-Tx Limit ($)</label>
                    <input
                      type="number"
                      min="50"
                      required
                      value={editPerTxLimit}
                      onChange={(e) => setEditPerTxLimit(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-[#DFC6C0] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5E4E47] mb-1">Linked Account</label>
                    <select
                      value={editLinkedAccountId}
                      onChange={(e) => setEditLinkedAccountId(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg bg-white"
                    >
                      <option value="">None</option>
                      {accounts
                        .filter((a) => a.id !== selectedAccount.id)
                        .map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.account_name} ({a.account_number})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-[#5E4E47] mb-2">Linked Services</p>
                  <div className="flex flex-wrap gap-2.5">
                    {SERVICE_OPTIONS.map((svc) => (
                      <label
                        key={svc.id}
                        className="inline-flex items-center gap-2 px-3 py-1.5 text-xs border border-[#EAE2D9] rounded-lg cursor-pointer hover:bg-[#FAF6F2]"
                      >
                        <input
                          type="checkbox"
                          checked={editServices.includes(svc.id)}
                          onChange={() => toggleService(editServices, setEditServices, svc.id)}
                          className="accent-[#C57B57]"
                        />
                        <span>{svc.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingSettings || selectedAccount.status === 'Closed'}
                  className="px-5 py-2 bg-[#C57B57] hover:bg-[#B46B48] disabled:opacity-60 text-white text-sm font-medium rounded-lg"
                >
                  {savingSettings ? 'Saving...' : 'Save Limits & Linked Services'}
                </button>
              </form>
            </div>

            {/* Statement */}
            <div className="bg-white border border-[#EAE2D9] rounded-md overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#EAE2D9] flex items-center justify-between bg-[#FAF7F2]">
                <h3 className="text-sm font-semibold text-[#1B1715]">
                  Statement · {selectedAccount.account_number}
                </h3>
                <button
                  type="button"
                  onClick={exportCsv}
                  disabled={transactions.length === 0}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4E3B31] hover:text-[#1B1715] disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
              {transactions.length === 0 ? (
                <p className="p-5 text-sm text-[#7B6960]">No transactions on this account yet.</p>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-[#6E5F58] border-b border-[#F2ECE6]">
                    <tr>
                      <th className="py-2.5 px-5 font-medium">Reference</th>
                      <th className="py-2.5 px-4 font-medium">Type</th>
                      <th className="py-2.5 px-4 font-medium">Description</th>
                      <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                      <th className="py-2.5 px-5 font-medium text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2ECE6]">
                    {transactions.map((t) => (
                      <tr key={t.id}>
                        <td className="py-2.5 px-5 font-mono text-xs text-[#6E5F58]">{t.reference}</td>
                        <td className="py-2.5 px-4 text-[#2C221E]">{t.tx_type}</td>
                        <td className="py-2.5 px-4 text-[#5E4E47]">{t.description}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium">
                          {t.tx_type === 'Deposit' || t.tx_type === 'Transfer In' ? '+' : '-'}$
                          {Number(t.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-5 text-right font-mono tabular-nums text-[#5E4E47]">
                          ${Number(t.balance_after).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
