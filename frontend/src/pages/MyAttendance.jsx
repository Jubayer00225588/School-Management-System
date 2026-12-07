import React, { useState, useEffect } from "react";
import axiosClient from "../api/axiosClient";
import {
  CalendarCheck,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Clock,
  BarChart3,
  LineChart,
  Calendar as CalendarIcon,
} from "lucide-react";

const MONTHS = [
  { code: "01", short: "Jan", full: "January" },
  { code: "02", short: "Feb", full: "February" },
  { code: "03", short: "Mar", full: "March" },
  { code: "04", short: "Apr", full: "April" },
  { code: "05", short: "May", full: "May" },
  { code: "06", short: "Jun", full: "June" },
  { code: "07", short: "Jul", full: "July" },
  { code: "08", short: "Aug", full: "August" },
  { code: "09", short: "Sep", full: "September" },
  { code: "10", short: "Oct", full: "October" },
  { code: "11", short: "Nov", full: "November" },
  { code: "12", short: "Dec", full: "December" },
];

export default function MyAttendance() {
  const [year, setYear] = useState("2026");
  const [selectedMonth, setSelectedMonth] = useState("11"); // Default November
  const [chartType, setChartType] = useState("bar"); // bar | line
  const [monthlyStats, setMonthlyStats] = useState([]);
  const [dailyRecords, setDailyRecords] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL"); // ALL | PRESENT | ABSENT | LATE
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyAttendance();
  }, [year, selectedMonth]);

  const fetchMyAttendance = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get(
        `/portal/my-attendance?year=${year}&month=${selectedMonth}`
      );
      const d = res.data?.data || {};
      const mList = d.monthly || [];
      setMonthlyStats(mList);
      setDailyRecords(d.daily || []);

      // যদি নির্বাচিত মাসে কোনো ডাটা না থাকে তবে শেষ যে মাসে ডাটা আছে তা অটো-সিলেক্ট করা
      if (mList.length > 0 && !mList.some((m) => m.month.endsWith(`-${selectedMonth}`))) {
        const lastAvailableMonth = mList[mList.length - 1].month.slice(5, 7);
        setSelectedMonth(lastAvailableMonth);
      }
    } catch (err) {
      console.error("Failed to fetch personal attendance:", err);
    } finally {
      setLoading(false);
    }
  };

  // বার্ষিক মোট হিসাব
  const totalDays = monthlyStats.reduce((s, m) => s + Number(m.total_days || 0), 0);
  const totalPresent = monthlyStats.reduce((s, m) => s + Number(m.present_count || 0), 0);
  const totalAbsent = monthlyStats.reduce((s, m) => s + Number(m.absent_count || 0), 0);
  const totalLate = monthlyStats.reduce((s, m) => s + Number(m.late_count || 0), 0);
  const annualPct =
    totalDays > 0 ? (((totalPresent + totalLate) * 100) / totalDays).toFixed(1) : "0.0";

  // নির্বাচিত মাসের সামারি
  const activeMonthStat = monthlyStats.find((m) => m.month === `${year}-${selectedMonth}`);
  const activeMonthObj = MONTHS.find((m) => m.code === selectedMonth) || MONTHS[0];

  // ক্যালেন্ডার গ্রিড জেনারেট করা
  const yearNum = Number(year);
  const monthIdx = Number(selectedMonth) - 1;
  const daysInMonth = new Date(yearNum, monthIdx + 1, 0).getDate();
  const firstDayOfWeek = new Date(yearNum, monthIdx, 1).getDay(); // 0=Sun..6=Sat

  const recordByDate = {};
  dailyRecords.forEach((r) => {
    recordByDate[r.date] = r.status;
  });

  const filteredDailyList = dailyRecords.filter((r) =>
    statusFilter === "ALL" ? true : r.status === statusFilter
  );

  // ১২ মাসের চার্ট ডেটা প্রস্তুত করা
  const full12MonthsData = MONTHS.map((m) => {
    const found = monthlyStats.find((item) => item.month === `${year}-${m.code}`);
    return {
      ...m,
      percentage: found ? Number(found.percentage || 0) : 0,
      present: found ? Number(found.present_count || 0) : 0,
      absent: found ? Number(found.absent_count || 0) : 0,
      late: found ? Number(found.late_count || 0) : 0,
      total: found ? Number(found.total_days || 0) : 0,
    };
  });

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      {/* Header & Controls */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <CalendarCheck className="text-blue-600" size={26} />
            My Monthly Attendance & Graphical Report ({year})
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Inspect your month-by-month attendance percentage, visual trend & exact present/absent dates
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Year Selector */}
          <div className="bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-1.5">
            <span className="text-xs font-bold text-slate-500">Year:</span>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="text-xs font-bold text-blue-700 bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="2026">2026</option>
              <option value="2027">2027</option>
            </select>
          </div>

          {/* Chart Type Switcher */}
          <div className="bg-white p-1 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-1">
            <button
              type="button"
              onClick={() => setChartType("bar")}
              className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition ${
                chartType === "bar"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <BarChart3 size={13} /> Bar Chart
            </button>
            <button
              type="button"
              onClick={() => setChartType("line")}
              className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition ${
                chartType === "line"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <LineChart size={13} /> Trend Line
            </button>
          </div>
        </div>
      </div>

      {/* Annual KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
            <TrendingUp size={22} />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase">Annual Attendance %</div>
            <div className="text-2xl font-extrabold text-emerald-600">{annualPct}%</div>
            <div className="text-[11px] text-slate-400">Overall {year} Rate</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-blue-50 text-blue-600">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase">Total Present Days</div>
            <div className="text-2xl font-extrabold text-slate-800">{totalPresent} Days</div>
            <div className="text-[11px] text-slate-400">Out of {totalDays} Working Days</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-rose-50 text-rose-600">
            <XCircle size={22} />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase">Total Absent Days</div>
            <div className="text-2xl font-extrabold text-rose-600">{totalAbsent} Days</div>
            <div className="text-[11px] text-slate-400">Recorded Absences</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-50 text-amber-600">
            <Clock size={22} />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase">Late Arrivals</div>
            <div className="text-2xl font-extrabold text-amber-600">{totalLate} Days</div>
            <div className="text-[11px] text-slate-400">Counted as Attended</div>
          </div>
        </div>
      </div>

      {/* MONTH-BY-MONTH GRAPHICAL CHART */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs mb-8">
        <div className="flex flex-wrap justify-between items-center gap-2 mb-5">
          <div>
            <h2 className="text-base font-bold text-slate-800">
              Month-by-Month Personal Attendance Chart ({year})
            </h2>
            <p className="text-xs text-slate-400">
              Click any month column below to inspect your exact present & absent dates for that month
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-emerald-700">
              <span className="w-3 h-3 rounded-xs bg-emerald-500 inline-block"></span> Present %
            </span>
            <span className="flex items-center gap-1.5 text-rose-600">
              <span className="w-3 h-3 rounded-xs bg-rose-400 inline-block"></span> Absent %
            </span>
          </div>
        </div>

        {chartType === "bar" ? (
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-2.5 items-end h-56 pt-4 pb-2 px-2 border-b border-slate-200">
            {full12MonthsData.map((m) => {
              const isSelected = m.code === selectedMonth;
              const absPct = m.total > 0 ? Math.max(0, 100 - m.percentage) : 0;

              return (
                <button
                  key={m.code}
                  type="button"
                  onClick={() => setSelectedMonth(m.code)}
                  className={`flex flex-col items-center h-full justify-end group cursor-pointer p-1 rounded-xl transition ${
                    isSelected ? "bg-blue-50/90 ring-2 ring-blue-500" : "hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`text-[10px] font-extrabold mb-1 ${
                      isSelected ? "text-blue-700" : "text-slate-700"
                    }`}
                  >
                    {m.total > 0 ? `${m.percentage}%` : "—"}
                  </span>

                  <div className="w-full max-w-[34px] h-36 rounded-t-lg overflow-hidden flex flex-col justify-end bg-slate-100">
                    {m.total > 0 && (
                      <>
                        <div
                          style={{ height: `${absPct}%` }}
                          className="bg-rose-400/90 w-full transition-all duration-300"
                        />
                        <div
                          style={{ height: `${m.percentage}%` }}
                          className="bg-gradient-to-t from-emerald-600 to-emerald-400 w-full transition-all duration-300"
                        />
                      </>
                    )}
                  </div>

                  <span
                    className={`text-[11px] font-bold mt-2 ${
                      isSelected ? "text-blue-700" : "text-slate-600"
                    }`}
                  >
                    {m.short}
                  </span>
                  <span className="text-[9px] text-slate-400">
                    {m.total > 0 ? `${m.present}/${m.total}d` : "0d"}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="pt-2 pb-2 px-2 border-b border-slate-200">
            <svg viewBox="0 0 600 180" className="w-full h-48 overflow-visible">
              <defs>
                <linearGradient id="stAttGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[0, 25, 50, 75, 100].map((val) => {
                const y = 145 - (val / 100) * 125;
                return (
                  <g key={val}>
                    <line x1="25" y1={y} x2="585" y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                    <text x="0" y={y + 3} fontSize="9" fill="#94a3b8">
                      {val}%
                    </text>
                  </g>
                );
              })}

              {(() => {
                const activePts = full12MonthsData
                  .map((m, idx) => ({
                    ...m,
                    x: 35 + idx * (540 / 11),
                    y: 145 - (m.percentage / 100) * 125,
                  }))
                  .filter((p) => p.total > 0);

                const poly = activePts.map((p) => `${p.x},${p.y}`).join(" ");
                const area =
                  activePts.length > 0
                    ? `M ${activePts[0].x},145 L ${activePts
                        .map((p) => `${p.x},${p.y}`)
                        .join(" L ")} L ${activePts[activePts.length - 1].x},145 Z`
                    : "";

                return (
                  <>
                    {area && <path d={area} fill="url(#stAttGrad)" />}
                    {activePts.length > 1 && (
                      <polyline
                        fill="none"
                        stroke="#2563eb"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={poly}
                      />
                    )}
                    {full12MonthsData.map((m, idx) => {
                      const x = 35 + idx * (540 / 11);
                      const y = 145 - (m.percentage / 100) * 125;
                      const isSel = m.code === selectedMonth;
                      return (
                        <g
                          key={m.code}
                          onClick={() => setSelectedMonth(m.code)}
                          className="cursor-pointer"
                        >
                          {m.total > 0 && (
                            <>
                              <circle
                                cx={x}
                                cy={y}
                                r={isSel ? "6.5" : "4.5"}
                                fill={isSel ? "#2563eb" : "#ffffff"}
                                stroke="#2563eb"
                                strokeWidth="2.5"
                              />
                              <text
                                x={x}
                                y={y - 10}
                                textAnchor="middle"
                                fontSize="9"
                                fontWeight="bold"
                                fill="#1e3a8a"
                              >
                                {m.percentage}%
                              </text>
                            </>
                          )}
                          <text
                            x={x}
                            y="168"
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight={isSel ? "extrabold" : "bold"}
                            fill={isSel ? "#2563eb" : "#475569"}
                          >
                            {m.short}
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

      {/* SELECTED MONTH CALENDAR & DATE-WISE RECORD INSPECTOR */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 1. Visual Monthly Calendar */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <CalendarIcon size={18} className="text-blue-600" />
                {activeMonthObj.full} {year} — Daily Attendance Calendar
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeMonthStat
                  ? `Attendance Rate: ${activeMonthStat.percentage}% (${activeMonthStat.present_count} Present, ${activeMonthStat.absent_count} Absent, ${activeMonthStat.late_count} Late)`
                  : `No school attendance records logged for ${activeMonthObj.full} ${year}`}
              </p>
            </div>

            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="border border-slate-300 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-800"
            >
              {MONTHS.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.full} {year}
                </option>
              ))}
            </select>
          </div>

          {/* Calendar Legend */}
          <div className="flex flex-wrap gap-4 text-xs font-semibold mb-4">
            <span className="flex items-center gap-1.5 text-emerald-700">
              <span className="w-3 h-3 rounded bg-emerald-500 inline-block"></span> Present
            </span>
            <span className="flex items-center gap-1.5 text-rose-700">
              <span className="w-3 h-3 rounded bg-rose-500 inline-block"></span> Absent
            </span>
            <span className="flex items-center gap-1.5 text-amber-700">
              <span className="w-3 h-3 rounded bg-amber-400 inline-block"></span> Late
            </span>
            <span className="flex items-center gap-1.5 text-slate-500">
              <span className="w-3 h-3 rounded bg-slate-200 inline-block"></span> Holiday / Weekend
            </span>
          </div>

          {/* Days of Week Header */}
          <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-slate-400 mb-2">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div className="text-rose-400">Fri</div>
            <div className="text-rose-400">Sat</div>
          </div>

          {/* Calendar Days Grid */}
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-14 rounded-xl bg-slate-50/50" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const dateStr = `${year}-${selectedMonth}-${String(dayNum).padStart(2, "0")}`;
              const st = recordByDate[dateStr];

              let cardStyle = "bg-slate-100 text-slate-400 border-slate-200";
              let badge = "Off";
              if (st === "PRESENT") {
                cardStyle = "bg-emerald-50 text-emerald-800 border-emerald-300";
                badge = "Present";
              } else if (st === "ABSENT") {
                cardStyle = "bg-rose-50 text-rose-800 border-rose-300";
                badge = "Absent";
              } else if (st === "LATE") {
                cardStyle = "bg-amber-50 text-amber-800 border-amber-300";
                badge = "Late";
              }

              return (
                <div
                  key={dateStr}
                  className={`h-14 rounded-xl border p-1.5 flex flex-col justify-between transition ${cardStyle}`}
                >
                  <span className="text-xs font-extrabold">{dayNum}</span>
                  <span className="text-[10px] font-bold self-end">{badge}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. Date-by-Date Status Log */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col">
          <div className="flex justify-between items-center gap-2 mb-4">
            <h3 className="text-base font-bold text-slate-800">
              {activeMonthObj.full} Date Log
            </h3>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-slate-200 px-2.5 py-1 rounded-lg text-xs font-bold text-slate-700"
            >
              <option value="ALL">All ({dailyRecords.length})</option>
              <option value="PRESENT">
                Present ({dailyRecords.filter((r) => r.status === "PRESENT").length})
              </option>
              <option value="ABSENT">
                Absent ({dailyRecords.filter((r) => r.status === "ABSENT").length})
              </option>
              <option value="LATE">
                Late ({dailyRecords.filter((r) => r.status === "LATE").length})
              </option>
            </select>
          </div>

          <div className="overflow-y-auto max-h-[380px] divide-y divide-slate-100 text-xs">
            {loading ? (
              <div className="py-8 text-center text-slate-400">Loading dates...</div>
            ) : filteredDailyList.length === 0 ? (
              <div className="py-8 text-center text-slate-400">
                No records found for this filter.
              </div>
            ) : (
              filteredDailyList.map((item) => {
                const dayName = new Date(item.date).toLocaleDateString("en-US", {
                  weekday: "short",
                });
                return (
                  <div key={item.id} className="py-2.5 flex justify-between items-center">
                    <div>
                      <span className="font-mono font-bold text-slate-800">{item.date}</span>
                      <span className="text-slate-400 ml-2">({dayName})</span>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-extrabold text-[11px] ${
                        item.status === "PRESENT"
                          ? "bg-emerald-100 text-emerald-800"
                          : item.status === "ABSENT"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
