import React from "react";
import { NavLink, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  CalendarDays,
  FileSpreadsheet,
  BookOpen,
  DollarSign,
  Award,
  Bell as BellIcon,
  Library as LibraryIcon,
  UserCheck,
  LogOut,
} from "lucide-react";

export default function Sidebar() {
  const { user, logout } = useAuth();
  const role = user?.role;

  const links = [
    {
      name: "Dashboard",
      path: "/dashboard",
      icon: LayoutDashboard,
      roles: [
        "SUPER_ADMIN",
        "ADMIN",
        "TEACHER",
        "STUDENT",
        "PARENT",
        "ACCOUNTANT",
        "LIBRARIAN",
      ],
    },
    {
      name: "Students & TC",
      path: "/students",
      icon: Users,
      roles: ["SUPER_ADMIN", "ADMIN", "TEACHER"],
    },
    {
      name: "My Attendance",
      path: "/my-attendance",
      icon: CalendarCheck,
      roles: ["STUDENT"],
    },
    {
      name: "Attendance",
      path: "/attendance",
      icon: CalendarCheck,
      roles: ["SUPER_ADMIN", "ADMIN", "TEACHER"],
    },
    {
      name: "Class Routine",
      path: "/routines",
      icon: CalendarDays,
      roles: ["SUPER_ADMIN", "ADMIN", "TEACHER", "STUDENT"],
    },
    {
      name: role === "STUDENT" ? "My Results & Rank" : "Exams & Merit List",
      path: "/exams",
      icon: FileSpreadsheet,
      roles: ["SUPER_ADMIN", "ADMIN", "TEACHER", "STUDENT"],
    },
    {
      name: "Assignments",
      path: "/assignments",
      icon: BookOpen,
      roles: ["SUPER_ADMIN", "ADMIN", "TEACHER", "STUDENT"],
    },
    {
      name: role === "STUDENT" ? "My Fee & Dues" : "Fee & Invoices",
      path: "/fees",
      icon: DollarSign,
      roles: ["SUPER_ADMIN", "ADMIN", "ACCOUNTANT", "STUDENT", "PARENT"],
    },
    {
      name: "Certificates & Docs",
      path: "/certificates",
      icon: Award,
      roles: ["SUPER_ADMIN", "ADMIN", "TEACHER", "STUDENT"],
    },
    {
      name: "Notices",
      path: "/notices",
      icon: BellIcon,
      roles: [
        "SUPER_ADMIN",
        "ADMIN",
        "TEACHER",
        "STUDENT",
        "PARENT",
        "ACCOUNTANT",
        "LIBRARIAN",
      ],
    },
    {
      name: "Library",
      path: "/library",
      icon: LibraryIcon,
      roles: ["SUPER_ADMIN", "ADMIN", "LIBRARIAN", "STUDENT", "TEACHER"],
    },
    {
      name: "My Profile & Password",
      path: "/profile",
      icon: UserCheck,
      roles: [
        "SUPER_ADMIN",
        "ADMIN",
        "TEACHER",
        "STUDENT",
        "PARENT",
        "ACCOUNTANT",
        "LIBRARIAN",
      ],
    },
  ];

  const allowedLinks = links.filter(
    (link) => role && link.roles.includes(role),
  );

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 min-h-screen flex flex-col justify-between shrink-0 print:hidden">
      <div>
        <div className="p-6 border-b border-slate-800">
          <h2 className="text-xl font-bold text-white tracking-wide">
            EduManage
          </h2>
          <span className="text-xs bg-blue-600/20 text-blue-400 px-2 py-0.5 rounded font-mono mt-1 inline-block">
            {role || "USER"} PORTAL
          </span>
        </div>

        <nav className="p-4 space-y-1">
          {allowedLinks.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? "bg-blue-600 text-white font-semibold"
                      : "hover:bg-slate-800 hover:text-white text-slate-400"
                  }`
                }
              >
                <Icon size={18} />
                {item.name}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-800">
        <Link
          to="/profile"
          className="flex items-center gap-3 px-3 py-2 mb-2 rounded-lg hover:bg-slate-800 transition"
        >
          <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold text-xs shrink-0">
            {user?.name?.charAt(0) || "U"}
          </div>
          <div className="truncate">
            <p className="text-sm font-medium text-white truncate">
              {user?.name || "User"}
            </p>
            <p className="text-xs text-slate-400 truncate">
              Change Password / Profile
            </p>
          </div>
        </Link>
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2 text-sm text-rose-400 hover:bg-rose-500/10 rounded-lg transition"
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
