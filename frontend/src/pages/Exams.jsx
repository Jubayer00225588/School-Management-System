import React, { useState, useEffect } from "react";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import { Award, Trophy, BookOpen } from "lucide-react";

const SUBJECT_LIST = [
  { id: 1, name: "Bangla" },
  { id: 2, name: "English" },
  { id: 3, name: "Mathematics" },
  { id: 4, name: "General Science" },
  { id: 5, name: "ICT" },
  { id: 6, name: "Physical Education & Co-Curricular" },
];

export default function Exams() {
  const { user } = useAuth();
  const isStudent = user?.role === "STUDENT";
  const isTeacher = user?.role === "TEACHER";
  const isAdmin = ["SUPER_ADMIN", "ADMIN"].includes(user?.role);

  const [exams, setExams] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [students, setStudents] = useState([]);
  const [routineList, setRoutineList] = useState([]);
  const [meritList, setMeritList] = useState([]);
  const [teacherScopes, setTeacherScopes] = useState([]);
  const [loading, setLoading] = useState(false);

  const [myStudentProfile, setMyStudentProfile] = useState(null);

  const [examForm, setExamForm] = useState({
    title: "",
    academic_year_id: 1,
    start_date: "",
    end_date: "",
  });

  const [routineForm, setRoutineForm] = useState({
    exam_id: "",
    class_id: "",
    subject_id: "1",
    exam_date: "",
    full_marks: 100,
    pass_marks: 33,
  });

  const [selectedClass, setSelectedClass] = useState("");
  const [selectedSection, setSelectedSection] = useState("");
  const [marksForm, setMarksForm] = useState({
    exam_id: "",
    subject_id: "ALL",
    student_id: "",
    marks_obtained: "",
    remarks: "Evaluated",
  });

  const [meritExamId, setMeritExamId] = useState("");
  const [meritClassId, setMeritClassId] = useState("");
  const [routineExamId, setRoutineExamId] = useState("");
  const [routineClassId, setRoutineClassId] = useState("");

  const [reportData, setReportData] = useState(null);
  const [selectedStudentInfo, setSelectedStudentInfo] = useState(null);

  useEffect(() => {
    initPage();
  }, []);

  useEffect(() => {
    if (routineExamId) {
      fetchExamRoutine(routineExamId, routineClassId);
    }
  }, [routineExamId, routineClassId]);

  useEffect(() => {
    if (meritExamId && meritClassId) {
      fetchMeritList(meritExamId, meritClassId);
    }
  }, [meritExamId, meritClassId]);

  const initPage = async () => {
    setLoading(true);
    try {
      const [exRes, clsRes] = await Promise.all([
        axiosClient.get("/exams"),
        axiosClient.get("/academic/classes"),
      ]);
      const exList = Array.isArray(exRes.data?.data) ? exRes.data.data : exRes.data || [];
      const clsList = clsRes.data?.data || [];
      setExams(exList);

      const defaultExam = exList.length > 0 ? String(exList[0].id) : "";
      const defaultCls = clsList.length > 0 ? String(clsList[0].id) : "";

      setRoutineExamId(defaultExam);
      setMeritExamId(defaultExam);
      setMarksForm((prev) => ({ ...prev, exam_id: defaultExam }));
      setRoutineForm((prev) => ({ ...prev, exam_id: defaultExam }));

      if (isStudent) {
        setClasses(clsList);
        const meRes = await axiosClient.get("/portal/me");
        const st = meRes.data?.data?.student;
        if (st) {
          setMyStudentProfile(st);
          setRoutineClassId(String(st.class_id));
          setMeritClassId(String(st.class_id));
          if (defaultExam) {
            fetchStudentPersonalReport(defaultExam, st);
            fetchMeritList(defaultExam, String(st.class_id));
            fetchExamRoutine(defaultExam, String(st.class_id));
          }
        }
      } else if (isTeacher) {
        const scopeRes = await axiosClient.get("/portal/teacher-scope");
        const scopes = scopeRes.data?.data || [];
        setTeacherScopes(scopes);

        const allowedClasses = [];
        scopes.forEach((s) => {
          if (!allowedClasses.some((c) => c.id === s.class_id)) {
            allowedClasses.push({ id: s.class_id, name: s.class_name });
          }
        });
        setClasses(allowedClasses);

        const firstCls = allowedClasses[0] ? String(allowedClasses[0].id) : defaultCls;
        setRoutineClassId(firstCls);
        setMeritClassId(firstCls);
      } else {
        setClasses(clsList);
        setRoutineClassId(defaultCls);
        setMeritClassId(defaultCls);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStudentPersonalReport = async (examId, stObj) => {
    try {
      const res = await axiosClient.get(`/exams/${examId}/students/${stObj.id}/report`);
      setReportData(res.data?.data || res.data);
      setSelectedStudentInfo({
        user: { name: user?.name },
        admission_no: stObj.admission_no,
        roll_no: stObj.roll_no,
        class: { name: stObj.class_name },
        section: { name: stObj.section_name },
      });
    } catch (err) {
      console.error(err);
    }
  };

  const fetchExamRoutine = async (examId, classId) => {
    try {
      const q = classId ? `?class_id=${classId}` : "";
      const res = await axiosClient.get(`/exams/${examId}/schedules${q}`);
      setRoutineList(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMeritList = async (examId, classId) => {
    try {
      const res = await axiosClient.get(`/exams/${examId}/merit-list?class_id=${classId}`);
      setMeritList(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleClassSelect = async (classId) => {
    setSelectedClass(classId);
    setSelectedSection("");
    setStudents([]);
    setMarksForm((prev) => ({
      ...prev,
      student_id: "",
      subject_id: isTeacher ? "" : "ALL",
    }));

    if (!classId) {
      setSections([]);
      return;
    }

    setRoutineClassId(classId);
    setMeritClassId(classId);

    if (isTeacher) {
      const matched = teacherScopes.filter((s) => String(s.class_id) === String(classId));
      const uniqueSecs = [];
      matched.forEach((m) => {
        if (!uniqueSecs.some((sec) => sec.id === m.section_id)) {
          uniqueSecs.push({ id: m.section_id, name: m.section_name });
        }
      });
      setSections(uniqueSecs);
      if (uniqueSecs.length > 0) {
        handleSectionSelect(classId, String(uniqueSecs[0].id));
      }
      return;
    }

    try {
      const [secRes, stRes] = await Promise.all([
        axiosClient.get(`/academic/sections?class_id=${classId}`),
        axiosClient.get(`/students?class_id=${classId}`),
      ]);
      setSections(secRes.data?.data || []);
      setStudents(stRes.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSectionSelect = async (classId, sectionId) => {
    setSelectedSection(sectionId);
    setMarksForm((prev) => ({ ...prev, student_id: "" }));

    if (isTeacher) {
      const secSubs = teacherScopes.filter(
        (m) => String(m.class_id) === String(classId) && String(m.section_id) === String(sectionId)
      );
      setMarksForm((prev) => ({
        ...prev,
        student_id: "",
        subject_id: secSubs[0] ? String(secSubs[0].subject_id) : "",
      }));
    }

    try {
      const q = sectionId
        ? `/students?class_id=${classId}&section_id=${sectionId}`
        : `/students?class_id=${classId}`;
      const res = await axiosClient.get(q);
      setStudents(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateExam = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post("/exams", {
        title: examForm.title.trim(),
        name: examForm.title.trim(),
        academic_year_id: 1,
        start_date: examForm.start_date,
        end_date: examForm.end_date,
      });
      alert("Exam created successfully!");
      setExamForm({ title: "", academic_year_id: 1, start_date: "", end_date: "" });
      initPage();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to create exam");
    }
  };

  const handleScheduleRoutine = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post("/exams/schedule", {
        exam_id: Number(routineForm.exam_id),
        class_id: Number(routineForm.class_id),
        subject_id: Number(routineForm.subject_id),
        exam_date: routineForm.exam_date,
        full_marks: 100,
        pass_marks: 33,
      });
      alert("Class-specific exam routine date saved!");
      fetchExamRoutine(routineExamId, routineClassId);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to schedule routine");
    }
  };

  const resolveOrEnsureScheduleId = async (examId, classId, subjectId) => {
    const existingRes = await axiosClient.get(`/exams/${examId}/schedules?class_id=${classId}`);
    const existingList = existingRes.data?.data || [];
    const matched = existingList.find((item) => Number(item.subject_id) === Number(subjectId));
    if (matched?.id) return matched.id;

    const res = await axiosClient.post("/exams/schedule", {
      exam_id: Number(examId),
      class_id: Number(classId),
      subject_id: Number(subjectId),
      exam_date: new Date().toISOString().split("T")[0],
      full_marks: 100,
      pass_marks: 33,
    });
    return res.data?.data?.id || res.data?.id;
  };

  const handleSubmitMarks = async (e) => {
    e.preventDefault();
    if (!marksForm.subject_id || marksForm.subject_id === "ALL") {
      alert("Please select a specific Subject to save or update marks!");
      return;
    }
    try {
      const scheduleId = await resolveOrEnsureScheduleId(
        marksForm.exam_id,
        selectedClass,
        marksForm.subject_id
      );
      await axiosClient.post("/exams/marks", {
        exam_schedule_id: Number(scheduleId),
        entries: [
          {
            student_id: Number(marksForm.student_id),
            obtained_marks: Number(marksForm.marks_obtained),
            remarks: "Evaluated",
          },
        ],
      });
      alert("Marks saved & Merit Ranking updated!");
      setMarksForm((prev) => ({ ...prev, marks_obtained: "" }));
      fetchReportCard(marksForm.exam_id, marksForm.student_id);
      if (meritExamId && meritClassId) fetchMeritList(meritExamId, meritClassId);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save marks");
    }
  };

  const fetchReportCard = async (examId, studentId) => {
    try {
      const res = await axiosClient.get(`/exams/${examId}/students/${studentId}/report`);
      setReportData(res.data?.data || res.data);
      const stObj = students.find((s) => Number(s.id) === Number(studentId));
      setSelectedStudentInfo(stObj || null);
    } catch (err) {
      alert(err.response?.data?.message || "No report card found");
    }
  };

  const resolveSubjectName = (sub, idx) => {
    if (sub.subject_name && !sub.subject_name.startsWith("Subject #")) return sub.subject_name;
    const targetId = Number(sub.exam_schedule?.subject_id || sub.subject_id || idx + 1);
    return SUBJECT_LIST.find((s) => s.id === targetId)?.name || `Subject #${targetId}`;
  };

  const resolveGradePoint = (sub, obtained) => {
    if (sub.gpa !== undefined && sub.gpa !== null) return Number(sub.gpa).toFixed(2);
    if (sub.grade_point !== undefined && sub.grade_point !== null)
      return Number(sub.grade_point).toFixed(2);
    if (obtained >= 80) return "5.00";
    if (obtained >= 70) return "4.00";
    if (obtained >= 60) return "3.50";
    if (obtained >= 50) return "3.00";
    if (obtained >= 40) return "2.00";
    if (obtained >= 33) return "1.00";
    return "0.00";
  };

  const processedSubjects = (reportData?.subject_wise || []).map((sub, idx) => ({
    ...sub,
    resolvedName: resolveSubjectName(sub, idx),
    resolvedObtained: sub.obtained_marks ?? sub.marks_obtained ?? sub.marks ?? 0,
  }));

  const myMeritEntry = isStudent
    ? meritList.find((m) => Number(m.student_id) === Number(myStudentProfile?.id))
    : null;

  // Teacher-এর জন্য কেবল তার পড়ানো বিষয়গুলো ফিল্টার করা
  const allowedSubjectsForMarks = isTeacher
    ? teacherScopes
        .filter(
          (m) =>
            String(m.class_id) === String(selectedClass) &&
            (!selectedSection || String(m.section_id) === String(selectedSection))
        )
        .map((m) => ({ id: m.subject_id, name: m.subject_name }))
    : SUBJECT_LIST;

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">
          {isStudent
            ? "My Exam Results, Merit Position & Exam Routine (2026)"
            : isTeacher
            ? "Course Exam Marks Entry & Combined Class Merit Ranking (2026)"
            : "Examinations, Class Routines & Combined Merit Ranking (2026)"}
        </h1>
        <p className="text-sm text-slate-500">
          {isStudent
            ? "Select any examination below to view your subject-wise marks, GPA & class merit position across both sections"
            : isTeacher
            ? "Enter or update marks exclusively for students in your assigned class, section & course"
            : "Manage exams, class-wise routines, student marks & combined Section A + B merit positions"}
        </p>
      </div>

      {/* STUDENT EXAM SELECTOR BAR */}
      {isStudent && myStudentProfile && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase block mb-1">
              Select Examination to View Your Result
            </label>
            <select
              value={meritExamId}
              onChange={(e) => {
                setMeritExamId(e.target.value);
                setRoutineExamId(e.target.value);
                fetchStudentPersonalReport(e.target.value, myStudentProfile);
              }}
              className="border border-slate-300 px-4 py-2 rounded-xl text-sm font-bold text-slate-800"
            >
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title}
                </option>
              ))}
            </select>
          </div>

          {myMeritEntry && (
            <div className="bg-amber-50 border border-amber-300 px-5 py-3 rounded-2xl flex items-center gap-3">
              <Trophy className="text-amber-600" size={26} />
              <div>
                <div className="text-[11px] font-bold uppercase text-amber-800">
                  Combined Class Merit Position (Sec A + B)
                </div>
                <div className="text-xl font-extrabold text-slate-900">
                  Rank #{myMeritEntry.merit_rank} of {meritList.length} Students
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ADMIN & TEACHER CONTROL CARDS */}
      {!isStudent && (
        <div className={`grid grid-cols-1 ${isAdmin ? "lg:grid-cols-3" : "lg:grid-cols-1 max-w-3xl"} gap-6 mb-8`}>
          {isAdmin && (
            <>
              {/* CARD 1: Create Exam */}
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-800 mb-4">1. Create Exam Window</h2>
                  <form id="create-exam-form" onSubmit={handleCreateExam} className="space-y-3">
                    <div>
                      <label className="text-xs font-semibold text-slate-600">Exam Title</label>
                      <input
                        required
                        type="text"
                        placeholder="e.g., Special Model Test 2026"
                        value={examForm.title}
                        onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
                        className="w-full border p-2 rounded-lg mt-1 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-semibold text-slate-600">Start Date</label>
                        <input
                          required
                          type="date"
                          value={examForm.start_date}
                          onChange={(e) => setExamForm({ ...examForm, start_date: e.target.value })}
                          className="w-full border p-2 rounded-lg mt-1 text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-600">End Date</label>
                        <input
                          required
                          type="date"
                          value={examForm.end_date}
                          onChange={(e) => setExamForm({ ...examForm, end_date: e.target.value })}
                          className="w-full border p-2 rounded-lg mt-1 text-sm"
                        />
                      </div>
                    </div>
                  </form>
                </div>
                <button
                  type="submit"
                  form="create-exam-form"
                  className="w-full mt-5 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-semibold"
                >
                  + Create Exam
                </button>
              </div>

              {/* CARD 2: Class-Specific Routine */}
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-800 mb-4">
                    2. Set Class-wise Exam Routine
                  </h2>
                  <form id="routine-form" onSubmit={handleScheduleRoutine} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-semibold text-slate-600">Exam</label>
                        <select
                          required
                          value={routineForm.exam_id}
                          onChange={(e) =>
                            setRoutineForm({ ...routineForm, exam_id: e.target.value })
                          }
                          className="w-full border p-2 rounded-lg mt-1 text-sm"
                        >
                          {exams.map((ex) => (
                            <option key={ex.id} value={ex.id}>
                              {ex.title}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-600">Class</label>
                        <select
                          required
                          value={routineForm.class_id}
                          onChange={(e) =>
                            setRoutineForm({ ...routineForm, class_id: e.target.value })
                          }
                          className="w-full border p-2 rounded-lg mt-1 text-sm"
                        >
                          <option value="">Choose Class</option>
                          {classes.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-semibold text-slate-600">Subject</label>
                        <select
                          value={routineForm.subject_id}
                          onChange={(e) =>
                            setRoutineForm({ ...routineForm, subject_id: e.target.value })
                          }
                          className="w-full border p-2 rounded-lg mt-1 text-sm"
                        >
                          {SUBJECT_LIST.map((sub) => (
                            <option key={sub.id} value={sub.id}>
                              {sub.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-600">Exam Date *</label>
                        <input
                          required
                          type="date"
                          value={routineForm.exam_date}
                          onChange={(e) =>
                            setRoutineForm({ ...routineForm, exam_date: e.target.value })
                          }
                          className="w-full border p-2 rounded-lg mt-1 text-sm"
                        />
                      </div>
                    </div>
                  </form>
                </div>
                <button
                  type="submit"
                  form="routine-form"
                  className="w-full mt-5 bg-amber-500 hover:bg-amber-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold"
                >
                  + Add Class Routine Date
                </button>
              </div>
            </>
          )}

          {/* CARD 3: Marks Entry & Report Card (Scoped by Class, Section & Assigned Subject for Teachers) */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-800 mb-4">
                {isAdmin
                  ? "3. Marks Entry & Report Card"
                  : "My Assigned Course & Section Marks Entry"}
              </h2>
              <form id="marks-form" onSubmit={handleSubmitMarks} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-600">Exam</label>
                    <select
                      required
                      value={marksForm.exam_id}
                      onChange={(e) => {
                        setMarksForm({ ...marksForm, exam_id: e.target.value });
                        setMeritExamId(e.target.value);
                      }}
                      className="w-full border p-2 rounded-lg mt-1 text-sm"
                    >
                      {exams.map((ex) => (
                        <option key={ex.id} value={ex.id}>
                          {ex.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600">
                      {isTeacher ? "My Class *" : "Class *"}
                    </label>
                    <select
                      required
                      value={selectedClass}
                      onChange={(e) => handleClassSelect(e.target.value)}
                      className="w-full border p-2 rounded-lg mt-1 text-sm"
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
                    <label className="text-xs font-semibold text-slate-600">
                      {isTeacher ? "My Section *" : "Section"}
                    </label>
                    <select
                      required={isTeacher}
                      disabled={!selectedClass}
                      value={selectedSection}
                      onChange={(e) => handleSectionSelect(selectedClass, e.target.value)}
                      className="w-full border p-2 rounded-lg mt-1 text-sm disabled:bg-slate-100"
                    >
                      {!isTeacher && <option value="">All Sections</option>}
                      {sections.map((sec) => (
                        <option key={sec.id} value={sec.id}>
                          {sec.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-600">
                      {isTeacher ? "My Assigned Subject *" : "Subject"}
                    </label>
                    <select
                      required={isTeacher}
                      disabled={!selectedClass}
                      value={marksForm.subject_id}
                      onChange={(e) =>
                        setMarksForm({ ...marksForm, subject_id: e.target.value })
                      }
                      className="w-full border p-2 rounded-lg mt-1 text-sm disabled:bg-slate-100 font-semibold"
                    >
                      {!isTeacher && <option value="ALL">All Subjects (Report Card)</option>}
                      {allowedSubjectsForMarks.map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600">
                      {isTeacher ? "Student (Assigned Section) *" : "Student *"}
                    </label>
                    <select
                      required
                      disabled={!selectedClass}
                      value={marksForm.student_id}
                      onChange={(e) =>
                        setMarksForm({ ...marksForm, student_id: e.target.value })
                      }
                      className="w-full border p-2 rounded-lg mt-1 text-sm disabled:bg-slate-100"
                    >
                      <option value="">Choose Student</option>
                      {students
                        .filter((s) => (s.status || "ACTIVE") === "ACTIVE")
                        .map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.user?.name} (Roll: {st.roll_no})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">Marks Obtained (0–100)</label>
                  <input
                    required={marksForm.subject_id !== "ALL"}
                    disabled={marksForm.subject_id === "ALL" || !marksForm.subject_id}
                    type="number"
                    min="0"
                    max="100"
                    placeholder="Enter obtained marks"
                    value={marksForm.marks_obtained}
                    onChange={(e) =>
                      setMarksForm({ ...marksForm, marks_obtained: e.target.value })
                    }
                    className="w-full border p-2 rounded-lg mt-1 text-sm disabled:bg-slate-100"
                  />
                </div>
              </form>
            </div>

            <div className="flex gap-2 mt-5">
              <button
                type="submit"
                form="marks-form"
                disabled={marksForm.subject_id === "ALL" || !marksForm.subject_id}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white px-3 py-2.5 rounded-lg text-xs font-semibold"
              >
                Save / Update Marks
              </button>
              <button
                type="button"
                onClick={() => {
                  if (marksForm.exam_id && marksForm.student_id)
                    fetchReportCard(marksForm.exam_id, marksForm.student_id);
                }}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2.5 rounded-lg text-xs font-semibold"
              >
                View Report Card
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ACADEMIC REPORT CARD */}
      {reportData && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 mb-8">
          <div className="flex justify-between items-start border-b border-slate-200 pb-4 mb-5">
            <div>
              <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold px-2.5 py-1 rounded">
                ACADEMIC MARKSHEET & TRANSCRIPT
              </span>
              <h3 className="text-xl font-bold text-slate-900 mt-2">
                {selectedStudentInfo?.user?.name || `Student #${reportData.student_id}`}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Admission No: <strong>{selectedStudentInfo?.admission_no}</strong> • Roll:{" "}
                <strong>#{selectedStudentInfo?.roll_no}</strong> • Class:{" "}
                <strong>{selectedStudentInfo?.class?.name}</strong>
              </p>
            </div>
            {!isStudent && (
              <button
                onClick={() => setReportData(null)}
                className="text-xs font-semibold bg-slate-100 px-3 py-1.5 rounded-lg"
              >
                ✕ Close
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="text-xs text-slate-500">Total Marks</div>
              <div className="text-xl font-bold text-slate-800 mt-1">
                {reportData.total_marks} / {reportData.full_marks}
              </div>
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="text-xs text-slate-500">GPA</div>
              <div className="text-xl font-bold text-indigo-600 mt-1">
                {Number(reportData.gpa || 0).toFixed(2)}
              </div>
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="text-xs text-slate-500">Result Status</div>
              <div
                className={`text-xl font-bold mt-1 ${
                  reportData.status === "PASSED" ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {reportData.status}
              </div>
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="text-xs text-slate-500">Merit Rank (Both Sections)</div>
              <div className="text-xl font-bold text-amber-600 mt-1">
                {meritList.find((m) => Number(m.student_id) === Number(reportData.student_id))
                  ?.merit_rank
                  ? `#${
                      meritList.find((m) => Number(m.student_id) === Number(reportData.student_id))
                        .merit_rank
                    }`
                  : "Ranked Below"}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-100 text-slate-600 border-b">
                  <th className="p-3.5">Subject</th>
                  <th className="p-3.5">Full Marks</th>
                  <th className="p-3.5">Marks Obtained</th>
                  <th className="p-3.5">Grade</th>
                  <th className="p-3.5">GPA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {processedSubjects.map((sub, idx) => (
                  <tr key={idx}>
                    <td className="p-3.5 font-semibold text-slate-800">{sub.resolvedName}</td>
                    <td className="p-3.5 text-slate-600">{sub.full_marks || 100}</td>
                    <td className="p-3.5 font-bold text-blue-600">{sub.resolvedObtained}</td>
                    <td className="p-3.5 font-semibold">{sub.grade || "-"}</td>
                    <td className="p-3.5 font-semibold text-indigo-600">
                      {resolveGradePoint(sub, sub.resolvedObtained)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* COMBINED SECTION MERIT LIST & RANKING */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-8">
        <div className="p-5 bg-gradient-to-r from-[#0F2A5E] to-indigo-900 text-white flex flex-wrap justify-between items-center gap-3">
          <div className="flex items-center gap-2.5">
            <Award className="text-amber-300" size={24} />
            <div>
              <h2 className="font-bold text-base">
                Combined Class Merit List & Ranking (Section A + Section B)
              </h2>
              <p className="text-xs text-blue-200">
                Ranked across both sections by Total Marks & GPA
              </p>
            </div>
          </div>

          {!isStudent && (
            <div className="flex flex-wrap gap-2">
              <select
                value={meritExamId}
                onChange={(e) => setMeritExamId(e.target.value)}
                className="bg-white text-slate-800 px-3 py-1.5 rounded-lg text-xs font-bold"
              >
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title}
                  </option>
                ))}
              </select>

              <select
                value={meritClassId}
                onChange={(e) => setMeritClassId(e.target.value)}
                className="bg-white text-slate-800 px-3 py-1.5 rounded-lg text-xs font-bold"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="sticky top-0 bg-slate-100 border-b border-slate-200 text-slate-600 text-xs uppercase">
              <tr>
                <th className="p-3.5">Merit Rank</th>
                <th className="p-3.5">Student Name</th>
                <th className="p-3.5">Section</th>
                <th className="p-3.5">Current Roll</th>
                <th className="p-3.5 text-center">Total Marks</th>
                <th className="p-3.5 text-center">GPA</th>
                <th className="p-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {meritList.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-6 text-center text-slate-400">
                    No merit ranking records available for this selection.
                  </td>
                </tr>
              ) : (
                meritList.map((m) => {
                  const isMe = isStudent && Number(m.student_id) === Number(myStudentProfile?.id);
                  return (
                    <tr
                      key={m.student_id}
                      className={isMe ? "bg-amber-50/90 font-semibold" : "hover:bg-slate-50"}
                    >
                      <td className="p-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-extrabold ${
                            m.merit_rank === 1
                              ? "bg-amber-400 text-[#0F2A5E]"
                              : m.merit_rank === 2
                              ? "bg-slate-300 text-slate-900"
                              : m.merit_rank === 3
                              ? "bg-amber-200 text-amber-900"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          #{m.merit_rank}
                        </span>
                      </td>
                      <td className="p-3.5 font-bold text-slate-800">
                        {m.student_name} {isMe && <span className="text-xs text-blue-600">(You)</span>}
                      </td>
                      <td className="p-3.5 text-xs font-semibold text-indigo-700">
                        {m.section_name}
                      </td>
                      <td className="p-3.5 font-mono text-slate-600">#{m.roll_no}</td>
                      <td className="p-3.5 text-center font-bold text-slate-900">
                        {m.total_marks} / {m.full_marks}
                      </td>
                      <td className="p-3.5 text-center font-bold text-indigo-600">
                        {Number(m.gpa).toFixed(2)}
                      </td>
                      <td className="p-3.5 text-center">
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded ${
                            m.status === "PASSED"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {m.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CLASS-WISE EXAM ROUTINE TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 bg-slate-800 text-white flex flex-wrap justify-between items-center gap-3">
          <div className="flex items-center gap-2">
            <BookOpen size={18} className="text-amber-300" />
            <h2 className="font-bold text-sm">Class-Wise Examination Routine & Dates (2026)</h2>
          </div>

          {!isStudent && (
            <div className="flex flex-wrap gap-2">
              <select
                value={routineExamId}
                onChange={(e) => setRoutineExamId(e.target.value)}
                className="bg-white text-slate-800 px-3 py-1 rounded-lg text-xs font-bold"
              >
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title}
                  </option>
                ))}
              </select>

              <select
                value={routineClassId}
                onChange={(e) => setRoutineClassId(e.target.value)}
                className="bg-white text-slate-800 px-3 py-1 rounded-lg text-xs font-bold"
              >
                <option value="">All Classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 text-xs uppercase">
                <th className="p-3.5">Class</th>
                <th className="p-3.5">Exam Date</th>
                <th className="p-3.5">Subject</th>
                <th className="p-3.5 text-center">Time</th>
                <th className="p-3.5 text-center">Full / Pass Marks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {routineList.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="p-3.5 font-bold text-indigo-700">{r.class_name}</td>
                  <td className="p-3.5 font-mono font-bold text-slate-800">{r.exam_date}</td>
                  <td className="p-3.5 font-semibold text-slate-800">{r.subject_name}</td>
                  <td className="p-3.5 text-center text-xs text-slate-500">10:00 AM – 01:00 PM</td>
                  <td className="p-3.5 text-center font-semibold">
                    {r.full_marks} / {r.pass_marks}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
