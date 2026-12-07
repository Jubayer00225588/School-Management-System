import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import { UserCheck, UserMinus, Plus, Search, FileText, Edit3, Trash2 } from "lucide-react";

const MONTHS = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
];

export default function Students() {
  const { user } = useAuth();
  const isAdmin = ["SUPER_ADMIN", "ADMIN"].includes(user?.role);

  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [filterSections, setFilterSections] = useState([]);

  const [statusTab, setStatusTab] = useState("ACTIVE"); // ACTIVE | TC
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedSection, setSelectedSection] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);

  // TC Modal
  const [tcModalStudent, setTcModalStudent] = useState(null);
  const [tcForm, setTcForm] = useState({
    tc_date: new Date().toISOString().split("T")[0],
    tc_reason: "Guardian Transfer / Relocation",
  });

  const [formData, setFormData] = useState({
    name: "",
    password: "",
    admission_no: "",
    roll_no: "",
    class_id: "",
    section_id: "",
    academic_year_id: 1,
    admission_month: new Date().getMonth() + 1,
    guardian_name: "",
    guardian_phone: "",
    address: "",
  });

  useEffect(() => {
    fetchClasses();
    fetchStudents();
  }, []);

  const fetchClasses = async () => {
    try {
      const res = await axiosClient.get("/academic/classes");
      setClasses(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchStudents = async (cls = selectedClass, sec = selectedSection, q = search) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (cls) params.append("class_id", cls);
      if (sec) params.append("section_id", sec);
      if (q) params.append("search", q);

      const res = await axiosClient.get(`/students?${params.toString()}`);
      setStudents(res.data?.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterClassChange = async (classId) => {
    setSelectedClass(classId);
    setSelectedSection("");
    fetchStudents(classId, "", search);
    if (!classId) {
      setFilterSections([]);
      return;
    }
    try {
      const res = await axiosClient.get(`/academic/sections?class_id=${classId}`);
      setFilterSections(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleModalClassChange = async (classId) => {
    setFormData((prev) => ({ ...prev, class_id: classId, section_id: "" }));
    if (!classId) {
      setSections([]);
      return;
    }
    try {
      const res = await axiosClient.get(`/academic/sections?class_id=${classId}`);
      const secList = res.data?.data || [];
      setSections(secList);
      if (secList.length > 0 && !editingStudent) {
        const defaultSec = String(secList[0].id);
        setFormData((prev) => ({ ...prev, class_id: classId, section_id: defaultSec }));
        fetchNextTailRoll(classId, defaultSec);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // নতুন ভর্তির ক্ষেত্রে মাঝখানের TC রোল ফাঁকা রেখে একদম শেষের পরের রোল (যেমন 21) অটো আনা
  const fetchNextTailRoll = async (clsId, secId) => {
    try {
      const res = await axiosClient.get(
        `/students/next-roll?class_id=${clsId}&section_id=${secId}`
      );
      if (res.data?.next_roll) {
        setFormData((prev) => ({ ...prev, roll_no: res.data.next_roll }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openAddModal = () => {
    setEditingStudent(null);
    setSections([]);
    setFormData({
      name: "",
      password: "",
      admission_no: `ADM-2026-${Math.floor(100 + Math.random() * 900)}`,
      roll_no: "",
      class_id: "",
      section_id: "",
      academic_year_id: 1,
      admission_month: new Date().getMonth() + 1,
      guardian_name: "",
      guardian_phone: "",
      address: "",
    });
    setIsModalOpen(true);
  };

  const openEditModal = async (student) => {
    setEditingStudent(student);
    if (student.class_id) {
      const res = await axiosClient.get(`/academic/sections?class_id=${student.class_id}`);
      setSections(res.data?.data || []);
    }
    setFormData({
      name: student.user?.name || "",
      password: "",
      admission_no: student.admission_no || "",
      roll_no: student.roll_no || "",
      class_id: student.class_id || "",
      section_id: student.section_id || "",
      academic_year_id: student.academic_year_id || 1,
      admission_month: 1,
      guardian_name: student.guardian_name || "",
      guardian_phone: student.guardian_phone || "",
      address: student.address || "",
    });
    setIsModalOpen(true);
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    try {
      if (editingStudent) {
        await axiosClient.put(`/students/${editingStudent.id}`, {
          name: formData.name,
          admission_no: formData.admission_no,
          roll_no: formData.roll_no,
          class_id: Number(formData.class_id),
          section_id: Number(formData.section_id),
          guardian_name: formData.guardian_name,
          guardian_phone: formData.guardian_phone,
          address: formData.address,
        });
        alert("Student updated successfully!");
      } else {
        await axiosClient.post("/students", {
          ...formData,
          password: formData.password || "12345",
          class_id: Number(formData.class_id),
          section_id: Number(formData.section_id),
          academic_year_id: 1,
          admission_month: Number(formData.admission_month),
        });
        alert(
          `Student admitted with Roll #${formData.roll_no}! Login ID: ${formData.admission_no} | Default Password: 12345`
        );
      }
      setIsModalOpen(false);
      fetchStudents();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save student");
    }
  };

  const handleIssueTC = async (e) => {
    e.preventDefault();
    if (!tcModalStudent) return;
    try {
      await axiosClient.post(`/students/${tcModalStudent.id}/issue-tc`, tcForm);
      alert(
        `Transfer Certificate (TC) issued for ${tcModalStudent.user?.name} (Roll #${tcModalStudent.roll_no}). This roll number will remain vacant.`
      );
      setTcModalStudent(null);
      fetchStudents();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to issue TC");
    }
  };

  const handleDelete = async (student) => {
    if (!window.confirm(`Delete ${student.user?.name}?`)) return;
    try {
      await axiosClient.delete(`/students/${student.id}`);
      fetchStudents();
    } catch (err) {
      alert(err.response?.data?.message || "Delete failed");
    }
  };

  const activeStudents = students.filter((s) => (s.status || "ACTIVE") === "ACTIVE");
  const tcStudents = students.filter((s) => s.status === "TC");
  const displayedStudents = statusTab === "ACTIVE" ? activeStudents : tcStudents;

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Student Directory & Transfer Certificate (TC) Registry
          </h1>
          <p className="text-sm text-slate-500">
            Vacant roll preservation for TC students • Tail-end roll allocation for new admissions
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={openAddModal}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold shadow-sm flex items-center gap-2 transition"
          >
            <Plus size={18} /> Admit New Student
          </button>
        )}
      </div>

      {/* Active vs TC Issued Tabs */}
      <div className="flex flex-wrap gap-3 mb-6">
        <button
          onClick={() => setStatusTab("ACTIVE")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
            statusTab === "ACTIVE"
              ? "bg-emerald-600 text-white shadow-xs"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
          }`}
        >
          <UserCheck size={15} /> Active Enrolled Students ({activeStudents.length})
        </button>

        <button
          onClick={() => setStatusTab("TC")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
            statusTab === "TC"
              ? "bg-rose-600 text-white shadow-xs"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
          }`}
        >
          <UserMinus size={15} /> TC Issued / Vacant Rolls ({tcStudents.length})
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs grid grid-cols-1 md:grid-cols-4 gap-3 mb-6">
        <div className="relative md:col-span-2">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
          <input
            type="text"
            placeholder="Search by Name, Admission No, Roll No, or Phone..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              fetchStudents(selectedClass, selectedSection, e.target.value);
            }}
            className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm"
          />
        </div>

        <select
          value={selectedClass}
          onChange={(e) => handleFilterClassChange(e.target.value)}
          className="border p-2 rounded-lg text-sm font-semibold"
        >
          <option value="">All Classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={selectedSection}
          onChange={(e) => {
            setSelectedSection(e.target.value);
            fetchStudents(selectedClass, e.target.value, search);
          }}
          className="border p-2 rounded-lg text-sm font-semibold"
        >
          <option value="">All Sections</option>
          {filterSections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 text-xs uppercase">
              <th className="p-4">Roll No</th>
              <th className="p-4">Admission No (Login ID)</th>
              <th className="p-4">Student Name</th>
              <th className="p-4">Class & Section</th>
              <th className="p-4">Guardian & Phone</th>
              {statusTab === "TC" && <th className="p-4">TC Date & Reason</th>}
              {isAdmin && <th className="p-4 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading ? (
              <tr>
                <td colSpan="7" className="p-8 text-center text-slate-400">
                  Loading student records...
                </td>
              </tr>
            ) : displayedStudents.length === 0 ? (
              <tr>
                <td colSpan="7" className="p-8 text-center text-slate-400">
                  {statusTab === "TC"
                    ? "No students have taken Transfer Certificate (TC) yet."
                    : "No active students found."}
                </td>
              </tr>
            ) : (
              displayedStudents.map((st) => (
                <tr key={st.id} className="hover:bg-slate-50">
                  <td className="p-4">
                    <span
                      className={`font-mono font-extrabold px-2.5 py-1 rounded text-xs ${
                        st.status === "TC"
                          ? "bg-rose-100 text-rose-700 line-through"
                          : "bg-blue-50 text-blue-700"
                      }`}
                    >
                      #{st.roll_no}
                    </span>
                  </td>
                  <td className="p-4 font-mono font-bold text-slate-700">
                    {st.admission_no}
                  </td>
                  <td className="p-4 font-bold text-slate-900">
                    {st.user?.name}
                    {st.status === "TC" && (
                      <span className="ml-2 text-[10px] bg-rose-600 text-white px-2 py-0.5 rounded-full">
                        TC ISSUED (VACANT)
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-slate-700">
                    {st.class?.name} ({st.section?.name})
                  </td>
                  <td className="p-4 text-xs text-slate-600">
                    <div className="font-semibold text-slate-800">{st.guardian_name}</div>
                    <div>{st.guardian_phone}</div>
                  </td>
                  {statusTab === "TC" && (
                    <td className="p-4 text-xs">
                      <div className="font-mono font-bold text-rose-700">{st.tc_date}</div>
                      <div className="text-slate-500">{st.tc_reason}</div>
                    </td>
                  )}
                  {isAdmin && (
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-1.5">
                        {st.status !== "TC" && (
                          <button
                            onClick={() => setTcModalStudent(st)}
                            className="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-1 rounded text-xs font-bold flex items-center gap-1"
                            title="Issue Transfer Certificate & Mark Roll Vacant"
                          >
                            <FileText size={12} /> Issue TC
                          </button>
                        )}
                        <Link
                          to={`/certificates?student_id=${st.id}`}
                          className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-2.5 py-1 rounded text-xs font-semibold"
                        >
                          Docs
                        </Link>
                        <button
                          onClick={() => openEditModal(st)}
                          className="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 px-2.5 py-1 rounded text-xs font-semibold"
                        >
                          <Edit3 size={12} />
                        </button>
                        <button
                          onClick={() => handleDelete(st)}
                          className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-2.5 py-1 rounded text-xs font-semibold"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ISSUE TC MODAL */}
      {tcModalStudent && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50"
          onClick={() => setTcModalStudent(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-slate-800">
              Issue Transfer Certificate (TC)
            </h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              Student: <strong>{tcModalStudent.user?.name}</strong> (Roll #
              {tcModalStudent.roll_no}) • This roll number will stay permanently vacant and will NOT be reassigned to new admissions.
            </p>

            <form onSubmit={handleIssueTC} className="space-y-4 text-sm">
              <div>
                <label className="text-xs font-bold text-slate-600">TC Issue Date *</label>
                <input
                  required
                  type="date"
                  value={tcForm.tc_date}
                  onChange={(e) => setTcForm({ ...tcForm, tc_date: e.target.value })}
                  className="w-full border p-2.5 rounded-xl mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600">Reason for Leaving *</label>
                <input
                  required
                  type="text"
                  value={tcForm.tc_reason}
                  onChange={(e) => setTcForm({ ...tcForm, tc_reason: e.target.value })}
                  className="w-full border p-2.5 rounded-xl mt-1"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTcModalStudent(null)}
                  className="px-4 py-2 border rounded-xl text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold"
                >
                  Confirm TC & Mark Roll Vacant
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT STUDENT MODAL */}
      {isModalOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-slate-800 mb-4">
              {editingStudent ? "Update Student Information" : "Admit New Student (Tail-End Roll)"}
            </h3>

            <form onSubmit={handleSaveStudent} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">Student Full Name *</label>
                  <input
                    required
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full border p-2.5 rounded-xl mt-1"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600">
                    Admission No (Student Login ID) *
                  </label>
                  <input
                    required
                    type="text"
                    value={formData.admission_no}
                    onChange={(e) =>
                      setFormData({ ...formData, admission_no: e.target.value })
                    }
                    className="w-full border p-2.5 rounded-xl mt-1 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">Class *</label>
                  <select
                    required
                    value={formData.class_id}
                    onChange={(e) => handleModalClassChange(e.target.value)}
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
                  <label className="text-xs font-bold text-slate-600">Section *</label>
                  <select
                    required
                    value={formData.section_id}
                    onChange={(e) => {
                      setFormData({ ...formData, section_id: e.target.value });
                      if (!editingStudent && formData.class_id && e.target.value) {
                        fetchNextTailRoll(formData.class_id, e.target.value);
                      }
                    }}
                    className="w-full border p-2.5 rounded-xl mt-1"
                  >
                    <option value="">Choose Section</option>
                    {sections.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600">
                    Auto Tail-End Roll *
                  </label>
                  <input
                    required
                    type="text"
                    value={formData.roll_no}
                    onChange={(e) => setFormData({ ...formData, roll_no: e.target.value })}
                    className="w-full border p-2.5 rounded-xl mt-1 font-mono font-bold bg-blue-50 text-blue-800"
                  />
                </div>
              </div>

              {!editingStudent && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-600">Admission Month</label>
                    <select
                      value={formData.admission_month}
                      onChange={(e) =>
                        setFormData({ ...formData, admission_month: e.target.value })
                      }
                      className="w-full border p-2.5 rounded-xl mt-1"
                    >
                      {MONTHS.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-600">
                      Portal Password (Default: 12345)
                    </label>
                    <input
                      type="text"
                      placeholder="12345"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full border p-2.5 rounded-xl mt-1"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">Guardian Name</label>
                  <input
                    type="text"
                    value={formData.guardian_name}
                    onChange={(e) =>
                      setFormData({ ...formData, guardian_name: e.target.value })
                    }
                    className="w-full border p-2.5 rounded-xl mt-1"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600">Guardian Phone</label>
                  <input
                    type="text"
                    value={formData.guardian_phone}
                    onChange={(e) =>
                      setFormData({ ...formData, guardian_phone: e.target.value })
                    }
                    className="w-full border p-2.5 rounded-xl mt-1"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border rounded-xl text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold"
                >
                  {editingStudent ? "Save Changes" : "Complete Admission"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
