import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, ArrowUpDown, CheckCircle2, AlertTriangle } from 'lucide-react';
import Layout from '../components/Layout';
import { getBankAccounts, getRecentTransactions, transactAccount } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { AccountTransaction, BankAccount } from '../types/banking';

function formatDisplayDate(raw: string): string {
  const d = new Date(raw.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [transactions, setTransactions] = useState<AccountTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Quick Action state (Deposit / Withdraw / Transfer)
  const [activeAction, setActiveAction] = useState<'Deposit' | 'Withdrawal' | 'Transfer'>('Transfer');
  const [showActionForm, setShowActionForm] = useState(false);
  const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Table sort & pagination
  const [sortBy, setSortBy] = useState<'date' | 'description' | 'amount'>('date');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 4;

  const loadData = async () => {
    const [accRes, txRes] = await Promise.all([getBankAccounts(), getRecentTransactions()]);
    setAccounts(accRes.accounts);
    setTransactions(txRes.transactions);
    if (accRes.accounts.length > 0 && !fromAccountId) {
      setFromAccountId(String(accRes.accounts[0].id));
      if (accRes.accounts.length > 1) {
        setToAccountId(String(accRes.accounts[1].id));
      }
    }
  };

  useEffect(() => {
    loadData()
      .catch(() => {})
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleActionButton = (action: 'Deposit' | 'Withdrawal' | 'Transfer') => {
    setError('');
    setMessage('');
    if (activeAction === action && showActionForm) {
      setShowActionForm(false);
    } else {
      setActiveAction(action);
      setShowActionForm(true);
    }
  };

  const handleSubmitAction = async (e: FormEvent) => {
    e.preventDefault();
    if (!fromAccountId) return;
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const res = await transactAccount(Number(fromAccountId), {
        action: activeAction,
        amount: Number(amount),
        target_account_id: activeAction === 'Transfer' && toAccountId ? Number(toAccountId) : undefined,
        description: description || undefined,
      });
      setAccounts(res.accounts);
      const txRes = await getRecentTransactions();
      setTransactions(txRes.transactions);
      setAmount('');
      setDescription('');
      setShowActionForm(false);
      setMessage(`${activeAction} posted (${res.reference}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transaction failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredTx = transactions
    .filter((t) => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        t.description.toLowerCase().includes(q) ||
        t.reference.toLowerCase().includes(q) ||
        (t.account_number || '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'date') cmp = a.created_at.localeCompare(b.created_at);
      if (sortBy === 'description') cmp = a.description.localeCompare(b.description);
      if (sortBy === 'amount') cmp = Number(a.amount) - Number(b.amount);
      return sortAsc ? cmp : -cmp;
    });

  const totalPages = Math.max(1, Math.ceil(filteredTx.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedTx = filteredTx.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (col: 'date' | 'description' | 'amount') => {
    if (sortBy === col) {
      setSortAsc((v) => !v);
    } else {
      setSortBy(col);
      setSortAsc(true);
    }
  };

  const topTwoAccounts = accounts.filter((a) => a.status !== 'Closed').slice(0, 2);

  return (
    <Layout pageLabel="Home" searchQuery={searchQuery} onSearchChange={(v) => { setSearchQuery(v); setPage(1); }}>
      <div className="space-y-7">
        <h1 className="font-serif-display text-3xl font-bold text-[#1B1715]">
          Welcome Back, {user?.full_name || 'Customer'}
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

        {/* 3-Card Row matching Screenshot */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-36 bg-white border border-[#EAE2D9] rounded-md animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {topTwoAccounts.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => navigate('/accounts')}
                className="bg-white border border-[#EAE2D9] hover:border-[#C57B57] rounded-md px-6 py-7 text-center shadow-[0_1px_4px_rgba(78,59,49,0.06)] transition-colors"
              >
                <p className="text-base font-bold text-[#1B1715]">{acc.account_name}</p>
                <p className="mt-4 text-2xl font-bold text-[#1D5BB8] font-mono tabular-nums">
                  {Number(acc.balance).toLocaleString(undefined, { maximumFractionDigits: 2 })}{' '}
                  <span className="text-base font-semibold">{acc.currency}</span>
                </p>
              </button>
            ))}

            <button
              type="button"
              onClick={() => navigate('/accounts?new=1')}
              className="bg-white border border-[#DFD7D0] hover:border-[#C57B57] rounded-md px-6 py-6 flex flex-col items-center justify-center gap-3 shadow-[0_1px_4px_rgba(78,59,49,0.04)] transition-colors"
            >
              <span className="text-sm font-medium text-[#3E302A]">Add New Account</span>
              <span className="w-12 h-12 rounded-full border-2 border-[#A69C96] flex items-center justify-center text-[#A69C96]">
                <Plus className="w-6 h-6" />
              </span>
            </button>
          </div>
        )}

        <hr className="border-[#E6DCD4]" />

        {/* 4 Action Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {(['Deposit', 'Withdraw', 'Transfer'] as const).map((label) => {
            const apiAction = label === 'Withdraw' ? 'Withdrawal' : label;
            const isSelected = activeAction === apiAction;
            return (
              <button
                key={label}
                type="button"
                onClick={() => handleActionButton(apiAction)}
                className={`py-2 px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#C57B57] text-white hover:bg-[#B46B48]'
                    : 'bg-white border border-[#DFC6C0] text-[#2C221E] hover:bg-[#FAF6F2]'
                }`}
              >
                {label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => navigate('/markets')}
            className="py-2 px-4 rounded-lg text-sm font-medium bg-white border border-[#DFC6C0] text-[#2C221E] hover:bg-[#FAF6F2] transition-colors whitespace-nowrap"
          >
            Trade
          </button>
        </div>

        {/* Inline Quick Transaction Form */}
        {showActionForm && (
          <form
            onSubmit={handleSubmitAction}
            className="bg-white border border-[#EAE2D9] rounded-md p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-[#5E4E47] mb-1">
                {activeAction === 'Deposit' ? 'To Account' : 'From Account'}
              </label>
              <select
                value={fromAccountId}
                onChange={(e) => setFromAccountId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg bg-white"
              >
                {accounts
                  .filter((a) => a.status === 'Active')
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.account_name} ({a.account_number})
                    </option>
                  ))}
              </select>
            </div>

            {activeAction === 'Transfer' && (
              <div>
                <label className="block text-xs font-medium text-[#5E4E47] mb-1">Destination Account</label>
                <select
                  required
                  value={toAccountId}
                  onChange={(e) => setToAccountId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg bg-white"
                >
                  <option value="">Select account</option>
                  {accounts
                    .filter((a) => a.status === 'Active' && String(a.id) !== fromAccountId)
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.account_name} ({a.account_number})
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#5E4E47] mb-1">Amount</label>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="500.00"
                className="w-full px-3 py-2 text-sm font-mono border border-[#DFC6C0] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E4E47] mb-1">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional note"
                className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-2 px-4 bg-[#C57B57] hover:bg-[#B46B48] disabled:opacity-60 text-white text-sm font-medium rounded-lg"
              >
                {submitting ? 'Saving...' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setShowActionForm(false)}
                className="py-2 px-3 border border-[#DFC6C0] text-sm rounded-lg text-[#5E4E47] hover:bg-[#FAF6F2]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Recent Transactions */}
        <div>
          <h2 className="font-serif-display text-2xl font-bold text-[#1B1715] mb-4">
            Recent Transactions
          </h2>

          <div className="bg-white border border-[#EAE2D9] rounded-md overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF7F2] text-xs text-[#6E5F58] border-b border-[#EAE2D9]">
                <tr>
                  <th className="py-3 px-4 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('date')}
                      className="inline-flex items-center gap-1 hover:text-[#1B1715]"
                    >
                      <span>Date</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('description')}
                      className="inline-flex items-center gap-1 hover:text-[#1B1715]"
                    >
                      <span>Description</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4 font-medium">Reference</th>
                  <th className="py-3 px-4 font-medium">Account</th>
                  <th className="py-3 px-4 font-medium text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('amount')}
                      className="inline-flex items-center gap-1 hover:text-[#1B1715]"
                    >
                      <ArrowUpDown className="w-3 h-3" />
                      <span>Amount</span>
                    </button>
                  </th>
                  <th className="py-3 px-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE6]">
                {pagedTx.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-sm text-[#7B6960]">
                      No transactions match your search.
                    </td>
                  </tr>
                ) : (
                  pagedTx.map((tx) => {
                    const isPositive = tx.tx_type === 'Deposit' || tx.tx_type === 'Transfer In';
                    const txStatus = tx.status || 'Posted';
                    return (
                      <tr key={tx.id} className="hover:bg-[#FCF9F5]">
                        <td className="py-3.5 px-4 text-xs text-[#6E5F58] whitespace-nowrap">
                          {formatDisplayDate(tx.created_at)}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-[#2C221E]">{tx.description}</td>
                        <td className="py-3.5 px-4 font-mono text-xs text-[#6E5F58] whitespace-nowrap">
                          {tx.reference}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-[#6E5F58] whitespace-nowrap">
                          {tx.account_number}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-[#2C221E] whitespace-nowrap">
                          {isPositive ? '+' : '-'}$
                          {Number(tx.amount).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {txStatus === 'Posted' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Posted</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded">
                              <AlertTriangle className="w-3 h-3" />
                              <span>Pending</span>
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

          {/* Numeric Pagination */}
          <div className="mt-4 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="px-2.5 py-1 text-xs border border-[#D9D0C7] rounded bg-[#EAE4DF] text-[#7B6960] disabled:opacity-60 hover:bg-[#DFD7D0]"
            >
              Prev
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setPage(n)}
                className={`w-7 h-7 text-xs font-medium rounded border ${
                  n === safePage
                    ? 'bg-[#1D5BB8] border-[#1D5BB8] text-white'
                    : 'bg-white border-[#D9D0C7] text-[#2C221E] hover:bg-[#FAF6F2]'
                }`}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="px-2.5 py-1 text-xs border border-[#D9D0C7] rounded bg-white text-[#2C221E] disabled:opacity-60 hover:bg-[#FAF6F2]"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}
