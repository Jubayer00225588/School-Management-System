import React, { useState, useEffect } from "react";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import { CheckCircle2, AlertCircle, Clock, CreditCard, Plus, Calendar, RotateCcw } from "lucide-react";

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
  const { user } = useAuth();
  const isStudent = user?.role === "STUDENT";
  const canManage = ["SUPER_ADMIN", "ADMIN", "ACCOUNTANT"].includes(user?.role);

  const [invoices, setInvoices] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);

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
    if (!isStudent) {
      fetchClasses();
    }
  }, []);

  useEffect(() => {
    const delay = setTimeout(() => {
      fetchInvoices();
    }, 150);
    return () => clearTimeout(delay);
  }, [search, statusFilter, selectedClass, monthFilter, feeTypeFilter]);

  const fetchClasses = async () => {
    try {
      const res = await axiosClient.get("/academic/classes");
      setClasses(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (!isStudent) {
        if (search) params.append("search", search);
        if (statusFilter) params.append("status", statusFilter);
        if (selectedClass) params.append("class_id", selectedClass);
        if (monthFilter) params.append("month", monthFilter);
        if (feeTypeFilter) params.append("fee_type", feeTypeFilter);
      }
      const res = await axiosClient.get(`/fees/invoices?${params.toString()}`);
      let list = res.data?.data || [];

      // স্টুডেন্ট পোর্টালের জন্য নিজের ইনভয়েসগুলোর ওপর ক্লায়েন্ট-সাইড ফিল্টার প্রয়োগ
      if (isStudent) {
        if (statusFilter) {
          list = list.filter((i) => i.status === statusFilter);
        }
        if (monthFilter) {
          list = list.filter(
            (i) =>
              (i.billing_month || "").toLowerCase() === monthFilter.toLowerCase() ||
              (i.title || "").toLowerCase().includes(monthFilter.toLowerCase())
          );
        }
        if (feeTypeFilter) {
          list = list.filter(
            (i) =>
              (i.fee_type || "").toLowerCase() === feeTypeFilter.toLowerCase() ||
              (i.title || "").toLowerCase().includes(feeTypeFilter.toLowerCase())
          );
        }
      }

      setInvoices(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateInvoices = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post("/fees/invoices/generate", {
        class_id: Number(genForm.class_id),
        fee_type: genForm.fee_type,
        billing_month: genForm.billing_month,
        amount: Number(genForm.amount),
        due_date: genForm.due_date,
      });
      alert("Class invoices generated!");
      setIsGenerateOpen(false);
      fetchInvoices();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to generate invoices");
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    try {
      await axiosClient.post("/fees/payments", {
        invoice_id: selectedInvoice.id,
        amount: Number(payAmount),
        payment_method: paymentMethod,
      });
      alert("Payment recorded successfully!");
      setSelectedInvoice(null);
      fetchInvoices();
    } catch (err) {
      alert(err.response?.data?.message || "Payment failed");
    }
  };

  const openStudentLedger = async (studentObj) => {
    if (!studentObj?.id) return;
    try {
      const res = await axiosClient.get(
        `/fees/invoices?search=${encodeURIComponent(studentObj.admission_no || "")}`
      );
      const studentInvoices = (res.data?.data || []).filter(
        (i) => Number(i.student_id) === Number(studentObj.id)
      );
      const unpaidIds = studentInvoices
        .filter(
          (i) =>
            Number(i.due_amount ?? Number(i.total_amount || 0) - Number(i.paid_amount || 0)) > 0
        )
        .map((i) => i.id);
      setLedgerStudent({ student: studentObj, invoices: studentInvoices });
      setSelectedMultiIds(unpaidIds);
    } catch (err) {
      console.error(err);
    }
  };

  const handleMultiPay = async () => {
    if (!ledgerStudent || selectedMultiIds.length === 0) return;
    setMultiPaying(true);
    try {
      for (const invId of selectedMultiIds) {
        const inv = ledgerStudent.invoices.find((i) => i.id === invId);
        if (!inv) continue;
        const due = Number(
          inv.due_amount ?? Number(inv.total_amount || 0) - Number(inv.paid_amount || 0)
        );
        if (due > 0) {
          await axiosClient.post("/fees/payments", {
            invoice_id: inv.id,
            amount: due,
            payment_method: multiMethod,
          });
        }
      }
      alert("Selected invoices paid & cleared!");
      setLedgerStudent(null);
      fetchInvoices();
    } catch (err) {
      alert(err.response?.data?.message || "Multi-payment failed");
    } finally {
      setMultiPaying(false);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setSelectedClass("");
    setFeeTypeFilter("");
    setStatusFilter("");
    setMonthFilter("");
  };

  const totalBilled = invoices.reduce(
    (s, i) => s + Number(i.total_amount ?? i.amount ?? 0),
    0
  );
  const totalPaid = invoices.reduce((s, i) => s + Number(i.paid_amount ?? 0), 0);
  const totalDue = invoices.reduce((s, i) => {
    const amt = Number(i.total_amount ?? i.amount ?? 0);
    const paid = Number(i.paid_amount ?? 0);
    return s + Number(i.due_amount ?? Math.max(0, amt - paid));
  }, 0);

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            {isStudent
              ? "My Tuition Fee Ledger & Payment Status (2026)"
              : "Fee Collection & Student Invoices (2026)"}
          </h1>
          <p className="text-sm text-slate-500">
            {isStudent
              ? "Filter your personal invoices by fee category, month or payment status"
              : "Click any student name to open their full 2026 Ledger & Multi-Month Bulk Payment"}
          </p>
        </div>

        {canManage && (
          <button
            onClick={() => setIsGenerateOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 shadow-xs"
          >
            <Plus size={18} /> Generate Class Invoice
          </button>
        )}
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-xs font-bold text-slate-400 uppercase">
            {isStudent ? "My Billed Amount (Filtered)" : "Total Invoiced"}
          </div>
          <div className="text-2xl font-extrabold text-slate-800 mt-1">
            ৳ {totalBilled.toLocaleString()}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-xs font-bold text-slate-400 uppercase">Total Paid</div>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">
            ৳ {totalPaid.toLocaleString()}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-xs font-bold text-slate-400 uppercase">Remaining Due</div>
          <div
            className={`text-2xl font-extrabold mt-1 ${
              totalDue > 0 ? "text-rose-600" : "text-emerald-600"
            }`}
          >
            ৳ {totalDue.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Filter Bar (Role-adaptive: Student sees Fee Type, Status, Month & Reset; Admin sees Search & Class too) */}
      <div
        className={`bg-white p-4 rounded-xl border border-slate-200 shadow-2xs grid grid-cols-1 ${
          isStudent ? "md:grid-cols-4" : "md:grid-cols-6"
        } gap-3 mb-6`}
      >
        {!isStudent && (
          <>
            <input
              type="text"
              placeholder="Search Name, Roll, Adm No..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="border p-2 rounded-lg text-sm"
            />

            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="border p-2 rounded-lg text-sm font-semibold"
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </>
        )}

        <select
          value={feeTypeFilter}
          onChange={(e) => setFeeTypeFilter(e.target.value)}
          className="border p-2 rounded-lg text-sm font-semibold"
        >
          <option value="">All Fee Types</option>
          {FEE_TYPES.map((f) => (
            <option key={f.label} value={f.label}>
              {f.label}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border p-2 rounded-lg text-sm font-semibold"
        >
          <option value="">All Statuses</option>
          <option value="PAID">PAID</option>
          <option value="PARTIAL">PARTIAL</option>
          <option value="UNPAID">UNPAID</option>
        </select>

        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="border p-2 rounded-lg text-sm font-semibold"
        >
          <option value="">All Months</option>
          {MONTHS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={resetFilters}
          className="border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 py-2"
        >
          <RotateCcw size={13} /> Reset Filters
        </button>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 text-xs uppercase">
              <th className="p-4">Invoice No</th>
              {!isStudent && <th className="p-4">Student & Class (Click for Ledger)</th>}
              <th className="p-4">Fee Category / Month</th>
              <th className="p-4">Due Date</th>
              <th className="p-4 text-right">Amount</th>
              <th className="p-4 text-right">Paid</th>
              <th className="p-4 text-right">Due</th>
              <th className="p-4 text-center">Status</th>
              {canManage && <th className="p-4 text-right">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading ? (
              <tr>
                <td colSpan="9" className="p-8 text-center text-slate-400">
                  Loading fee records...
                </td>
              </tr>
            ) : invoices.length === 0 ? (
              <tr>
                <td colSpan="9" className="p-8 text-center text-slate-400">
                  No fee invoices match the selected filter.
                </td>
              </tr>
            ) : (
              invoices.map((inv) => {
                const amt = Number(inv.total_amount ?? inv.amount ?? 0);
                const paid = Number(inv.paid_amount ?? 0);
                const due = Number(inv.due_amount ?? Math.max(0, amt - paid));
                const invNo = inv.invoice_no || inv.invoice_number || `INV-${inv.id}`;
                const desc =
                  inv.title || `${inv.billing_month || ""} - ${inv.fee_type || "Academic Fee"}`;

                return (
                  <tr key={inv.id} className="hover:bg-slate-50">
                    <td className="p-4 font-mono font-bold text-slate-700">{invNo}</td>
                    {!isStudent && (
                      <td className="p-4">
                        <button
                          type="button"
                          onClick={() => openStudentLedger(inv.student)}
                          className="text-left group"
                        >
                          <div className="font-bold text-blue-700 group-hover:underline">
                            {inv.student?.user?.name}
                          </div>
                          <div className="text-xs text-slate-500">
                            {inv.student?.class?.name} ({inv.student?.section?.name}) • Roll #
                            {inv.student?.roll_no} • Adm: {inv.student?.admission_no}
                          </div>
                        </button>
                      </td>
                    )}
                    <td className="p-4 font-semibold text-slate-800">{desc}</td>
                    <td className="p-4 font-mono text-xs text-slate-600">{inv.due_date}</td>
                    <td className="p-4 text-right font-bold">৳ {amt.toLocaleString()}</td>
                    <td className="p-4 text-right font-semibold text-emerald-600">
                      ৳ {paid.toLocaleString()}
                    </td>
                    <td className="p-4 text-right font-bold text-rose-600">
                      ৳ {due.toLocaleString()}
                    </td>
                    <td className="p-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          inv.status === "PAID"
                            ? "bg-emerald-100 text-emerald-800"
                            : inv.status === "PARTIAL"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {inv.status === "PAID" ? (
                          <CheckCircle2 size={12} />
                        ) : inv.status === "PARTIAL" ? (
                          <Clock size={12} />
                        ) : (
                          <AlertCircle size={12} />
                        )}
                        {inv.status}
                      </span>
                    </td>
                    {canManage && (
                      <td className="p-4 text-right">
                        {due > 0 ? (
                          <button
                            onClick={() => {
                              setSelectedInvoice(inv);
                              setPayAmount(String(due));
                            }}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1"
                          >
                            <CreditCard size={13} /> Collect
                          </button>
                        ) : (
                          <span className="text-xs font-bold text-emerald-600">Cleared</span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* 12-MONTH STUDENT LEDGER & BULK PAYMENT MODAL */}
      {ledgerStudent && canManage && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50"
          onClick={() => setLedgerStudent(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start border-b pb-4 mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Calendar className="text-blue-600" size={20} />
                  {ledgerStudent.student?.user?.name} — 2026 Fee Ledger
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Admission No: <strong>{ledgerStudent.student?.admission_no}</strong> • Roll #
                  {ledgerStudent.student?.roll_no}
                </p>
              </div>
              <button
                onClick={() => setLedgerStudent(null)}
                className="text-xs bg-slate-100 px-3 py-1.5 rounded-lg font-bold"
              >
                ✕ Close
              </button>
            </div>

            <div className="overflow-x-auto border rounded-xl mb-4">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 border-b">
                  <tr>
                    <th className="p-3">Select</th>
                    <th className="p-3">Invoice</th>
                    <th className="p-3">Fee Title</th>
                    <th className="p-3 text-right">Amount</th>
                    <th className="p-3 text-right">Due</th>
                    <th className="p-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {ledgerStudent.invoices.map((inv) => {
                    const due = Number(
                      inv.due_amount ??
                        Number(inv.total_amount || 0) - Number(inv.paid_amount || 0)
                    );
                    return (
                      <tr key={inv.id}>
                        <td className="p-3">
                          {due > 0 && (
                            <input
                              type="checkbox"
                              checked={selectedMultiIds.includes(inv.id)}
                              onChange={(e) => {
                                if (e.target.checked)
                                  setSelectedMultiIds([...selectedMultiIds, inv.id]);
                                else
                                  setSelectedMultiIds(
                                    selectedMultiIds.filter((id) => id !== inv.id)
                                  );
                              }}
                            />
                          )}
                        </td>
                        <td className="p-3 font-mono font-bold">{inv.invoice_no}</td>
                        <td className="p-3 font-semibold">{inv.title}</td>
                        <td className="p-3 text-right">
                          ৳ {Number(inv.total_amount || 0).toLocaleString()}
                        </td>
                        <td className="p-3 text-right font-bold text-rose-600">
                          ৳ {due.toLocaleString()}
                        </td>
                        <td className="p-3 text-center font-bold">{inv.status}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {selectedMultiIds.length > 0 && (
              <div className="flex flex-wrap justify-between items-center gap-3 bg-emerald-50 p-4 rounded-xl border border-emerald-200">
                <div className="text-xs font-bold text-emerald-900">
                  Selected {selectedMultiIds.length} unpaid invoice(s) for bulk clearance
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={multiMethod}
                    onChange={(e) => setMultiMethod(e.target.value)}
                    className="border p-2 rounded-lg text-xs font-bold bg-white"
                  >
                    <option value="CASH">Cash</option>
                    <option value="BKASH">bKash</option>
                    <option value="BANK">Bank</option>
                  </select>
                  <button
                    onClick={handleMultiPay}
                    disabled={multiPaying}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-xs font-bold"
                  >
                    {multiPaying ? "Processing..." : "Pay Selected Invoices"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Collect Payment Modal */}
      {selectedInvoice && canManage && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedInvoice(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-slate-800 mb-1">Record Fee Payment</h3>
            <p className="text-xs text-slate-500 mb-4">
              Invoice:{" "}
              <strong>{selectedInvoice.invoice_no || selectedInvoice.invoice_number}</strong> •
              Student: <strong>{selectedInvoice.student?.user?.name}</strong>
            </p>
            <form onSubmit={handleRecordPayment} className="space-y-4 text-sm">
              <div>
                <label className="text-xs font-bold text-slate-600">
                  Amount to Collect (৳) *
                </label>
                <input
                  required
                  type="number"
                  min="1"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full border p-2.5 rounded-xl mt-1 font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full border p-2.5 rounded-xl mt-1"
                >
                  <option value="CASH">Cash at Counter</option>
                  <option value="BKASH">bKash / Mobile Banking</option>
                  <option value="BANK">Bank Transfer</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedInvoice(null)}
                  className="px-4 py-2 border rounded-xl text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 text-white rounded-xl font-bold"
                >
                  Confirm Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Generate Invoice Modal */}
      {isGenerateOpen && canManage && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
          onClick={() => setIsGenerateOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-slate-800 mb-4">Generate Class Invoices</h3>
            <form onSubmit={handleGenerateInvoices} className="space-y-4 text-sm">
              <div>
                <label className="text-xs font-bold text-slate-600">Select Class *</label>
                <select
                  required
                  value={genForm.class_id}
                  onChange={(e) => setGenForm({ ...genForm, class_id: e.target.value })}
                  className="w-full border p-2.5 rounded-xl mt-1"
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
                <label className="text-xs font-bold text-slate-600">Fee Type</label>
                <select
                  value={genForm.fee_type}
                  onChange={(e) => {
                    const found = FEE_TYPES.find((f) => f.label === e.target.value);
                    setGenForm({
                      ...genForm,
                      fee_type: e.target.value,
                      amount: found ? found.defaultAmount : 1500,
                    });
                  }}
                  className="w-full border p-2.5 rounded-xl mt-1"
                >
                  {FEE_TYPES.map((f) => (
                    <option key={f.label} value={f.label}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">Billing Month</label>
                  <select
                    value={genForm.billing_month}
                    onChange={(e) => setGenForm({ ...genForm, billing_month: e.target.value })}
                    className="w-full border p-2.5 rounded-xl mt-1"
                  >
                    {MONTHS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Amount (৳)</label>
                  <input
                    required
                    type="number"
                    value={genForm.amount}
                    onChange={(e) => setGenForm({ ...genForm, amount: e.target.value })}
                    className="w-full border p-2.5 rounded-xl mt-1"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsGenerateOpen(false)}
                  className="px-4 py-2 border rounded-xl text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 text-white rounded-xl font-bold"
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
