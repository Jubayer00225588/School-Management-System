import React, { useState, useEffect } from "react";
import axiosClient from "../api/axiosClient";

const SUBJECT_LIST = [
  { id: 1, name: "Bangla" },
  { id: 2, name: "English" },
  { id: 3, name: "Mathematics" },
  { id: 4, name: "General Science" },
  { id: 5, name: "ICT" },
];

export default function Exams() {
  const [exams, setExams] = useState([]);
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);

  // Saved Schedules Cache
  const [savedSchedules, setSavedSchedules] = useState(() => {
    try {
      const local = localStorage.getItem("exam_schedules_cache");
      return local ? JSON.parse(local) : [];
    } catch {
      return [];
    }
  });

  // 1. Create Exam Form
  const [examForm, setExamForm] = useState({
    title: "",
    academic_year_id: 1,
    start_date: "",
    end_date: "",
  });

  // 2. Create Exam Schedule Form
  const [scheduleForm, setScheduleForm] = useState({
    exam_id: "",
    class_id: "",
    subject_id: 1,
    exam_date: new Date().toISOString().split("T")[0],
    full_marks: 100,
    pass_marks: 33,
  });

  // 3. Marks Entry & Report Card Form
  const [selectedClass, setSelectedClass] = useState("");
  const [marksForm, setMarksForm] = useState({
    exam_id: "",
    subject_id: "ALL", // সরাসরি Subject ID বা "ALL" রাখবে
    student_id: "",
    marks_obtained: "",
    remarks: "Evaluated",
  });

  // Report Card State
  const [reportData, setReportData] = useState(null);
  const [selectedStudentInfo, setSelectedStudentInfo] = useState(null);

  useEffect(() => {
    fetchExams();
    fetchClasses();
  }, []);

  useEffect(() => {
    localStorage.setItem("exam_schedules_cache", JSON.stringify(savedSchedules));
  }, [savedSchedules]);

  const fetchExams = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get("/exams");
      const list = Array.isArray(res.data?.data) ? res.data.data : res.data || [];
      setExams(list);
      if (list.length > 0 && !marksForm.exam_id) {
        setMarksForm((prev) => ({ ...prev, exam_id: String(list[0].id) }));
      }
    } catch (err) {
      console.error("Failed to fetch exams:", err);
      setExams([]);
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

  const handleClassSelect = async (classId) => {
    setSelectedClass(classId);
    setMarksForm((prev) => ({
      ...prev,
      student_id: "",
    }));

    if (!classId) {
      setStudents([]);
      return;
    }
    try {
      const res = await axiosClient.get(`/students?class_id=${classId}`);
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      setStudents(list);
    } catch (err) {
      console.error("Failed to fetch students:", err);
      setStudents([]);
    }
  };

  // Step 1: Create Exam
  const handleCreateExam = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post("/exams", {
        title: examForm.title.trim(),
        name: examForm.title.trim(),
        academic_year_id: Number(examForm.academic_year_id),
        start_date: examForm.start_date,
        end_date: examForm.end_date,
      });
      alert("Exam created successfully!");
      setExamForm({ title: "", academic_year_id: 1, start_date: "", end_date: "" });
      fetchExams();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to create exam");
    }
  };

  // Step 2: Create Exam Schedule
  const handleCreateSchedule = async (e) => {
    e.preventDefault();
    try {
      const res = await axiosClient.post("/exams/schedule", {
        exam_id: Number(scheduleForm.exam_id),
        class_id: Number(scheduleForm.class_id),
        subject_id: Number(scheduleForm.subject_id),
        exam_date: scheduleForm.exam_date,
        full_marks: Number(scheduleForm.full_marks),
        pass_marks: Number(scheduleForm.pass_marks),
      });

      const newId = res.data?.data?.id || res.data?.id;
      const examObj = exams.find((x) => Number(x.id) === Number(scheduleForm.exam_id));
      const classObj = classes.find((c) => Number(c.id) === Number(scheduleForm.class_id));
      const subObj = SUBJECT_LIST.find((s) => Number(s.id) === Number(scheduleForm.subject_id));

      if (newId) {
        const newRecord = {
          id: newId,
          exam_id: Number(scheduleForm.exam_id),
          exam_name: examObj?.title || examObj?.name || `Exam #${scheduleForm.exam_id}`,
          class_id: Number(scheduleForm.class_id),
          class_name: classObj?.name || `Class #${scheduleForm.class_id}`,
          subject_id: Number(scheduleForm.subject_id),
          subject_name: subObj?.name || `Subject #${scheduleForm.subject_id}`,
          full_marks: Number(scheduleForm.full_marks),
        };

        setSavedSchedules((prev) => [
          newRecord,
          ...prev.filter((item) => item.id !== newId),
        ]);
      }

      alert(
        `Schedule Created! ${classObj?.name || ""} - ${subObj?.name || ""} (Schedule ID: #${newId})`
      );
    } catch (err) {
      alert(err.response?.data?.message || "Failed to create exam schedule");
    }
  };

  // সঠিক Schedule ID অটোমেটিক খুঁজে বের করা (ক্যাশ থেকে অথবা ব্যাকএন্ড থেকে তৈরি/ফেচ করে)
  const resolveOrEnsureScheduleId = async (examId, classId, subjectId) => {
    // ১. প্রথমে লোকাল ক্যাশে খোঁজা
    const cached = savedSchedules.find(
      (s) =>
        Number(s.exam_id) === Number(examId) &&
        Number(s.class_id) === Number(classId) &&
        Number(s.subject_id) === Number(subjectId)
    );
    if (cached) return cached.id;

    // ২. ক্যাশে না থাকলে ব্যাকএন্ডের schedule API কল করে ID নেওয়া
    const res = await axiosClient.post("/exams/schedule", {
      exam_id: Number(examId),
      class_id: Number(classId),
      subject_id: Number(subjectId),
      exam_date: new Date().toISOString().split("T")[0],
      full_marks: 100,
      pass_marks: 33,
    });

    const schedId = res.data?.data?.id || res.data?.id;
    if (schedId) {
      const examObj = exams.find((x) => Number(x.id) === Number(examId));
      const classObj = classes.find((c) => Number(c.id) === Number(classId));
      const subObj = SUBJECT_LIST.find((s) => Number(s.id) === Number(subjectId));

      setSavedSchedules((prev) => [
        {
          id: schedId,
          exam_id: Number(examId),
          exam_name: examObj?.title || examObj?.name || `Exam #${examId}`,
          class_id: Number(classId),
          class_name: classObj?.name || `Class #${classId}`,
          subject_id: Number(subjectId),
          subject_name: subObj?.name || `Subject #${subjectId}`,
          full_marks: 100,
        },
        ...prev,
      ]);
    }
    return schedId;
  };

  // Step 3: Save or Update Marks
  const handleSubmitMarks = async (e) => {
    e.preventDefault();
    if (!marksForm.subject_id || marksForm.subject_id === "ALL") {
      alert("Please select a specific Subject (not 'All Subjects') to save or update marks!");
      return;
    }
    if (!marksForm.exam_id || !selectedClass || !marksForm.student_id) {
      alert("Please select Exam, Class, and Student!");
      return;
    }

    const score = Number(marksForm.marks_obtained);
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
            obtained_marks: score,
            remarks: marksForm.remarks || "Evaluated",
          },
        ],
      });

      alert("Marks saved/updated successfully!");
      setMarksForm((prev) => ({ ...prev, marks_obtained: "" }));
      fetchReportCard(marksForm.exam_id, marksForm.student_id);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save/update marks");
    }
  };

  const fetchReportCard = async (examId, studentId) => {
    try {
      const res = await axiosClient.get(
        `/exams/${examId}/students/${studentId}/report`
      );
      const data = res.data?.data || res.data;
      setReportData(data);

      const stObj = students.find((s) => Number(s.id) === Number(studentId));
      setSelectedStudentInfo(stObj || null);
    } catch (err) {
      alert(err.response?.data?.message || "No report card found for this student");
    }
  };

  const handleViewReport = () => {
    if (!marksForm.exam_id || !marksForm.student_id) {
      alert("Please select an Exam and a Student first!");
      return;
    }
    fetchReportCard(marksForm.exam_id, marksForm.student_id);
  };

  const resolveSubjectName = (sub, idx) => {
    if (sub.subject_name && !sub.subject_name.startsWith("Subject #")) {
      return sub.subject_name;
    }
    if (sub.subject?.name) return sub.subject.name;
    if (sub.name) return sub.name;

    const targetId = Number(sub.subject_id || idx + 1);
    const found = SUBJECT_LIST.find((s) => s.id === targetId);
    return found ? found.name : `Subject #${targetId}`;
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

  const selectedSubObj = SUBJECT_LIST.find(
    (s) => String(s.id) === String(marksForm.subject_id)
  );
  const selectedSubjectName = selectedSubObj?.name || null;

  const processedSubjects = (reportData?.subject_wise || []).map((sub, idx) => ({
    ...sub,
    resolvedName: resolveSubjectName(sub, idx),
    resolvedObtained: sub.obtained_marks ?? sub.marks_obtained ?? sub.marks ?? 0,
  }));

  const displayedSubjects =
    marksForm.subject_id === "ALL" || !selectedSubjectName
      ? processedSubjects
      : processedSubjects.filter((s) => s.resolvedName === selectedSubjectName);

  const hasMarks = processedSubjects.length > 0;
  const isShowingSingleSubject =
    marksForm.subject_id !== "ALL" && Boolean(selectedSubjectName);

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Exams & Results</h1>
        <p className="text-sm text-slate-500">
          Select Class, Subject & Student to view results or enter/update marks
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* CARD 1: Create New Exam */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                1
              </span>
              <h2 className="text-base font-bold text-slate-800">Create New Exam</h2>
            </div>

            <form id="create-exam-form" onSubmit={handleCreateExam} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600">Exam Title</label>
                <input
                  required
                  type="text"
                  placeholder="e.g., Annual Exam 2026"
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
            className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition"
          >
            + Create Exam
          </button>
        </div>

        {/* CARD 2: Create Exam Schedule */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs font-bold flex items-center justify-center">
                2
              </span>
              <h2 className="text-base font-bold text-slate-800">Set Subject Schedule</h2>
            </div>

            <form id="schedule-form" onSubmit={handleCreateSchedule} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Exam</label>
                  <select
                    required
                    value={scheduleForm.exam_id}
                    onChange={(e) =>
                      setScheduleForm({ ...scheduleForm, exam_id: e.target.value })
                    }
                    className="w-full border p-2 rounded-lg mt-1 text-sm"
                  >
                    <option value="">Choose Exam</option>
                    {exams.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.title || ex.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">Class</label>
                  <select
                    required
                    value={scheduleForm.class_id}
                    onChange={(e) =>
                      setScheduleForm({ ...scheduleForm, class_id: e.target.value })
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

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Subject</label>
                  <select
                    required
                    value={scheduleForm.subject_id}
                    onChange={(e) =>
                      setScheduleForm({ ...scheduleForm, subject_id: e.target.value })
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
                  <label className="text-xs font-semibold text-slate-600">Full Marks</label>
                  <input
                    required
                    type="number"
                    value={scheduleForm.full_marks}
                    onChange={(e) =>
                      setScheduleForm({ ...scheduleForm, full_marks: e.target.value })
                    }
                    className="w-full border p-2 rounded-lg mt-1 text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">Pass Marks</label>
                  <input
                    required
                    type="number"
                    value={scheduleForm.pass_marks}
                    onChange={(e) =>
                      setScheduleForm({ ...scheduleForm, pass_marks: e.target.value })
                    }
                    className="w-full border p-2 rounded-lg mt-1 text-sm"
                  />
                </div>
              </div>
            </form>
          </div>

          <button
            type="submit"
            form="schedule-form"
            className="w-full mt-4 bg-amber-600 hover:bg-amber-700 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition"
          >
            + Add Subject Schedule
          </button>
        </div>

        {/* CARD 3: Marks Entry & Report Card (সব ক্লাসেই সব সাবজেক্ট দেখাবে) */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center">
                3
              </span>
              <h2 className="text-base font-bold text-slate-800">Marks Entry & Result</h2>
            </div>

            <form id="marks-form" onSubmit={handleSubmitMarks} className="space-y-3">
              {/* Row 1: Exam & Class */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Exam</label>
                  <select
                    required
                    value={marksForm.exam_id}
                    onChange={(e) =>
                      setMarksForm({
                        ...marksForm,
                        exam_id: e.target.value,
                      })
                    }
                    className="w-full border p-2 rounded-lg mt-1 text-sm"
                  >
                    <option value="">Choose Exam</option>
                    {exams.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.title || ex.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">Class</label>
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
              </div>

              {/* Row 2: Subject (যেকোনো ক্লাসের জন্যই ৫টি সাবজেক্ট + All Subjects) & Student */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Subject</label>
                  <select
                    required
                    disabled={!selectedClass}
                    value={marksForm.subject_id}
                    onChange={(e) =>
                      setMarksForm({ ...marksForm, subject_id: e.target.value })
                    }
                    className="w-full border p-2 rounded-lg mt-1 text-sm disabled:bg-slate-100 font-medium"
                  >
                    {!selectedClass ? (
                      <option value="">Select Class First</option>
                    ) : (
                      <>
                        <option value="ALL">All Subjects (Report Card)</option>
                        {SUBJECT_LIST.map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.name}
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600">Student</label>
                  <select
                    required
                    disabled={!selectedClass}
                    value={marksForm.student_id}
                    onChange={(e) =>
                      setMarksForm({ ...marksForm, student_id: e.target.value })
                    }
                    className="w-full border p-2 rounded-lg mt-1 text-sm disabled:bg-slate-100"
                  >
                    <option value="">
                      {selectedClass ? "Choose Student" : "Select Class First"}
                    </option>
                    {students.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.user?.name} (Roll: {st.roll_no})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 3: Marks Obtained */}
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Marks Obtained{" "}
                  {marksForm.subject_id === "ALL" && (
                    <span className="text-slate-400 font-normal">
                      (Select a subject to enter/update marks)
                    </span>
                  )}
                </label>
                <input
                  required={marksForm.subject_id !== "ALL"}
                  disabled={marksForm.subject_id === "ALL"}
                  type="number"
                  min="0"
                  max="100"
                  placeholder={
                    marksForm.subject_id === "ALL"
                      ? "Showing All Subjects on View Report"
                      : "e.g., 92"
                  }
                  value={marksForm.marks_obtained}
                  onChange={(e) =>
                    setMarksForm({ ...marksForm, marks_obtained: e.target.value })
                  }
                  className="w-full border p-2 rounded-lg mt-1 text-sm disabled:bg-slate-100"
                />
              </div>
            </form>
          </div>

          <div className="flex gap-2 mt-4">
            <button
              type="submit"
              form="marks-form"
              disabled={marksForm.subject_id === "ALL"}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white px-3 py-2.5 rounded-lg text-xs font-semibold transition"
            >
              Save / Update Marks
            </button>
            <button
              type="button"
              onClick={handleViewReport}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2.5 rounded-lg text-xs font-semibold transition"
            >
              View Report Card
            </button>
          </div>
        </div>
      </div>

      {/* CLEAN ACADEMIC TRANSCRIPT / REPORT CARD */}
      {reportData && (
        <div className="bg-white p-6 rounded-xl shadow-md border border-slate-200 mb-8">
          <div className="flex justify-between items-start border-b border-slate-200 pb-4 mb-5">
            <div>
              <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold px-2.5 py-1 rounded">
                {isShowingSingleSubject
                  ? `SUBJECT RESULT: ${selectedSubjectName.toUpperCase()}`
                  : "FULL ACADEMIC TRANSCRIPT"}
              </span>
              <h3 className="text-xl font-bold text-slate-900 mt-2">
                {selectedStudentInfo?.user?.name || `Student #${reportData.student_id}`}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Admission No:{" "}
                <strong className="font-mono text-slate-700">
                  {selectedStudentInfo?.admission_no || "N/A"}
                </strong>{" "}
                • Roll:{" "}
                <strong className="text-slate-700">
                  {selectedStudentInfo?.roll_no || "N/A"}
                </strong>{" "}
                • Class:{" "}
                <strong className="text-slate-700">
                  {selectedStudentInfo?.class?.name ||
                    `Class ${selectedStudentInfo?.class_id || ""}`}
                </strong>
              </p>
            </div>

            <button
              onClick={() => setReportData(null)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition"
            >
              ✕ Close
            </button>
          </div>

          {/* Summary Cards (শুধু All Subjects সিলেক্ট থাকলে দেখাবে) */}
          {!isShowingSingleSubject && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="text-xs font-medium text-slate-500">Total Marks</div>
                <div className="text-xl font-bold text-slate-800 mt-1">
                  {reportData.total_marks} / {reportData.full_marks}
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="text-xs font-medium text-slate-500">GPA</div>
                <div className="text-xl font-bold text-indigo-600 mt-1">
                  {Number(reportData.gpa || 0).toFixed(2)}
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="text-xs font-medium text-slate-500">Result Status</div>
                <div
                  className={`text-xl font-bold mt-1 ${
                    !hasMarks
                      ? "text-amber-600"
                      : reportData.status === "PASSED"
                      ? "text-emerald-600"
                      : "text-rose-600"
                  }`}
                >
                  {!hasMarks ? "PENDING" : reportData.status}
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="text-xs font-medium text-slate-500">Subjects Evaluated</div>
                <div className="text-xl font-bold text-slate-800 mt-1">
                  {processedSubjects.length}
                </div>
              </div>
            </div>
          )}

          {/* Subject-wise Marks Table */}
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-100 text-slate-600 border-b border-slate-200">
                  <th className="p-3.5 font-semibold">Subject</th>
                  <th className="p-3.5 font-semibold">Full Marks</th>
                  <th className="p-3.5 font-semibold">Marks Obtained</th>
                  <th className="p-3.5 font-semibold">Grade</th>
                  <th className="p-3.5 font-semibold">GPA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {displayedSubjects.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="p-6 text-center text-slate-400">
                      No marks recorded yet for{" "}
                      {isShowingSingleSubject ? selectedSubjectName : "this exam"}.
                    </td>
                  </tr>
                ) : (
                  displayedSubjects.map((sub, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="p-3.5 font-semibold text-slate-800">
                        {sub.resolvedName}
                      </td>
                      <td className="p-3.5 text-slate-600">{sub.full_marks || 100}</td>
                      <td className="p-3.5 font-bold text-blue-600">
                        {sub.resolvedObtained}
                      </td>
                      <td className="p-3.5 font-semibold text-slate-700">
                        {sub.grade || "-"}
                      </td>
                      <td className="p-3.5 font-semibold text-indigo-600">
                        {resolveGradePoint(sub, sub.resolvedObtained)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Exams List Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 bg-slate-100 border-b border-slate-200 font-bold text-slate-700 text-sm">
          Scheduled Examinations ({exams.length})
        </div>
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="p-4">ID</th>
              <th className="p-4">Exam Title</th>
              <th className="p-4">Start Date</th>
              <th className="p-4">End Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading ? (
              <tr>
                <td colSpan="4" className="p-6 text-center text-slate-400">
                  Loading exams...
                </td>
              </tr>
            ) : exams.length === 0 ? (
              <tr>
                <td colSpan="4" className="p-6 text-center text-slate-400">
                  No exams created yet.
                </td>
              </tr>
            ) : (
              exams.map((ex) => (
                <tr key={ex.id} className="hover:bg-slate-50">
                  <td className="p-4 font-mono font-bold text-blue-600">#{ex.id}</td>
                  <td className="p-4 font-semibold text-slate-800">{ex.title || ex.name}</td>
                  <td className="p-4 text-slate-600">{ex.start_date || "-"}</td>
                  <td className="p-4 text-slate-600">{ex.end_date || "-"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}