import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import {
  Award,
  FileText,
  FileCheck2,
  Printer,
  Search,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";

export default function Certificates() {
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
    "Successful Completion of Academic Session 2026"
  );
  const [conductRemark, setConductRemark] = useState("Excellent");

  useEffect(() => {
    fetchClasses();
    fetchStudents();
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

  const handlePrintPDF = () => {
    window.print();
  };

  const student = docData?.student;
  const transcript = docData?.transcript;
  const attendance = docData?.attendance;
  const clearance = docData?.clearance;
  const todayStr = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="p-6 md:p-8 bg-slate-100 min-h-screen">
      {/* Print-only CSS so ONLY the A4 document prints cleanly */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-document, #printable-document * {
            visibility: visible;
          }
          #printable-document {
            position: fixed;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0 !important;
            padding: 24px !important;
            box-shadow: none !important;
            border: none !important;
          }
        }
      `}</style>

      {/* Top Header (Hidden during print) */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <Award className="text-blue-600" size={26} />
            Official Certificates, Transcripts & Leaving Clearance
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Generate & download verified Academic Transcripts, Character Testimonials, and Transfer Certificates (PDF)
          </p>
        </div>

        <button
          onClick={handlePrintPDF}
          disabled={!docData}
          className="bg-[#0F2A5E] hover:bg-blue-900 disabled:bg-slate-400 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-md flex items-center gap-2 transition"
        >
          <Printer size={18} /> Download Official PDF / Print
        </button>
      </div>

      {/* Main Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT SIDEBAR: Student Selector & Document Settings */}
        <div className="lg:col-span-4 space-y-5">
          {/* Student Search & Filter Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              1. Select Student
            </h2>

            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-3 text-slate-400"
              />
              <input
                type="text"
                placeholder="Search name, roll or Adm No..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  fetchStudents(selectedClass, e.target.value);
                }}
                className="w-full pl-9 pr-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <select
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                fetchStudents(e.target.value, search);
              }}
              className="w-full border p-2 rounded-xl text-sm"
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border rounded-xl">
              {students.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSelectedStudentId(String(st.id))}
                  className={`w-full text-left px-3.5 py-2.5 text-xs transition flex justify-between items-center ${
                    String(st.id) === String(selectedStudentId)
                      ? "bg-blue-600 text-white font-semibold"
                      : "hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <div>
                    <div className="font-bold">{st.user?.name}</div>
                    <div
                      className={`text-[11px] ${
                        String(st.id) === String(selectedStudentId)
                          ? "text-blue-100"
                          : "text-slate-400"
                      }`}
                    >
                      {st.admission_no} • Roll #{st.roll_no}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      String(st.id) === String(selectedStudentId)
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {st.class?.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Clearance Status & Custom Remarks Card */}
          {docData && (
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                2. Clearance & Certificate Options
              </h2>

              {/* Fee Clearance Status */}
              {clearance?.is_cleared ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-start gap-2.5 text-xs text-emerald-800">
                  <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">Financial Clearance: VERIFIED</div>
                    <div>All 2026 tuition, lab & exam dues are 100% paid.</div>
                  </div>
                </div>
              ) : (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-800">
                  <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">
                      Pending Dues: ৳ {Number(clearance?.total_due || 0).toLocaleString()}
                    </div>
                    <div>
                      {clearance?.unpaid_count} unpaid invoice(s) remaining in Fee Ledger.
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Character & Conduct Rating
                </label>
                <select
                  value={conductRemark}
                  onChange={(e) => setConductRemark(e.target.value)}
                  className="w-full border p-2 rounded-xl text-sm mt-1"
                >
                  <option value="Exemplary & Excellent">Exemplary & Excellent</option>
                  <option value="Very Good">Very Good</option>
                  <option value="Good & Satisfactory">Good & Satisfactory</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Reason for Leaving / Issue
                </label>
                <select
                  value={leavingReason}
                  onChange={(e) => setLeavingReason(e.target.value)}
                  className="w-full border p-2 rounded-xl text-sm mt-1"
                >
                  <option value="Successful Completion of Academic Session 2026">
                    Successful Completion of Academic Session 2026
                  </option>
                  <option value="Admission to Higher Secondary / Next Institution">
                    Admission to Higher Secondary / Next Institution
                  </option>
                  <option value="Guardian Transfer / Relocation">
                    Guardian Transfer / Relocation
                  </option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT PREVIEW AREA: Document Switcher + A4 Paper Preview */}
        <div className="lg:col-span-8">
          {/* Document Type Tabs */}
          <div className="flex flex-wrap gap-2 mb-4">
            <button
              onClick={() => setActiveDoc("TRANSCRIPT")}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
                activeDoc === "TRANSCRIPT"
                  ? "bg-[#0F2A5E] text-white shadow-sm"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              <FileText size={16} /> Academic Transcript
            </button>

            <button
              onClick={() => setActiveDoc("TESTIMONIAL")}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
                activeDoc === "TESTIMONIAL"
                  ? "bg-[#0F2A5E] text-white shadow-sm"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              <Award size={16} /> Character Testimonial
            </button>

            <button
              onClick={() => setActiveDoc("TC")}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
                activeDoc === "TC"
                  ? "bg-[#0F2A5E] text-white shadow-sm"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              <FileCheck2 size={16} /> Transfer Certificate (TC)
            </button>
          </div>

          {/* A4 DOCUMENT SHEET */}
          {loadingDoc || !student ? (
            <div className="bg-white rounded-2xl p-16 text-center border border-slate-200 text-slate-400">
              {loadingDoc
                ? "Preparing official student record..."
                : "Select a student from the left list to preview official documents."}
            </div>
          ) : (
            <div
              id="printable-document"
              className="bg-white rounded-2xl shadow-xl border-2 border-slate-300 p-8 md:p-12 relative overflow-hidden text-slate-900"
            >
              {/* Decorative Double Border Frame */}
              <div className="border-4 border-double border-[#0F2A5E]/30 p-6 md:p-8 rounded-xl relative">
                {/* School Official Letterhead */}
                <div className="text-center border-b-2 border-[#0F2A5E] pb-5 mb-6">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#0F2A5E] text-amber-300 font-serif font-extrabold text-xl mb-2 shadow-xs">
                    EM
                  </div>
                  <h2 className="text-2xl font-serif font-extrabold tracking-wide text-[#0F2A5E] uppercase">
                    EduManage Model High School & College
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    EIIN: 130492 • Established: 1998 • Sylhet Sadar, Sylhet-3100, Bangladesh
                  </p>
                  <div className="mt-3 inline-block bg-[#0F2A5E] text-white text-xs font-bold uppercase tracking-widest px-5 py-1.5 rounded-full">
                    {activeDoc === "TRANSCRIPT" && "Official Academic Transcript"}
                    {activeDoc === "TESTIMONIAL" && "Character & Academic Testimonial"}
                    {activeDoc === "TC" && "School Leaving / Transfer Certificate (TC)"}
                  </div>
                </div>

                {/* Ref No & Issue Date Row */}
                <div className="flex justify-between text-xs font-mono text-slate-600 mb-6">
                  <div>
                    Ref No:{" "}
                    <strong>
                      EMHS/{activeDoc}/2026/{String(student.id).padStart(4, "0")}
                    </strong>
                  </div>
                  <div>
                    Date of Issue: <strong>{todayStr}</strong>
                  </div>
                </div>

                {/* =========================================================
                    1. ACADEMIC TRANSCRIPT VIEW
                   ========================================================= */}
                {activeDoc === "TRANSCRIPT" && (
                  <div>
                    {/* Student Bio Grid */}
                    <div className="grid grid-cols-2 gap-y-2.5 gap-x-6 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs mb-6">
                      <div>
                        <span className="text-slate-500">Student Name:</span>{" "}
                        <strong className="text-slate-900 text-sm">
                          {student.user?.name}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500">Admission ID:</span>{" "}
                        <strong className="font-mono">{student.admission_no}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500">Guardian Name:</span>{" "}
                        <strong>{student.guardian_name || "N/A"}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500">Class & Section:</span>{" "}
                        <strong>
                          {student.class?.name} ({student.section?.name || "Sec A"})
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500">Class Roll No:</span>{" "}
                        <strong>#{student.roll_no}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500">Annual Attendance:</span>{" "}
                        <strong className="text-emerald-700">
                          {attendance?.percentage}% ({attendance?.present_days}/
                          {attendance?.total_days} days)
                        </strong>
                      </div>
                    </div>

                    {/* Subject-wise Marks Table */}
                    <table className="w-full border-collapse border border-slate-300 text-xs mb-6">
                      <thead>
                        <tr className="bg-[#0F2A5E] text-white">
                          <th className="border border-slate-300 p-2.5 text-left">Code</th>
                          <th className="border border-slate-300 p-2.5 text-left">
                            Subject Title
                          </th>
                          <th className="border border-slate-300 p-2.5 text-center">
                            Full Marks
                          </th>
                          <th className="border border-slate-300 p-2.5 text-center">
                            Obtained
                          </th>
                          <th className="border border-slate-300 p-2.5 text-center">
                            Letter Grade
                          </th>
                          <th className="border border-slate-300 p-2.5 text-center">
                            Grade Point
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {transcript?.subjects?.map((sub, i) => (
                          <tr key={i} className="even:bg-slate-50">
                            <td className="border border-slate-300 p-2.5 font-mono font-semibold">
                              {sub.subject_code}
                            </td>
                            <td className="border border-slate-300 p-2.5 font-medium">
                              {sub.subject_name}
                            </td>
                            <td className="border border-slate-300 p-2.5 text-center">
                              100
                            </td>
                            <td className="border border-slate-300 p-2.5 text-center font-bold">
                              {sub.obtained_marks}
                            </td>
                            <td className="border border-slate-300 p-2.5 text-center font-bold text-blue-800">
                              {sub.grade}
                            </td>
                            <td className="border border-slate-300 p-2.5 text-center font-bold">
                              {Number(sub.grade_point).toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="bg-amber-50 font-extrabold text-slate-900">
                          <td
                            colSpan="3"
                            className="border border-slate-300 p-3 text-right uppercase"
                          >
                            Grand Total & Cumulative GPA:
                          </td>
                          <td className="border border-slate-300 p-3 text-center text-sm">
                            {transcript?.total_marks}
                          </td>
                          <td className="border border-slate-300 p-3 text-center text-emerald-700">
                            PASSED
                          </td>
                          <td className="border border-slate-300 p-3 text-center text-sm text-[#0F2A5E]">
                            GPA {Number(transcript?.gpa || 0).toFixed(2)} / 5.00
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}

                {/* =========================================================
                    2. CHARACTER & ACADEMIC TESTIMONIAL VIEW
                   ========================================================= */}
                {activeDoc === "TESTIMONIAL" && (
                  <div className="space-y-5 text-sm leading-8 text-slate-800 font-serif py-4">
                    <p>
                      This is to certify that{" "}
                      <strong className="underline decoration-dotted text-slate-950">
                        {student.user?.name}
                      </strong>
                      , son/daughter of{" "}
                      <strong>{student.guardian_name || "Mr./Mrs. Guardian"}</strong>,
                      bearing Admission ID{" "}
                      <strong className="font-mono">{student.admission_no}</strong> and
                      Class Roll No. <strong>#{student.roll_no}</strong>, was a bonafide
                      regular student of{" "}
                      <strong>
                        {student.class?.name} ({student.section?.name || "Section A"})
                      </strong>{" "}
                      at <strong>EduManage Model High School & College</strong> during the
                      Academic Session <strong>2026</strong>.
                    </p>

                    <p>
                      He/She has successfully fulfilled all academic requirements with a
                      cumulative Grade Point Average (GPA) of{" "}
                      <strong>{Number(transcript?.gpa || 0).toFixed(2)}</strong> out of{" "}
                      <strong>5.00</strong> and maintained an annual class attendance record
                      of <strong>{attendance?.percentage}%</strong>.
                    </p>

                    <p>
                      During his/her tenure at this institution, his/her moral character,
                      discipline, and participation in co-curricular activities were found to
                      be <strong>{conductRemark}</strong>. To the best of my knowledge,
                      he/she did not take part in any activity subversive of the state or
                      school discipline.
                    </p>

                    <p>I wish him/her every success in future academic and life endeavors.</p>
                  </div>
                )}

                {/* =========================================================
                    3. TRANSFER CERTIFICATE (TC) VIEW
                   ========================================================= */}
                {activeDoc === "TC" && (
                  <div className="space-y-5 text-sm leading-7 text-slate-800 py-2">
                    <p className="font-serif text-base">
                      This is to certify that{" "}
                      <strong className="text-slate-950">{student.user?.name}</strong> was a
                      registered student of this institution. Necessary particulars from the
                      School Admission Register are furnished below:
                    </p>

                    <table className="w-full border-collapse border border-slate-300 text-xs">
                      <tbody>
                        <tr>
                          <td className="border border-slate-300 p-2.5 bg-slate-50 font-semibold w-1/3">
                            1. Student's Full Name
                          </td>
                          <td className="border border-slate-300 p-2.5 font-bold">
                            {student.user?.name}
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 p-2.5 bg-slate-50 font-semibold">
                            2. Father's / Guardian's Name
                          </td>
                          <td className="border border-slate-300 p-2.5">
                            {student.guardian_name || "N/A"}
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 p-2.5 bg-slate-50 font-semibold">
                            3. Admission No & Roll No
                          </td>
                          <td className="border border-slate-300 p-2.5 font-mono">
                            {student.admission_no} (Roll #{student.roll_no})
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 p-2.5 bg-slate-50 font-semibold">
                            4. Class Last Studied
                          </td>
                          <td className="border border-slate-300 p-2.5 font-semibold">
                            {student.class?.name} — {student.section?.name || "Section A"}{" "}
                            (Session 2026)
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 p-2.5 bg-slate-50 font-semibold">
                            5. Academic Result & GPA
                          </td>
                          <td className="border border-slate-300 p-2.5 font-bold text-blue-900">
                            Promoted / Completed (GPA{" "}
                            {Number(transcript?.gpa || 0).toFixed(2)})
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 p-2.5 bg-slate-50 font-semibold">
                            6. School Dues & Library Clearance
                          </td>
                          <td className="border border-slate-300 p-2.5 font-bold">
                            {clearance?.is_cleared ? (
                              <span className="text-emerald-700">
                                ALL DUES CLEARED UP TO DECEMBER 2026
                              </span>
                            ) : (
                              <span className="text-rose-600">
                                PENDING DUES: ৳{" "}
                                {Number(clearance?.total_due || 0).toLocaleString()}
                              </span>
                            )}
                          </td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 p-2.5 bg-slate-50 font-semibold">
                            7. Conduct & Character
                          </td>
                          <td className="border border-slate-300 p-2.5">{conductRemark}</td>
                        </tr>
                        <tr>
                          <td className="border border-slate-300 p-2.5 bg-slate-50 font-semibold">
                            8. Reason for Leaving
                          </td>
                          <td className="border border-slate-300 p-2.5">{leavingReason}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Official Signatures & Seal Footer */}
                <div className="mt-14 pt-6 flex justify-between items-end text-xs">
                  <div className="text-center">
                    <div className="w-36 border-t border-slate-500 pt-1.5 font-semibold text-slate-700">
                      Prepared By / Office Clerk
                    </div>
                  </div>

                  <div className="flex flex-col items-center text-slate-400">
                    <div className="w-20 h-20 rounded-full border-2 border-dashed border-[#0F2A5E]/40 flex flex-col items-center justify-center text-[9px] font-bold text-[#0F2A5E]/70 uppercase text-center p-1">
                      <ShieldCheck size={16} className="mb-0.5" />
                      Official School Seal
                    </div>
                  </div>

                  <div className="text-center">
                    <div className="font-serif italic text-base text-[#0F2A5E] mb-1">
                      Prof. Dr. Mahmudul Hasan
                    </div>
                    <div className="w-44 border-t border-slate-700 pt-1.5 font-bold text-slate-900">
                      Principal / Headmaster
                    </div>
                    <div className="text-[10px] text-slate-500">
                      EduManage Model High School
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}