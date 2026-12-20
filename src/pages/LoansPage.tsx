import { useState } from 'react';
import Layout from '../components/Layout';

const LOAN_PRODUCTS = [
  { name: 'Personal Loan', rate: '8.5%', maxAmount: '$25,000', term: '12 - 48 months' },
  { name: 'Home Mortgage', rate: '6.2%', maxAmount: '$500,000', term: '60 - 240 months' },
  { name: 'SME Business Loan', rate: '7.9%', maxAmount: '$150,000', term: '12 - 60 months' },
  { name: 'Education Loan', rate: '5.5%', maxAmount: '$40,000', term: '24 - 72 months' },
];

export default function LoansPage() {
  const [amount, setAmount] = useState('10000');
  const [months, setMonths] = useState('24');
  const [annualRate, setAnnualRate] = useState('8.5');

  const principal = Math.max(0, Number(amount || 0));
  const n = Math.max(1, Number(months || 1));
  const r = Math.max(0, Number(annualRate || 0)) / 100 / 12;
  const emi =
    r === 0
      ? principal / n
      : (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);

  return (
    <Layout pageLabel="Loans">
      <div className="space-y-6">
        <h1 className="font-serif-display text-3xl font-bold text-[#1B1715]">Loans &amp; Credit</h1>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#EAE2D9] rounded-md overflow-x-auto">
            <div className="px-5 py-3.5 border-b border-[#EAE2D9] bg-[#FAF7F2]">
              <h2 className="text-sm font-semibold text-[#1B1715]">Available Loan Programs</h2>
            </div>
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-[#6E5F58] border-b border-[#F2ECE6]">
                <tr>
                  <th className="py-3 px-5 font-medium">Program</th>
                  <th className="py-3 px-4 font-medium">APR</th>
                  <th className="py-3 px-4 font-medium">Max Limit</th>
                  <th className="py-3 px-5 font-medium">Term</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE6]">
                {LOAN_PRODUCTS.map((loan) => (
                  <tr key={loan.name} className="hover:bg-[#FCF9F5]">
                    <td className="py-3 px-5 font-medium text-[#1B1715]">{loan.name}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-[#1D5BB8]">{loan.rate}</td>
                    <td className="py-3 px-4 font-mono tabular-nums">{loan.maxAmount}</td>
                    <td className="py-3 px-5 text-[#5E4E47]">{loan.term}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#EAE2D9] rounded-md p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#1B1715]">Repayment Estimator</h2>
            <div>
              <label className="block text-xs font-medium text-[#5E4E47] mb-1">Loan Amount ($)</label>
              <input
                type="number"
                min="500"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-[#DFC6C0] rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5E4E47] mb-1">Months</label>
                <input
                  type="number"
                  min="6"
                  max="240"
                  value={months}
                  onChange={(e) => setMonths(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-[#DFC6C0] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5E4E47] mb-1">Annual Rate (%)</label>
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  value={annualRate}
                  onChange={(e) => setAnnualRate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-[#DFC6C0] rounded-lg"
                />
              </div>
            </div>
            <div className="pt-3 border-t border-[#F2ECE6]">
              <p className="text-xs text-[#6E5F58]">Estimated Monthly Installment</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#1D5BB8] mt-1">
                ${emi.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
