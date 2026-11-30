import React, { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';

export default function Attendance() {
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [students, setStudents] = useState([]);
  const [attendanceData, setAttendanceData] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    try {
      const res = await axiosClient.get('/academic/classes');
      setClasses(res.data?.data || res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleClassChange = async (classId) => {
    setSelectedClass(classId);
    setSelectedSection('');
    setSections([]);
    setStudents([]);
    if (!classId) return;

    try {
      const res = await axiosClient.get(`/academic/sections?class_id=${classId}`);
      setSections(res.data?.data || res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadAttendanceSheet = async () => {
    if (!selectedClass) {
      alert('Please select a class first');
      return;
    }

    setLoading(true);
    try {
      // ১. ক্লাস অনুযায়ী শিক্ষার্থী তালিকা আনা
      let studentUrl = `/students?class_id=${selectedClass}`;
      if (selectedSection) {
        studentUrl += `&section_id=${selectedSection}`;
      }

      const resStudents = await axiosClient.get(studentUrl);
      const studentList = Array.isArray(resStudents.data?.data)
        ? resStudents.data.data
        : resStudents.data?.data?.items || resStudents.data || [];

      setStudents(studentList);

      // ২. নির্দিষ্ট তারিখের সেভ হওয়া অ্যাটেনডেন্স আনা
      let attUrl = `/attendance?class_id=${selectedClass}&date=${date}`;
      if (selectedSection) {
        attUrl += `&section_id=${selectedSection}`;
      }

      const resAtt = await axiosClient.get(attUrl);
      const existingRecords = Array.isArray(resAtt.data?.data)
        ? resAtt.data.data
        : resAtt.data || [];

      console.log("Loaded existing attendance for", date, existingRecords);

      // ৩. ডাটা ম্যাপ করা (Number কাস্টিং ও ডেট ট্রিম নিশ্চিত করা)
      const initialMap = {};
      studentList.forEach((s) => {
        const found = existingRecords.find(
          (r) => Number(r.student_id) === Number(s.id)
        );

        if (found && found.status) {
          initialMap[s.id] = found.status; // ডাটাবেজে যা ছিল (PRESENT/ABSENT/LATE)
        } else {
          initialMap[s.id] = 'PRESENT'; // কোনো রেকর্ড না থাকলে ডিফল্ট
        }
      });

      setAttendanceData(initialMap);
    } catch (err) {
      console.error('Failed to load attendance sheet:', err);
      alert(err.response?.data?.message || 'Failed to load attendance');
    } finally {
      setLoading(false);
    }
  };
  const handleStatusChange = (studentId, status) => {
    setAttendanceData((prev) => ({
      ...prev,
      [studentId]: status,
    }));
  };

  const handleSaveAttendance = async () => {
    if (students.length === 0) return;

    setSaving(true);
    const records = Object.keys(attendanceData).map((studentId) => ({
      student_id: Number(studentId),
      class_id: Number(selectedClass),
      section_id: Number(selectedSection) || Number(students.find(s => s.id === Number(studentId))?.section_id),
      status: attendanceData[studentId],
      date: date,
    }));

    try {
      await axiosClient.post('/attendance', { records });
      alert('Attendance saved successfully!');
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to submit attendance');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Student Attendance Sheet</h1>
        <p className="text-sm text-slate-500">Record daily attendance by class and section</p>
      </div>

      {/* Filter Controls */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div>
          <label className="text-xs font-semibold text-slate-600">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full border p-2 rounded mt-1 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-600">Select Class</label>
          <select
            value={selectedClass}
            onChange={(e) => handleClassChange(e.target.value)}
            className="w-full border p-2 rounded mt-1 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
          >
            <option value="">-- Choose Class --</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-600">Select Section</label>
          <select
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            className="w-full border p-2 rounded mt-1 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
          >
            <option value="">All Sections</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>

        <div className="flex items-end">
          <button
            onClick={loadAttendanceSheet}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded text-sm transition"
          >
            {loading ? 'Loading...' : 'Load Sheet'}
          </button>
        </div>
      </div>

      {/* Attendance Table */}
      {students.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 text-sm">
                <th className="p-4">Roll</th>
                <th className="p-4">Adm No</th>
                <th className="p-4">Student Name</th>
                <th className="p-4 text-center">Attendance Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {students.map((student) => {
                const currentStatus = attendanceData[student.id] || 'PRESENT';
                return (
                  <tr key={student.id} className="hover:bg-slate-50 transition">
                    <td className="p-4 font-bold text-slate-700">#{student.roll_no}</td>
                    <td className="p-4 font-mono text-slate-500">{student.admission_no}</td>
                    <td className="p-4 font-medium text-slate-900">{student.user?.name || 'N/A'}</td>
                    <td className="p-4">
                      <div className="flex justify-center gap-2">
                        {['PRESENT', 'ABSENT', 'LATE'].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => handleStatusChange(student.id, st)}
                            className={`px-3 py-1 text-xs font-semibold rounded transition ${
                              currentStatus === st
                                ? st === 'PRESENT'
                                  ? 'bg-emerald-600 text-white'
                                  : st === 'ABSENT'
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-amber-500 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="p-4 bg-slate-50 border-t flex justify-end">
            <button
              onClick={handleSaveAttendance}
              disabled={saving}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6 py-2 rounded-lg text-sm transition"
            >
              {saving ? 'Saving...' : 'Submit Attendance'}
            </button>
          </div>
        </div>
      )}

      {!loading && students.length === 0 && selectedClass && (
        <div className="p-8 text-center bg-white rounded-xl border border-slate-200 text-slate-400">
          No students found in this class. Please select another class or add students first.
        </div>
      )}
    </div>
  );
}