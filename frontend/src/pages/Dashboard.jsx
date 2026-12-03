import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axiosClient from '../api/axiosClient';
import { Users, GraduationCap, DollarSign, CalendarCheck, CheckCircle2, ArrowUpRight } from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Welcome back, {user?.name}!</h1>
        <p className="text-sm text-slate-500">Here is your portal summary for today.</p>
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
    axiosClient.get('/analytics/admin')
      .then(res => setStats(res.data.data))
      .catch(err => console.error(err));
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
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg"><GraduationCap size={24} /></div>
        </Link>

        {/* TOTAL TEACHERS কার্ডে ক্লিক করলে ১২ জন শিক্ষকের প্রোফাইল ও CV পেজে যাবে */}
        <Link
          to="/teachers"
          className="bg-white p-5 rounded-xl border border-slate-200 hover:border-purple-400 shadow-sm hover:shadow transition flex items-center justify-between group"
        >
          <div>
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1">
              TOTAL TEACHERS <ArrowUpRight size={14} className="text-purple-500 opacity-0 group-hover:opacity-100 transition" />
            </p>
            <h3 className="text-2xl font-bold text-slate-800 mt-1">{stats?.total_teachers || 12}</h3>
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
            <h3 className="text-2xl font-bold text-emerald-600 mt-1">{stats?.today_attendance?.present || 0}</h3>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg"><CalendarCheck size={24} /></div>
        </Link>

        <Link
          to="/fees"
          className="bg-white p-5 rounded-xl border border-slate-200 hover:border-rose-400 shadow-sm hover:shadow transition flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold text-slate-500">TOTAL DUE FEES</p>
            <h3 className="text-2xl font-bold text-rose-600 mt-1">৳ {stats?.financials?.total_due || 0}</h3>
          </div>
          <div className="p-3 bg-rose-50 text-rose-600 rounded-lg"><DollarSign size={24} /></div>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h4 className="font-bold text-slate-800 mb-4">Financial Overview</h4>
          <div className="space-y-3">
            <div className="flex justify-between text-sm py-2 border-b">
              <span className="text-slate-500">Invoiced:</span>
              <span className="font-semibold text-slate-800">৳ {stats?.financials?.total_invoiced || 0}</span>
            </div>
            <div className="flex justify-between text-sm py-2 border-b">
              <span className="text-slate-500">Collected:</span>
              <span className="font-semibold text-emerald-600">৳ {stats?.financials?.total_collected || 0}</span>
            </div>
            <div className="flex justify-between text-sm py-2">
              <span className="text-slate-500">Remaining Due:</span>
              <span className="font-semibold text-rose-600">৳ {stats?.financials?.total_due || 0}</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h4 className="font-bold text-slate-800 mb-4">Quick Shortcuts</h4>
          <div className="grid grid-cols-2 gap-3">
            <Link to="/students" className="p-3 text-center border rounded-lg hover:bg-slate-50 font-medium text-slate-700 text-sm">Enroll Student</Link>
            <Link to="/teachers" className="p-3 text-center border rounded-lg hover:bg-purple-50 hover:border-purple-200 font-medium text-purple-700 text-sm">Faculty Directory</Link>
            <Link to="/attendance" className="p-3 text-center border rounded-lg hover:bg-slate-50 font-medium text-slate-700 text-sm">Take Attendance</Link>
            <Link to="/fees" className="p-3 text-center border rounded-lg hover:bg-slate-50 font-medium text-slate-700 text-sm">Collect Payment</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// 2. Teacher Dashboard
function TeacherDashboard() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="font-bold text-slate-800 mb-2">My Classes</h3>
        <p className="text-sm text-slate-500">Class 9 (Sec A), Class 10 (Sec B)</p>
      </div>
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="font-bold text-slate-800 mb-2">Pending Assignments</h3>
        <p className="text-sm text-slate-500">12 submissions need evaluation</p>
      </div>
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="font-bold text-slate-800 mb-2">Exams</h3>
        <p className="text-sm text-slate-500">Midterm marks submission open</p>
      </div>
    </div>
  );
}

// 3. Student Dashboard
function StudentDashboard() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="font-bold text-slate-800 mb-2">My Attendance</h3>
        <p className="text-2xl font-bold text-emerald-600">92.5%</p>
        <span className="text-xs text-slate-400">Above required minimum</span>
      </div>
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="font-bold text-slate-800 mb-2">Pending Dues</h3>
        <p className="text-2xl font-bold text-slate-800">৳ 0</p>
        <span className="text-xs text-emerald-600 flex items-center gap-1 mt-1">
          <CheckCircle2 size={14} /> All fees clear
        </span>
      </div>
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="font-bold text-slate-800 mb-2">Assignments</h3>
        <p className="text-2xl font-bold text-blue-600">1 Due</p>
        <span className="text-xs text-slate-400">Physics Chapter 4</span>
      </div>
    </div>
  );
}

function GenericDashboard({ role }) {
  return (
    <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm text-center">
      <h3 className="text-lg font-bold text-slate-800">Portal active for {role}</h3>
      <p className="text-sm text-slate-500 mt-2">Use the left sidebar navigation to manage duties.</p>
    </div>
  );
}