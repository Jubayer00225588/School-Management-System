
import React, { useState, useEffect } from "react";
import axiosClient from "../api/axiosClient";

export default function Students() {
  // =========================
  // Main States
  // =========================
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);

  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedClass, setSelectedClass] = useState("");

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Edit State
  const [editingStudent, setEditingStudent] = useState(null);

  // =========================
  // Form State
  // =========================
  const [formData, setFormData] = useState({
    name: "",
    password: "",
    admission_no: "",
    roll_no: "",
    class_id: "",
    section_id: "",
    academic_year_id: 1,
    guardian_name: "",
    guardian_phone: "",
    address: "",
  });

  // =========================
  // Initial Data Fetch
  // =========================
  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [selectedClass, search]);

  // =========================
  // Fetch Classes
  // =========================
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

  // =========================
  // Fetch Students
  // =========================
  const fetchStudents = async () => {
    setLoading(true);

    try {
      const res = await axiosClient.get(
        `/students?class_id=${selectedClass}&search=${search}`
      );

      const studentList = Array.isArray(res.data.data)
        ? res.data.data
        : res.data.data?.items || [];

      setStudents(studentList);
    } catch (err) {
      console.error("Failed to fetch students:", err);
      setStudents([]);
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // Handle Class Change
  // =========================
 const handleClassChange = async (classId) => {
    setFormData((prev) => ({
      ...prev,
      class_id: classId ? Number(classId) : "",
      section_id: "",
    }));

    setSections([]);

    if (!classId) return;

    try {
      const res = await axiosClient.get(
        `/academic/sections?class_id=${classId}`
      );
      const data = res.data?.data || res.data || [];
      setSections(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch sections:", err);
      setSections([]);
    }
  };

  // =========================
  // Open Add Student Modal
  // =========================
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
      guardian_name: "",
      guardian_phone: "",
      address: "",
    });

    setSections([]);
    setIsModalOpen(true);
  };

  // =========================
  // Open Edit Student Modal
  // =========================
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
      guardian_name: student.guardian_name || "",
      guardian_phone: student.guardian_phone || "",
      address: student.address || "",
    });

    // Load sections for selected class
    if (classId) {
      try {
        const res = await axiosClient.get(
          `/academic/sections?class_id=${classId}`
        );

        setSections(res.data.data || []);
      } catch (err) {
        console.error("Failed to fetch sections:", err);
        setSections([]);
      }
    } else {
      setSections([]);
    }

    setIsModalOpen(true);
  };

  // =========================
  // Create / Update Student
  // =========================
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const payload = {
        ...formData,
        class_id: Number(formData.class_id),
        section_id: Number(formData.section_id),
        academic_year_id: Number(formData.academic_year_id),
      };

      // =========================
      // UPDATE
      // =========================
      if (editingStudent) {
        // Password empty হলে update request-এ না পাঠানো
        if (!payload.password) {
          delete payload.password;
        }

        await axiosClient.put(
          `/students/${editingStudent.id}`,
          payload
        );

        alert("Student updated successfully!");
      }

      // =========================
      // CREATE
      // =========================
      else {
        await axiosClient.post("/students", payload);

        alert("Student created successfully!");
      }

      // Close modal
      setIsModalOpen(false);

      // Reset editing state
      setEditingStudent(null);

      // Reset form
      setFormData({
        name: "",
        password: "",
        admission_no: "",
        roll_no: "",
        class_id: "",
        section_id: "",
        academic_year_id: 1,
        guardian_name: "",
        guardian_phone: "",
        address: "",
      });

      setSections([]);

      // Refresh student list
      fetchStudents();
    } catch (err) {
      console.error("Student action failed:", err);

      alert(
        err.response?.data?.message ||
          "Failed to save student. Please try again."
      );
    }
  };

  // =========================
  // Delete Student
  // =========================
  const handleDelete = async (id) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this student?"
      )
    ) {
      return;
    }

    try {
      await axiosClient.delete(`/students/${id}`);

      alert("Student deleted successfully!");

      // Refresh student list
      fetchStudents();
    } catch (err) {
      console.error("Failed to delete student:", err);

      alert(
        "Failed to delete student: " +
          (err.response?.data?.message || err.message)
      );
    }
  };

  // =========================
  // Close Modal
  // =========================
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
      guardian_name: "",
      guardian_phone: "",
      address: "",
    });
  };

  // =========================
  // JSX
  // =========================
  return (
    <div className="p-8 bg-slate-50 min-h-screen">

      {/* =========================
          Header
      ========================= */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Student Directory
          </h1>

          <p className="text-sm text-slate-500">
            Manage all student enrollments and academic allocations
          </p>
        </div>

        <button
          onClick={handleAddStudent}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-lg shadow-sm transition"
        >
          + Add New Student
        </button>
      </div>

      {/* =========================
          Filter / Search Bar
      ========================= */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex gap-4 mb-6">

        <input
          type="text"
          placeholder="Search by name, roll, admission..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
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
      </div>

      {/* =========================
          Student Table
      ========================= */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">

            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 text-sm">

                <th className="p-4">
                  DB ID
                </th>

                <th className="p-4">
                  Adm. No
                </th>

                <th className="p-4">
                  Name
                </th>

                <th className="p-4">
                  Class & Section
                </th>

                <th className="p-4">
                  Roll
                </th>

                <th className="p-4">
                  Guardian
                </th>

                <th className="p-4">
                  Login Identifier
                </th>

                {/* NEW ACTION COLUMN */}
                <th className="p-4 text-right">
                  Actions
                </th>

              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200 text-sm">

              {/* Loading */}
              {loading ? (
                <tr>
                  <td
                    colSpan="8"
                    className="text-center p-6 text-slate-500"
                  >
                    Loading records...
                  </td>
                </tr>
              ) : students.length === 0 ? (

                /* Empty */
                <tr>
                  <td
                    colSpan="8"
                    className="text-center p-6 text-slate-400"
                  >
                    No students found.
                  </td>
                </tr>

              ) : (

                /* Student Rows */
                students.map((student) => (
                  <tr
                    key={student.id}
                    className="hover:bg-slate-50 transition"
                  >

                    {/* DB ID */}
                    <td className="p-4 font-mono font-bold text-blue-600">
                      #{student.id}
                    </td>

                    {/* Admission Number */}
                    <td className="p-4 font-semibold text-slate-700">
                      {student.admission_no || "N/A"}
                    </td>

                    {/* Name */}
                    <td className="p-4 font-medium text-slate-900">
                      {student.user?.name || "N/A"}
                    </td>

                    {/* Class & Section */}
                    <td className="p-4">
                      <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs font-semibold mr-1">
                        {student.class?.name ||
                          `Class ${student.class_id}`}
                      </span>

                      <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs">
                        {student.section?.name || "Sec A"}
                      </span>
                    </td>

                    {/* Roll */}
                    <td className="p-4 text-slate-600">
                      {student.roll_no || "N/A"}
                    </td>

                    {/* Guardian */}
                    <td className="p-4 text-slate-600">
                      {student.guardian_name || "N/A"}
                    </td>

                    {/* Login Identifier */}
                    <td className="p-4 font-mono text-xs text-slate-500">
                      {student.admission_no || "N/A"}
                    </td>

                    {/* =========================
                        ACTION BUTTONS
                    ========================= */}
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">

                      {/* Edit Button */}
                      <button
                        onClick={() =>
                          handleEditClick(student)
                        }
                        className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded transition"
                      >
                        Edit
                      </button>

                      {/* Delete Button */}
                      <button
                        onClick={() =>
                          handleDelete(student.id)
                        }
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

      {/* =========================
          Student Modal
      ========================= */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">

          <div className="bg-white rounded-xl shadow-xl w-full max-w-xl p-6 max-h-[90vh] overflow-y-auto">

            {/* Modal Header */}
            <div className="flex justify-between items-center mb-5">

              <h2 className="text-xl font-bold text-slate-800">
                {editingStudent
                  ? "Edit Student"
                  : "Student Admission"}
              </h2>

              <button
                type="button"
                onClick={handleCloseModal}
                className="text-slate-400 hover:text-slate-700 text-xl"
              >
                ✕
              </button>

            </div>

            {/* =========================
                Form
            ========================= */}
            <form
              onSubmit={handleSubmit}
              className="grid grid-cols-2 gap-4"
            >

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
                    setFormData({
                      ...formData,
                      name: e.target.value,
                    })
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
                    setFormData({
                      ...formData,
                      password: e.target.value,
                    })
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
                    setFormData({
                      ...formData,
                      admission_no: e.target.value,
                    })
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
                    setFormData({
                      ...formData,
                      roll_no: e.target.value,
                    })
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
                  onChange={(e) =>
                    handleClassChange(e.target.value)
                  }
                  className="w-full border p-2 rounded mt-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">
                    Select Class
                  </option>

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
                    setFormData({
                      ...formData,
                      section_id: e.target.value,
                    })
                  }
                  className="w-full border p-2 rounded mt-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">
                    Select Section
                  </option>

                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Guardian Name */}
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Guardian Name
                </label>

                <input
                  type="text"
                  value={formData.guardian_name}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      guardian_name: e.target.value,
                    })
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
                    setFormData({
                      ...formData,
                      guardian_phone: e.target.value,
                    })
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
                    setFormData({
                      ...formData,
                      address: e.target.value,
                    })
                  }
                  className="w-full border p-2 rounded mt-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* =========================
                  Modal Buttons
              ========================= */}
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
                  {editingStudent
                    ? "Update Student"
                    : "Save Student"}
                </button>

              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}

