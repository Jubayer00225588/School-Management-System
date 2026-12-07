import React, { useState, useEffect } from "react";
import axiosClient from "../api/axiosClient";
import {
  Bell,
  Plus,
  Edit3,
  Trash2,
  Pin,
  Calendar,
  CreditCard,
  BookOpen,
  Sun,
  Info,
  PartyPopper,
  Compass,
} from "lucide-react";

const FILTER_TABS = [
  { key: "ALL", label: "All Sections" },
  { key: "EXAM_SECTION", label: "Examinations" },
  { key: "ENTERTAINMENT_SECTION", label: "Vacation, Picnic & Events" },
  { key: "GENERAL_SECTION", label: "Fee & General Circulars" },
];

const ENTERTAINMENT_TYPES = ["VACATION", "PICNIC", "EVENT", "ENTERTAINMENT"];
const EXAM_TYPES = ["EXAM"];

const EMPTY_FORM = {
  title: "",
  content: "",
  category: "GENERAL",
  target_audience: "ALL",
  published_date: new Date().toISOString().split("T")[0],
  is_pinned: false,
};

export default function Notices() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("ALL");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const isAdmin = user.role === "SUPER_ADMIN" || user.role === "ADMIN";

  useEffect(() => {
    fetchNotices();
  }, []);

  const fetchNotices = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get("/notices");
      setNotices(res.data?.data || []);
    } catch (err) {
      console.error("Failed to fetch notices:", err);
      setNotices([]);
    } finally {
      setLoading(false);
    }
  };

  const sortNoticesByDate = (list) => {
    return [...list].sort((a, b) => {
      if (Boolean(b.is_pinned) !== Boolean(a.is_pinned)) {
        return Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned));
      }
      const dateA = a.published_date || "";
      const dateB = b.published_date || "";
      if (dateB !== dateA) {
        return dateB.localeCompare(dateA);
      }
      return (b.id || 0) - (a.id || 0);
    });
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormData({
      ...EMPTY_FORM,
      published_date: new Date().toISOString().split("T")[0],
    });
    setShowModal(true);
  };

  const openEditModal = (notice) => {
    setEditingId(notice.id);
    setFormData({
      title: notice.title || "",
      content: notice.content || "",
      category: notice.category || "GENERAL",
      target_audience: notice.target_audience || "ALL",
      published_date: notice.published_date || new Date().toISOString().split("T")[0],
      is_pinned: Boolean(notice.is_pinned),
    });
    setShowModal(true);
  };

  const handleSaveNotice = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await axiosClient.put(`/notices/${editingId}`, formData);
        alert("Notice updated & sorted by date!");
      } else {
        await axiosClient.post("/notices", formData);
        alert("New notice published & placed serially by date!");
      }
      setShowModal(false);
      setEditingId(null);
      setFormData(EMPTY_FORM);
      fetchNotices();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save notice");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNotice = async (notice) => {
    if (!window.confirm(`Are you sure you want to delete "${notice.title}"?`)) return;
    try {
      await axiosClient.delete(`/notices/${notice.id}`);
      setNotices((prev) => prev.filter((n) => n.id !== notice.id));
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete notice");
    }
  };

  const getCategoryBadge = (categoryValue) => {
    switch (categoryValue) {
      case "FEE_SCHEDULE":
        return {
          label: "Fee Schedule",
          style: "bg-emerald-100 text-emerald-800 border-emerald-200",
          icon: <CreditCard size={12} />,
        };
      case "EXAM":
        return {
          label: "Examination",
          style: "bg-amber-100 text-amber-800 border-amber-200",
          icon: <BookOpen size={12} />,
        };
      case "VACATION":
        return {
          label: "Vacation / Holiday",
          style: "bg-rose-100 text-rose-800 border-rose-200",
          icon: <Sun size={12} />,
        };
      case "PICNIC":
        return {
          label: "Picnic & Study Tour",
          style: "bg-purple-100 text-purple-800 border-purple-200",
          icon: <Compass size={12} />,
        };
      case "EVENT":
      case "ENTERTAINMENT":
        return {
          label: "Event & Entertainment",
          style: "bg-pink-100 text-pink-800 border-pink-200",
          icon: <PartyPopper size={12} />,
        };
      default:
        return {
          label: "General Notice",
          style: "bg-blue-100 text-blue-800 border-blue-200",
          icon: <Info size={12} />,
        };
    }
  };

  const examNotices = sortNoticesByDate(
    notices.filter((n) => EXAM_TYPES.includes((n.category || "").toUpperCase()))
  );

  const entertainmentNotices = sortNoticesByDate(
    notices.filter((n) =>
      ENTERTAINMENT_TYPES.includes((n.category || "").toUpperCase())
    )
  );

  const generalNotices = sortNoticesByDate(
    notices.filter(
      (n) =>
        !EXAM_TYPES.includes((n.category || "").toUpperCase()) &&
        !ENTERTAINMENT_TYPES.includes((n.category || "").toUpperCase())
    )
  );

  const renderNoticeCard = (notice, index) => {
    const badge = getCategoryBadge(notice.category);
    return (
      <div
        key={notice.id}
        className={`bg-white rounded-2xl p-5 shadow-2xs border transition ${
          notice.is_pinned
            ? "border-amber-300 ring-1 ring-amber-200/70"
            : "border-slate-200 hover:border-blue-200"
        }`}
      >
        <div className="flex flex-wrap justify-between items-start gap-3 mb-2.5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-slate-800 text-white text-[10px] font-mono font-bold px-2 py-0.5 rounded">
                #{index + 1}
              </span>

              {notice.is_pinned && (
                <span className="inline-flex items-center gap-1 bg-amber-400 text-[#0F2A5E] text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase">
                  <Pin size={10} /> Pinned
                </span>
              )}

              <span
                className={`inline-flex items-center gap-1 border text-xs font-bold px-2.5 py-0.5 rounded-full ${badge.style}`}
              >
                {badge.icon} {badge.label}
              </span>

              <span className="text-xs text-slate-600 font-mono font-semibold flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded">
                <Calendar size={12} className="text-blue-600" /> {notice.published_date}
              </span>

              <span className="text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-semibold">
                Audience: {notice.target_audience || "ALL"}
              </span>
            </div>

            <h3 className="text-base md:text-lg font-bold text-slate-900">
              {notice.title}
            </h3>
          </div>

          {isAdmin && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => openEditModal(notice)}
                className="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
              >
                <Edit3 size={13} /> Edit
              </button>
              <button
                onClick={() => handleDeleteNotice(notice)}
                className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
              >
                <Trash2 size={13} /> Delete
              </button>
            </div>
          )}
        </div>

        <div className="text-sm text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50/80 p-3.5 rounded-xl border border-slate-100">
          {notice.content}
        </div>
      </div>
    );
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <Bell className="text-blue-600" size={24} />
            School Notice Board & Annual Calendar (2026)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Categorized into Examinations, Vacation/Picnic/Events & General Circulars (Sorted Serially by Date)
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={openAddModal}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm flex items-center gap-2 transition"
          >
            <Plus size={18} /> Publish New Notice
          </button>
        )}
      </div>

      <div className="bg-gradient-to-r from-[#0F2A5E] to-blue-900 text-white rounded-2xl p-5 mb-6 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
            Quick Admin Reference • Annual Fee Billing Months
          </span>
          <span className="text-xs text-blue-200">Academic Year 2026</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="bg-white/10 backdrop-blur-xs rounded-xl p-3 border border-white/15">
            <div className="text-amber-300 font-bold">January (Session Start)</div>
            <div className="mt-1 text-white font-semibold">Admission Fee: ৳ 5,000</div>
            <div className="text-blue-200">Library & Lab Fee: ৳ 800</div>
          </div>

          <div className="bg-white/10 backdrop-blur-xs rounded-xl p-3 border border-white/15">
            <div className="text-emerald-300 font-bold">January – December</div>
            <div className="mt-1 text-white font-semibold">Monthly Tuition: ৳ 1,500 / mo</div>
            <div className="text-blue-200">Billed every month (12 months)</div>
          </div>

          <div className="bg-white/10 backdrop-blur-xs rounded-xl p-3 border border-white/15">
            <div className="text-amber-300 font-bold">April & August Exams</div>
            <div className="mt-1 text-white font-semibold">1st Term (Apr): ৳ 1,000</div>
            <div className="text-blue-200">Mid-Term (Aug): ৳ 1,000</div>
          </div>

          <div className="bg-white/10 backdrop-blur-xs rounded-xl p-3 border border-white/15">
            <div className="text-rose-300 font-bold">December Final Exam</div>
            <div className="mt-1 text-white font-semibold">Annual Exam Fee: ৳ 1,000</div>
            <div className="text-blue-200">Final clearance before Dec 12</div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === tab.key
                ? "bg-[#0F2A5E] text-white shadow-xs"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-500">Loading school notices...</div>
      ) : (
        <div className="space-y-8">
          {(activeTab === "ALL" || activeTab === "EXAM_SECTION") && (
            <section className="bg-amber-50/50 border border-amber-200/80 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-amber-200">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-amber-500 text-white">
                    <BookOpen size={18} />
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-800">
                      Examinations & Assessment Notices
                    </h2>
                    <p className="text-xs text-slate-500">
                      Term exams, routine updates & result announcements (Sorted by date)
                    </p>
                  </div>
                </div>
                <span className="bg-amber-100 text-amber-800 text-xs font-bold px-3 py-1 rounded-full">
                  {examNotices.length} Notices
                </span>
              </div>

              {examNotices.length === 0 ? (
                <div className="bg-white rounded-xl p-6 text-center text-xs text-slate-400 border border-amber-100">
                  No examination notices published yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {examNotices.map((n, idx) => renderNoticeCard(n, idx))}
                </div>
              )}
            </section>
          )}

          {(activeTab === "ALL" || activeTab === "ENTERTAINMENT_SECTION") && (
            <section className="bg-rose-50/50 border border-rose-200/80 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-rose-200">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-rose-500 text-white">
                    <PartyPopper size={18} />
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-800">
                      Vacation, Picnic, Cultural Events & Entertainment
                    </h2>
                    <p className="text-xs text-slate-500">
                      Annual picnic, study tours, sports day, cultural programs & holidays (Sorted by date)
                    </p>
                  </div>
                </div>
                <span className="bg-rose-100 text-rose-800 text-xs font-bold px-3 py-1 rounded-full">
                  {entertainmentNotices.length} Notices
                </span>
              </div>

              {entertainmentNotices.length === 0 ? (
                <div className="bg-white rounded-xl p-6 text-center text-xs text-slate-400 border border-rose-100">
                  No vacation, picnic, or event notices published yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {entertainmentNotices.map((n, idx) => renderNoticeCard(n, idx))}
                </div>
              )}
            </section>
          )}

          {(activeTab === "ALL" || activeTab === "GENERAL_SECTION") && (
            <section className="bg-blue-50/40 border border-blue-200/80 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-blue-200">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-blue-600 text-white">
                    <Info size={18} />
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-800">
                      Fee Schedule & General Administrative Circulars
                    </h2>
                    <p className="text-xs text-slate-500">
                      Tuition billing notices, rules & general school circulars (Sorted by date)
                    </p>
                  </div>
                </div>
                <span className="bg-blue-100 text-blue-800 text-xs font-bold px-3 py-1 rounded-full">
                  {generalNotices.length} Notices
                </span>
              </div>

              {generalNotices.length === 0 ? (
                <div className="bg-white rounded-xl p-6 text-center text-xs text-slate-400 border border-blue-100">
                  No general or fee circulars published yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {generalNotices.map((n, idx) => renderNoticeCard(n, idx))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {showModal && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0F2A5E] p-5 text-white flex justify-between items-center">
              <div>
                <h2 className="text-lg font-bold">
                  {editingId ? "Update School Notice" : "Publish New School Notice"}
                </h2>
                <p className="text-xs text-amber-200">
                  Notices will automatically sort serially by Publish Date inside their respective section
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="bg-white/15 hover:bg-white/25 px-3 py-1 rounded-lg text-xs font-semibold"
              >
                ✕ Close
              </button>
            </div>

            <form onSubmit={handleSaveNotice} className="p-6 space-y-4 text-sm">
              <div>
                <label className="text-xs font-semibold text-slate-600">Notice Title *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g., Annual Picnic & Study Tour 2026 Notice"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full border p-2.5 rounded-lg mt-1"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full border p-2.5 rounded-lg mt-1"
                  >
                    <option value="EXAM">Examination (Exam Section)</option>
                    <option value="VACATION">Vacation / Holiday (Entertainment Section)</option>
                    <option value="PICNIC">Picnic & Study Tour (Entertainment Section)</option>
                    <option value="EVENT">Cultural Event / Sports (Entertainment Section)</option>
                    <option value="FEE_SCHEDULE">Fee Schedule (General Section)</option>
                    <option value="GENERAL">General Circular (General Section)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">Target Audience</label>
                  <select
                    value={formData.target_audience}
                    onChange={(e) =>
                      setFormData({ ...formData, target_audience: e.target.value })
                    }
                    className="w-full border p-2.5 rounded-lg mt-1"
                  >
                    <option value="ALL">All (Students & Teachers)</option>
                    <option value="STUDENTS">Students Only</option>
                    <option value="TEACHERS">Teachers Only</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Publish / Event Date *
                  </label>
                  <input
                    required
                    type="date"
                    value={formData.published_date}
                    onChange={(e) =>
                      setFormData({ ...formData, published_date: e.target.value })
                    }
                    className="w-full border p-2.5 rounded-lg mt-1"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Notice Details / Description *
                </label>
                <textarea
                  required
                  rows="5"
                  placeholder="Write complete details, dates, venue, or instructions..."
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  className="w-full border p-2.5 rounded-lg mt-1"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={formData.is_pinned}
                  onChange={(e) =>
                    setFormData({ ...formData, is_pinned: e.target.checked })
                  }
                  className="w-4 h-4 accent-amber-500"
                />
                Pin this notice to the top of its section
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border rounded-xl text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Notice"
                    : "Publish Notice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
