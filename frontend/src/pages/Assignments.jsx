import React, { useState, useEffect } from "react";
import axiosClient from "../api/axiosClient";

export default function Assignments() {
  const [assignments, setAssignments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    class_id: "",
    section_id: "",
    subject_id: 1,
    due_date: "",
    total_marks: 20,
  });

  useEffect(() => {
    fetchAssignments();
    fetchClasses();
  }, []);

  const fetchAssignments = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get("/assignments");
      setAssignments(res.data?.data || []);
    } catch (err) {
      console.error("Failed to fetch assignments:", err);
      setAssignments([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchClasses = async () => {
    try {
      const res = await axiosClient.get("/academic/classes");
      setClasses(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleClassChange = async (classId) => {
    setFormData({ ...formData, class_id: classId, section_id: "" });
    setSections([]);
    if (!classId) return;
    try {
      const res = await axiosClient.get(`/academic/sections?class_id=${classId}`);
      setSections(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post("/assignments", {
        ...formData,
        class_id: Number(formData.class_id),
        section_id: Number(formData.section_id),
        subject_id: Number(formData.subject_id),
        total_marks: Number(formData.total_marks),
      });
      alert("Assignment published successfully!");
      setIsModalOpen(false);
      setFormData({
        title: "",
        description: "",
        class_id: "",
        section_id: "",
        subject_id: 1,
        due_date: "",
        total_marks: 20,
      });
      fetchAssignments();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to create assignment");
    }
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Assignments</h1>
          <p className="text-sm text-slate-500">
            Create and manage class-wise homework and project assignments
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-lg shadow-sm transition"
        >
          + Create Assignment
        </button>
      </div>

      {/* Assignments Grid */}
      {loading ? (
        <div className="text-center p-10 text-slate-500">Loading assignments...</div>
      ) : assignments.length === 0 ? (
        <div className="bg-white p-10 rounded-xl shadow-sm border border-slate-200 text-center text-slate-400">
          No assignments found. Click "+ Create Assignment" to publish one.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {assignments.map((item) => (
            <div
              key={item.id}
              className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start mb-2">
                  <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded text-xs font-bold">
                    {item.class?.name || `Class ${item.class_id}`} -{" "}
                    {item.section?.name || `Sec ${item.section_id}`}
                  </span>
                  <span className="text-xs font-mono text-slate-400">#{item.id}</span>
                </div>

                <h3 className="text-lg font-bold text-slate-800 mt-2">{item.title}</h3>
                <p className="text-sm text-slate-600 mt-2 line-clamp-3">
                  {item.description || "No description provided."}
                </p>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-center text-xs text-slate-500">
                <span>
                  Due: <strong className="text-rose-600">{item.due_date || "N/A"}</strong>
                </span>
                <span>
                  Marks: <strong className="text-slate-800">{item.total_marks || 20}</strong>
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Assignment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-slate-800">Publish Assignment</h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-xl"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateAssignment} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600">Title</label>
                <input
                  required
                  type="text"
                  placeholder="e.g., Chapter 3 Algorithm Worksheet"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full border p-2 rounded mt-1 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Class</label>
                  <select
                    required
                    value={formData.class_id}
                    onChange={(e) => handleClassChange(e.target.value)}
                    className="w-full border p-2 rounded mt-1 text-sm"
                  >
                    <option value="">Select Class</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">Section</label>
                  <select
                    required
                    value={formData.section_id}
                    onChange={(e) => setFormData({ ...formData, section_id: e.target.value })}
                    className="w-full border p-2 rounded mt-1 text-sm"
                  >
                    <option value="">Select Section</option>
                    {sections.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Due Date</label>
                  <input
                    required
                    type="date"
                    value={formData.due_date}
                    onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                    className="w-full border p-2 rounded mt-1 text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">Total Marks</label>
                  <input
                    required
                    type="number"
                    value={formData.total_marks}
                    onChange={(e) => setFormData({ ...formData, total_marks: e.target.value })}
                    className="w-full border p-2 rounded mt-1 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600">Instructions</label>
                <textarea
                  rows="3"
                  placeholder="Write assignment details..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full border p-2 rounded mt-1 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-sm text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold"
                >
                  Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}