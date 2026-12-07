import React, { useState, useEffect } from "react";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import {
  CalendarDays,
  Clock,
  Users,
  BookOpen,
  Printer,
  Edit3,
  CheckCircle2,
  MapPin,
  Layers,
} from "lucide-react";

const DAYS = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"];
const PERIODS = [
  { no: 1, label: "1st Period", time: "09:00 – 09:45" },
  { no: 2, label: "2nd Period", time: "09:45 – 10:30" },
  { no: 3, label: "3rd Period", time: "10:30 – 11:15" },
  { no: "BREAK", label: "Tiffin Break", time: "11:15 – 11:45" },
  { no: 4, label: "4th Period", time: "11:45 – 12:30" },
  { no: 5, label: "5th Period", time: "12:30 – 01:15" },
  { no: 6, label: "6th Period", time: "01:15 – 02:00" },
];

const SUBJECT_STYLES = {
  1: "bg-amber-50 border-amber-200 text-amber-900",
  2: "bg-sky-50 border-sky-200 text-sky-900",
  3: "bg-indigo-50 border-indigo-200 text-indigo-900",
  4: "bg-emerald-50 border-emerald-200 text-emerald-900",
  5: "bg-purple-50 border-purple-200 text-purple-900",
  6: "bg-rose-50 border-rose-200 text-rose-900",
};

export default function Routines() {
  const { user } = useAuth();
  const isAdmin = ["SUPER_ADMIN", "ADMIN"].includes(user?.role);
  const isStudent = user?.role === "STUDENT";
  const isTeacher = user?.role === "TEACHER";

  const [viewMode, setViewMode] = useState(user?.role === "TEACHER" ? "teacher" : "class");
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [workload, setWorkload] = useState([]);

  const [selectedClass, setSelectedClass] = useState("");
  const [selectedSection, setSelectedSection] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState("");

  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);

  // Edit Slot Modal
  const [editModal, setEditModal] = useState(null);
  const [editForm, setEditForm] = useState({
    subject_id: 1,
    teacher_id: "",
    room_no: "",
  });

  useEffect(() => {
    initData();
  }, []);

  useEffect(() => {
    if (viewMode === "class" && selectedClass && selectedSection) {
      fetchClassRoutine(selectedClass, selectedSection);
    }
  }, [viewMode, selectedClass, selectedSection]);

  useEffect(() => {
    if (viewMode === "teacher" && selectedTeacher) {
      fetchTeacherRoutine(selectedTeacher);
    }
  }, [viewMode, selectedTeacher]);

  const initData = async () => {
    try {
      if (isStudent) {
        const meRes = await axiosClient.get("/portal/me");
        const st = meRes.data?.data?.student;
        const clsRes = await axiosClient.get("/academic/classes");
        setClasses(clsRes.data?.data || []);
        if (st?.class_id && st?.section_id) {
          setSelectedClass(String(st.class_id));
          const secRes = await axiosClient.get(`/academic/sections?class_id=${st.class_id}`);
          setSections(secRes.data?.data || []);
          setSelectedSection(String(st.section_id));
          fetchClassRoutine(String(st.class_id), String(st.section_id));
        }
        return;
      }
      if (isTeacher) {
        const meRes = await axiosClient.get("/portal/me");
        const tch = meRes.data?.data?.teacher;
        const tchRes = await axiosClient.get("/teachers");
        setTeachers((tchRes.data?.data || []).filter((t) => (t.status || "ACTIVE") === "ACTIVE"));
        if (tch?.id) {
          setSelectedTeacher(String(tch.id));
          fetchTeacherRoutine(String(tch.id));
        }
        return;
      }
      const [clsRes, tchRes, subRes, wlRes] = await Promise.all([
        axiosClient.get("/academic/classes"),
        axiosClient.get("/teachers"),
        axiosClient.get("/routines/subjects"),
        axiosClient.get("/routines/teacher-workload"),
      ]);

      const clsList = clsRes.data?.data || [];
      const tchList = (tchRes.data?.data || []).filter((t) => (t.status || "ACTIVE") === "ACTIVE");
      setClasses(clsList);
      setTeachers(tchList);
      setSubjects(subRes.data?.data || []);
      setWorkload(wlRes.data?.data || []);

      if (clsList.length > 0) {
        const firstCls = String(clsList[0].id);
        setSelectedClass(firstCls);
        const secRes = await axiosClient.get(`/academic/sections?class_id=${firstCls}`);
        const secList = secRes.data?.data || [];
        setSections(secList);
        if (secList.length > 0) {
          setSelectedSection(String(secList[0].id));
        }
      }

      if (tchList.length > 0) {
        setSelectedTeacher(String(tchList[0].id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleClassChange = async (clsId) => {
    setSelectedClass(clsId);
    setSelectedSection("");
    if (!clsId) return;
    try {
      const secRes = await axiosClient.get(`/academic/sections?class_id=${clsId}`);
      const secList = secRes.data?.data || [];
      setSections(secList);
      if (secList.length > 0) {
        setSelectedSection(String(secList[0].id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchClassRoutine = async (clsId, secId) => {
    setLoading(true);
    try {
      const res = await axiosClient.get(
        `/routines?class_id=${clsId}&section_id=${secId}`
      );
      setSlots(res.data?.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTeacherRoutine = async (tchId) => {
    setLoading(true);
    try {
      const res = await axiosClient.get(`/routines?teacher_id=${tchId}`);
      setSlots(res.data?.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const refreshWorkload = async () => {
    try {
      const res = await axiosClient.get("/routines/teacher-workload");
      setWorkload(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const openSlotEditor = (day, periodNo, existingSlot) => {
    if (!isAdmin || viewMode !== "class") return;
    setEditModal({
      day_of_week: day,
      period_no: periodNo,
      existing: existingSlot,
    });
    setEditForm({
      subject_id: existingSlot?.subject_id || 1,
      teacher_id: existingSlot?.teacher_id || (teachers[0]?.id || ""),
      room_no: existingSlot?.room_no || `Room ${selectedClass}01`,
    });
  };

  const handleSaveSlot = async (e) => {
    e.preventDefault();
    if (!editModal) return;
    try {
      await axiosClient.post("/routines", {
        class_id: Number(selectedClass),
        section_id: Number(selectedSection),
        day_of_week: editModal.day_of_week,
        period_no: Number(editModal.period_no),
        subject_id: Number(editForm.subject_id),
        teacher_id: Number(editForm.teacher_id),
        room_no: editForm.room_no,
      });
      alert("Routine period updated!");
      setEditModal(null);
      fetchClassRoutine(selectedClass, selectedSection);
      refreshWorkload();
    } catch (err) {
      alert(err.response?.data?.message || "Schedule conflict or update failed");
    }
  };

  const getSlot = (day, periodNo) =>
    slots.find((s) => s.day_of_week === day && Number(s.period_no) === Number(periodNo));

  const currentClassName =
    classes.find((c) => String(c.id) === String(selectedClass))?.name || "Class";
  const currentSectionName =
    sections.find((s) => String(s.id) === String(selectedSection))?.name || "Section";
  const currentTeacherObj = teachers.find(
    (t) => String(t.id) === String(selectedTeacher)
  );

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <CalendarDays className="text-blue-600" size={26} />
            Master Class Schedule & Teacher Routine (2026)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Zero-conflict weekly timetable for all classes, sections & faculty members (Saturday – Thursday)
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="bg-[#0F2A5E] hover:bg-blue-900 text-white px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 shadow-sm transition"
        >
          <Printer size={16} /> Print / Save PDF Routine
        </button>
      </div>

      {/* Mode Switch Tabs */}
      {isAdmin && (
      <div className="flex flex-wrap gap-2.5 mb-6 print:hidden">
        <button
          onClick={() => setViewMode("class")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
            viewMode === "class"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
          }`}
        >
          <Layers size={15} /> 1. Class & Section Routine
        </button>

        <button
          onClick={() => setViewMode("teacher")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
            viewMode === "teacher"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
          }`}
        >
          <Users size={15} /> 2. Teacher Personal Schedule
        </button>

        <button
          onClick={() => setViewMode("workload")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
            viewMode === "workload"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
          }`}
        >
          <BookOpen size={15} /> 3. All Teachers Workload Summary ({workload.length})
        </button>
      </div>

      )}

      {/* =========================================================
          FILTER BAR FOR CLASS ROUTINE OR TEACHER SCHEDULE
         ========================================================= */}
      {isAdmin && viewMode === "class" && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-4 mb-6 print:hidden">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                Select Class
              </label>
              <select
                value={selectedClass}
                onChange={(e) => handleClassChange(e.target.value)}
                className="border border-slate-300 px-3.5 py-2 rounded-xl text-sm font-bold text-slate-800"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                Select Section
              </label>
              <select
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                className="border border-slate-300 px-3.5 py-2 rounded-xl text-sm font-bold text-slate-800"
              >
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isAdmin && (
            <div className="text-xs text-slate-500 bg-blue-50 border border-blue-200 px-3.5 py-2 rounded-xl">
              <strong>Admin Tip:</strong> Click on any period cell below to reassign teacher, subject, or room (auto-checks teacher clash).
            </div>
          )}
        </div>
      )}

      {isAdmin && viewMode === "teacher" && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-4 mb-6 print:hidden">
          <div className="flex-1 min-w-[260px]">
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
              Select Teacher to View When & Which Class/Section They Teach
            </label>
            <select
              value={selectedTeacher}
              onChange={(e) => setSelectedTeacher(e.target.value)}
              className="w-full max-w-md border border-slate-300 px-3.5 py-2 rounded-xl text-sm font-bold text-slate-800"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.user?.name} — {t.designation}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-xl text-xs text-emerald-900">
            <strong>Weekly Teaching Load:</strong> {slots.length} Periods / Week
          </div>
        </div>
      )}

      {/* =========================================================
          WEEKLY TIMETABLE GRID (CLASS OR TEACHER MODE)
         ========================================================= */}
      {(viewMode === "class" || viewMode === "teacher") && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          {/* Printable Routine Banner */}
          <div className="bg-[#0F2A5E] text-white p-5 flex flex-wrap justify-between items-center gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Academic Session 2026 • Official Weekly Timetable
              </span>
              <h2 className="text-xl font-extrabold mt-0.5">
                {viewMode === "class"
                  ? `${currentClassName} — ${currentSectionName} Weekly Class Routine`
                  : `${currentTeacherObj?.user?.name || "Teacher"} — Personal Class Schedule`}
              </h2>
              {viewMode === "teacher" && currentTeacherObj && (
                <p className="text-xs text-blue-200 mt-0.5">
                  {currentTeacherObj.designation} • Specialization:{" "}
                  {currentTeacherObj.specialization}
                </p>
              )}
            </div>

            <div className="text-right text-xs text-blue-200">
              <div>School Hours: 09:00 AM – 02:00 PM</div>
              <div className="text-amber-300 font-semibold">
                Tiffin Break: 11:15 AM – 11:45 AM
              </div>
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-slate-400">
              Loading timetable...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-slate-700">
                    <th className="p-3.5 font-extrabold uppercase w-28 border-r border-slate-200">
                      Day / Period
                    </th>
                    {PERIODS.map((p) => (
                      <th
                        key={p.no}
                        className={`p-3 text-center border-r border-slate-200 ${
                          p.no === "BREAK"
                            ? "bg-amber-100/70 text-amber-900 w-24"
                            : "min-w-[155px]"
                        }`}
                      >
                        <div className="font-extrabold">{p.label}</div>
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5 flex items-center justify-center gap-1">
                          <Clock size={10} /> {p.time}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {DAYS.map((day) => (
                    <tr key={day} className="hover:bg-slate-50/50">
                      <td className="p-3.5 font-extrabold text-slate-800 bg-slate-50 border-r border-slate-200">
                        {day}
                      </td>

                      {PERIODS.map((p) => {
                        if (p.no === "BREAK") {
                          return (
                            <td
                              key="break"
                              className="p-2 text-center bg-amber-50/60 text-amber-800 font-bold border-r border-slate-200"
                            >
                              TIFFIN
                            </td>
                          );
                        }

                        const slot = getSlot(day, p.no);
                        const cardStyle = slot
                          ? SUBJECT_STYLES[slot.subject_id] ||
                            "bg-slate-50 border-slate-200 text-slate-800"
                          : "bg-white border-dashed border-slate-200 text-slate-400";

                        return (
                          <td
                            key={p.no}
                            onClick={() => openSlotEditor(day, p.no, slot)}
                            className={`p-2 border-r border-slate-200 align-top ${
                              isAdmin && viewMode === "class"
                                ? "cursor-pointer hover:opacity-90"
                                : ""
                            }`}
                          >
                            {slot ? (
                              <div
                                className={`p-2.5 rounded-xl border ${cardStyle} h-full flex flex-col justify-between`}
                              >
                                <div>
                                  <div className="font-extrabold text-xs leading-snug">
                                    {slot.subject_name}
                                  </div>
                                  {viewMode === "class" ? (
                                    <div className="text-[11px] font-semibold mt-1 opacity-90">
                                      {slot.teacher_name}
                                    </div>
                                  ) : (
                                    <div className="text-[11px] font-extrabold text-blue-800 mt-1">
                                      {slot.class_name} ({slot.section_name})
                                    </div>
                                  )}
                                </div>

                                <div className="mt-2 pt-1.5 border-t border-black/10 flex items-center justify-between text-[10px] font-mono opacity-80">
                                  <span className="flex items-center gap-0.5">
                                    <MapPin size={10} /> {slot.room_no}
                                  </span>
                                  {isAdmin && viewMode === "class" && (
                                    <Edit3 size={10} />
                                  )}
                                </div>
                              </div>
                            ) : (
                              <div className="p-3 rounded-xl border border-dashed border-slate-200 text-center text-[11px] text-slate-400">
                                {viewMode === "teacher" ? "Free Period" : "+ Assign"}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          VIEW 3: ALL TEACHERS WORKLOAD MATRIX
         ========================================================= */}
      {viewMode === "workload" && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-5 bg-[#0F2A5E] text-white flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold">
                Faculty Teaching Load & Class-Section Allocation Matrix
              </h2>
              <p className="text-xs text-blue-200">
                Complete overview of all 13 teachers, their assigned classes, sections, subjects & weekly periods
              </p>
            </div>
            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
              <CheckCircle2 size={14} /> 0 Schedule Conflicts
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 text-xs uppercase">
                  <th className="p-4">Teacher Name & Designation</th>
                  <th className="p-4">Subjects Taught</th>
                  <th className="p-4">Assigned Classes & Sections</th>
                  <th className="p-4 text-center">Weekly Periods</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {workload.map((w) => (
                  <tr key={w.teacher_id} className="hover:bg-slate-50">
                    <td className="p-4">
                      <div className="font-bold text-slate-800">{w.teacher_name}</div>
                      <div className="text-xs text-slate-500">{w.designation}</div>
                    </td>
                    <td className="p-4 text-xs font-semibold text-indigo-700">
                      {w.subjects_taught}
                    </td>
                    <td className="p-4 text-xs text-slate-600 max-w-md">
                      {w.classes_taught}
                    </td>
                    <td className="p-4 text-center">
                      <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-xs font-extrabold">
                        {w.total_periods} Classes / Wk
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedTeacher(String(w.teacher_id));
                          setViewMode("teacher");
                        }}
                        className="bg-slate-800 hover:bg-blue-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition"
                      >
                        View Schedule
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================
          EDIT PERIOD MODAL (ADMIN)
         ========================================================= */}
      {editModal && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50"
          onClick={() => setEditModal(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-slate-800 mb-1">
              Assign / Update Class Period
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              {currentClassName} ({currentSectionName}) •{" "}
              <strong>{editModal.day_of_week}</strong> — Period #{editModal.period_no}
            </p>

            <form onSubmit={handleSaveSlot} className="space-y-4 text-sm">
              <div>
                <label className="text-xs font-bold text-slate-600">Subject *</label>
                <select
                  value={editForm.subject_id}
                  onChange={(e) =>
                    setEditForm({ ...editForm, subject_id: e.target.value })
                  }
                  className="w-full border p-2.5 rounded-xl mt-1"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600">
                  Assigned Teacher *
                </label>
                <select
                  value={editForm.teacher_id}
                  onChange={(e) =>
                    setEditForm({ ...editForm, teacher_id: e.target.value })
                  }
                  className="w-full border p-2.5 rounded-xl mt-1"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.user?.name} ({t.designation})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600">
                  Classroom / Lab Number
                </label>
                <input
                  type="text"
                  value={editForm.room_no}
                  onChange={(e) =>
                    setEditForm({ ...editForm, room_no: e.target.value })
                  }
                  className="w-full border p-2.5 rounded-xl mt-1"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditModal(null)}
                  className="px-4 py-2 border rounded-xl text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold"
                >
                  Save Period
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
