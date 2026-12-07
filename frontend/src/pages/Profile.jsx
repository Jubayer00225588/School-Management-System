import React, { useState, useEffect } from "react";
import axiosClient from "../api/axiosClient";
import { UserCheck, Lock, ShieldCheck, KeyRound, Mail, Hash, Phone } from "lucide-react";

export default function Profile() {
  const [portalData, setPortalData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [pwdForm, setPwdForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    axiosClient
      .get("/portal/me")
      .then((res) => setPortalData(res.data?.data || null))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.new_password !== pwdForm.confirm_password) {
      alert("New password and confirm password do not match!");
      return;
    }
    setSavingPwd(true);
    try {
      await axiosClient.post("/portal/change-password", {
        current_password: pwdForm.current_password,
        new_password: pwdForm.new_password,
      });
      alert("Password updated successfully! Use your new password on next login.");
      setPwdForm({ current_password: "", new_password: "", confirm_password: "" });
    } catch (err) {
      alert(err.response?.data?.message || "Failed to change password");
    } finally {
      setSavingPwd(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-slate-500">Loading profile details...</div>;
  }

  const user = portalData?.user || {};
  const student = portalData?.student;
  const teacher = portalData?.teacher;

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
          <UserCheck className="text-blue-600" size={26} />
          My Account Profile & Security
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          View your verified academic/staff identity and update your login password
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-5xl">
        {/* Identity Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="bg-[#0F2A5E] p-6 text-white flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-400 text-[#0F2A5E] font-extrabold text-xl flex items-center justify-center">
              {user.name?.charAt(0) || "U"}
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider bg-white/15 px-2.5 py-0.5 rounded-full">
                {user.role} PORTAL
              </span>
              <h2 className="text-xl font-bold mt-1">{user.name}</h2>
              <p className="text-xs text-blue-200 flex items-center gap-1 mt-0.5">
                <Mail size={12} /> {user.email}
              </p>
            </div>
          </div>

          <div className="p-6 space-y-3 text-sm">
            {student && (
              <>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Hash size={14} /> Login Admission No:
                  </span>
                  <strong className="font-mono text-blue-700">{student.admission_no}</strong>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Class & Section:</span>
                  <strong className="text-slate-800">
                    {student.class_name} ({student.section_name})
                  </strong>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Class Roll No:</span>
                  <strong className="text-slate-800">#{student.roll_no}</strong>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Guardian Name:</span>
                  <span className="font-semibold text-slate-700">{student.guardian_name || "N/A"}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Phone size={14} /> Guardian Phone:
                  </span>
                  <span className="font-semibold text-slate-700">{student.guardian_phone || "N/A"}</span>
                </div>
              </>
            )}

            {teacher && (
              <>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Employee ID:</span>
                  <strong className="font-mono text-blue-700">{teacher.employee_id}</strong>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Designation:</span>
                  <strong className="text-slate-800">{teacher.designation}</strong>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Specialization:</span>
                  <span className="font-semibold text-slate-700">{teacher.specialization}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-slate-500">Weekly Teaching Load:</span>
                  <span className="font-bold text-emerald-700">{portalData.weekly_periods} Periods / Week</span>
                </div>
              </>
            )}

            {!student && !teacher && (
              <div className="py-4 text-slate-600">
                Administrative System Account • Status: <strong className="text-emerald-600">{user.status}</strong>
              </div>
            )}
          </div>
        </div>

        {/* Change Password Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="p-2.5 rounded-xl bg-amber-100 text-amber-700">
              <KeyRound size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">Change Account Password</h3>
              <p className="text-xs text-slate-500">
                Default initial password is <code className="bg-slate-100 px-1.5 py-0.5 rounded font-bold">12345</code>. Change it anytime for security.
              </p>
            </div>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-4 text-sm">
            <div>
              <label className="text-xs font-bold text-slate-600">Current Password *</label>
              <input
                required
                type="password"
                placeholder="Enter current password (e.g., 12345)"
                value={pwdForm.current_password}
                onChange={(e) => setPwdForm({ ...pwdForm, current_password: e.target.value })}
                className="w-full border p-2.5 rounded-xl mt-1"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600">New Password *</label>
              <input
                required
                type="password"
                minLength={4}
                placeholder="Enter new password"
                value={pwdForm.new_password}
                onChange={(e) => setPwdForm({ ...pwdForm, new_password: e.target.value })}
                className="w-full border p-2.5 rounded-xl mt-1"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600">Confirm New Password *</label>
              <input
                required
                type="password"
                minLength={4}
                placeholder="Re-type new password"
                value={pwdForm.confirm_password}
                onChange={(e) => setPwdForm({ ...pwdForm, confirm_password: e.target.value })}
                className="w-full border p-2.5 rounded-xl mt-1"
              />
            </div>

            <button
              type="submit"
              disabled={savingPwd}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 transition"
            >
              <Lock size={15} /> {savingPwd ? "Updating Password..." : "Update Password"}
            </button>
          </form>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
            <span>
              {student
                ? `Login ID: Admission No (${student.admission_no})`
                : `Login ID: Email (${user.email})`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
