import React, { useState, useEffect } from "react";
import axiosClient from "../api/axiosClient";

export default function Fees() {
  const [invoices, setInvoices] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);

  // Search & Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedClass, setSelectedClass] = useState("");

  // Payment Modal State
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [payAmount, setPayAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");

  // Generate Invoice Modal State
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [genForm, setGenForm] = useState({
    class_id: "",
    fee_structure_id: 1,
    due_date: new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0],
  });

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    const delay = setTimeout(() => {
      fetchInvoices();
    }, 300);
    return () => clearTimeout(delay);
  }, [search, statusFilter, selectedClass]);

  const fetchClasses = async () => {
    try {
      const res = await axiosClient.get("/academic/classes");
      setClasses(res.data?.data || []);
    } catch (err) {
      console.error("Failed to fetch classes:", err);
    }
  };

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get(
        `/fees/invoices?search=${encodeURIComponent(search.trim())}&status=${statusFilter}&class_id=${selectedClass}`
      );
      setInvoices(res.data?.data || []);
    } catch (err) {
      console.error("Failed to fetch invoices:", err);
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  };

  const openPaymentModal = (inv) => {
    const total = Number(inv.total_amount ?? inv.amount ?? 0);
    const paid = Number(inv.paid_amount ?? 0);
    const due = Number(inv.due_amount ?? total - paid);

    setSelectedInvoice(inv);
    setPayAmount(due > 0 ? due : "");
  };

 const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!selectedInvoice) return;

    try {
      const today = new Date().toISOString().split("T")[0]; // আজকের তারিখ YYYY-MM-DD ফরম্যাটে

      await axiosClient.post("/fees/payments", {
        invoice_id: selectedInvoice.id,
        amount_paid: Number(payAmount),
        payment_method: paymentMethod,
        payment_date: today,
      });

      alert("Payment recorded successfully!");
      setSelectedInvoice(null);
      fetchInvoices();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to record payment");
    }
  };

  const handleGenerateInvoices = async (e) => {
    e.preventDefault();
    try {
      const res = await axiosClient.post("/fees/invoices/generate", {
        class_id: Number(genForm.class_id),
        fee_structure_id: Number(genForm.fee_structure_id),
        due_date: genForm.due_date,
      });
      alert(res.data?.message || "Invoices generated successfully!");
      setIsGenerateOpen(false);
      fetchInvoices();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to generate invoices");
    }
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Fee & Invoicing Management
          </h1>
          <p className="text-sm text-slate-500">
            Track student tuition, dues, and record collections ({invoices.length} invoices)
          </p>
        </div>

        <button
          onClick={() => setIsGenerateOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-lg shadow-sm transition"
        >
          + Generate Invoices
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-wrap gap-4 mb-6">
        <input
          type="text"
          placeholder="Search by Student Name, Roll, Adm No, or Invoice No..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-[240px] px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
        />

        <select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
          className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
        >
          <option value="">All Classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
        >
          <option value="">All Status (Paid & Unpaid)</option>
          <option value="UNPAID">Unpaid (Due Only)</option>
          <option value="PARTIAL">Partial</option>
          <option value="PAID">Paid</option>
        </select>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 text-sm">
                <th className="p-4">Invoice No</th>
                <th className="p-4">Student Details</th>
                <th className="p-4">Class & Roll</th>
                <th className="p-4">Purpose / Fee Type</th>
                <th className="p-4">Total (৳)</th>
                <th className="p-4">Paid (৳)</th>
                <th className="p-4">Due (৳)</th>
                <th className="p-4">Due Date</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {loading ? (
                <tr>
                  <td colSpan="10" className="text-center p-6 text-slate-500">
                    Loading invoices...
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan="10" className="text-center p-6 text-slate-400">
                    No invoices found.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => {
                  const student = inv.student || {};
                  const paid = Number(inv.paid_amount ?? 0);
                  const due = Number(inv.due_amount ?? 0);
                  const total = Number(inv.total_amount ?? inv.amount ?? paid + due);

                  return (
                    <tr key={inv.id} className="hover:bg-slate-50 transition">
                      <td className="p-4 font-mono text-xs text-blue-600 font-semibold">
                        {inv.invoice_number || `INV-${inv.id}`}
                      </td>

                      <td className="p-4">
                        <div className="font-semibold text-slate-800">
                          {student.user?.name || `Student #${inv.student_id}`}
                        </div>
                        <div className="text-xs text-slate-400 font-mono">
                          Adm: {student.admission_no || "N/A"}
                        </div>
                      </td>

                      <td className="p-4">
                        <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs font-semibold mr-1">
                          {student.class?.name || `Class ${student.class_id || "-"}`}
                        </span>
                        <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-xs">
                          {student.section?.name || "-"}
                        </span>
                        <div className="text-xs text-slate-500 mt-1">
                          Roll: <span className="font-bold">{student.roll_no || "-"}</span>
                        </div>
                      </td>

                      <td className="p-4 text-slate-700">
                        {inv.fee_structure?.name || inv.title || "Tuition Fee"}
                      </td>

                      <td className="p-4 font-semibold text-slate-800">{total}</td>
                      <td className="p-4 text-emerald-600 font-semibold">{paid}</td>
                      <td className="p-4 text-rose-600 font-bold">{due}</td>

                      <td className="p-4 text-xs text-slate-500 font-mono">
                        {inv.due_date || "-"}
                      </td>

                      <td className="p-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                            inv.status === "PAID"
                              ? "bg-emerald-100 text-emerald-700"
                              : inv.status === "PARTIAL"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>

                      <td className="p-4 text-right whitespace-nowrap">
                        {inv.status !== "PAID" ? (
                          <button
                            onClick={() => openPaymentModal(inv)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-1.5 rounded transition"
                          >
                            Record Payment
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400 font-medium">
                            Settled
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

      {/* Record Payment Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-1">
              Record Fee Payment
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Student: <strong>{selectedInvoice.student?.user?.name}</strong> (Roll:{" "}
              {selectedInvoice.student?.roll_no})
            </p>

            <form onSubmit={handleRecordPayment} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Amount to Pay (৳)
                </label>
                <input
                  required
                  type="number"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full border p-2 rounded mt-1 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full border p-2 rounded mt-1 text-sm"
                >
                  <option value="CASH">Cash</option>
                  <option value="BKASH">bKash</option>
                  <option value="BANK">Bank Transfer</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedInvoice(null)}
                  className="px-4 py-2 border rounded-lg text-sm text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold"
                >
                  Confirm Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Generate Invoices Modal */}
      {isGenerateOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4">
              Generate Class Invoices
            </h2>
            <form onSubmit={handleGenerateInvoices} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Select Class
                </label>
                <select
                  required
                  value={genForm.class_id}
                  onChange={(e) =>
                    setGenForm({ ...genForm, class_id: e.target.value })
                  }
                  className="w-full border p-2 rounded mt-1 text-sm"
                >
                  <option value="">Choose Class</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Fee Structure ID
                </label>
                <input
                  required
                  type="number"
                  value={genForm.fee_structure_id}
                  onChange={(e) =>
                    setGenForm({ ...genForm, fee_structure_id: e.target.value })
                  }
                  className="w-full border p-2 rounded mt-1 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Due Date
                </label>
                <input
                  required
                  type="date"
                  value={genForm.due_date}
                  onChange={(e) =>
                    setGenForm({ ...genForm, due_date: e.target.value })
                  }
                  className="w-full border p-2 rounded mt-1 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsGenerateOpen(false)}
                  className="px-4 py-2 border rounded-lg text-sm text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold"
                >
                  Generate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}