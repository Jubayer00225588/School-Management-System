import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import {
  Award,
  FileText,
  FileCheck2,
  Printer,
  CheckCircle2,
  AlertTriangle,
  Lock,
} from "lucide-react";

export default function Certificates() {
  const { user } = useAuth();
  const isStudent = user?.role === "STUDENT";
  const isAdmin = ["SUPER_ADMIN", "ADMIN"].includes(user?.role);

  const [searchParams] = useSearchParams();
  const initialStudentId = searchParams.get("student_id") || "";

  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [search, setSearch] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState(initialStudentId);

  const [docData, setDocData] = useState(null);
  const [loadingDoc, setLoadingDoc] = useState(false);
  const [activeDoc, setActiveDoc] = useState("TRANSCRIPT"); // TRANSCRIPT | TESTIMONIAL | TC
  const [leavingReason, setLeavingReason] = useState(
    "Successful Completion of Secondary School (Class 10)"
  );

  useEffect(() => {
    if (isStudent) {
      axiosClient.get("/portal/me").then((res) => {
        const st = res.data?.data?.student;
        if (st?.id) {
          setSelectedStudentId(String(st.id));
        }
      });
    } else {
      fetchClasses();
      fetchStudents();
    }
  }, []);

  useEffect(() => {
    if (selectedStudentId) {
      fetchStudentDocuments(selectedStudentId);
    }
  }, [selectedStudentId]);

  const fetchClasses = async () => {
    try {
      const res = await axiosClient.get("/academic/classes");
      setClasses(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchStudents = async (clsId = "", q = "") => {
    try {
      const res = await axiosClient.get(
        `/students?class_id=${clsId}&search=${encodeURIComponent(q)}`
      );
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      setStudents(list);
      if (!selectedStudentId && list.length > 0) {
        setSelectedStudentId(String(list[0].id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchStudentDocuments = async (id) => {
    setLoadingDoc(true);
    try {
      const res = await axiosClient.get(`/students/${id}/documents`);
      setDocData(res.data?.data || null);
    } catch (err) {
      console.error("Failed to fetch documents:", err);
      setDocData(null);
    } finally {
      setLoadingDoc(false);
    }
  };

  const student = docData?.student;
  const transcript = docData?.transcript;
  const clearance = docData?.clearance;

  const isClass10 =
    Number(student?.class_id) === 5 ||
    (student?.class_name || "").toLowerCase().includes("10");
  const isFeeCleared = Number(clearance?.total_due || 0) <= 0;
  const isStudentEligibleForCert = isClass10 && isFeeCleared;

  const todayStr = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="p-6 md:p-8 bg-slate-100 min-h-screen">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #printable-document, #printable-document * { visibility: visible; }
          #printable-document {
            position: fixed; left: 0; top: 0; width: 100%;
            margin: 0 !important; padding: 24px !important;
            box-shadow: none !important; border: none !important;
          }
        }
      `}</style>

      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <Award className="text-blue-600" size={26} />
            {isStudent
              ? "My Official Academic Certificate & Transcript Portal"
              : "Official Certificates, Transcripts & Leaving Clearance"}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {isStudent
              ? "Official school completion certificates & transcripts (Requires Class 10 completion & 100% cleared fee dues)"
              : "Generate & download verified Academic Transcripts, Character Testimonials, and Transfer Certificates"}
          </p>
        </div>

        {(!isStudent || isStudentEligibleForCert) && docData && (
          <button
            onClick={() => window.print()}
            className="bg-[#0F2A5E] hover:bg-blue-900 text-white px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 shadow-sm transition"
          >
            <Printer size={16} /> Print / Save Official PDF
          </button>
        )}
      </div>

      {/* ADMIN / TEACHER STUDENT SELECTOR (HIDDEN FROM STUDENTS) */}
      {!isStudent && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
          <input
            type="text"
            placeholder="Search student name or admission no..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              fetchStudents(selectedClass, e.target.value);
            }}
            className="border p-2.5 rounded-xl text-sm"
          />

          <select
            value={selectedClass}
            onChange={(e) => {
              setSelectedClass(e.target.value);
              fetchStudents(e.target.value, search);
            }}
            className="border p-2.5 rounded-xl text-sm font-semibold"
          >
            <option value="">All Classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <select
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className="border p-2.5 rounded-xl text-sm font-bold text-blue-700"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.user?.name} ({s.class?.name} - Roll #{s.roll_no})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* STUDENT ELIGIBILITY LOCK SCREEN (IF NOT CLASS 10 OR HAS UNPAID FEES) */}
      {isStudent && !loadingDoc && docData && !isStudentEligibleForCert && (
        <div className="max-w-2xl mx-auto bg-white rounded-2xl border-2 border-amber-300 p-8 shadow-md text-center my-8">
          <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-4">
            <Lock size={30} />
          </div>
          <h2 className="text-xl font-extrabold text-slate-800">
            Certificate Download Not Unlocked Yet
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            According to school policy, students can only download their official completion certificate after completing <strong>Class 10</strong> and clearing <strong>100% of tuition & exam fees</strong>.
          </p>

          <div className="mt-6 bg-slate-50 rounded-xl p-4 border border-slate-200 text-left space-y-2.5 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-slate-600">1. Academic Class Requirement (Class 10):</span>
              {isClass10 ? (
                <span className="text-emerald-700 font-bold flex items-center gap-1">
                  <CheckCircle2 size={15} /> Completed ({student?.class_name})
                </span>
              ) : (
                <span className="text-rose-600 font-bold flex items-center gap-1">
                  <AlertTriangle size={15} /> Currently in {student?.class_name}
                </span>
              )}
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-600">2. Financial Fee Clearance (Zero Dues):</span>
              {isFeeCleared ? (
                <span className="text-emerald-700 font-bold flex items-center gap-1">
                  <CheckCircle2 size={15} /> All Paid (৳ 0 Due)
                </span>
              ) : (
                <span className="text-rose-600 font-bold flex items-center gap-1">
                  <AlertTriangle size={15} /> Pending Due: ৳ {Number(clearance?.total_due || 0).toLocaleString()}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* DOCUMENT PREVIEW (FOR ADMIN/TEACHER OR ELIGIBLE CLASS 10 PAID STUDENT) */}
      {(!isStudent || isStudentEligibleForCert) && docData && (
        <>
          <div className="flex flex-wrap gap-2 mb-6">
            <button
              onClick={() => setActiveDoc("TRANSCRIPT")}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                activeDoc === "TRANSCRIPT" ? "bg-blue-600 text-white" : "bg-white border text-slate-700"
              }`}
            >
              <FileText size={14} /> Academic Transcript
            </button>
            <button
              onClick={() => setActiveDoc("TESTIMONIAL")}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                activeDoc === "TESTIMONIAL" ? "bg-blue-600 text-white" : "bg-white border text-slate-700"
              }`}
            >
              <Award size={14} /> Character & Completion Certificate
            </button>
            {isAdmin && (
              <button
                onClick={() => setActiveDoc("TC")}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                  activeDoc === "TC" ? "bg-blue-600 text-white" : "bg-white border text-slate-700"
                }`}
              >
                <FileCheck2 size={14} /> Transfer Certificate (TC)
              </button>
            )}
          </div>

          <div
            id="printable-document"
            className="max-w-4xl mx-auto bg-white p-10 rounded-2xl shadow-md border-4 border-double border-[#0F2A5E]"
          >
            <div className="text-center border-b-2 border-slate-300 pb-6 mb-6">
              <div className="text-xs font-bold tracking-widest uppercase text-blue-700">
                Government Approved Secondary Educational Institution
              </div>
              <h2 className="text-3xl font-extrabold text-[#0F2A5E] mt-1">
                EDUMANAGE MODEL HIGH SCHOOL
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Academic Session 2026 • Official Verification Portal
              </p>
              <div className="mt-4 inline-block bg-[#0F2A5E] text-white px-6 py-1.5 rounded-full text-sm font-bold tracking-wide uppercase">
                {activeDoc === "TRANSCRIPT"
                  ? "Official Academic Transcript"
                  : activeDoc === "TESTIMONIAL"
                  ? "Secondary School Completion & Character Certificate"
                  : "Official Transfer Certificate (TC)"}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm bg-slate-50 p-5 rounded-xl border border-slate-200 mb-6">
              <div>
                <span className="text-slate-500">Student Name:</span>{" "}
                <strong className="text-slate-900">{student?.name}</strong>
              </div>
              <div>
                <span className="text-slate-500">Admission No:</span>{" "}
                <strong className="font-mono text-slate-900">{student?.admission_no}</strong>
              </div>
              <div>
                <span className="text-slate-500">Class & Section:</span>{" "}
                <strong className="text-slate-900">
                  {student?.class_name} ({student?.section_name})
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Class Roll No:</span>{" "}
                <strong className="text-slate-900">#{student?.roll_no}</strong>
              </div>
              <div>
                <span className="text-slate-500">Guardian Name:</span>{" "}
                <strong className="text-slate-900">{student?.guardian_name || "N/A"}</strong>
              </div>
              <div>
                <span className="text-slate-500">Issue Date:</span>{" "}
                <strong className="text-slate-900">{todayStr}</strong>
              </div>
            </div>

            {activeDoc === "TRANSCRIPT" && (
              <div>
                <table className="w-full text-left border-collapse text-sm border border-slate-300 mb-6">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300">
                      <th className="p-3 border-r">Subject</th>
                      <th className="p-3 border-r text-center">Full Marks</th>
                      <th className="p-3 border-r text-center">Marks Obtained</th>
                      <th className="p-3 border-r text-center">Grade</th>
                      <th className="p-3 text-center">GPA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {(transcript?.subjects || []).map((sub, i) => (
                      <tr key={i}>
                        <td className="p-3 border-r font-semibold">{sub.subject_name}</td>
                        <td className="p-3 border-r text-center">{sub.full_marks}</td>
                        <td className="p-3 border-r text-center font-bold">{sub.obtained_marks}</td>
                        <td className="p-3 border-r text-center">{sub.grade}</td>
                        <td className="p-3 text-center font-bold">{Number(sub.grade_point || 0).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="flex justify-between font-bold text-sm bg-blue-50 p-4 rounded-xl border border-blue-200">
                  <span>Final GPA: {Number(transcript?.gpa || 0).toFixed(2)}</span>
                  <span>Result Status: {transcript?.status || "PASSED"}</span>
                </div>
              </div>
            )}

            {activeDoc !== "TRANSCRIPT" && (
              <div className="text-base leading-relaxed text-slate-800 space-y-4 my-6">
                <p>
                  This is to certify that <strong>{student?.name}</strong>, Bearing Admission No.{" "}
                  <strong>{student?.admission_no}</strong> and Class Roll No.{" "}
                  <strong>#{student?.roll_no}</strong>, was a bonafide regular student of{" "}
                  <strong>{student?.class_name} ({student?.section_name})</strong> during the Academic Session 2026.
                </p>
                <p>
                  He/She has cleared all institutional financial dues (Total Paid: ৳{" "}
                  {Number(clearance?.total_paid || 0).toLocaleString()}, Remaining Due: ৳{" "}
                  {Number(clearance?.total_due || 0).toLocaleString()}) and bears an{" "}
                  <strong>Excellent</strong> moral character. Reason: <em>{leavingReason}</em>.
                </p>
              </div>
            )}

            <div className="mt-16 pt-8 flex justify-between text-xs font-bold text-slate-700">
              <div className="border-t border-slate-400 pt-2 w-44 text-center">Class Teacher</div>
              <div className="border-t border-slate-400 pt-2 w-44 text-center">Accounts Clearance</div>
              <div className="border-t border-slate-400 pt-2 w-48 text-center">
                Principal & Head of Institution
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
