import React, { useState, useEffect } from "react";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import {
  BookOpen,
  Plus,
  Search,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Users,
  DollarSign,
  RotateCcw,
  BookmarkCheck,
} from "lucide-react";

export default function Library() {
  const { user } = useAuth();
  const isStudent = user?.role === "STUDENT";
  const canManage = ["SUPER_ADMIN", "ADMIN", "LIBRARIAN"].includes(user?.role);

  const [activeTab, setActiveTab] = useState("catalog"); // catalog | issued | students
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [issues, setIssues] = useState([]);
  const [studentSummary, setStudentSummary] = useState([]);
  const [allStudents, setAllStudents] = useState([]);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [issueStatusFilter, setIssueStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(false);

  // Add Book Modal
  const [isAddBookOpen, setIsAddBookOpen] = useState(false);
  const [bookForm, setBookForm] = useState({
    title: "",
    author: "",
    isbn: "",
    category_id: "",
    category_name: "",
    quantity: 5,
    shelf_number: "",
  });

  // Issue / Borrow Book Modal
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [issueForm, setIssueForm] = useState({
    book_id: "",
    student_id: "",
    duration_days: 7,
    issue_date: new Date().toISOString().split("T")[0],
    remarks: "",
  });

  // Return & Fine Modal
  const [returnTarget, setReturnTarget] = useState(null);
  const [returnForm, setReturnForm] = useState({
    return_date: new Date().toISOString().split("T")[0],
    fine_amount: 0,
    fine_paid: true,
    remarks: "",
  });

  useEffect(() => {
    fetchCategories();
    fetchBooks();
    fetchIssues();
    if (!isStudent) {
      fetchStudentsList();
      fetchStudentSummary();
    }
  }, []);

  useEffect(() => {
    fetchBooks();
  }, [search, selectedCategory]);

  useEffect(() => {
    fetchIssues();
  }, [issueStatusFilter, search]);

  const fetchCategories = async () => {
    try {
      const res = await axiosClient.get("/library/categories");
      setCategories(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchBooks = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get(
        `/library/books?search=${encodeURIComponent(search)}&category_id=${selectedCategory}`
      );
      setBooks(res.data?.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchIssues = async () => {
    try {
      const res = await axiosClient.get(
        `/library/issues?status=${issueStatusFilter}&search=${encodeURIComponent(search)}`
      );
      setIssues(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchStudentsList = async () => {
    try {
      const res = await axiosClient.get("/students");
      setAllStudents(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchStudentSummary = async () => {
    try {
      const res = await axiosClient.get("/library/student-summary");
      setStudentSummary(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const refreshAll = () => {
    fetchBooks();
    fetchIssues();
    fetchCategories();
    if (!isStudent) fetchStudentSummary();
  };

  // Add New Book Submit
  const handleAddBookSubmit = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post("/library/books", {
        ...bookForm,
        category_id: Number(bookForm.category_id) || 0,
        quantity: Number(bookForm.quantity) || 1,
      });
      alert("Book added to library catalog!");
      setIsAddBookOpen(false);
      setBookForm({
        title: "",
        author: "",
        isbn: "",
        category_id: "",
        category_name: "",
        quantity: 5,
        shelf_number: "",
      });
      refreshAll();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to add book");
    }
  };

  // Open Issue Modal (optionally preselecting a book)
  const openIssueModal = (bookId = "") => {
    setIssueForm({
      book_id: bookId ? String(bookId) : "",
      student_id: "",
      duration_days: 7,
      issue_date: new Date().toISOString().split("T")[0],
      remarks: "",
    });
    setIsIssueModalOpen(true);
  };

  const handleIssueSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axiosClient.post("/library/issues", {
        book_id: Number(issueForm.book_id),
        student_id: Number(issueForm.student_id) || 0,
        duration_days: Number(issueForm.duration_days) || 7,
        issue_date: issueForm.issue_date,
        remarks: issueForm.remarks,
      });
      alert(res.data?.message || "Book issued successfully!");
      setIsIssueModalOpen(false);
      refreshAll();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to issue book");
    }
  };

  // Open Return Modal with Auto-Calculated Fine
  const openReturnModal = (issue) => {
    setReturnTarget(issue);
    setReturnForm({
      return_date: new Date().toISOString().split("T")[0],
      fine_amount: Number(issue.calculated_fine || 0),
      fine_paid: true,
      remarks: issue.remarks || "",
    });
  };

  const handleReturnSubmit = async (e) => {
    e.preventDefault();
    if (!returnTarget) return;
    try {
      await axiosClient.put(`/library/issues/${returnTarget.id}/return`, {
        return_date: returnForm.return_date,
        fine_amount: Number(returnForm.fine_amount) || 0,
        fine_paid: Boolean(returnForm.fine_paid),
        remarks: returnForm.remarks,
      });
      alert("Book returned & stock updated!");
      setReturnTarget(null);
      refreshAll();
    } catch (err) {
      alert(err.response?.data?.message || "Return failed");
    }
  };

  const handlePayFine = async (issueId) => {
    try {
      await axiosClient.put(`/library/issues/${issueId}/pay-fine`);
      alert("Fine marked as PAID!");
      refreshAll();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update fine status");
    }
  };

  // Computed Deadline Preview for Issue Modal
  const previewDeadline = (() => {
    try {
      const d = new Date(issueForm.issue_date);
      d.setDate(d.getDate() + Number(issueForm.duration_days || 7));
      return d.toISOString().split("T")[0];
    } catch {
      return "";
    }
  })();

  // KPI Metrics
  const totalCopies = books.reduce((s, b) => s + Number(b.quantity || 0), 0);
  const availableCopies = books.reduce((s, b) => s + Number(b.available || 0), 0);
  const activeLoans = issues.filter((i) => i.status === "ISSUED").length;
  const overdueLoans = issues.filter(
    (i) => i.status === "ISSUED" && Number(i.overdue_days) > 0
  ).length;
  const totalFines = issues.reduce(
    (s, i) => s + Number(i.calculated_fine || i.fine_amount || 0),
    0
  );

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <BookOpen className="text-blue-600" size={26} />
            Digital Library & Circulation Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Book catalog, student borrowing tracker, return deadlines & automated overdue fine engine (৳10/day)
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {canManage && (
            <button
              onClick={() => setIsAddBookOpen(true)}
              className="bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 shadow-2xs transition"
            >
              <Plus size={16} /> Add New Book
            </button>
          )}
          <button
            onClick={() => openIssueModal("")}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-1.5 shadow-sm transition"
          >
            <BookmarkCheck size={16} />{" "}
            {isStudent ? "Borrow a Book" : "+ Issue Book to Student"}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-blue-50 text-blue-600">
            <BookOpen size={22} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase">
              Catalog Stock
            </div>
            <div className="text-2xl font-extrabold text-slate-800">
              {availableCopies} / {totalCopies}
            </div>
            <div className="text-[11px] text-slate-400">
              {books.length} Unique Book Titles
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600">
            <Clock size={22} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase">
              {isStudent ? "My Active Books" : "Active Issued Books"}
            </div>
            <div className="text-2xl font-extrabold text-indigo-600">
              {activeLoans}
            </div>
            <div className="text-[11px] text-slate-400">Currently Borrowed</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-rose-50 text-rose-600">
            <AlertTriangle size={22} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase">
              Overdue / Past Deadline
            </div>
            <div className="text-2xl font-extrabold text-rose-600">
              {overdueLoans}
            </div>
            <div className="text-[11px] text-rose-500 font-medium">
              Late Fine: ৳10 per day
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-50 text-amber-600">
            <DollarSign size={22} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase">
              Total Late Fines
            </div>
            <div className="text-2xl font-extrabold text-slate-800">
              ৳ {totalFines.toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-400">
              Accrued & Collected Fines
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 mb-5">
        <button
          onClick={() => setActiveTab("catalog")}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition ${
            activeTab === "catalog"
              ? "bg-[#0F2A5E] text-white shadow-xs"
              : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
          }`}
        >
          1. Book Catalog ({books.length})
        </button>

        <button
          onClick={() => setActiveTab("issued")}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition ${
            activeTab === "issued"
              ? "bg-[#0F2A5E] text-white shadow-xs"
              : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
          }`}
        >
          2. {isStudent ? "My Borrowed Books & Fines" : "Issued & Return Logs"} (
          {issues.length})
        </button>

        {!isStudent && (
          <button
            onClick={() => canManage && setActiveTab("students")}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition flex items-center gap-1.5 ${
              canManage && activeTab === "students"
                ? "bg-[#0F2A5E] text-white shadow-xs"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Users size={15} /> 3. Student Borrowing Report (
            {studentSummary.length})
          </button>
        )}
      </div>

      {/* Filter Bar */}
      {activeTab !== "students" && (
        <div className="bg-white p-4 rounded-xl shadow-2xs border border-slate-200 flex flex-wrap gap-3 mb-6">
          <div className="relative flex-1 min-w-[220px]">
            <Search size={16} className="absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              placeholder={
                activeTab === "catalog"
                  ? "Search book title, author, category, or ISBN..."
                  : "Search student name, admission no, book title, or category..."
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {activeTab === "catalog" ? (
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-4 py-2 border rounded-lg text-sm font-medium text-slate-700"
            >
              <option value="">All Book Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          ) : (
            <select
              value={issueStatusFilter}
              onChange={(e) => setIssueStatusFilter(e.target.value)}
              className="px-4 py-2 border rounded-lg text-sm font-medium text-slate-700"
            >
              <option value="ALL">All Records</option>
              <option value="ISSUED">Currently Issued</option>
              <option value="OVERDUE">Overdue (Fine Applicable)</option>
              <option value="RETURNED">Returned</option>
            </select>
          )}
        </div>
      )}

      {/* =========================================================
          TAB 1: BOOK CATALOG
         ========================================================= */}
      {activeTab === "catalog" && (
        <div className="bg-white rounded-xl shadow-2xs border border-slate-200 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 text-xs uppercase">
                <th className="p-4">Book Title & Author</th>
                <th className="p-4">Category / Type</th>
                <th className="p-4">ISBN</th>
                <th className="p-4">Shelf</th>
                <th className="p-4 text-center">Available Stock</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center p-8 text-slate-400">
                    Loading catalog...
                  </td>
                </tr>
              ) : books.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center p-8 text-slate-400">
                    No books found matching your filter.
                  </td>
                </tr>
              ) : (
                books.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 transition">
                    <td className="p-4">
                      <div className="font-bold text-slate-800">{b.title}</div>
                      <div className="text-xs text-slate-500">by {b.author}</div>
                    </td>
                    <td className="p-4">
                      <span className="bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full text-xs font-semibold">
                        {b.category_name}
                      </span>
                    </td>
                    <td className="p-4 font-mono text-xs text-slate-500">
                      {b.isbn}
                    </td>
                    <td className="p-4 text-slate-600 font-medium">
                      {b.shelf_number || "General"}
                    </td>
                    <td className="p-4 text-center">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          b.available > 0
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {b.available} / {b.quantity} Copies
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        disabled={b.available <= 0}
                        onClick={() => openIssueModal(b.id)}
                        className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition"
                      >
                        {b.available > 0
                          ? isStudent
                            ? "Borrow Book"
                            : "Issue Book"
                          : "Out of Stock"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* =========================================================
          TAB 2: ISSUED BOOKS, DEADLINES & FINE TRACKER
         ========================================================= */}
      {activeTab === "issued" && (
        <div className="bg-white rounded-xl shadow-2xs border border-slate-200 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 text-xs uppercase">
                <th className="p-4">Student Info</th>
                <th className="p-4">Book & Category</th>
                <th className="p-4">Issue & Duration</th>
                <th className="p-4">Deadline / Return</th>
                <th className="p-4 text-center">Status</th>
                <th className="p-4 text-right">Late Fine</th>
                {canManage && <th className="p-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {issues.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage ? 7 : 6}
                    className="text-center p-8 text-slate-400"
                  >
                    No library issue records found.
                  </td>
                </tr>
              ) : (
                issues.map((issue) => {
                  const isOverdue =
                    issue.status === "ISSUED" && Number(issue.overdue_days) > 0;
                  const fineVal = Number(issue.calculated_fine || 0);

                  return (
                    <tr key={issue.id} className="hover:bg-slate-50 transition">
                      <td className="p-4">
                        <div className="font-bold text-slate-800">
                          {issue.student_name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {issue.class_name} • Roll #{issue.roll_no} (
                          {issue.admission_no})
                        </div>
                      </td>

                      <td className="p-4">
                        <div className="font-semibold text-slate-800">
                          {issue.book_title}
                        </div>
                        <span className="inline-block mt-0.5 bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded text-[11px] font-semibold">
                          {issue.category_name}
                        </span>
                      </td>

                      <td className="p-4 text-xs text-slate-600">
                        <div>
                          Issued: <strong>{issue.issue_date}</strong>
                        </div>
                        <div className="text-blue-700 font-semibold mt-0.5">
                          Duration: {issue.duration_days} Days
                        </div>
                      </td>

                      <td className="p-4 text-xs">
                        <div
                          className={`font-bold ${
                            isOverdue ? "text-rose-600" : "text-slate-700"
                          }`}
                        >
                          Deadline: {issue.due_date}
                        </div>
                        {issue.return_date && (
                          <div className="text-emerald-700 font-semibold mt-0.5">
                            Returned: {issue.return_date}
                          </div>
                        )}
                        {Number(issue.overdue_days) > 0 && (
                          <div className="text-[11px] text-rose-600 font-bold mt-0.5">
                            ({issue.overdue_days} days late)
                          </div>
                        )}
                      </td>

                      <td className="p-4 text-center">
                        {issue.status === "RETURNED" ? (
                          <span className="bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full text-xs font-bold">
                            RETURNED
                          </span>
                        ) : isOverdue ? (
                          <span className="bg-rose-100 text-rose-700 px-2.5 py-1 rounded-full text-xs font-bold">
                            OVERDUE
                          </span>
                        ) : (
                          <span className="bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full text-xs font-bold">
                            ISSUED
                          </span>
                        )}
                      </td>

                      <td className="p-4 text-right">
                        {fineVal > 0 ? (
                          <div>
                            <span className="font-extrabold text-rose-600">
                              ৳ {fineVal}
                            </span>
                            <div className="mt-0.5">
                              {issue.fine_paid ? (
                                <span className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded font-bold">
                                  PAID
                                </span>
                              ) : (
                                <span className="text-[10px] bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded font-bold">
                                  UNPAID
                                </span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">৳ 0</span>
                        )}
                      </td>

                      {canManage && (
                        <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                          {issue.status === "ISSUED" && (
                            <button
                              onClick={() => openReturnModal(issue)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1"
                            >
                              <RotateCcw size={13} /> Accept Return
                            </button>
                          )}
                          {issue.status === "RETURNED" &&
                            fineVal > 0 &&
                            !issue.fine_paid && (
                              <button
                                onClick={() => handlePayFine(issue.id)}
                                className="bg-amber-500 hover:bg-amber-600 text-white px-2.5 py-1.5 rounded-lg text-xs font-bold"
                              >
                                Collect Fine
                              </button>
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
      )}

      {/* =========================================================
          TAB 3: STUDENT-WISE BORROWING & FINE SUMMARY
         ========================================================= */}
      {canManage && activeTab === "students" && !isStudent && (
        <div className="bg-white rounded-xl shadow-2xs border border-slate-200 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 text-xs uppercase">
                <th className="p-4">Student Name</th>
                <th className="p-4">Class & Roll</th>
                <th className="p-4">Book Categories Borrowed</th>
                <th className="p-4 text-center">Currently Holding</th>
                <th className="p-4 text-center">Returned</th>
                <th className="p-4 text-center">Total Books</th>
                <th className="p-4 text-right">Unpaid Fine</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {studentSummary.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center p-8 text-slate-400">
                    No student borrowing records yet.
                  </td>
                </tr>
              ) : (
                studentSummary.map((st) => (
                  <tr key={st.student_id} className="hover:bg-slate-50">
                    <td className="p-4">
                      <div className="font-bold text-slate-800">
                        {st.student_name}
                      </div>
                      <div className="text-xs font-mono text-slate-400">
                        {st.admission_no}
                      </div>
                    </td>
                    <td className="p-4 text-slate-600">
                      {st.class_name} • Roll #{st.roll_no}
                    </td>
                    <td className="p-4 text-xs text-indigo-700 font-medium">
                      {st.categories}
                    </td>
                    <td className="p-4 text-center">
                      <span className="bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full text-xs font-bold">
                        {st.active_books} Books
                      </span>
                    </td>
                    <td className="p-4 text-center text-emerald-700 font-bold">
                      {st.returned_books}
                    </td>
                    <td className="p-4 text-center font-extrabold text-slate-800">
                      {st.total_borrowed}
                    </td>
                    <td className="p-4 text-right font-bold text-rose-600">
                      ৳ {Number(st.unpaid_fine || 0).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* =========================================================
          MODAL 1: ISSUE / BORROW BOOK MODAL
         ========================================================= */}
      {isIssueModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4">
              {isStudent ? "Borrow Library Book" : "Issue Book to Student"}
            </h2>
            <form onSubmit={handleIssueSubmit} className="space-y-4">
              {!isStudent && (
                <div>
                  <label className="text-xs font-bold text-slate-600">
                    Select Student *
                  </label>
                  <select
                    required
                    value={issueForm.student_id}
                    onChange={(e) =>
                      setIssueForm({ ...issueForm, student_id: e.target.value })
                    }
                    className="w-full border p-2.5 rounded-xl text-sm mt-1"
                  >
                    <option value="">-- Choose Student --</option>
                    {allStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.user?.name} ({s.admission_no} • {s.class?.name})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-600">
                  Select Book (Available Stock) *
                </label>
                <select
                  required
                  value={issueForm.book_id}
                  onChange={(e) =>
                    setIssueForm({ ...issueForm, book_id: e.target.value })
                  }
                  className="w-full border p-2.5 rounded-xl text-sm mt-1"
                >
                  <option value="">-- Choose Book --</option>
                  {books
                    .filter((b) => b.available > 0)
                    .map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title} [{b.category_name}] — ({b.available} left)
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">
                    Issue Date *
                  </label>
                  <input
                    required
                    type="date"
                    value={issueForm.issue_date}
                    onChange={(e) =>
                      setIssueForm({ ...issueForm, issue_date: e.target.value })
                    }
                    className="w-full border p-2.5 rounded-xl text-sm mt-1"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600">
                    Borrow Duration (Days) *
                  </label>
                  <select
                    value={issueForm.duration_days}
                    onChange={(e) =>
                      setIssueForm({
                        ...issueForm,
                        duration_days: Number(e.target.value),
                      })
                    }
                    className="w-full border p-2.5 rounded-xl text-sm mt-1 font-semibold"
                  >
                    <option value={3}>3 Days</option>
                    <option value={7}>7 Days (1 Week)</option>
                    <option value={14}>14 Days (2 Weeks)</option>
                    <option value={21}>21 Days (3 Weeks)</option>
                    <option value={30}>30 Days (1 Month)</option>
                  </select>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-900">
                <div>
                  <strong>Return Deadline:</strong> {previewDeadline}
                </div>
                <div className="text-[11px] text-blue-700 mt-0.5">
                  Note: Late returns after {previewDeadline} will incur a fine of{" "}
                  <strong>৳10 per day</strong>.
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600">
                  Notes / Purpose (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g., Exam preparation, Reference reading"
                  value={issueForm.remarks}
                  onChange={(e) =>
                    setIssueForm({ ...issueForm, remarks: e.target.value })
                  }
                  className="w-full border p-2.5 rounded-xl text-sm mt-1"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsIssueModalOpen(false)}
                  className="px-4 py-2 border rounded-xl text-sm text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold"
                >
                  Confirm Issue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 2: ADD NEW BOOK MODAL (Admin / Librarian)
         ========================================================= */}
      {isAddBookOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4">
              Add New Book to Catalog
            </h2>
            <form onSubmit={handleAddBookSubmit} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-600">
                  Book Title *
                </label>
                <input
                  required
                  type="text"
                  value={bookForm.title}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, title: e.target.value })
                  }
                  className="w-full border p-2 rounded-xl text-sm mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">
                    Author Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={bookForm.author}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, author: e.target.value })
                    }
                    className="w-full border p-2 rounded-xl text-sm mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">
                    ISBN Code *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="978-984-..."
                    value={bookForm.isbn}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, isbn: e.target.value })
                    }
                    className="w-full border p-2 rounded-xl text-sm mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">
                    Category
                  </label>
                  <select
                    value={bookForm.category_id}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, category_id: e.target.value })
                    }
                    className="w-full border p-2 rounded-xl text-sm mt-1"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600">
                    Or New Category Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Robotics"
                    value={bookForm.category_name}
                    onChange={(e) =>
                      setBookForm({
                        ...bookForm,
                        category_name: e.target.value,
                      })
                    }
                    className="w-full border p-2 rounded-xl text-sm mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">
                    Total Copies *
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={bookForm.quantity}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, quantity: e.target.value })
                    }
                    className="w-full border p-2 rounded-xl text-sm mt-1"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600">
                    Shelf Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Shelf B-04"
                    value={bookForm.shelf_number}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, shelf_number: e.target.value })
                    }
                    className="w-full border p-2 rounded-xl text-sm mt-1"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddBookOpen(false)}
                  className="px-4 py-2 border rounded-xl text-sm text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold"
                >
                  Save Book
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 3: ACCEPT RETURN & FINE SETTLEMENT MODAL
         ========================================================= */}
      {returnTarget && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-2">
              Accept Book Return & Fine Settlement
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Book: <strong>{returnTarget.book_title}</strong> • Student:{" "}
              <strong>{returnTarget.student_name}</strong>
            </p>

            <form onSubmit={handleReturnSubmit} className="space-y-4">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1">
                <div>
                  Issued Date: <strong>{returnTarget.issue_date}</strong> |
                  Deadline: <strong>{returnTarget.due_date}</strong>
                </div>
                {Number(returnTarget.overdue_days) > 0 ? (
                  <div className="text-rose-600 font-bold">
                    Overdue by {returnTarget.overdue_days} day(s) × ৳10 = ৳
                    {returnTarget.calculated_fine}
                  </div>
                ) : (
                  <div className="text-emerald-700 font-bold flex items-center gap-1">
                    <CheckCircle2 size={14} /> Returned within deadline (No Fine)
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">
                    Return Date
                  </label>
                  <input
                    required
                    type="date"
                    value={returnForm.return_date}
                    onChange={(e) =>
                      setReturnForm({
                        ...returnForm,
                        return_date: e.target.value,
                      })
                    }
                    className="w-full border p-2 rounded-xl text-sm mt-1"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600">
                    Fine Amount (৳ BDT)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={returnForm.fine_amount}
                    onChange={(e) =>
                      setReturnForm({
                        ...returnForm,
                        fine_amount: Number(e.target.value),
                      })
                    }
                    className="w-full border p-2 rounded-xl text-sm mt-1 font-bold text-rose-600"
                  />
                </div>
              </div>

              {Number(returnForm.fine_amount) > 0 && (
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 bg-amber-50 p-2.5 rounded-xl border border-amber-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={returnForm.fine_paid}
                    onChange={(e) =>
                      setReturnForm({
                        ...returnForm,
                        fine_paid: e.target.checked,
                      })
                    }
                  />
                  Fine Paid in Cash / Settled at Desk
                </label>
              )}

              <div>
                <label className="text-xs font-bold text-slate-600">
                  Condition / Remarks
                </label>
                <input
                  type="text"
                  placeholder="Good condition"
                  value={returnForm.remarks}
                  onChange={(e) =>
                    setReturnForm({ ...returnForm, remarks: e.target.value })
                  }
                  className="w-full border p-2 rounded-xl text-sm mt-1"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReturnTarget(null)}
                  className="px-4 py-2 border rounded-xl text-sm text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold"
                >
                  Confirm Return
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}