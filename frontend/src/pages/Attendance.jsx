import React, { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';
import {
  BarChart3,
  Calendar,
  Users,
  CheckCircle2,
  XCircle,
  TrendingUp,
  LineChart,
  Layers,
} from 'lucide-react';

const MONTH_NAMES = {
  '01': 'Jan', '02': 'Feb', '03': 'Mar', '04': 'Apr',
  '05': 'May', '06': 'Jun', '07': 'Jul', '08': 'Aug',
  '09': 'Sep', '10': 'Oct', '11': 'Nov', '12': 'Dec',
};

export default function Attendance() {
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [date, setDate] = useState('2026-11-15');
  const [students, setStudents] = useState([]);
  const [attendanceData, setAttendanceData] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Graphical Analytics State
  const [monthlyStats, setMonthlyStats] = useState([]);
  const [classStats, setClassStats] = useState([]);
  const [analyticsClass, setAnalyticsClass] = useState('');
  const [analyticsYear, setAnalyticsYear] = useState('2026');
  const [chartType, setChartType] = useState('stacked'); // stacked | grouped | line
  const [hoveredMonth, setHoveredMonth] = useState(null);

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    fetchAnalytics(analyticsClass, analyticsYear);
  }, [analyticsClass, analyticsYear]);

  const fetchClasses = async () => {
    try {
      const res = await axiosClient.get('/academic/classes');
      setClasses(res.data?.data || res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAnalytics = async (clsId = '', year = '2026') => {
    try {
      const params = new URLSearchParams();
      if (clsId) params.append('class_id', clsId);
      if (year) params.append('year', year);
      const res = await axiosClient.get(`/attendance/analytics?${params.toString()}`);
      setMonthlyStats(res.data?.data?.monthly || []);
      setClassStats(res.data?.data?.class_stats || []);
    } catch (err) {
      console.error('Failed to fetch attendance analytics:', err);
    }
  };

  const handleClassChange = async (classId) => {
    setSelectedClass(classId);
    setAnalyticsClass(classId);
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
      let studentUrl = `/students?class_id=${selectedClass}`;
      if (selectedSection) {
        studentUrl += `&section_id=${selectedSection}`;
      }

      const resStudents = await axiosClient.get(studentUrl);
      const studentList = Array.isArray(resStudents.data?.data)
        ? resStudents.data.data
        : resStudents.data?.data?.items || resStudents.data || [];

      setStudents(studentList);

      let attUrl = `/attendance?class_id=${selectedClass}&date=${date}`;
      if (selectedSection) {
        attUrl += `&section_id=${selectedSection}`;
      }

      const resAtt = await axiosClient.get(attUrl);
      const existingRecords = Array.isArray(resAtt.data?.data)
        ? resAtt.data.data
        : resAtt.data || [];

      const initialMap = {};
      studentList.forEach((s) => {
        const found = existingRecords.find(
          (r) => Number(r.student_id) === Number(s.id)
        );
        initialMap[s.id] = found && found.status ? found.status : 'PRESENT';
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
      section_id:
        Number(selectedSection) ||
        Number(students.find((s) => s.id === Number(studentId))?.section_id) ||
        1,
      status: attendanceData[studentId],
      date: date,
    }));

    try {
      await axiosClient.post('/attendance', { records });
      alert('Attendance saved successfully!');
      const savedYear = date.slice(0, 4);
      setAnalyticsYear(savedYear);
      fetchAnalytics(analyticsClass, savedYear);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to submit attendance');
    } finally {
      setSaving(false);
    }
  };

  const totalOpenDays = monthlyStats.reduce((sum, m) => sum + Number(m.open_days || 0), 0);
  const totalPresent = monthlyStats.reduce((sum, m) => sum + Number(m.present_count || 0), 0);
  const totalAbsent = monthlyStats.reduce((sum, m) => sum + Number(m.absent_count || 0), 0);
  const overallPct =
    totalPresent + totalAbsent > 0
      ? ((totalPresent * 100) / (totalPresent + totalAbsent)).toFixed(1)
      : '0.0';

  const maxDailyCount = Math.max(
    1,
    ...monthlyStats.map((m) => Math.max(Number(m.present_count || 0), Number(m.absent_count || 0)))
  );

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      {/* Header & Controls */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <BarChart3 className="text-blue-600" size={24} />
            Student Attendance & Annual Graphical Analytics ({analyticsYear})
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Holiday-adjusted working day records, monthly attendance trend & class-wise comparison
          </p>
        </div>

        {/* Year, Chart Type & Class Scope Selectors */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Year Selector */}
          <div className="flex items-center gap-1.5 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-xs">
            <span className="text-xs font-bold text-slate-500">Year:</span>
            <select
              value={analyticsYear}
              onChange={(e) => setAnalyticsYear(e.target.value)}
              className="text-xs font-bold text-indigo-700 bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="2026">2026</option>
              <option value="2027">2027</option>
              <option value="2028">2028</option>
            </select>
          </div>

          {/* Graph Type Selector */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-xs">
            <button
              type="button"
              onClick={() => setChartType('stacked')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition ${
                chartType === 'stacked'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Layers size={13} /> Stacked %
            </button>
            <button
              type="button"
              onClick={() => setChartType('grouped')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition ${
                chartType === 'grouped'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <BarChart3 size={13} /> Grouped Bar
            </button>
            <button
              type="button"
              onClick={() => setChartType('line')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition ${
                chartType === 'line'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <LineChart size={13} /> Line Trend
            </button>
          </div>

          {/* Class Scope Selector */}
          <div className="flex items-center gap-1.5 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-xs">
            <span className="text-xs font-bold text-slate-500">Scope:</span>
            <select
              value={analyticsClass}
              onChange={(e) => setAnalyticsClass(e.target.value)}
              className="text-xs font-bold text-blue-700 bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="">All Classes (School-Wide)</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-blue-50 text-blue-600">
            <Calendar size={22} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase">School Open Days</div>
            <div className="text-2xl font-extrabold text-slate-800">{totalOpenDays} Days</div>
            <div className="text-[11px] text-slate-400">Recorded in {analyticsYear}</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
            <TrendingUp size={22} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase">Avg Attendance Rate</div>
            <div className="text-2xl font-extrabold text-emerald-600">{overallPct}%</div>
            <div className="text-[11px] text-slate-400">Jan – Dec {analyticsYear} Average</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase">Total Present Marks</div>
            <div className="text-2xl font-extrabold text-slate-800">
              {totalPresent.toLocaleString()}
            </div>
            <div className="text-[11px] text-emerald-600 font-semibold">Verified Student Days</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-rose-50 text-rose-600">
            <XCircle size={22} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase">Total Absent Marks</div>
            <div className="text-2xl font-extrabold text-rose-600">
              {totalAbsent.toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-400">Medical & Leave Absences</div>
          </div>
        </div>
      </div>

      {/* GRAPHICAL CHARTS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* 1. Monthly Attendance Chart (Dynamic Chart Type) */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex flex-wrap justify-between items-center gap-2 mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-800">
                Monthly Attendance Overview ({analyticsYear}) —{' '}
                {chartType === 'stacked'
                  ? 'Stacked Percentage View'
                  : chartType === 'grouped'
                  ? 'Present vs. Absent Count'
                  : 'Attendance Rate Trend Line'}
              </h2>
              <p className="text-xs text-slate-400">
                Hover over any month to inspect open days, present count & attendance %
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-emerald-700">
                <span className="w-3 h-3 rounded-xs bg-emerald-500 inline-block"></span> Present
              </span>
              {chartType !== 'line' && (
                <span className="flex items-center gap-1.5 text-rose-600">
                  <span className="w-3 h-3 rounded-xs bg-rose-400 inline-block"></span> Absent
                </span>
              )}
            </div>
          </div>

          {monthlyStats.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-slate-400 text-sm bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No attendance records found for {analyticsYear}. Submit attendance below to see live charts!
            </div>
          ) : (
            <div className="relative">
              {/* Hover Tooltip Banner */}
              <div className="h-8 mb-3 flex items-center justify-between bg-slate-50 px-3.5 rounded-lg border border-slate-100 text-xs">
                {hoveredMonth ? (
                  <>
                    <span className="font-bold text-slate-800">
                      {MONTH_NAMES[hoveredMonth.month.slice(5, 7)]} {analyticsYear} ({hoveredMonth.open_days} Open Days)
                    </span>
                    <span className="space-x-4">
                      <span className="text-emerald-700 font-bold">
                        Present: {Number(hoveredMonth.present_count).toLocaleString()}
                      </span>
                      <span className="text-rose-600 font-bold">
                        Absent: {Number(hoveredMonth.absent_count).toLocaleString()}
                      </span>
                      <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded font-extrabold">
                        {hoveredMonth.percentage}%
                      </span>
                    </span>
                  </>
                ) : (
                  <span className="text-slate-400">
                    Tip: Hover on any month below to view exact monthly breakdown
                  </span>
                )}
              </div>

              {/* VIEW A: STACKED PERCENTAGE BAR CHART */}
              {chartType === 'stacked' && (
                <div className="grid grid-cols-12 gap-2 items-end h-52 pt-4 pb-2 px-2 border-b border-slate-200">
                  {monthlyStats.map((m) => {
                    const pct = Number(m.percentage || 0);
                    const absPct = Math.max(0, 100 - pct);
                    const mShort = MONTH_NAMES[m.month.slice(5, 7)] || m.month;

                    return (
                      <div
                        key={m.month}
                        onMouseEnter={() => setHoveredMonth(m)}
                        onMouseLeave={() => setHoveredMonth(null)}
                        className="flex flex-col items-center h-full justify-end group cursor-pointer"
                      >
                        <span className="text-[10px] font-bold text-slate-700 mb-1 group-hover:text-blue-600">
                          {pct}%
                        </span>
                        <div className="w-full max-w-[34px] h-40 rounded-t-lg overflow-hidden flex flex-col justify-end bg-slate-100 shadow-2xs group-hover:ring-2 group-hover:ring-blue-400 transition">
                          <div
                            style={{ height: `${absPct}%` }}
                            className="bg-rose-400/90 w-full transition-all duration-300"
                          />
                          <div
                            style={{ height: `${pct}%` }}
                            className="bg-gradient-to-t from-emerald-600 to-emerald-400 w-full transition-all duration-300"
                          />
                        </div>
                        <span className="text-[11px] font-bold text-slate-600 mt-2">
                          {mShort}
                        </span>
                        <span className="text-[9px] text-slate-400">{m.open_days}d</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* VIEW B: GROUPED SIDE-BY-SIDE BAR CHART */}
              {chartType === 'grouped' && (
                <div className="grid grid-cols-12 gap-2 items-end h-52 pt-4 pb-2 px-2 border-b border-slate-200">
                  {monthlyStats.map((m) => {
                    const presH = Math.round((Number(m.present_count || 0) / maxDailyCount) * 100);
                    const absH = Math.round((Number(m.absent_count || 0) / maxDailyCount) * 100);
                    const mShort = MONTH_NAMES[m.month.slice(5, 7)] || m.month;

                    return (
                      <div
                        key={m.month}
                        onMouseEnter={() => setHoveredMonth(m)}
                        onMouseLeave={() => setHoveredMonth(null)}
                        className="flex flex-col items-center h-full justify-end group cursor-pointer"
                      >
                        <span className="text-[10px] font-bold text-slate-700 mb-1">
                          {m.percentage}%
                        </span>
                        <div className="w-full max-w-[38px] h-40 flex items-end justify-center gap-1 px-0.5">
                          <div
                            style={{ height: `${Math.max(4, presH)}%` }}
                            className="w-1/2 bg-emerald-500 rounded-t-sm group-hover:bg-emerald-600 transition-all"
                          />
                          <div
                            style={{ height: `${Math.max(4, absH)}%` }}
                            className="w-1/2 bg-rose-400 rounded-t-sm group-hover:bg-rose-500 transition-all"
                          />
                        </div>
                        <span className="text-[11px] font-bold text-slate-600 mt-2">
                          {mShort}
                        </span>
                        <span className="text-[9px] text-slate-400">{m.open_days}d</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* VIEW C: SVG LINE & AREA TREND CHART */}
              {chartType === 'line' && (
                <div className="pt-2 pb-2 px-2 border-b border-slate-200">
                  <svg viewBox="0 0 600 175" className="w-full h-44 overflow-visible">
                    <defs>
                      <linearGradient id="attAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>

                    {[0, 25, 50, 75, 100].map((gridVal) => {
                      const y = 145 - (gridVal / 100) * 125;
                      return (
                        <g key={gridVal}>
                          <line
                            x1="25"
                            y1={y}
                            x2="585"
                            y2={y}
                            stroke="#e2e8f0"
                            strokeDasharray="3 3"
                          />
                          <text x="0" y={y + 3} fontSize="9" fill="#94a3b8">
                            {gridVal}%
                          </text>
                        </g>
                      );
                    })}

                    {(() => {
                      const count = monthlyStats.length;
                      const stepX = count > 1 ? 540 / (count - 1) : 0;
                      const pts = monthlyStats.map((m, idx) => {
                        const x = count > 1 ? 35 + idx * stepX : 300;
                        const y = 145 - (Number(m.percentage || 0) / 100) * 125;
                        return { x, y, m };
                      });
                      const polyPoints = pts.map((p) => `${p.x},${p.y}`).join(' ');
                      const areaPath =
                        pts.length > 0
                          ? `M ${pts[0].x},145 L ${pts.map((p) => `${p.x},${p.y}`).join(' L ')} L ${
                              pts[pts.length - 1].x
                            },145 Z`
                          : '';

                      return (
                        <>
                          {areaPath && <path d={areaPath} fill="url(#attAreaGrad)" />}
                          {pts.length > 1 && (
                            <polyline
                              fill="none"
                              stroke="#059669"
                              strokeWidth="3"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              points={polyPoints}
                            />
                          )}
                          {pts.map(({ x, y, m }) => {
                            const mShort = MONTH_NAMES[m.month.slice(5, 7)] || m.month;
                            return (
                              <g
                                key={m.month}
                                onMouseEnter={() => setHoveredMonth(m)}
                                onMouseLeave={() => setHoveredMonth(null)}
                                className="cursor-pointer"
                              >
                                <circle
                                  cx={x}
                                  cy={y}
                                  r="5"
                                  fill="#ffffff"
                                  stroke="#059669"
                                  strokeWidth="2.5"
                                />
                                <text
                                  x={x}
                                  y={y - 9}
                                  textAnchor="middle"
                                  fontSize="9"
                                  fontWeight="bold"
                                  fill="#065f46"
                                >
                                  {m.percentage}%
                                </text>
                                <text
                                  x={x}
                                  y="165"
                                  textAnchor="middle"
                                  fontSize="10"
                                  fontWeight="bold"
                                  fill="#475569"
                                >
                                  {mShort}
                                </text>
                              </g>
                            );
                          })}
                        </>
                      );
                    })()}
                  </svg>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 2. Class-wise Attendance Comparison Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Users size={18} className="text-indigo-600" />
              Class-Wise Attendance Rate ({analyticsYear})
            </h2>
            <p className="text-xs text-slate-400 mb-5">
              Annual average presence across all classes
            </p>

            {classStats.length === 0 ? (
              <div className="text-xs text-slate-400 py-8 text-center">
                No class comparison records for {analyticsYear} yet.
              </div>
            ) : (
              <div className="space-y-4">
                {classStats.map((cls) => {
                  const pct = Number(cls.percentage || 0);
                  return (
                    <div
                      key={cls.class_id}
                      onClick={() => setAnalyticsClass(String(cls.class_id))}
                      className="cursor-pointer group"
                    >
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span className="text-slate-700 group-hover:text-blue-600">
                          {cls.class_name}
                        </span>
                        <span className="text-emerald-700">{pct}%</span>
                      </div>
                      <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className="bg-gradient-to-r from-blue-600 to-indigo-500 h-full rounded-full transition-all duration-500"
                        />
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                        <span>Present: {Number(cls.present_count).toLocaleString()}</span>
                        <span>Absent: {Number(cls.absent_count).toLocaleString()}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-5 pt-3 border-t border-slate-100 text-[11px] text-slate-400">
            Click any class bar above to filter the monthly trend chart on the left.
          </div>
        </div>
      </div>

      {/* DAILY ATTENDANCE SHEET SECTION */}
      <div className="mb-3">
        <h2 className="text-lg font-bold text-slate-800">Daily Attendance Register</h2>
        <p className="text-xs text-slate-500">
          Select any school working date (e.g., 2026-11-15 or 2027-01-10), Class & Section to inspect or update daily attendance
        </p>
      </div>

      {/* Filter Controls */}
      <div className="bg-white p-5 rounded-xl shadow-xs border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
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
        <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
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
          Click "Load Sheet" to view attendance records for the selected date and class.
        </div>
      )}
    </div>
  );
}
