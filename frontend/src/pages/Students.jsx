import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axiosClient from "../api/axiosClient";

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
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [filterSections, setFilterSections] = useState([]);

  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedSection, setSelectedSection] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);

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
  }, []);

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchStudents();
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [selectedClass, selectedSection, search]);

  const fetchClasses = async () => {
    try {
      const res = await axiosClient.get("/academic/classes");
      const data = res.data?.data || res.data || [];
      setClasses(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch classes:", err);
      setClasses([]);
    }
  };

  const handleFilterClassChange = async (classId) => {
    setSelectedClass(classId);
    setSelectedSection("");
    setFilterSections([]);

    if (!classId) return;

    try {
      const res = await axiosClient.get(`/academic/sections?class_id=${classId}`);
      const data = res.data?.data || res.data || [];
      setFilterSections(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch filter sections:", err);
      setFilterSections([]);
    }
  };

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const encodedSearch = encodeURIComponent(search.trim());
      const res = await axiosClient.get(
        `/students?class_id=${selectedClass}&section_id=${selectedSection}&search=${encodedSearch}`
      );

      const studentList = Array.isArray(res.data?.data)
        ? res.data.data
        : res.data?.data?.items || [];

      setStudents(studentList);
    } catch (err) {
      console.error("Failed to fetch students:", err);
      setStudents([]);
    } finally {
      setLoading(false);
    }
  };

  const handleClassChange = async (classId) => {
    setFormData((prev) => ({
      ...prev,
      class_id: classId ? Number(classId) : "",
      section_id: "",
    }));

    setSections([]);
    if (!classId) return;

    try {
      const res = await axiosClient.get(`/academic/sections?class_id=${classId}`);
      const data = res.data?.data || res.data || [];
      setSections(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch sections:", err);
      setSections([]);
    }
  };

  const handleAddStudent = () => {
    setEditingStudent(null);
    setFormData({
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
    setSections([]);
    setIsModalOpen(true);
  };

  const handleEditClick = async (student) => {
    setEditingStudent(student);
    const classId = student.class_id || "";

    setFormData({
      name: student.user?.name || "",
      password: "",
      admission_no: student.admission_no || "",
      roll_no: student.roll_no || "",
      class_id: classId,
      section_id: student.section_id || "",
      academic_year_id: student.academic_year_id || 1,
      admission_month: 1,
      guardian_name: student.guardian_name || "",
      guardian_phone: student.guardian_phone || "",
      address: student.address || "",
    });

    if (classId) {
      try {
        const res = await axiosClient.get(`/academic/sections?class_id=${classId}`);
        const data = res.data?.data || res.data || [];
        setSections(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Failed to fetch sections:", err);
        setSections([]);
      }
    } else {
      setSections([]);
    }

    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const payload = {
        ...formData,
        name: formData.name.trim(),
        admission_no: formData.admission_no.trim(),
        roll_no: formData.roll_no.trim(),
        guardian_name: formData.guardian_name.trim(),
        guardian_phone: formData.guardian_phone.trim(),
        address: formData.address.trim(),
        class_id: Number(formData.class_id),
        section_id: Number(formData.section_id),
        academic_year_id: Number(formData.academic_year_id),
        admission_month: Number(formData.admission_month),
      };

      if (editingStudent) {
        if (!payload.password) {
          delete payload.password;
        }
        await axiosClient.put(`/students/${editingStudent.id}`, payload);
        alert("Student updated successfully!");
      } else {
        const res = await axiosClient.post("/students", payload);
        alert(
          res.data?.message ||
            "Student admitted & prorated fee invoices generated successfully!"
        );
      }

      handleCloseModal();
      fetchStudents();
    } catch (err) {
      console.error("Student action failed:", err);
      alert(
        err.response?.data?.message ||
          "Failed to save student. Please try again."
      );
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this student?")) {
      return;
    }

    try {
      await axiosClient.delete(`/students/${id}`);
      alert("Student deleted successfully!");
      fetchStudents();
    } catch (err) {
      console.error("Failed to delete student:", err);
      alert(
        "Failed to delete student: " +
          (err.response?.data?.message || err.message)
      );
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingStudent(null);
    setSections([]);
    setFormData({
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
  };

  // Prorated Fee Preview Calculator for New Admission
  const admM = Number(formData.admission_month || 1);
  const tuitionMonthsCount = 13 - admM;
  const upcomingExams = [
    ...(admM <= 4 ? ["April (1st Term)"] : []),
    ...(admM <= 8 ? ["August (Mid-Term)"] : []),
    ...(admM <= 12 ? ["December (Final)"] : []),
  ];
  const estimatedTotalFee =
    5000 + 800 + tuitionMonthsCount * 1500 + upcomingExams.length * 1000;

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Student Directory
          </h1>
          <p className="text-sm text-slate-500">
            Manage all student enrollments and academic allocations ({students.length} records)
          </p>
        </div>

        <button
          onClick={handleAddStudent}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-lg shadow-sm transition"
        >
          + Add New Student
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-wrap gap-4 mb-6">
        <input
          type="text"
          placeholder="Search by name, roll, admission no, or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-[220px] px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
        />

        <select
          value={selectedClass}
          onChange={(e) => handleFilterClassChange(e.target.value)}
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
          value={selectedSection}
          onChange={(e) => setSelectedSection(e.target.value)}
          disabled={!selectedClass}
          className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm disabled:bg-slate-100 disabled:text-slate-400"
        >
          <option value="">All Sections</option>
          {filterSections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Student Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 text-sm">
                <th className="p-4">DB ID</th>
                <th className="p-4">Adm. No</th>
                <th className="p-4">Name</th>
                <th className="p-4">Class & Section</th>
                <th className="p-4">Roll</th>
                <th className="p-4">Guardian & Phone</th>
                <th className="p-4">Login Identifier</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200 text-sm">
              {loading ? (
                <tr>
                  <td colSpan="8" className="text-center p-6 text-slate-500">
                    Loading records...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center p-6 text-slate-400">
                    No students found.
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr
                    key={student.id}
                    className="hover:bg-slate-50 transition"
                  >
                    <td className="p-4 font-mono font-bold text-blue-600">
                      #{student.id}
                    </td>

                    <td className="p-4 font-semibold text-slate-700">
                      {student.admission_no || "N/A"}
                    </td>

                    <td className="p-4 font-medium text-slate-900">
                      {student.user?.name || "N/A"}
                    </td>

                    <td className="p-4">
                      <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs font-semibold mr-1">
                        {student.class?.name || `Class ${student.class_id}`}
                      </span>
                      <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs">
                        {student.section?.name || "Sec A"}
                      </span>
                    </td>

                    <td className="p-4 font-semibold text-slate-700">
                      {student.roll_no || "N/A"}
                    </td>

                    <td className="p-4 text-slate-600">
                      <div>{student.guardian_name || "N/A"}</div>
                      {student.guardian_phone && (
                        <div className="text-xs font-mono text-slate-400">
                          {student.guardian_phone}
                        </div>
                      )}
                    </td>

                    <td className="p-4 font-mono text-xs text-slate-500">
                      {student.admission_no || "N/A"}
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                      <Link
                        to={`/certificates?student_id=${student.id}`}
                        className="inline-block text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded transition font-semibold"
                      >
                        Docs / PDF
                      </Link>

                      <button
                        onClick={() => handleEditClick(student)}
                        className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded transition"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(student.id)}
                        className="text-rose-600 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded transition"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-xl font-bold text-slate-800">
                {editingStudent ? "Edit Student" : "Student Admission"}
              </h2>

              <button
                type="button"
                onClick={handleCloseModal}
                className="text-slate-400 hover:text-slate-700 text-xl"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
              {/* Full Name */}
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Full Name
                </label>
                <input
                  required
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full border p-2 rounded mt-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Password */}
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Password
                  {editingStudent && (
                    <span className="text-slate-400 ml-1">
                      (leave blank to keep current)
                    </span>
                  )}
                </label>
                <input
                  required={!editingStudent}
                  type="password"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  className="w-full border p-2 rounded mt-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Admission No */}
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Admission No (User ID)
                </label>
                <input
                  required
                  type="text"
                  value={formData.admission_no}
                  onChange={(e) =>
                    setFormData({ ...formData, admission_no: e.target.value })
                  }
                  className="w-full border p-2 rounded mt-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Roll No */}
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Roll No
                </label>
                <input
                  required
                  type="text"
                  value={formData.roll_no}
                  onChange={(e) =>
                    setFormData({ ...formData, roll_no: e.target.value })
                  }
                  className="w-full border p-2 rounded mt-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Class */}
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Class
                </label>
                <select
                  required
                  value={formData.class_id}
                  onChange={(e) => handleClassChange(e.target.value)}
                  className="w-full border p-2 rounded mt-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Class</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Section */}
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Section
                </label>
                <select
                  required
                  value={formData.section_id}
                  onChange={(e) =>
                    setFormData({ ...formData, section_id: e.target.value })
                  }
                  className="w-full border p-2 rounded mt-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Section</option>
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Admission Month (Only for New Student Admission) */}
              {!editingStudent && (
                <div className="col-span-2 bg-blue-50/70 border border-blue-200 rounded-xl p-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <div>
                      <label className="text-xs font-bold text-blue-900">
                        Admission / Joining Month (2026) *
                      </label>
                      <select
                        value={formData.admission_month}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            admission_month: Number(e.target.value),
                          })
                        }
                        className="w-full border border-blue-300 bg-white p-2 rounded-lg mt-1 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {MONTHS.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.label} 2026
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="text-xs text-slate-700 space-y-1">
                      <div className="font-bold text-blue-900">
                        Auto-Generated Fee Summary:
                      </div>
                      <div>• Admission (৳5,000) + Lab (৳800)</div>
                      <div>
                        • Tuition ({MONTHS[admM - 1]?.label}–Dec):{" "}
                        <strong>{tuitionMonthsCount} mo × ৳1,500</strong>
                      </div>
                      <div>
                        • Exams:{" "}
                        <strong>
                          {upcomingExams.length > 0
                            ? upcomingExams.join(", ")
                            : "None"}
                        </strong>
                      </div>
                      <div className="text-emerald-700 font-extrabold pt-0.5">
                        Total Initial Dues: ৳ {estimatedTotalFee.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Guardian Name */}
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Guardian Name
                </label>
                <input
                  type="text"
                  value={formData.guardian_name}
                  onChange={(e) =>
                    setFormData({ ...formData, guardian_name: e.target.value })
                  }
                  className="w-full border p-2 rounded mt-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Guardian Phone */}
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Guardian Phone
                </label>
                <input
                  type="text"
                  value={formData.guardian_phone}
                  onChange={(e) =>
                    setFormData({ ...formData, guardian_phone: e.target.value })
                  }
                  className="w-full border p-2 rounded mt-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Address */}
              <div className="col-span-2">
                <label className="text-xs font-semibold text-slate-600">
                  Address
                </label>
                <textarea
                  rows="3"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  className="w-full border p-2 rounded mt-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Modal Buttons */}
              <div className="col-span-2 flex justify-end gap-2 mt-4">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 border rounded-lg text-slate-600 text-sm hover:bg-slate-50 transition"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition"
                >
                  {editingStudent ? "Update Student" : "Admit & Generate Fees"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}