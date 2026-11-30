import React, { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';

export default function FeeManagement() {
  const [studentId, setStudentId] = useState('');
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activePaymentModal, setActivePaymentModal] = useState(null);

  const [paymentData, setPaymentData] = useState({
    amount_paid: '',
    payment_method: 'CASH',
    transaction_id: '',
    payment_date: new Date().toISOString().split('T')[0]
  });

  const fetchStudentInvoices = async () => {
    if (!studentId) return;
    setLoading(true);
    try {
      const res = await axiosClient.get(`/fees/students/${studentId}/invoices`);
      setInvoices(res.data.data || []);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to load invoices');
    } finally {
      setLoading(false);
    }
  };

  const handleMakePayment = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post('/fees/payments', {
        invoice_id: activePaymentModal.id,
        amount_paid: Number(paymentData.amount_paid),
        payment_method: paymentData.payment_method,
        transaction_id: paymentData.transaction_id,
        payment_date: paymentData.payment_date
      });
      alert('Payment recorded successfully!');
      setActivePaymentModal(null);
      fetchStudentInvoices();
    } catch (err) {
      alert(err.response?.data?.message || 'Payment failed');
    }
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Fee & Invoicing Management</h1>
          <p className="text-sm text-slate-500">Track student tuition, dues, and record collections</p>
        </div>
      </div>

      {/* Student Lookup */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex gap-4 max-w-lg mb-6">
        <input
          type="number"
          placeholder="Enter Student ID..."
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
          className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          onClick={fetchStudentInvoices}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-5 py-2 rounded-lg shadow-sm"
        >
          Search Invoices
        </button>
      </div>

      {/* Invoice Grid */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 text-sm">
              <th className="p-4">Invoice No</th>
              <th className="p-4">Title / Purpose</th>
              <th className="p-4">Total</th>
              <th className="p-4">Paid</th>
              <th className="p-4">Due</th>
              <th className="p-4">Due Date</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {loading ? (
              <tr><td colSpan="8" className="text-center p-6">Loading invoices...</td></tr>
            ) : invoices.length === 0 ? (
              <tr><td colSpan="8" className="text-center p-6 text-slate-400">No invoices for this student.</td></tr>
            ) : (
              invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50">
                  <td className="p-4 font-semibold text-slate-800">{inv.invoice_no}</td>
                  <td className="p-4 font-medium text-slate-700">{inv.title}</td>
                  <td className="p-4">৳ {inv.total_amount}</td>
                  <td className="p-4 text-emerald-600 font-semibold">৳ {inv.paid_amount}</td>
                  <td className="p-4 text-rose-600 font-semibold">৳ {inv.due_amount}</td>
                  <td className="p-4 text-slate-500">{inv.due_date}</td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      inv.status === 'PAID' ? 'bg-emerald-100 text-emerald-700' :
                      inv.status === 'PARTIALLY_PAID' ? 'bg-amber-100 text-amber-700' :
                      'bg-rose-100 text-rose-700'
                    }`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="p-4 text-center">
                    {inv.status !== 'PAID' ? (
                      <button
                        onClick={() => {
                          setActivePaymentModal(inv);
                          setPaymentData({ ...paymentData, amount_paid: inv.due_amount });
                        }}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm"
                      >
                        Collect Fee
                      </button>
                    ) : (
                      <span className="text-slate-400 text-xs">Cleared</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Collect Payment Modal */}
      {activePaymentModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex justify-center items-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-2">Record Payment</h2>
            <p className="text-xs text-slate-500 mb-4">Invoice: {activePaymentModal.invoice_no} (Due: ৳{activePaymentModal.due_amount})</p>
            <form onSubmit={handleMakePayment} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600">Amount to Pay (৳)</label>
                <input
                  required
                  type="number"
                  max={activePaymentModal.due_amount}
                  value={paymentData.amount_paid}
                  onChange={(e) => setPaymentData({ ...paymentData, amount_paid: e.target.value })}
                  className="w-full border p-2 rounded mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Payment Method</label>
                <select
                  value={paymentData.payment_method}
                  onChange={(e) => setPaymentData({ ...paymentData, payment_method: e.target.value })}
                  className="w-full border p-2 rounded mt-1"
                >
                  <option value="CASH">Cash</option>
                  <option value="BANK">Bank Transfer</option>
                  <option value="CHEQUE">Cheque</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Transaction/Ref ID</label>
                <input
                  type="text"
                  value={paymentData.transaction_id}
                  onChange={(e) => setPaymentData({ ...paymentData, transaction_id: e.target.value })}
                  className="w-full border p-2 rounded mt-1"
                  placeholder="Optional"
                />
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <button type="button" onClick={() => setActivePaymentModal(null)} className="px-4 py-2 border rounded-lg text-slate-600">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg">Confirm Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}