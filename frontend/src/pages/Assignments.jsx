import React, { useState, useEffect } from "react";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import {
  BookOpen,
  Plus,
  Users,
  CheckCircle2,
  Clock,
  Send,
  Trash2,
  Award,
  FileText,
} from "lucide-react";

export default function Assignments() {
  const { user } = useAuth();
  const isStudent = user?.role === "STUDENT";
  const isTeacher = user?.role === "TEACHER";
  const isAdmin = ["SUPER_ADMIN", "ADMIN"].includes(user?.role);
  const canManage = ["SUPER_ADMIN", "ADMIN", "TEACHER"].includes(user?.role);

  const [assignments, setAssignments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [teacherScopes, setTeacherScopes] = useState([]);
  const [loading, setLoading] = useState(false);

  // Create Assignment Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    class_id: "",
    section_id: "",
    teacher_id: "",
    subject_id: 1,
    due_date: "",
    max_marks: 20,
  });

  // Teacher/Admin Submission Roster & Grading Modal
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [roster, setRoster] = useState([]);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [rosterFilter, setRosterFilter] = useState("ALL"); // ALL | SUBMITTED | UNSUBMITTED

  // Student Self-Submit Modal
  const [submitModalAssign, setSubmitModalAssign] = useState(null);
  const [studentSubmission, setStudentSubmission] = useState({
    submission_text: "",
    file_url: "",
  });

  useEffect(() => {
    fetchAssignments();
    if (isTeacher) {
      axiosClient.get("/portal/teacher-scope").then((res) => {
        const scopes = res.data?.data || [];
        setTeacherScopes(scopes);
        const uniqueClasses = [];
        scopes.forEach((s) => {
          if (!uniqueClasses.some((c) => c.id === s.class_id)) {
            uniqueClasses.push({ id: s.class_id, name: s.class_name });
          }
        });
        setClasses(uniqueClasses);
      });
    } else if (isAdmin) {
      fetchClasses();
      fetchTeachers();
    }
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

  const fetchTeachers = async () => {
    try {
      const res = await axiosClient.get("/teachers");
      setTeachers(res.data?.data || []);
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
        teacher_id: Number(formData.teacher_id) || 0,
        subject_id: Number(formData.subject_id) || 1,
        max_marks: Number(formData.max_marks) || 20,
      });
      alert("Assignment published successfully!");
      setIsModalOpen(false);
      setFormData({
        title: "",
        description: "",
        class_id: "",
        section_id: "",
        teacher_id: "",
        subject_id: 1,
        due_date: "",
        max_marks: 20,
      });
      fetchAssignments();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to create assignment");
    }
  };

  const handleDeleteAssignment = async (id) => {
    if (!window.confirm("Delete this assignment and all student submissions?")) return;
    try {
      await axiosClient.delete(`/assignments/${id}`);
      fetchAssignments();
    } catch (err) {
      alert("Failed to delete assignment");
    }
  };

  // Open Student Roster & Submission Tracker (Teacher / Admin)
  const openSubmissionsRoster = async (assignment) => {
    setSelectedAssignment(assignment);
    setRosterFilter("ALL");
    setLoadingRoster(true);
    try {
      const res = await axiosClient.get(`/assignments/${assignment.id}/submissions`);
      setRoster(res.data?.data || []);
    } catch (err) {
      console.error(err);
      setRoster([]);
    } finally {
      setLoadingRoster(false);
    }
  };

  // Update individual student's status (SUBMITTED / UNSUBMITTED) or Marks/Feedback
  const handleUpdateStudentSubmission = async (studentRow, newStatus, newMarks, newFeedback) => {
    if (!selectedAssignment) return;
    const maxAllowed = Number(selectedAssignment.max_marks) || 100;
    const parsedMarks = Number(newMarks) || 0;
    if (newStatus !== "UNSUBMITTED" && parsedMarks > maxAllowed) {
      alert(`Marks cannot exceed Maximum Marks (${maxAllowed}) set for this assignment!`);
      return;
    }
    try {
      await axiosClient.put(
        `/assignments/${selectedAssignment.id}/students/${studentRow.student_id}`,
        {
          status: newStatus,
          marks_obtained: Number(newMarks) || 0,
          feedback: newFeedback || "",
        }
      );

      // Update local state immediately for snappy UX
      setRoster((prev) =>
        prev.map((r) =>
          r.student_id === studentRow.student_id
            ? {
                ...r,
                status:
                  newStatus === "UNSUBMITTED"
                    ? "UNSUBMITTED"
                    : Number(newMarks) > 0
                    ? "EVALUATED"
                    : "SUBMITTED",
                marks_obtained: newStatus === "UNSUBMITTED" ? 0 : Number(newMarks) || 0,
                feedback: newStatus === "UNSUBMITTED" ? "" : newFeedback || "",
                submitted_at:
                  newStatus === "UNSUBMITTED"
                    ? ""
                    : r.submitted_at || new Date().toISOString().slice(0, 16).replace("T", " "),
              }
            : r
        )
      );
      fetchAssignments();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update student status");
    }
  };

  // Student Self-Submit Handler
  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    if (!submitModalAssign) return;
    try {
      await axiosClient.post("/assignments/submit", {
        assignment_id: submitModalAssign.id,
        submission_text: studentSubmission.submission_text,
        file_url: studentSubmission.file_url,
      });
      alert("Your assignment has been submitted!");
      setSubmitModalAssign(null);
      setStudentSubmission({ submission_text: "", file_url: "" });
      fetchAssignments();
    } catch (err) {
      alert(err.response?.data?.message || "Submission failed");
    }
  };

  const filteredRoster = roster.filter((r) => {
    if (rosterFilter === "SUBMITTED") {
      return r.status === "SUBMITTED" || r.status === "EVALUATED";
    }
    if (rosterFilter === "UNSUBMITTED") {
      return r.status === "UNSUBMITTED";
    }
    return true;
  });

  const submittedTotal = roster.filter(
    (r) => r.status === "SUBMITTED" || r.status === "EVALUATED"
  ).length;
  const unsubmittedTotal = roster.length - submittedTotal;

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <BookOpen className="text-blue-600" size={26} />
            Assignments & Student Submissions
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {isStudent
              ? "View your class assignments, submit your work & check evaluation marks"
              : isTeacher
              ? "Manage assignments, student submissions & grading exclusively for your assigned courses"
              : "Publish class-wise assignments, track Submitted vs. Unsubmitted students & grade submissions"}
          </p>
        </div>

        {canManage && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2.5 rounded-xl shadow-sm flex items-center gap-1.5 transition"
          >
            <Plus size={18} /> Create Assignment
          </button>
        )}
      </div>

      {/* Assignments Grid */}
      {loading ? (
        <div className="text-center p-12 text-slate-500">Loading assignments...</div>
      ) : assignments.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl shadow-2xs border border-slate-200 text-center text-slate-400">
          No assignments published yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {assignments.map((item) => {
            const subPct =
              item.total_students > 0
                ? Math.round((item.submitted_count / item.total_students) * 100)
                : 0;

            return (
              <div
                key={item.id}
                className="bg-white p-6 rounded-2xl shadow-2xs border border-slate-200 flex flex-col justify-between hover:shadow-md transition"
              >
                <div>
                  <div className="flex justify-between items-start gap-2 mb-3">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-lg text-xs font-bold">
                        {item.class_name} — {item.section_name}
                      </span>
                      {item.subject_name && (
                        <span className="bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg text-xs font-bold">
                          {item.subject_name}
                        </span>
                      )}
                    </div>

                    {canManage && (
                      <button
                        onClick={() => handleDeleteAssignment(item.id)}
                        title="Delete Assignment"
                        className="text-slate-400 hover:text-rose-600 p-1 rounded"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>

                  <h3 className="text-lg font-bold text-slate-800 leading-snug">
                    {item.title}
                  </h3>
                  <div className="text-xs text-slate-400 mt-1">
                    Teacher: <strong className="text-slate-600">{item.teacher_name}</strong>
                  </div>

                  <p className="text-sm text-slate-600 mt-3 whitespace-pre-line line-clamp-3">
                    {item.description || "No instructions provided."}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                  {/* Due Date & Marks */}
                  <div className="flex justify-between items-center text-xs text-slate-500">
                    <span>
                      Deadline: <strong className="text-rose-600">{item.due_date}</strong>
                    </span>
                    <span>
                      Max Marks: <strong className="text-slate-800">{item.max_marks}</strong>
                    </span>
                  </div>

                  {/* Teacher/Admin Submission Progress Bar */}
                  {canManage && (
                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span className="text-emerald-700">
                          Submitted: {item.submitted_count} / {item.total_students}
                        </span>
                        <span className="text-slate-500">{subPct}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all"
                          style={{ width: `${subPct}%` }}
                        />
                      </div>

                      <button
                        onClick={() => openSubmissionsRoster(item)}
                        className="mt-3 w-full bg-[#0F2A5E] hover:bg-blue-900 text-white py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition"
                      >
                        <Users size={15} /> View Submissions & Track Students
                      </button>
                    </div>
                  )}

                  {/* Student Submission Status & Action */}
                  {isStudent && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs">
                        <span className="font-semibold text-slate-600">Status:</span>
                        {item.my_status === "EVALUATED" ? (
                          <span className="bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-bold">
                            GRADED ({item.my_marks} / {item.max_marks})
                          </span>
                        ) : item.my_status === "SUBMITTED" ? (
                          <span className="bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full font-bold">
                            SUBMITTED
                          </span>
                        ) : (
                          <span className="bg-rose-100 text-rose-700 px-2.5 py-0.5 rounded-full font-bold">
                            UNSUBMITTED
                          </span>
                        )}
                      </div>

                      {item.my_feedback && (
                        <div className="text-xs bg-amber-50 text-amber-900 p-2 rounded-lg border border-amber-200">
                          <strong>Teacher Feedback:</strong> {item.my_feedback}
                        </div>
                      )}

                      <button
                        onClick={() => setSubmitModalAssign(item)}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <Send size={14} />{" "}
                        {item.my_status === "UNSUBMITTED"
                          ? "Submit Assignment"
                          : "Update Submission"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* =========================================================
          MODAL 1: CREATE / PUBLISH ASSIGNMENT (Teacher / Admin)
         ========================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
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
                <label className="text-xs font-bold text-slate-600">Title *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g., Structure and Functions of Plant Cell vs. Animal Cell"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full border p-2.5 rounded-xl text-sm mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-600">Class *</label>
                  <select
                    required
                    value={formData.class_id}
                    onChange={(e) => handleClassChange(e.target.value)}
                    className="w-full border p-2.5 rounded-xl text-sm mt-1"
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
                  <label className="text-xs font-bold text-slate-600">Section *</label>
                  <select
                    required
                    value={formData.section_id}
                    onChange={(e) => {
                      const secId = e.target.value;
                      if (isTeacher) {
                        const secSubs = teacherScopes.filter(
                          (m) => String(m.class_id) === String(formData.class_id) && String(m.section_id) === String(secId)
                        );
                        setSubjects(secSubs.map((m) => ({ id: m.subject_id, name: m.subject_name })));
                        setFormData({
                          ...formData,
                          section_id: secId,
                          subject_id: secSubs[0] ? String(secSubs[0].subject_id) : "",
                        });
                      } else {
                        setFormData({ ...formData, section_id: secId });
                      }
                    }}
                    className="w-full border p-2.5 rounded-xl text-sm mt-1"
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

              {isTeacher ? (
                <div>
                  <label className="text-xs font-bold text-slate-600">My Assigned Course / Subject *</label>
                  <select
                    required
                    value={formData.subject_id}
                    onChange={(e) => setFormData({ ...formData, subject_id: e.target.value })}
                    className="w-full border p-2.5 rounded-xl text-sm mt-1 bg-blue-50 font-bold text-blue-900"
                  >
                    {subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="text-xs font-bold text-slate-600">
                    Assigned Teacher (Optional)
                  </label>
                  <select
                    value={formData.teacher_id}
                    onChange={(e) => setFormData({ ...formData, teacher_id: e.target.value })}
                    className="w-full border p-2.5 rounded-xl text-sm mt-1"
                  >
                    <option value="">Auto-Assign Logged-In / Default Teacher</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.user?.name} ({t.designation})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-600">Due Date *</label>
                  <input
                    required
                    type="date"
                    value={formData.due_date}
                    onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                    className="w-full border p-2.5 rounded-xl text-sm mt-1"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600">Total Marks *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={formData.max_marks}
                    onChange={(e) => setFormData({ ...formData, max_marks: e.target.value })}
                    className="w-full border p-2.5 rounded-xl text-sm mt-1"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600">Instructions</label>
                <textarea
                  rows="4"
                  placeholder="Write assignment details..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full border p-2.5 rounded-xl text-sm mt-1"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border rounded-xl text-sm text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold"
                >
                  Publish Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 2: TEACHER/ADMIN STUDENT SUBMISSION ROSTER & GRADING
         ========================================================= */}
      {selectedAssignment && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl p-6 max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex flex-wrap justify-between items-start gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="flex items-center gap-2">
                  <span className="bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded text-xs font-bold">
                    {selectedAssignment.class_name} — {selectedAssignment.section_name}
                  </span>
                  <span className="text-xs text-slate-500">
                    Max Marks: <strong>{selectedAssignment.max_marks}</strong> • Due:{" "}
                    <strong>{selectedAssignment.due_date}</strong>
                  </span>
                </div>
                <h2 className="text-xl font-bold text-slate-800 mt-1">
                  {selectedAssignment.title}
                </h2>
              </div>

              <button
                onClick={() => setSelectedAssignment(null)}
                className="text-slate-400 hover:text-slate-700 text-xl font-bold px-2"
              >
                ✕
              </button>
            </div>

            {/* Summary Badges & Filter Buttons */}
            <div className="flex flex-wrap justify-between items-center gap-3 py-4">
              <div className="flex gap-2">
                <button
                  onClick={() => setRosterFilter("ALL")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                    rosterFilter === "ALL"
                      ? "bg-slate-800 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  All Students ({roster.length})
                </button>
                <button
                  onClick={() => setRosterFilter("SUBMITTED")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                    rosterFilter === "SUBMITTED"
                      ? "bg-emerald-600 text-white"
                      : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  <CheckCircle2 size={14} /> Submitted ({submittedTotal})
                </button>
                <button
                  onClick={() => setRosterFilter("UNSUBMITTED")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                    rosterFilter === "UNSUBMITTED"
                      ? "bg-rose-600 text-white"
                      : "bg-rose-50 text-rose-700"
                  }`}
                >
                  <Clock size={14} /> Unsubmitted ({unsubmittedTotal})
                </button>
              </div>

              <div className="text-xs text-slate-500">
                Tip: Change status dropdown to <strong>Submitted</strong> or{" "}
                <strong>Unsubmitted</strong> and enter marks directly.
              </div>
            </div>

            {/* Roster Table */}
            <div className="overflow-y-auto flex-1 border rounded-xl">
              {loadingRoster ? (
                <div className="p-10 text-center text-slate-400">
                  Loading class student list...
                </div>
              ) : filteredRoster.length === 0 ? (
                <div className="p-10 text-center text-slate-400">
                  No students in this filter.
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="bg-slate-100 sticky top-0 text-xs uppercase text-slate-600 border-b">
                    <tr>
                      <th className="p-3.5">Roll & Student</th>
                      <th className="p-3.5">Submission Status</th>
                      <th className="p-3.5">Student Work / Answer</th>
                      <th className="p-3.5 w-32">Marks (/{selectedAssignment.max_marks})</th>
                      <th className="p-3.5">Teacher Feedback</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredRoster.map((st) => {
                      const isSub =
                        st.status === "SUBMITTED" || st.status === "EVALUATED";

                      return (
                        <tr key={st.student_id} className="hover:bg-slate-50">
                          <td className="p-3.5">
                            <div className="font-bold text-slate-800">
                              #{st.roll_no} — {st.student_name}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400">
                              {st.admission_no}
                              {st.submitted_at && ` • Submitted: ${st.submitted_at}`}
                            </div>
                          </td>

                          {/* Submitted / Unsubmitted Dropdown */}
                          <td className="p-3.5">
                            <select
                              value={isSub ? "SUBMITTED" : "UNSUBMITTED"}
                              onChange={(e) =>
                                handleUpdateStudentSubmission(
                                  st,
                                  e.target.value,
                                  st.marks_obtained,
                                  st.feedback
                                )
                              }
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold border focus:outline-none ${
                                isSub
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                                  : "bg-rose-50 text-rose-700 border-rose-300"
                              }`}
                            >
                              <option value="UNSUBMITTED">UNSUBMITTED</option>
                              <option value="SUBMITTED">SUBMITTED</option>
                            </select>
                          </td>

                          {/* Submission Text / File URL */}
                          <td className="p-3.5 text-xs text-slate-600 max-w-xs">
                            {st.submission_text ? (
                              <div className="line-clamp-2">{st.submission_text}</div>
                            ) : (
                              <span className="text-slate-400 italic">
                                {isSub ? "Marked submitted by teacher" : "Not submitted yet"}
                              </span>
                            )}
                            {st.file_url && (
                              <a
                                href={st.file_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-blue-600 underline font-semibold mt-1"
                              >
                                <FileText size={12} /> View Attachment
                              </a>
                            )}
                          </td>

                          {/* Marks Input */}
                          <td className="p-3.5">
                            <input
                              type="number"
                              min="0"
                              max={selectedAssignment.max_marks}
                              disabled={!isSub}
                              defaultValue={st.marks_obtained || ""}
                              placeholder="0"
                              onBlur={(e) =>
                                handleUpdateStudentSubmission(
                                  st,
                                  "SUBMITTED",
                                  e.target.value,
                                  st.feedback
                                )
                              }
                              className="w-24 border p-1.5 rounded-lg text-sm font-bold text-center disabled:bg-slate-100 disabled:text-slate-400"
                            />
                          </td>

                          {/* Feedback Input */}
                          <td className="p-3.5">
                            <input
                              type="text"
                              disabled={!isSub}
                              defaultValue={st.feedback || ""}
                              placeholder={isSub ? "Write feedback & press Tab..." : "-"}
                              onBlur={(e) =>
                                handleUpdateStudentSubmission(
                                  st,
                                  "SUBMITTED",
                                  st.marks_obtained,
                                  e.target.value
                                )
                              }
                              className="w-full border p-1.5 rounded-lg text-xs disabled:bg-slate-100"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 3: STUDENT SELF-SUBMIT ASSIGNMENT MODAL
         ========================================================= */}
      {submitModalAssign && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-1">
              Submit Assignment
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              {submitModalAssign.title} (Max Marks: {submitModalAssign.max_marks})
            </p>

            <form onSubmit={handleStudentSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-600">
                  Your Answer / Assignment Summary *
                </label>
                <textarea
                  required
                  rows="4"
                  placeholder="Write your answer or summary here..."
                  value={studentSubmission.submission_text}
                  onChange={(e) =>
                    setStudentSubmission({
                      ...studentSubmission,
                      submission_text: e.target.value,
                    })
                  }
                  className="w-full border p-2.5 rounded-xl text-sm mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600">
                  Google Drive / PDF Link (Optional)
                </label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/..."
                  value={studentSubmission.file_url}
                  onChange={(e) =>
                    setStudentSubmission({
                      ...studentSubmission,
                      file_url: e.target.value,
                    })
                  }
                  className="w-full border p-2.5 rounded-xl text-sm mt-1"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSubmitModalAssign(null)}
                  className="px-4 py-2 border rounded-xl text-sm text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold"
                >
                  Confirm Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}