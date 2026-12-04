import React, { useState, useEffect } from "react";
import axiosClient from "../api/axiosClient";
import { Calendar, CheckCircle2, AlertCircle, Clock, CreditCard, Plus, RotateCcw } from "lucide-react";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const FEE_TYPES = [
  { label: "Monthly Tuition Fee", defaultAmount: 1500 },
  { label: "Exam Fee", defaultAmount: 1000 },
  { label: "Admission Fee", defaultAmount: 5000 },
  { label: "Library & Lab Fee", defaultAmount: 800 },
];

export default function Fees() {
  const [invoices, setInvoices] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);

  // Search & Filters (ডিফল্টভাবে খালি থাকবে যাতে সব ইনভয়েস সাথে সাথে দেখা যায়)
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [feeTypeFilter, setFeeTypeFilter] = useState("");

  // Single Invoice Payment Modal
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [payAmount, setPayAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");

  // 12-Month Student Ledger & Multi-Month Payment Modal
  const [ledgerStudent, setLedgerStudent] = useState(null);
  const [selectedMultiIds, setSelectedMultiIds] = useState([]);
  const [multiMethod, setMultiMethod] = useState("CASH");
  const [multiPaying, setMultiPaying] = useState(false);

  // Generate Invoice Modal State
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [genForm, setGenForm] = useState({
    class_id: "",
    fee_type: "Monthly Tuition Fee",
    billing_month: MONTHS[new Date().getMonth()],
    amount: 1500,
    due_date: new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0],
  });

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    const delay = setTimeout(() => {
      fetchInvoices();
    }, 200);
    return () => clearTimeout(delay);
  }, [search, statusFilter, selectedClass, monthFilter, feeTypeFilter]);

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
      const params = new URLSearchParams({
        search: search.trim(),
        status: statusFilter,
        class_id: selectedClass,
        month: monthFilter,
        fee_type: feeTypeFilter,
      });
      const res = await axiosClient.get(`/fees/invoices?${params.toString()}`);
      setInvoices(res.data?.data || []);
    } catch (err) {
      console.error("Failed to fetch invoices:", err);
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("");
    setSelectedClass("");
    setMonthFilter("");
    setFeeTypeFilter("");
  };

  const openPaymentModal = (inv) => {
    const total = Number(inv.total_amount ?? 0);
    const paid = Number(inv.paid_amount ?? 0);
    const due = Number(inv.due_amount ?? total - paid);

    setSelectedInvoice(inv);
    setPayAmount(due > 0 ? due : "");
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!selectedInvoice) return;

    try {
      const today = new Date().toISOString().split("T")[0];
      await axiosClient.post("/fees/payments", {
        invoice_id: selectedInvoice.id,
        amount_paid: Number(payAmount),
        payment_method: paymentMethod,
        payment_date: today,
      });

      alert(
        `Payment recorded for ${selectedInvoice.billing_month} (${selectedInvoice.fee_type})!`
      );
      setSelectedInvoice(null);
      fetchInvoices();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to record payment");
    }
  };

  // নির্দিষ্ট স্টুডেন্টের January–December ১২ মাসের হিসাব খোলার ফাংশন
  const openStudentLedger = async (student) => {
    setLedgerStudent(student);
    try {
      // সব ফিল্টার ছাড়া ওই স্টুডেন্টের সম্পূর্ণ বছরের ইনভয়েসগুলো লোড করা
      const res = await axiosClient.get(
        `/fees/invoices?search=${encodeURIComponent(student.admission_no || student.user?.name || "")}`
      );
      const allForStudent = (res.data?.data || []).filter(
        (i) => Number(i.student_id) === Number(student.id)
      );
      setLedgerStudent({ ...student, allInvoices: allForStudent });
      setSelectedMultiIds(
        allForStudent.filter((i) => i.status !== "PAID").map((i) => i.id)
      );
    } catch {
      const fallback = invoices.filter((i) => Number(i.student_id) === Number(student.id));
      setLedgerStudent({ ...student, allInvoices: fallback });
      setSelectedMultiIds(
        fallback.filter((i) => i.status !== "PAID").map((i) => i.id)
      );
    }
  };

  // একাধিক বকেয়া মাস একসাথে পরিশোধ করা
  const handleMultiMonthPay = async () => {
    if (selectedMultiIds.length === 0) {
      alert("Please select at least one due invoice to pay!");
      return;
    }
    setMultiPaying(true);
    const today = new Date().toISOString().split("T")[0];
    const sourceList = ledgerStudent?.allInvoices || invoices;

    try {
      for (const invId of selectedMultiIds) {
        const invObj = sourceList.find((i) => i.id === invId);
        if (!invObj) continue;
        const due = Number(
          invObj.due_amount ?? Number(invObj.total_amount) - Number(invObj.paid_amount)
        );
        if (due <= 0) continue;

        await axiosClient.post("/fees/payments", {
          invoice_id: invId,
          amount_paid: due,
          payment_method: multiMethod,
          payment_date: today,
        });
      }

      alert(`Successfully settled ${selectedMultiIds.length} due invoice(s)!`);
      setLedgerStudent(null);
      fetchInvoices();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to process multi-month payment");
    } finally {
      setMultiPaying(false);
    }
  };

  const handleGenerateInvoices = async (e) => {
    e.preventDefault();
    try {
      const res = await axiosClient.post("/fees/invoices/generate", {
        class_id: Number(genForm.class_id),
        fee_type: genForm.fee_type,
        billing_month: genForm.billing_month,
        amount: Number(genForm.amount),
        due_date: genForm.due_date,
      });
      alert(res.data?.message || "Invoices generated successfully!");
      setIsGenerateOpen(false);
      fetchInvoices();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to generate invoices");
    }
  };

  const ledgerInvoices = ledgerStudent?.allInvoices || [];

  const selectedMultiTotal = ledgerInvoices
    .filter((i) => selectedMultiIds.includes(i.id))
    .reduce((sum, i) => sum + Number(i.due_amount ?? 0), 0);

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Fee & Invoicing Management
          </h1>
          <p className="text-sm text-slate-500">
            January–December monthly tracking, fee categories & multi-month due clearance ({invoices.length} records)
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {(search || statusFilter || selectedClass || monthFilter || feeTypeFilter) && (
            <button
              onClick={resetFilters}
              className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-1.5 transition"
            >
              <RotateCcw size={14} /> Reset Filters
            </button>
          )}
          <button
            onClick={() => setIsGenerateOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2.5 rounded-xl shadow-sm flex items-center gap-2 transition text-sm"
          >
            <Plus size={18} /> Generate Invoices
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
        <input
          type="text"
          placeholder="Search Name, Roll, Adm No..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-3.5 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
        />

        <select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
          className="px-3.5 py-2 border rounded-lg text-sm"
        >
          <option value="">All Classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="px-3.5 py-2 border rounded-lg text-sm font-medium text-slate-700"
        >
          <option value="">All Months (Jan–Dec)</option>
          {MONTHS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <select
          value={feeTypeFilter}
          onChange={(e) => setFeeTypeFilter(e.target.value)}
          className="px-3.5 py-2 border rounded-lg text-sm font-medium text-slate-700"
        >
          <option value="">All Fee Types</option>
          {FEE_TYPES.map((ft) => (
            <option key={ft.label} value={ft.label}>
              {ft.label}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 border rounded-lg text-sm"
        >
          <option value="">All Status (Paid & Due)</option>
          <option value="UNPAID">Unpaid (Due Only)</option>
          <option value="PARTIAL">Partial</option>
          <option value="PAID">Paid Only</option>
        </select>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider">
                <th className="p-4">Invoice No</th>
                <th className="p-4">Student Details</th>
                <th className="p-4">Class & Roll</th>
                <th className="p-4">Billing Month</th>
                <th className="p-4">Fee Category</th>
                <th className="p-4">Total (৳)</th>
                <th className="p-4">Paid (৳)</th>
                <th className="p-4">Due (৳)</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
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
                    No invoices found for the selected filter.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => {
                  const student = inv.student || {};
                  const paid = Number(inv.paid_amount ?? 0);
                  const due = Number(inv.due_amount ?? 0);
                  const total = Number(inv.total_amount ?? paid + due);
                  const monthLabel = inv.billing_month || "January";
                  const feeTypeLabel = inv.fee_type || "Monthly Tuition Fee";

                  return (
                    <tr key={inv.id} className="hover:bg-slate-50 transition">
                      <td className="p-4 font-mono text-xs text-blue-600 font-semibold">
                        {inv.invoice_number || `INV-${inv.id}`}
                      </td>

                      <td className="p-4">
                        <button
                          onClick={() => openStudentLedger({ id: inv.student_id, ...student })}
                          className="font-semibold text-slate-800 hover:text-indigo-600 text-left underline decoration-dotted underline-offset-4"
                          title="Click to view January–December 12-Month Fee Ledger"
                        >
                          {student.user?.name || `Student #${inv.student_id}`}
                        </button>
                        <div className="text-xs text-slate-400 font-mono">
                          Adm: {student.admission_no || "N/A"}
                        </div>
                      </td>

                      <td className="p-4">
                        <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs font-semibold mr-1">
                          {student.class?.name || `Class ${student.class_id || "-"}`}
                        </span>
                        <div className="text-xs text-slate-500 mt-1">
                          Roll: <span className="font-bold">{student.roll_no || "-"}</span>
                        </div>
                      </td>

                      <td className="p-4">
                        <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-1 rounded-md text-xs font-bold">
                          <Calendar size={12} /> {monthLabel}
                        </span>
                      </td>

                      <td className="p-4">
                        <span
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                            feeTypeLabel.includes("Exam")
                              ? "bg-amber-50 text-amber-800 border border-amber-200"
                              : feeTypeLabel.includes("Admission")
                              ? "bg-purple-50 text-purple-800 border border-purple-200"
                              : feeTypeLabel.includes("Library")
                              ? "bg-cyan-50 text-cyan-800 border border-cyan-200"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {feeTypeLabel}
                        </span>
                      </td>

                      <td className="p-4 font-semibold text-slate-800">{total}</td>
                      <td className="p-4 text-emerald-600 font-semibold">{paid}</td>
                      <td className="p-4 text-rose-600 font-bold">{due}</td>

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

                      <td className="p-4 text-right whitespace-nowrap space-x-2">
                        <button
                          onClick={() => openStudentLedger({ id: inv.student_id, ...student })}
                          className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold px-2.5 py-1.5 rounded transition"
                        >
                          12-Mo Ledger
                        </button>

                        {inv.status !== "PAID" && (
                          <button
                            onClick={() => openPaymentModal(inv)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-1.5 rounded transition"
                          >
                            Pay
                          </button>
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

      {/* 12-MONTH STUDENT LEDGER & MULTI-MONTH DUE PAYMENT MODAL */}
      {ledgerStudent && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs flex justify-center items-center z-50 p-4"
          onClick={() => setLedgerStudent(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start border-b pb-4 mb-5">
              <div>
                <span className="bg-indigo-100 text-indigo-800 text-xs font-bold px-2.5 py-0.5 rounded">
                  JANUARY – DECEMBER FEE LEDGER
                </span>
                <h2 className="text-xl font-bold text-slate-900 mt-1.5">
                  {ledgerStudent.user?.name || `Student #${ledgerStudent.id}`}
                </h2>
                <p className="text-xs text-slate-500">
                  Class: <strong>{ledgerStudent.class?.name || ledgerStudent.class_id}</strong> • Roll:{" "}
                  <strong>{ledgerStudent.roll_no}</strong> • Adm No:{" "}
                  <strong className="font-mono">{ledgerStudent.admission_no}</strong>
                </p>
              </div>
              <button
                onClick={() => setLedgerStudent(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1.5 rounded-lg text-xs font-semibold"
              >
                ✕ Close
              </button>
            </div>

            {/* 12 Months Visual Status Grid */}
            <div className="mb-6">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                Yearly Monthly Tuition Status (Jan – Dec)
              </h4>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                {MONTHS.map((m) => {
                  const monthInvs = ledgerInvoices.filter(
                    (i) => i.billing_month === m && i.fee_type === "Monthly Tuition Fee"
                  );
                  const hasPaid = monthInvs.some((i) => i.status === "PAID");
                  const hasDue = monthInvs.some((i) => i.status !== "PAID");

                  return (
                    <div
                      key={m}
                      className={`p-2.5 rounded-xl border text-center ${
                        hasDue
                          ? "bg-rose-50 border-rose-200 text-rose-800"
                          : hasPaid
                          ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                          : "bg-slate-50 border-slate-200 text-slate-400"
                      }`}
                    >
                      <div className="text-xs font-bold">{m.slice(0, 3)}</div>
                      <div className="text-[10px] font-semibold mt-1 flex items-center justify-center gap-1">
                        {hasDue ? (
                          <>
                            <AlertCircle size={11} /> DUE
                          </>
                        ) : hasPaid ? (
                          <>
                            <CheckCircle2 size={11} /> PAID
                          </>
                        ) : (
                          <>
                            <Clock size={11} /> N/A
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* All Invoices List with Multi-Select Checkboxes */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                All Yearly Fee Records & Multi-Month Due Selection
              </h4>
              <div className="border rounded-xl overflow-hidden mb-5">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-100 text-xs text-slate-600">
                    <tr>
                      <th className="p-3 w-10">Pay</th>
                      <th className="p-3">Month</th>
                      <th className="p-3">Fee Category</th>
                      <th className="p-3">Amount (৳)</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {ledgerInvoices.map((inv) => {
                      const isUnpaid = inv.status !== "PAID";
                      return (
                        <tr key={inv.id} className="hover:bg-slate-50">
                          <td className="p-3">
                            {isUnpaid && (
                              <input
                                type="checkbox"
                                checked={selectedMultiIds.includes(inv.id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedMultiIds([...selectedMultiIds, inv.id]);
                                  } else {
                                    setSelectedMultiIds(
                                      selectedMultiIds.filter((id) => id !== inv.id)
                                    );
                                  }
                                }}
                                className="w-4 h-4 accent-emerald-600"
                              />
                            )}
                          </td>
                          <td className="p-3 font-bold text-indigo-700">{inv.billing_month}</td>
                          <td className="p-3 text-slate-700">{inv.fee_type}</td>
                          <td className="p-3 font-semibold text-slate-800">{inv.total_amount}</td>
                          <td className="p-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                                inv.status === "PAID"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-rose-100 text-rose-700"
                              }`}
                            >
                              {inv.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Multi-Month Payment Action Bar */}
              {selectedMultiIds.length > 0 && (
                <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex flex-wrap justify-between items-center gap-4">
                  <div>
                    <div className="text-xs font-semibold text-emerald-800">
                      Selected {selectedMultiIds.length} Due Invoice(s)
                    </div>
                    <div className="text-lg font-bold text-emerald-950">
                      Total Payable: ৳ {selectedMultiTotal}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <select
                      value={multiMethod}
                      onChange={(e) => setMultiMethod(e.target.value)}
                      className="border border-emerald-300 bg-white px-3 py-2 rounded-lg text-sm"
                    >
                      <option value="CASH">Cash</option>
                      <option value="BKASH">bKash</option>
                      <option value="BANK">Bank Transfer</option>
                    </select>

                    <button
                      onClick={handleMultiMonthPay}
                      disabled={multiPaying}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 shadow-sm transition"
                    >
                      <CreditCard size={16} />
                      {multiPaying ? "Processing..." : "Pay Selected Dues"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Single Invoice Payment Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-1">
              Record Fee Payment
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Student: <strong>{selectedInvoice.student?.user?.name}</strong> •{" "}
              <span className="text-indigo-700 font-bold">
                {selectedInvoice.billing_month} ({selectedInvoice.fee_type})
              </span>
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
                  className="w-full border p-2.5 rounded-lg mt-1 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full border p-2.5 rounded-lg mt-1 text-sm"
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
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-1">
              Generate Class Invoices
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Select Class, Fee Category (Tuition / Exam / Admission), and Billing Month
            </p>

            <form onSubmit={handleGenerateInvoices} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Select Class *
                </label>
                <select
                  required
                  value={genForm.class_id}
                  onChange={(e) =>
                    setGenForm({ ...genForm, class_id: e.target.value })
                  }
                  className="w-full border p-2.5 rounded-lg mt-1 text-sm"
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
                  Fee Category / Type *
                </label>
                <select
                  required
                  value={genForm.fee_type}
                  onChange={(e) => {
                    const chosen = FEE_TYPES.find((f) => f.label === e.target.value);
                    setGenForm({
                      ...genForm,
                      fee_type: e.target.value,
                      amount: chosen ? chosen.defaultAmount : genForm.amount,
                    });
                  }}
                  className="w-full border p-2.5 rounded-lg mt-1 text-sm font-semibold text-slate-800"
                >
                  {FEE_TYPES.map((ft) => (
                    <option key={ft.label} value={ft.label}>
                      {ft.label} (৳ {ft.defaultAmount})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Billing Month *
                  </label>
                  <select
                    required
                    value={genForm.billing_month}
                    onChange={(e) =>
                      setGenForm({ ...genForm, billing_month: e.target.value })
                    }
                    className="w-full border p-2.5 rounded-lg mt-1 text-sm font-semibold text-indigo-700"
                  >
                    {MONTHS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Fee Amount (৳) *
                  </label>
                  <input
                    required
                    type="number"
                    value={genForm.amount}
                    onChange={(e) =>
                      setGenForm({ ...genForm, amount: e.target.value })
                    }
                    className="w-full border p-2.5 rounded-lg mt-1 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Due Date *
                </label>
                <input
                  required
                  type="date"
                  value={genForm.due_date}
                  onChange={(e) =>
                    setGenForm({ ...genForm, due_date: e.target.value })
                  }
                  className="w-full border p-2.5 rounded-lg mt-1 text-sm"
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
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold"
                >
                  Generate Invoices
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}