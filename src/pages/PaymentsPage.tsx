import { useEffect, useState, type FormEvent } from 'react';
import { ArrowUpDown, CheckCircle2, AlertTriangle, Download } from 'lucide-react';
import Layout from '../components/Layout';
import { getBankAccounts, getRecentTransactions, transactAccount } from '../api/client';
import type { AccountTransaction, BankAccount } from '../types/banking';

function formatDisplayDate(raw: string): string {
  const d = new Date(raw.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function PaymentsPage() {
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [transactions, setTransactions] = useState<AccountTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [tab, setTab] = useState<'all' | 'deposits' | 'withdrawals' | 'transfers'>('all');
  const [sortBy, setSortBy] = useState<'date' | 'description' | 'amount'>('date');
  const [sortAsc, setSortAsc] = useState(false);

  // Payment / Transfer Form
  const [showForm, setShowForm] = useState(false);
  const [action, setAction] = useState<'Payment' | 'Transfer' | 'Deposit' | 'Withdrawal'>('Payment');
  const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([getBankAccounts(), getRecentTransactions()])
      .then(([accRes, txRes]) => {
        setAccounts(accRes.accounts);
        setTransactions(txRes.transactions);
        if (accRes.accounts.length > 0) {
          setFromAccountId(String(accRes.accounts[0].id));
          if (accRes.accounts.length > 1) {
            setToAccountId(String(accRes.accounts[1].id));
          }
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fromAccountId) return;
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const res = await transactAccount(Number(fromAccountId), {
        action,
        amount: Number(amount),
        target_account_id: action === 'Transfer' && toAccountId ? Number(toAccountId) : undefined,
        description: description || undefined,
      });
      setAccounts(res.accounts);
      const txRes = await getRecentTransactions();
      setTransactions(txRes.transactions);
      setAmount('');
      setDescription('');
      setShowForm(false);
      setMessage(`${action} completed (${res.reference}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transaction failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleSort = (col: 'date' | 'description' | 'amount') => {
    if (sortBy === col) {
      setSortAsc((v) => !v);
    } else {
      setSortBy(col);
      setSortAsc(true);
    }
  };

  const filtered = transactions
    .filter((t) => {
      if (tab === 'deposits' && t.tx_type !== 'Deposit') return false;
      if (tab === 'withdrawals' && t.tx_type !== 'Withdrawal') return false;
      if (tab === 'transfers' && !['Transfer Out', 'Transfer In', 'Payment'].includes(t.tx_type)) {
        return false;
      }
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

  const exportCsv = () => {
    if (filtered.length === 0) return;
    const rows = [
      ['Date', 'Description', 'Reference', 'Account', 'Type', 'Amount', 'Status'],
      ...filtered.map((t) => [
        t.created_at,
        t.description.replace(/,/g, ' '),
        t.reference,
        t.account_number || '',
        t.tx_type,
        String(t.amount),
        t.status || 'Posted',
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'uiu-bank-transactions.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Layout pageLabel="Payments" searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-serif-display text-3xl font-bold text-[#1B1715]">
            Payments and Transactions
          </h1>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={exportCsv}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm border border-[#DFC6C0] bg-white hover:bg-[#FAF6F2] text-[#2C221E] rounded-lg disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setError('');
                setMessage('');
                setShowForm((v) => !v);
              }}
              className="px-6 py-2 bg-[#C57B57] hover:bg-[#B46B48] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
            >
              {showForm ? 'Close Form' : 'New Payment'}
            </button>
          </div>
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

        {/* New Payment / Transfer Form */}
        {showForm && (
          <form onSubmit={handleSubmit} className="bg-white border border-[#EAE2D9] rounded-md p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#1B1715]">Send Payment or Transfer</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#5E4E47] mb-1">Transaction Type</label>
                <select
                  value={action}
                  onChange={(e) => setAction(e.target.value as 'Payment' | 'Transfer' | 'Deposit' | 'Withdrawal')}
                  className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg bg-white"
                >
                  <option value="Payment">Bill / Merchant Payment</option>
                  <option value="Transfer">Account Transfer</option>
                  <option value="Deposit">Deposit</option>
                  <option value="Withdrawal">Withdrawal</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5E4E47] mb-1">
                  {action === 'Deposit' ? 'To Account' : 'From Account'}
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
                        {a.account_name} (${Number(a.balance).toLocaleString()})
                      </option>
                    ))}
                </select>
              </div>

              {action === 'Transfer' ? (
                <div>
                  <label className="block text-xs font-medium text-[#5E4E47] mb-1">Destination Account</label>
                  <select
                    required
                    value={toAccountId}
                    onChange={(e) => setToAccountId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg bg-white"
                  >
                    <option value="">Select destination</option>
                    {accounts
                      .filter((a) => a.status === 'Active' && String(a.id) !== fromAccountId)
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.account_name} ({a.account_number})
                        </option>
                      ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-[#5E4E47] mb-1">Payee / Description</label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g., Utility bill settlement"
                    className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#5E4E47] mb-1">Amount ($)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="145.00"
                  className="w-full px-3 py-2 text-sm font-mono border border-[#DFC6C0] rounded-lg"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 bg-[#C57B57] hover:bg-[#B46B48] disabled:opacity-60 text-white text-sm font-medium rounded-lg"
              >
                {submitting ? 'Processing...' : `Submit ${action}`}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border border-[#DFC6C0] text-sm rounded-lg text-[#5E4E47]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Underline Filter Tabs */}
        <div className="border-b border-[#E5DDD5] flex items-center gap-10 overflow-x-auto">
          {[
            { id: 'all', label: 'All Transactions' },
            { id: 'transfers', label: 'Payments & Transfers' },
            { id: 'deposits', label: 'Deposits' },
            { id: 'withdrawals', label: 'Withdrawals' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as 'all' | 'deposits' | 'withdrawals' | 'transfers')}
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

        {/* Transactions Ledger Table */}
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
                <th className="py-3 px-4 font-medium">Type</th>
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
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-[#7B6960]">
                    Loading transactions...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-[#7B6960]">
                    No transactions found.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => {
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
                      <td className="py-3.5 px-4 text-xs text-[#5E4E47] whitespace-nowrap">
                        {tx.tx_type}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-[#2C221E] whitespace-nowrap">
                        {isPositive ? '+' : '-'}$
                        {Number(tx.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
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
      </div>
    </Layout>
  );
}
