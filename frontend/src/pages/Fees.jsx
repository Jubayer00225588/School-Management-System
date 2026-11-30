import React, { useState } from "react";
import axiosClient from "../api/axiosClient";

export default function Fees() {
  const [studentId, setStudentId] = useState("");
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // Modal State
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generateData, setGenerateData] = useState({
    fee_type_id: 1, // 1 = Tuition Fee (DB-তে ইনসার্ট করা)
    class_id: 1, // 1 = Class 6
    amount: 1500,
    due_date: "2026-10-10",
  });

  // ১. নির্দিষ্ট স্টুডেন্টের ইনভয়েস সার্চ করা
  const fetchInvoices = async (e) => {
    if (e) e.preventDefault();
    if (!studentId) return;
    setLoading(true);
    setMessage("");
    try {
      const res = await axiosClient.get(`/fees/students/${studentId}/invoices`);
      setInvoices(res.data.data || []);
      if (!res.data.data || res.data.data.length === 0) {
        setMessage("এই শিক্ষার্থীর কোনো ইনভয়েস পাওয়া যায়নি।");
      }
    } catch (err) {
      setInvoices([]);
      setMessage(err.response?.data?.message || "Failed to fetch invoices");
    } finally {
      setLoading(false);
    }
  };

  // ২. পুরো ক্লাসের জন্য ইনভয়েস জেনারেট করা
  const handleGenerateInvoices = async (e) => {
    e.preventDefault();
    try {
      // প্রথমে ফি স্ট্রাকচার তৈরি (fee_type_id সহ)
      const structRes = await axiosClient.post("/fees/structures", {
        fee_type_id: Number(generateData.fee_type_id),
        class_id: Number(generateData.class_id),
        academic_year_id: 1,
        amount: Number(generateData.amount),
        frequency: "MONTHLY",
      });

      const structureId = structRes.data.data.id;

      // ফি টাইপের নাম নির্ধারণ
      const feeNames = {
        1: "Monthly Tuition Fee",
        2: "Examination Fee",
        3: "Admission Fee",
      };
      const invoiceTitle = feeNames[generateData.fee_type_id] || "Tuition Fee";

      // এরপর ওই ক্লাসের সকল শিক্ষার্থীর জন্য ইনভয়েস তৈরি (title সহ)
      await axiosClient.post("/fees/invoices/generate", {
        fee_structure_id: structureId,
        class_id: Number(generateData.class_id),
        title: invoiceTitle, // <--- এই ফিল্ডটি মিসিং ছিল
        due_date: generateData.due_date,
      });

      alert("🎉 সফলভাবে পুরো ক্লাসের জন্য ইনভয়েস জেনারেট হয়েছে!");
      setShowGenerateModal(false);
      if (studentId) fetchInvoices();
    } catch (err) {
      alert("Error: " + (err.response?.data?.message || err.message));
    }
  };

  // ৩. ফি পেমেন্ট রিসিভ করা (অফলাইন/ক্যাশ)
  const handlePayInvoice = async (invoiceId, dueAmount) => {
    const amountToPay = prompt(
      `বকেয়া ফি পরিশোধ করুন (Due: ৳${dueAmount}):`,
      dueAmount,
    );
    if (!amountToPay) return;

    try {
      await axiosClient.post("/fees/payments", {
        invoice_id: invoiceId,
        amount: Number(amountToPay),
        payment_method: "CASH",
        transaction_id: "TXN-" + Date.now(),
      });
      alert("✅ পেমেন্ট সফলভাবে জমা হয়েছে!");
      fetchInvoices();
    } catch (err) {
      alert("Payment failed: " + (err.response?.data?.message || err.message));
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header with Generate Button */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Fee & Invoicing Management
          </h1>
          <p className="text-sm text-slate-500">
            Track student tuition, dues, and record collections
          </p>
        </div>
        <button
          onClick={() => setShowGenerateModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-lg shadow transition text-sm flex items-center gap-2"
        >
          + Generate Invoices
        </button>
      </div>

      {/* Search Bar */}
      <form
        onSubmit={fetchInvoices}
        className="bg-white p-4 rounded-xl shadow-sm border flex gap-3"
      >
        <input
          type="number"
          placeholder="Enter Student Database ID (e.g. 1)"
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
          className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          required
        />
        <button
          type="submit"
          className="bg-slate-800 hover:bg-slate-900 text-white px-5 py-2 rounded-lg text-sm font-medium"
        >
          {loading ? "Searching..." : "Search Invoices"}
        </button>
      </form>

      {message && (
        <div className="text-sm text-rose-600 bg-rose-50 p-3 rounded-lg border border-rose-200">
          {message}
        </div>
      )}

      {/* Invoice Table */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-slate-600 font-semibold">
            <tr>
              <th className="px-6 py-3">Invoice No</th>
              <th className="px-6 py-3">Purpose / Fee Type</th>
              <th className="px-6 py-3">Total (৳)</th>
              <th className="px-6 py-3">Paid (৳)</th>
              <th className="px-6 py-3">Due (৳)</th>
              <th className="px-6 py-3">Due Date</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {invoices.length > 0 ? (
              invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4 font-mono font-medium text-blue-600">
                    {inv.invoice_no}
                  </td>
                  <td className="px-6 py-4">
                    {inv.fee_structure?.fee_type?.name || "Tuition Fee"}
                  </td>
                  <td className="px-6 py-4 font-semibold">{inv.amount}</td>
                  <td className="px-6 py-4 text-emerald-600">
                    {inv.paid_amount}
                  </td>
                  <td className="px-6 py-4 text-rose-600 font-semibold">
                    {inv.due_amount}
                  </td>
                  <td className="px-6 py-4 text-slate-500">
                    {inv.due_date?.slice(0, 10)}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                        inv.status === "PAID"
                          ? "bg-emerald-100 text-emerald-800"
                          : inv.status === "PARTIAL"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {inv.status !== "PAID" ? (
                      <button
                        onClick={() => handlePayInvoice(inv.id, inv.due_amount)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded text-xs font-semibold"
                      >
                        Record Payment
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400 font-medium">
                        Cleared
                      </span>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan="8"
                  className="px-6 py-8 text-center text-slate-400"
                >
                  No invoices found. Generate invoices first or search with
                  valid Student ID.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal: Generate Invoices */}
      {showGenerateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-slate-800">
              Generate Class Invoices
            </h2>
            <form onSubmit={handleGenerateInvoices} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Fee Type
                </label>
                <select
                  value={generateData.fee_type_id}
                  onChange={(e) =>
                    setGenerateData({
                      ...generateData,
                      fee_type_id: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                >
                  <option value={1}>Tuition Fee (বেতন)</option>
                  <option value={2}>Exam Fee (পরীক্ষার ফি)</option>
                  <option value={3}>Admission Fee (ভর্তি ফি)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Select Class
                </label>
                <select
                  value={generateData.class_id}
                  onChange={(e) =>
                    setGenerateData({
                      ...generateData,
                      class_id: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                >
                  <option value={1}>Class 6</option>
                  <option value={2}>Class 7</option>
                  <option value={3}>Class 8</option>
                  <option value={4}>Class 9</option>
                  <option value={5}>Class 10</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Amount (৳)
                </label>
                <input
                  type="number"
                  value={generateData.amount}
                  onChange={(e) =>
                    setGenerateData({ ...generateData, amount: e.target.value })
                  }
                  className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Due Date
                </label>
                <input
                  type="date"
                  value={generateData.due_date}
                  onChange={(e) =>
                    setGenerateData({
                      ...generateData,
                      due_date: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowGenerateModal(false)}
                  className="px-4 py-2 border rounded-lg text-sm text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700"
                >
                  Generate Now
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
