import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axiosClient from '../api/axiosClient';
import {
  Users,
  GraduationCap,
  DollarSign,
  CalendarCheck,
  CheckCircle2,
  ArrowUpRight,
  CalendarDays,
  FileSpreadsheet,
  BookOpen,
  Library,
  KeyRound,
  Clock,
} from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Welcome back, {user?.name}!</h1>
          <p className="text-sm text-slate-500">
            {user?.role === 'STUDENT'
              ? 'Student Academic Portal • View your attendance, routine, results, merit rank & fees'
              : user?.role === 'TEACHER'
              ? 'Faculty Portal • Manage your assigned classes, attendance, assignments & exam marks'
              : 'Administrative Overview • School-wide academic, financial & operational metrics'}
          </p>
        </div>

        <Link
          to="/profile"
          className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shadow-2xs transition"
        >
          <KeyRound size={14} className="text-blue-600" /> My Profile & Change Password
        </Link>
      </div>

      {user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' ? (
        <AdminDashboard />
      ) : user?.role === 'TEACHER' ? (
        <TeacherDashboard />
      ) : user?.role === 'STUDENT' ? (
        <StudentDashboard />
      ) : (
        <GenericDashboard role={user?.role} />
      )}
    </div>
  );
}

// 1. Admin Dashboard
function AdminDashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    axiosClient
      .get('/analytics/admin')
      .then((res) => setStats(res.data.data))
      .catch((err) => console.error(err));
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <Link
          to="/students"
          className="bg-white p-5 rounded-xl border border-slate-200 hover:border-blue-400 shadow-sm hover:shadow transition flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold text-slate-500">TOTAL STUDENTS</p>
            <h3 className="text-2xl font-bold text-slate-800 mt-1">{stats?.total_students || 0}</h3>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
            <GraduationCap size={24} />
          </div>
        </Link>

        <Link
          to="/teachers"
          className="bg-white p-5 rounded-xl border border-slate-200 hover:border-purple-400 shadow-sm hover:shadow transition flex items-center justify-between group"
        >
          <div>
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1">
              TOTAL TEACHERS{' '}
              <ArrowUpRight
                size={14}
                className="text-purple-500 opacity-0 group-hover:opacity-100 transition"
              />
            </p>
            <h3 className="text-2xl font-bold text-slate-800 mt-1">{stats?.total_teachers || 13}</h3>
            <span className="text-[11px] text-purple-600 font-medium">View Faculty Bio-Data →</span>
          </div>
          <div className="p-3 bg-purple-50 text-purple-600 rounded-lg group-hover:bg-purple-100 transition">
            <Users size={24} />
          </div>
        </Link>

        <Link
          to="/attendance"
          className="bg-white p-5 rounded-xl border border-slate-200 hover:border-emerald-400 shadow-sm hover:shadow transition flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold text-slate-500">TODAY'S PRESENT</p>
            <h3 className="text-2xl font-bold text-emerald-600 mt-1">
              {stats?.today_attendance?.present || 0}
            </h3>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
            <CalendarCheck size={24} />
          </div>
        </Link>

        <Link
          to="/fees"
          className="bg-white p-5 rounded-xl border border-slate-200 hover:border-rose-400 shadow-sm hover:shadow transition flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold text-slate-500">TOTAL DUE FEES</p>
            <h3 className="text-2xl font-bold text-rose-600 mt-1">
              ৳ {stats?.financials?.total_due || 0}
            </h3>
          </div>
          <div className="p-3 bg-rose-50 text-rose-600 rounded-lg">
            <DollarSign size={24} />
          </div>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h4 className="font-bold text-slate-800 mb-4">Financial Overview</h4>
          <div className="space-y-3">
            <div className="flex justify-between text-sm py-2 border-b">
              <span className="text-slate-500">Invoiced:</span>
              <span className="font-semibold text-slate-800">
                ৳ {stats?.financials?.total_invoiced || 0}
              </span>
            </div>
            <div className="flex justify-between text-sm py-2 border-b">
              <span className="text-slate-500">Collected:</span>
              <span className="font-semibold text-emerald-600">
                ৳ {stats?.financials?.total_collected || 0}
              </span>
            </div>
            <div className="flex justify-between text-sm py-2">
              <span className="text-slate-500">Remaining Due:</span>
              <span className="font-semibold text-rose-600">
                ৳ {stats?.financials?.total_due || 0}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h4 className="font-bold text-slate-800 mb-4">Quick Administrative Shortcuts</h4>
          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/students"
              className="p-3 text-center border rounded-lg hover:bg-slate-50 font-medium text-slate-700 text-sm"
            >
              Enroll / TC Students
            </Link>
            <Link
              to="/routines"
              className="p-3 text-center border rounded-lg hover:bg-blue-50 hover:border-blue-200 font-medium text-blue-700 text-sm"
            >
              Master Class Routine
            </Link>
            <Link
              to="/exams"
              className="p-3 text-center border rounded-lg hover:bg-slate-50 font-medium text-slate-700 text-sm"
            >
              Exam Merit Ranking
            </Link>
            <Link
              to="/fees"
              className="p-3 text-center border rounded-lg hover:bg-slate-50 font-medium text-slate-700 text-sm"
            >
              Collect Payment
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// 2. Teacher Portal Dashboard
function TeacherDashboard() {
  const [data, setData] = useState(null);
  const [mySchedule, setMySchedule] = useState([]);

  useEffect(() => {
    axiosClient
      .get('/portal/me')
      .then((res) => {
        const d = res.data?.data;
        setData(d);
        if (d?.teacher?.id) {
          axiosClient
            .get(`/routines?teacher_id=${d.teacher.id}`)
            .then((r) => setMySchedule((r.data?.data || []).slice(0, 8)));
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const teacher = data?.teacher || {};

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-[#0F2A5E] to-blue-900 text-white p-6 rounded-2xl shadow-md flex flex-wrap justify-between items-center gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
            Faculty ID: {teacher.employee_id || 'TEACHER'}
          </span>
          <h2 className="text-xl font-bold mt-1">{teacher.designation || 'Faculty Member'}</h2>
          <p className="text-xs text-blue-200 mt-0.5">
            Specialization: {teacher.specialization || 'Academic Studies'}
          </p>
        </div>
        <div className="bg-white/10 border border-white/15 px-4 py-3 rounded-xl text-right">
          <div className="text-xs text-blue-200">Assigned Weekly Load</div>
          <div className="text-2xl font-extrabold text-amber-300">
            {data?.weekly_periods || 0} Periods
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/routines"
          className="bg-white p-5 rounded-xl border border-slate-200 hover:border-blue-400 shadow-2xs transition"
        >
          <CalendarDays className="text-blue-600 mb-2" size={22} />
          <div className="font-bold text-slate-800">My Teaching Schedule</div>
          <div className="text-xs text-slate-500 mt-1">View day & period-wise classes</div>
        </Link>

        <Link
          to="/attendance"
          className="bg-white p-5 rounded-xl border border-slate-200 hover:border-emerald-400 shadow-2xs transition"
        >
          <CalendarCheck className="text-emerald-600 mb-2" size={22} />
          <div className="font-bold text-slate-800">Take Attendance</div>
          <div className="text-xs text-slate-500 mt-1">Mark daily class presence</div>
        </Link>

        <Link
          to="/assignments"
          className="bg-white p-5 rounded-xl border border-slate-200 hover:border-purple-400 shadow-2xs transition"
        >
          <BookOpen className="text-purple-600 mb-2" size={22} />
          <div className="font-bold text-slate-800">Assignments & Grading</div>
          <div className="text-xs text-slate-500 mt-1">Create tasks & grade students</div>
        </Link>

        <Link
          to="/exams"
          className="bg-white p-5 rounded-xl border border-slate-200 hover:border-amber-400 shadow-2xs transition"
        >
          <FileSpreadsheet className="text-amber-600 mb-2" size={22} />
          <div className="font-bold text-slate-800">Marks & Merit List</div>
          <div className="text-xs text-slate-500 mt-1">Enter exam scores & view ranks</div>
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 bg-slate-100 border-b border-slate-200 flex justify-between items-center">
          <span className="font-bold text-sm text-slate-800">Upcoming Assigned Classes</span>
          <Link to="/routines" className="text-xs font-bold text-blue-600 hover:underline">
            Full Weekly Timetable →
          </Link>
        </div>
        <div className="divide-y divide-slate-100 text-sm">
          {mySchedule.length === 0 ? (
            <div className="p-6 text-center text-slate-400 text-xs">
              No periods assigned yet.
            </div>
          ) : (
            mySchedule.map((s) => (
              <div key={s.id} className="p-4 flex flex-wrap justify-between items-center gap-2">
                <div>
                  <span className="font-bold text-slate-800">{s.day_of_week}</span> •{' '}
                  <span className="text-blue-700 font-semibold">
                    {s.class_name} ({s.section_name})
                  </span>{' '}
                  — <span className="text-slate-600">{s.subject_name}</span>
                </div>
                <div className="text-xs font-mono text-slate-500 flex items-center gap-1">
                  <Clock size={12} /> {s.start_time} – {s.end_time} ({s.room_no})
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// 3. Student Portal Dashboard
function StudentDashboard() {
  const [data, setData] = useState(null);
  const [myRoutine, setMyRoutine] = useState([]);

  useEffect(() => {
    axiosClient
      .get('/portal/me')
      .then((res) => {
        const d = res.data?.data;
        setData(d);
        if (d?.student?.class_id && d?.student?.section_id) {
          axiosClient
            .get(`/routines?class_id=${d.student.class_id}&section_id=${d.student.section_id}`)
            .then((r) => setMyRoutine((r.data?.data || []).slice(0, 6)));
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const st = data?.student || {};
  const att = data?.attendance || {};
  const fees = data?.fees || {};
  const attPct =
    att.total > 0 ? (((att.present + att.late) * 100) / att.total).toFixed(1) : '0.0';

  return (
    <div className="space-y-6">
      {/* Student Academic ID Banner */}
      <div className="bg-gradient-to-r from-[#0F2A5E] to-indigo-900 text-white p-6 rounded-2xl shadow-md flex flex-wrap justify-between items-center gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
            Admission No: {st.admission_no || 'N/A'} • Roll #{st.roll_no || 'N/A'}
          </span>
          <h2 className="text-xl font-bold mt-1">
            {st.class_name || 'Class'} — {st.section_name || 'Section'}
          </h2>
          <p className="text-xs text-blue-200 mt-0.5">
            Academic Session 2026 • Status: {st.status || 'ACTIVE'}
          </p>
        </div>

        <div className="flex gap-3">
          <Link
            to="/exams"
            className="bg-amber-400 hover:bg-amber-300 text-[#0F2A5E] px-4 py-2 rounded-xl text-xs font-extrabold transition"
          >
            View My Result & Merit Rank
          </Link>
        </div>
      </div>

      {/* Student 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/my-attendance"
          className="bg-white p-5 rounded-xl border border-slate-200 hover:border-emerald-400 shadow-2xs transition block"
        >
          <div className="text-xs font-bold text-slate-400 uppercase">My Attendance Rate</div>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">{attPct}%</div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-1">
            Present: {att.present || 0} / {att.total || 0} Days • View Monthly Chart →
          </div>
        </Link>

        <Link
          to="/fees"
          className="bg-white p-5 rounded-xl border border-slate-200 hover:border-rose-300 shadow-2xs transition"
        >
          <div className="text-xs font-bold text-slate-400 uppercase">Remaining Fee Dues</div>
          <div
            className={`text-2xl font-extrabold mt-1 ${
              Number(fees.total_due || 0) > 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            ৳ {Number(fees.total_due || 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Paid: ৳ {Number(fees.total_paid || 0).toLocaleString()}
          </div>
        </Link>

        <Link
          to="/library"
          className="bg-white p-5 rounded-xl border border-slate-200 hover:border-blue-300 shadow-2xs transition"
        >
          <div className="text-xs font-bold text-slate-400 uppercase">Library Books Borrowed</div>
          <div className="text-2xl font-extrabold text-blue-600 mt-1">
            {data?.active_books || 0} Books
          </div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
            <Library size={12} /> Check return deadlines
          </div>
        </Link>

        <Link
          to="/assignments"
          className="bg-white p-5 rounded-xl border border-slate-200 hover:border-purple-300 shadow-2xs transition"
        >
          <div className="text-xs font-bold text-slate-400 uppercase">Class Assignments</div>
          <div className="text-lg font-extrabold text-purple-700 mt-1">View & Submit</div>
          <div className="text-[11px] text-emerald-600 flex items-center gap-1 mt-1">
            <CheckCircle2 size={12} /> Check homework & feedback
          </div>
        </Link>
      </div>

      {/* Student Class Routine Preview */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 bg-slate-100 border-b border-slate-200 flex justify-between items-center">
          <span className="font-bold text-sm text-slate-800">
            My Class Routine ({st.class_name} - {st.section_name})
          </span>
          <Link to="/routines" className="text-xs font-bold text-blue-600 hover:underline">
            Full Weekly Routine →
          </Link>
        </div>
        <div className="divide-y divide-slate-100 text-sm">
          {myRoutine.map((r) => (
            <div key={r.id} className="p-3.5 flex flex-wrap justify-between items-center gap-2">
              <div>
                <span className="font-bold text-slate-800">{r.day_of_week}</span> •{' '}
                <span className="font-semibold text-indigo-700">{r.subject_name}</span>{' '}
                <span className="text-xs text-slate-500">({r.teacher_name})</span>
              </div>
              <div className="text-xs font-mono text-slate-500">
                {r.start_time} – {r.end_time} • {r.room_no}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function GenericDashboard({ role }) {
  return (
    <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm text-center">
      <h3 className="text-lg font-bold text-slate-800">Portal active for {role}</h3>
      <p className="text-sm text-slate-500 mt-2">
        Use the left sidebar navigation to manage duties.
      </p>
    </div>
  );
}
