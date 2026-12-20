import { useEffect, useState, type FormEvent } from 'react';
import Layout from '../components/Layout';
import { getBankAccounts, transactAccount } from '../api/client';
import type { BankAccount } from '../types/banking';

const MARKET_STOCKS = [
  { symbol: 'AAPL', name: 'Apple Inc.', price: 189.40, change: '+1.24%' },
  { symbol: 'MSFT', name: 'Microsoft Corp.', price: 428.15, change: '+0.85%' },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', price: 176.80, change: '-0.42%' },
  { symbol: 'AMZN', name: 'Amazon.com Inc.', price: 194.20, change: '+1.67%' },
  { symbol: 'NVDA', name: 'NVIDIA Corp.', price: 132.50, change: '+2.35%' },
];

export default function MarketsPage() {
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [selectedSymbol, setSelectedSymbol] = useState('AAPL');
  const [side, setSide] = useState<'Buy' | 'Sell'>('Buy');
  const [shares, setShares] = useState('2');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    getBankAccounts()
      .then((res) => {
        setAccounts(res.accounts);
        const trading = res.accounts.find((a) => a.account_type === 'Trading Cash' && a.status === 'Active');
        const fallback = res.accounts.find((a) => a.status === 'Active');
        if (trading) setSelectedAccountId(String(trading.id));
        else if (fallback) setSelectedAccountId(String(fallback.id));
      })
      .catch(() => {});
  }, []);

  const stock = MARKET_STOCKS.find((s) => s.symbol === selectedSymbol) || MARKET_STOCKS[0];
  const orderTotal = Number((stock.price * Math.max(1, Number(shares || 0))).toFixed(2));

  const handleOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAccountId) return;
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const res = await transactAccount(Number(selectedAccountId), {
        action: side === 'Buy' ? 'Payment' : 'Deposit',
        amount: orderTotal,
        description: `${side} ${shares} ${stock.symbol} @ $${stock.price.toFixed(2)}`,
      });
      setAccounts(res.accounts);
      setMessage(`${side} order executed for ${shares} ${stock.symbol} (${res.reference}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout pageLabel="Markets">
      <div className="space-y-6">
        <h1 className="font-serif-display text-3xl font-bold text-[#1B1715]">Markets &amp; Trading</h1>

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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#EAE2D9] rounded-md overflow-x-auto">
            <div className="px-5 py-3.5 border-b border-[#EAE2D9] bg-[#FAF7F2]">
              <h2 className="text-sm font-semibold text-[#1B1715]">Market Watchlist</h2>
            </div>
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-[#6E5F58] border-b border-[#F2ECE6]">
                <tr>
                  <th className="py-3 px-5 font-medium">Symbol</th>
                  <th className="py-3 px-4 font-medium">Company</th>
                  <th className="py-3 px-4 font-medium text-right">Price</th>
                  <th className="py-3 px-5 font-medium text-right">24h</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE6]">
                {MARKET_STOCKS.map((item) => (
                  <tr
                    key={item.symbol}
                    onClick={() => setSelectedSymbol(item.symbol)}
                    className={`cursor-pointer ${
                      selectedSymbol === item.symbol ? 'bg-[#FAF4EE]' : 'hover:bg-[#FCF9F5]'
                    }`}
                  >
                    <td className="py-3 px-5 font-mono font-semibold text-[#1B1715]">{item.symbol}</td>
                    <td className="py-3 px-4 text-[#5E4E47]">{item.name}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">${item.price.toFixed(2)}</td>
                    <td
                      className={`py-3 px-5 text-right font-mono tabular-nums text-xs font-medium ${
                        item.change.startsWith('+') ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {item.change}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#EAE2D9] rounded-md p-6">
            <h2 className="text-base font-semibold text-[#1B1715] mb-4">Place Trade Order</h2>
            <form onSubmit={handleOrder} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#5E4E47] mb-1">Settlement Account</label>
                <select
                  value={selectedAccountId}
                  onChange={(e) => setSelectedAccountId(e.target.value)}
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5E4E47] mb-1">Stock</label>
                  <select
                    value={selectedSymbol}
                    onChange={(e) => setSelectedSymbol(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg bg-white"
                  >
                    {MARKET_STOCKS.map((s) => (
                      <option key={s.symbol} value={s.symbol}>
                        {s.symbol} (${s.price.toFixed(2)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5E4E47] mb-1">Side</label>
                  <select
                    value={side}
                    onChange={(e) => setSide(e.target.value as 'Buy' | 'Sell')}
                    className="w-full px-3 py-2 text-sm border border-[#DFC6C0] rounded-lg bg-white"
                  >
                    <option value="Buy">Buy</option>
                    <option value="Sell">Sell</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5E4E47] mb-1">Shares</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={shares}
                  onChange={(e) => setShares(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-[#DFC6C0] rounded-lg"
                />
              </div>

              <p className="text-sm text-[#5E4E47]">
                Estimated Total:{' '}
                <strong className="font-mono tabular-nums text-[#1D5BB8]">${orderTotal.toLocaleString()}</strong>
              </p>

              <button
                type="submit"
                disabled={submitting || !selectedAccountId}
                className="w-full py-2 px-4 bg-[#C57B57] hover:bg-[#B46B48] disabled:opacity-60 text-white text-sm font-medium rounded-lg"
              >
                {submitting ? 'Submitting...' : `${side} ${stock.symbol}`}
              </button>
            </form>
          </div>
        </div>
      </div>
    </Layout>
  );
}
