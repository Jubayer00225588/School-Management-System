import React, { useState, useEffect } from "react";
import axiosClient from "../api/axiosClient";
import { UserPlus, Upload, UserCheck, UserMinus, Search, Edit3 } from "lucide-react";

const DEFAULT_AVATAR =
  "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=300&h=300&fit=crop&crop=face";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "+880 17",
  employee_id: "",
  designation: "Assistant Teacher (Bangla)",
  qualification: "",
  specialization: "",
  experience: "3 Years",
  joining_date: new Date().toISOString().split("T")[0],
  blood_group: "O+",
  address: "Sylhet, Bangladesh",
  bio: "",
  publications: "",
  photo_url: "",
};

export default function Teachers() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState(null);

  // Add / Edit Modal State
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingTeacherId, setEditingTeacherId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);

  useEffect(() => {
    fetchTeachers();
  }, []);

  const fetchTeachers = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get("/teachers");
      const rawList = Array.isArray(res.data?.data) ? res.data.data : res.data || [];

      const enriched = rawList.map((t, idx) => {
        const desig = t.designation || "Assistant Teacher";
        let category = "Assistant Teachers";
        if (desig.toLowerCase().includes("principal")) {
          category = "Principal & Administration";
        } else if (
          desig.toLowerCase().includes("senior") ||
          desig.toLowerCase().includes("head")
        ) {
          category = "Senior Teachers";
        }

        return {
          ...t,
          name: t.user?.name || t.name || `Teacher #${t.id}`,
          email: t.user?.email || t.email || "teacher@edumanage.edu.bd",
          phone: t.phone || "+880 1711-000000",
          employee_id: t.employee_id || `TCH-${1001 + idx}`,
          designation: desig,
          qualification: t.qualification || "M.Sc., B.Ed",
          specialization: t.specialization || "General Studies",
          experience: t.experience || "5 Years",
          joining_date: t.joining_date || "2020-01-01",
          bloodGroup: t.blood_group || "O+",
          address: t.address || "Sylhet, Bangladesh",
          bio:
            t.bio ||
            "Dedicated educator committed to fostering academic excellence and student development.",
          publications: t.publications || "Academic Curriculum Contributor",
          photo: t.photo_url || DEFAULT_AVATAR,
          photo_url: t.photo_url || "",
          status: t.status || "ACTIVE",
          category,
        };
      });

      setTeachers(enriched);
    } catch (err) {
      console.error("Failed to fetch teachers:", err);
      setTeachers([]);
    } finally {
      setLoading(false);
    }
  };

  // নতুন শিক্ষক যোগ করার ফর্ম ওপেন
  const openAddModal = () => {
    setEditingTeacherId(null);
    setFormData(EMPTY_FORM);
    setShowFormModal(true);
  };

  // বিদ্যমান শিক্ষকের বায়ো-ডাটা এডিট করার ফর্ম ওপেন
  const openEditModal = (teacher) => {
    setEditingTeacherId(teacher.id);
    setFormData({
      name: teacher.name,
      email: teacher.email,
      phone: teacher.phone,
      employee_id: teacher.employee_id,
      designation: teacher.designation,
      qualification: teacher.qualification,
      specialization: teacher.specialization,
      experience: teacher.experience,
      joining_date: teacher.joining_date,
      blood_group: teacher.bloodGroup || "O+",
      address: teacher.address,
      bio: teacher.bio,
      publications: teacher.publications,
      photo_url: teacher.photo_url || teacher.photo,
    });
    setSelectedTeacher(null);
    setShowFormModal(true);
  };

  // ছবি ফাইল আপলোড ও কম্প্রেস
  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_SIZE = 320;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_SIZE) {
            height *= MAX_SIZE / width;
            width = MAX_SIZE;
          }
        } else {
          if (height > MAX_SIZE) {
            width *= MAX_SIZE / height;
            height = MAX_SIZE;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.82);
        setFormData((prev) => ({ ...prev, photo_url: compressedDataUrl }));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  // নতুন শিক্ষক সেভ অথবা বিদ্যমান শিক্ষকের তথ্য আপডেট করা
  const handleSaveTeacher = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingTeacherId) {
        await axiosClient.put(`/teachers/${editingTeacherId}`, formData);
        alert("Teacher bio-data updated successfully!");
      } else {
        await axiosClient.post("/teachers", formData);
        alert("New teacher profile added successfully!");
      }
      setShowFormModal(false);
      setEditingTeacherId(null);
      setFormData(EMPTY_FORM);
      fetchTeachers();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save teacher profile");
    } finally {
      setSaving(false);
    }
  };

  // শিক্ষকের TC / On Leave বা Active স্ট্যাটাস আপডেট করা
  const handleToggleStatus = async (teacher) => {
    const nextStatus = teacher.status === "ACTIVE" ? "ON_LEAVE" : "ACTIVE";
    const confirmMsg =
      nextStatus === "ON_LEAVE"
        ? `Mark ${teacher.name} as On Leave / TC? Active teacher count will decrease by 1.`
        : `Re-activate ${teacher.name} as an Active Faculty member?`;

    if (!window.confirm(confirmMsg)) return;

    try {
      await axiosClient.put(`/teachers/${teacher.id}/status`, { status: nextStatus });
      setTeachers((prev) =>
        prev.map((t) => (t.id === teacher.id ? { ...t, status: nextStatus } : t))
      );
      setSelectedTeacher((prev) => (prev ? { ...prev, status: nextStatus } : null));
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update teacher status");
    }
  };

  const activeCount = teachers.filter((t) => t.status === "ACTIVE").length;
  const onLeaveCount = teachers.filter((t) => t.status !== "ACTIVE").length;

  const filteredTeachers = teachers.filter(
    (t) =>
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.designation.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.specialization.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.employee_id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const categories = [
    "Principal & Administration",
    "Senior Teachers",
    "Assistant Teachers",
  ];

  return (
    <div className="p-8 bg-[#FAF6EE] min-h-screen">
      {/* Header, Stats & Actions */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2A5E]">
            Faculty & Teachers Directory
          </h1>
          <div className="flex flex-wrap items-center gap-3 mt-2 text-xs font-semibold">
            <span className="bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full flex items-center gap-1.5">
              <UserCheck size={14} /> Active Teachers: {activeCount}
            </span>
            {onLeaveCount > 0 && (
              <span className="bg-rose-100 text-rose-800 px-3 py-1 rounded-full flex items-center gap-1.5">
                <UserMinus size={14} /> On Leave / TC: {onLeaveCount}
              </span>
            )}
            <span className="text-slate-500 font-normal">
              • Click any card to view/edit CV or update TC/Leave status
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="Search name, ID, subject..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-64 sm:w-72 bg-white border border-amber-200 pl-9 pr-4 py-2.5 rounded-xl text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <button
            onClick={openAddModal}
            className="bg-[#0F2A5E] hover:bg-blue-900 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm flex items-center gap-2 transition"
          >
            <UserPlus size={18} /> Add New Teacher
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-500">Loading faculty directory...</div>
      ) : (
        <div className="space-y-10">
          {categories.map((cat) => {
            const group = filteredTeachers.filter((t) => t.category === cat);
            if (group.length === 0) return null;

            return (
              <div key={cat}>
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-1.5 h-7 bg-amber-500 rounded-full"></div>
                  <h2 className="text-xl font-bold text-[#0F2A5E]">{cat}</h2>
                  <span className="text-xs font-semibold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">
                    {group.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {group.map((teacher) => {
                    const isOnLeave = teacher.status !== "ACTIVE";
                    return (
                      <div
                        key={teacher.id}
                        onClick={() => setSelectedTeacher(teacher)}
                        className={`relative rounded-2xl p-6 text-center shadow-sm transition-all cursor-pointer group border ${
                          isOnLeave
                            ? "bg-slate-100/90 border-rose-200 opacity-80 hover:opacity-100"
                            : "bg-[#FDFBF7] hover:bg-white border-amber-200/80 hover:border-amber-400 hover:shadow-md"
                        }`}
                      >
                        {isOnLeave && (
                          <span className="absolute top-3 right-3 bg-rose-600 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-xs tracking-wide">
                            ON LEAVE / TC
                          </span>
                        )}

                        <div
                          className={`w-28 h-28 mx-auto mb-4 rounded-full p-1 shadow-sm group-hover:scale-105 transition-transform ${
                            isOnLeave
                              ? "bg-slate-300 grayscale"
                              : "bg-gradient-to-tr from-amber-500 to-yellow-300"
                          }`}
                        >
                          <img
                            src={teacher.photo}
                            alt={teacher.name}
                            className="w-full h-full object-cover rounded-full border-2 border-white"
                          />
                        </div>

                        <h3 className="text-base font-bold text-[#0F2A5E] group-hover:text-blue-700 transition-colors">
                          {teacher.name}
                        </h3>
                        <p className="text-xs font-medium text-slate-600 mt-1">
                          {teacher.designation}
                        </p>
                        <p
                          className={`text-[11px] font-semibold mt-2 inline-block px-2.5 py-0.5 rounded-full ${
                            isOnLeave
                              ? "bg-slate-200 text-slate-600"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {teacher.specialization}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ADD / EDIT TEACHER MODAL */}
      {showFormModal && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50"
          onClick={() => setShowFormModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0F2A5E] p-5 text-white flex justify-between items-center sticky top-0 z-10">
              <div>
                <h2 className="text-lg font-bold">
                  {editingTeacherId ? "Update Teacher Bio-Data" : "Appoint New Teacher"}
                </h2>
                <p className="text-xs text-amber-200">
                  {editingTeacherId
                    ? `Editing profile (${formData.employee_id})`
                    : "Fill out complete faculty bio-data & upload profile picture"}
                </p>
              </div>
              <button
                onClick={() => setShowFormModal(false)}
                className="bg-white/15 hover:bg-white/25 px-3 py-1 rounded-lg text-xs font-semibold"
              >
                ✕ Close
              </button>
            </div>

            <form onSubmit={handleSaveTeacher} className="p-6 space-y-5">
              {/* Photo Upload Section */}
              <div className="flex items-center gap-5 bg-amber-50/60 p-4 rounded-xl border border-amber-200">
                <img
                  src={formData.photo_url || DEFAULT_AVATAR}
                  alt="Preview"
                  className="w-20 h-20 rounded-full object-cover border-2 border-amber-400 shadow-xs"
                />
                <div className="flex-1">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Teacher Profile Photo
                  </label>
                  <label className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 border border-slate-300 px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer shadow-2xs transition">
                    <Upload size={14} className="text-blue-600" />
                    {editingTeacherId ? "Change Photo" : "Choose Photo from Device"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Supports JPG, PNG, WebP (Auto-cropped for faculty directory card)
                  </p>
                </div>
              </div>

              {/* Basic & Role Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Full Name *</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g., Dr. Farhan Sadik"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full border p-2.5 rounded-lg mt-1"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Designation / Role *
                  </label>
                  <select
                    required
                    value={formData.designation}
                    onChange={(e) =>
                      setFormData({ ...formData, designation: e.target.value })
                    }
                    className="w-full border p-2.5 rounded-lg mt-1"
                  >
                    <option value="Senior Teacher (Bangla)">Senior Teacher (Bangla)</option>
                    <option value="Assistant Teacher (Bangla)">Assistant Teacher (Bangla)</option>
                    <option value="Senior Teacher (English)">Senior Teacher (English)</option>
                    <option value="Assistant Teacher (English)">Assistant Teacher (English)</option>
                    <option value="Senior Teacher (Mathematics)">Senior Teacher (Mathematics)</option>
                    <option value="Assistant Teacher (Mathematics)">Assistant Teacher (Mathematics)</option>
                    <option value="Senior Teacher (General Science)">Senior Teacher (General Science)</option>
                    <option value="Assistant Teacher (Biology & Science)">Assistant Teacher (Biology & Science)</option>
                    <option value="Head of ICT & Computer Lab">Head of ICT & Computer Lab</option>
                    <option value="Assistant Teacher (ICT)">Assistant Teacher (ICT)</option>
                    <option value="Physical Education & Co-Curricular Officer">Physical Education & Co-Curricular Officer</option>
                    <option value="Principal & Head of Administration">Principal & Head of Administration</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Official Email *
                  </label>
                  <input
                    required
                    type="email"
                    placeholder="e.g., farhan.math@edumanage.edu.bd"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full border p-2.5 rounded-lg mt-1"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">Contact Phone *</label>
                  <input
                    required
                    type="text"
                    placeholder="+880 1711-200115"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full border p-2.5 rounded-lg mt-1"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Academic Qualification *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="e.g., M.Sc. in Mathematics (SUST), B.Ed"
                    value={formData.qualification}
                    onChange={(e) =>
                      setFormData({ ...formData, qualification: e.target.value })
                    }
                    className="w-full border p-2.5 rounded-lg mt-1"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Subject Specialization *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="e.g., Higher Mathematics & Algebra"
                    value={formData.specialization}
                    onChange={(e) =>
                      setFormData({ ...formData, specialization: e.target.value })
                    }
                    className="w-full border p-2.5 rounded-lg mt-1"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Teaching Experience
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., 6 Years"
                    value={formData.experience}
                    onChange={(e) =>
                      setFormData({ ...formData, experience: e.target.value })
                    }
                    className="w-full border p-2.5 rounded-lg mt-1"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-600">Joining Date</label>
                    <input
                      type="date"
                      value={formData.joining_date}
                      onChange={(e) =>
                        setFormData({ ...formData, joining_date: e.target.value })
                      }
                      className="w-full border p-2.5 rounded-lg mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600">Blood Group</label>
                    <select
                      value={formData.blood_group}
                      onChange={(e) =>
                        setFormData({ ...formData, blood_group: e.target.value })
                      }
                      className="w-full border p-2.5 rounded-lg mt-1"
                    >
                      {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Achievements / Publications
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Math Olympiad Mentor"
                    value={formData.publications}
                    onChange={(e) =>
                      setFormData({ ...formData, publications: e.target.value })
                    }
                    className="w-full border p-2.5 rounded-lg mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Present Address</label>
                  <input
                    type="text"
                    placeholder="House, Road, Area, Sylhet"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full border p-2.5 rounded-lg mt-1"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Professional Biography / CV Summary
                </label>
                <textarea
                  rows="3"
                  placeholder="Write a short professional summary about teaching background and expertise..."
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  className="w-full border p-2.5 rounded-lg mt-1 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="px-4 py-2.5 rounded-xl border text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition"
                >
                  {saving
                    ? "Saving..."
                    : editingTeacherId
                    ? "Update Teacher Profile"
                    : "Save Teacher Profile"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FULL TEACHER BIO-DATA / CV MODAL + EDIT & TC / ON LEAVE BUTTONS */}
      {selectedTeacher && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedTeacher(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Banner */}
            <div className="bg-gradient-to-r from-[#0F2A5E] to-blue-900 p-6 text-white relative">
              <button
                onClick={() => setSelectedTeacher(null)}
                className="absolute top-4 right-4 bg-white/15 hover:bg-white/25 text-white px-3 py-1 rounded-lg text-xs font-semibold"
              >
                ✕ Close
              </button>

              <div className="flex flex-col sm:flex-row items-center gap-5">
                <img
                  src={selectedTeacher.photo}
                  alt={selectedTeacher.name}
                  className="w-24 h-24 rounded-full object-cover border-4 border-amber-400 shadow-md"
                />
                <div className="text-center sm:text-left">
                  <div className="flex flex-wrap justify-center sm:justify-start items-center gap-2">
                    <span className="bg-amber-400 text-[#0F2A5E] text-[11px] font-bold px-2.5 py-0.5 rounded uppercase">
                      {selectedTeacher.employee_id}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded uppercase ${
                        selectedTeacher.status === "ACTIVE"
                          ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/40"
                          : "bg-rose-500 text-white"
                      }`}
                    >
                      {selectedTeacher.status === "ACTIVE" ? "ACTIVE FACULTY" : "ON LEAVE / TC"}
                    </span>
                  </div>
                  <h2 className="text-2xl font-bold mt-1.5">{selectedTeacher.name}</h2>
                  <p className="text-amber-200 text-sm font-medium">
                    {selectedTeacher.designation}
                  </p>
                </div>
              </div>
            </div>

            {/* CV Body */}
            <div className="p-6 space-y-6">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Professional Biography
                </h4>
                <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                  {selectedTeacher.bio}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="p-3.5 rounded-xl border border-slate-200">
                  <span className="text-xs text-slate-400 block">Academic Qualification</span>
                  <strong className="text-slate-800">{selectedTeacher.qualification}</strong>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200">
                  <span className="text-xs text-slate-400 block">Subject Specialization</span>
                  <strong className="text-slate-800">{selectedTeacher.specialization}</strong>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200">
                  <span className="text-xs text-slate-400 block">Teaching Experience</span>
                  <strong className="text-slate-800">{selectedTeacher.experience}</strong>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200">
                  <span className="text-xs text-slate-400 block">Joining Date</span>
                  <strong className="text-slate-800">{selectedTeacher.joining_date}</strong>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Contact & Personal Details
                </h4>
                <div className="bg-amber-50/50 border border-amber-200/70 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-xs text-slate-500 block">Official Email</span>
                    <strong className="text-blue-700">{selectedTeacher.email}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Contact Number</span>
                    <strong className="text-slate-800">{selectedTeacher.phone}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Blood Group</span>
                    <strong className="text-rose-600">{selectedTeacher.bloodGroup}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Achievements / Publications</span>
                    <strong className="text-slate-800">{selectedTeacher.publications}</strong>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-xs text-slate-500 block">Present Address</span>
                    <strong className="text-slate-800">{selectedTeacher.address}</strong>
                  </div>
                </div>
              </div>

              {/* Action Footer: Edit Bio-Data + TC / On Leave বাটন */}
              <div className="pt-4 border-t border-slate-200 flex flex-wrap justify-between items-center gap-3">
                <button
                  onClick={() => openEditModal(selectedTeacher)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 transition shadow-xs"
                >
                  <Edit3 size={14} /> Edit Bio-Data
                </button>

                <button
                  onClick={() => handleToggleStatus(selectedTeacher)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold text-white transition shadow-xs ${
                    selectedTeacher.status === "ACTIVE"
                      ? "bg-rose-600 hover:bg-rose-700"
                      : "bg-emerald-600 hover:bg-emerald-700"
                  }`}
                >
                  {selectedTeacher.status === "ACTIVE"
                    ? "Mark as On Leave / TC"
                    : "Re-Activate Teacher"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}