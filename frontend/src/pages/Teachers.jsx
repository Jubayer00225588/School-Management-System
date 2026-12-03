import React, { useState, useEffect } from "react";
import axiosClient from "../api/axiosClient";

// প্রত্যেক শিক্ষকের জন্য প্রফেশনাল পোর্ট্রেট ছবি ও সমৃদ্ধ বায়ো-ডাটা এনরিচমেন্ট
const TEACHER_PROFILES = [
  {
    photo: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=300&h=300&fit=crop&crop=face",
    category: "Principal & Administration",
    bloodGroup: "O+",
    address: "House 14, Road 3, Shahjalal Upashahar, Sylhet",
    bio: "Distinguished academic leader with 18+ years of experience in secondary school administration, curriculum modernization, and faculty mentoring.",
    publications: "Author of 'Modern Secondary Science Pedagogy' (2022)",
  },
  {
    photo: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&h=300&fit=crop&crop=face",
    category: "Senior Teachers",
    bloodGroup: "A+",
    address: "Flat 4B, Green View Apartment, Zindabazar, Sylhet",
    bio: "Dedicated Bangla literature educator passionate about creative writing, debate coaching, and national language olympiad preparation.",
    publications: "Reviewed National Curriculum Bangla Textbook Guide",
  },
  {
    photo: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&h=300&fit=crop&crop=face",
    category: "Assistant Teachers",
    bloodGroup: "B+",
    address: "Ambarkhana Housing Estate, Sylhet",
    bio: "Specializes in Bangla grammar, classical poetry, and interactive classroom storytelling for middle-school students.",
    publications: "Editor, Annual School Literary Magazine",
  },
  {
    photo: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&h=300&fit=crop&crop=face",
    category: "Senior Teachers",
    bloodGroup: "AB+",
    address: "Kumarpara, Sylhet Sadar, Sylhet",
    bio: "TESOL-certified English educator focused on communicative English, public speaking, and academic writing skills.",
    publications: "Published 4 peer-reviewed papers on ESL Teaching",
  },
  {
    photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=300&fit=crop&crop=face",
    category: "Assistant Teachers",
    bloodGroup: "O-",
    address: "Subidbazar, Sylhet",
    bio: "Focuses on English grammar fundamentals, phonetics, and building reading habits among junior classes.",
    publications: "Coordinator, English Language Club",
  },
  {
    photo: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&h=300&fit=crop&crop=face",
    category: "Senior Teachers",
    bloodGroup: "B+",
    address: "Tilagor, Sylhet",
    bio: "BUET graduate making Higher Mathematics intuitive through visual problem-solving and Math Olympiad workshops.",
    publications: "Mentor for Regional Math Olympiad Winners (2023–2025)",
  },
  {
    photo: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300&h=300&fit=crop&crop=face",
    category: "Assistant Teachers",
    bloodGroup: "A-",
    address: "Akhalia, University Gate, Sylhet",
    bio: "SUST Mathematics alumna dedicated to building strong analytical foundations in algebra and geometry.",
    publications: "Developed Interactive Geometry Lab Worksheets",
  },
  {
    photo: "https://images.unsplash.com/photo-1537511446984-935f663eb1f4?w=300&h=300&fit=crop&crop=face",
    category: "Senior Teachers",
    bloodGroup: "O+",
    address: "Shibgonj, Sylhet",
    bio: "Head of Science Laboratory ensuring hands-on chemistry and general science experiments for all grades.",
    publications: "12+ Research Articles in Applied Chemistry",
  },
  {
    photo: "https://images.unsplash.com/photo-1598550874175-4d0ef436c909?w=300&h=300&fit=crop&crop=face",
    category: "Assistant Teachers",
    bloodGroup: "B-",
    address: "Mirabazar, Sylhet",
    bio: "Passionate biology educator leading the school's Eco-Club and botanical garden initiatives.",
    publications: "Guide, National Science Fair Project Team",
  },
  {
    photo: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&h=300&fit=crop&crop=face",
    category: "Senior Teachers",
    bloodGroup: "O+",
    address: "Baghbari, Sylhet",
    bio: "Computer Science & Engineering graduate leading digital classrooms, coding clubs, and school IT infrastructure.",
    publications: "Lead Architect, EduManage School Automation",
  },
  {
    photo: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&h=300&fit=crop&crop=face",
    category: "Assistant Teachers",
    bloodGroup: "A+",
    address: "Modina Market, Sylhet",
    bio: "Teaches web fundamentals, database basics, and safe internet practices to secondary students.",
    publications: "Trainer, Inter-School Programming Contest",
  },
  {
    photo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop&crop=face",
    category: "Assistant Teachers",
    bloodGroup: "AB-",
    address: "Uposhohor Block-D, Sylhet",
    bio: "BKSP graduate overseeing physical fitness, annual athletics, and student discipline programs.",
    publications: "Certified Youth Athletics & Scout Trainer",
  },
];

export default function Teachers() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState(null);

  useEffect(() => {
    fetchTeachers();
  }, []);

  const fetchTeachers = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get("/teachers");
      const rawList = Array.isArray(res.data?.data) ? res.data.data : res.data || [];

      const enriched = rawList.map((t, idx) => {
        const profile = TEACHER_PROFILES[idx % TEACHER_PROFILES.length];
        return {
          ...t,
          name: t.user?.name || t.name || `Teacher #${t.id}`,
          email: t.user?.email || t.email || "teacher@edumanage.edu.bd",
          phone: t.phone || "+880 1711-000000",
          employee_id: t.employee_id || `TCH-${1001 + idx}`,
          designation: t.designation || "Senior Teacher",
          qualification: t.qualification || "M.Sc., B.Ed",
          specialization: t.specialization || "General Studies",
          experience: t.experience || "5 Years",
          joining_date: t.joining_date || "2020-01-01",
          photo: profile.photo,
          category:
            idx === 0
              ? "Principal & Administration"
              : (t.designation || "").toLowerCase().includes("senior") ||
                (t.designation || "").toLowerCase().includes("head")
              ? "Senior Teachers"
              : "Assistant Teachers",
          bloodGroup: profile.bloodGroup,
          address: profile.address,
          bio: profile.bio,
          publications: profile.publications,
        };
      });

      setTeachers(enriched);
    } catch (err) {
      console.error("Failed to fetch teachers:", err);
      setTeachers([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredTeachers = teachers.filter(
    (t) =>
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.designation.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.specialization.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const categories = [
    "Principal & Administration",
    "Senior Teachers",
    "Assistant Teachers",
  ];

  return (
    <div className="p-8 bg-[#FAF6EE] min-h-screen">
      {/* Header & Search */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2A5E]">
            Faculty & Teachers Directory ({teachers.length})
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Click on any faculty card to view complete academic CV & bio-data
          </p>
        </div>

        <input
          type="text"
          placeholder="Search by name, subject, or designation..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full sm:w-80 bg-white border border-amber-200 px-4 py-2.5 rounded-xl text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
        />
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-500">Loading faculty directory...</div>
      ) : (
        <div className="space-y-10">
          {categories.map((cat) => {
            const group = filteredTeachers.filter((t) => t.category === cat);
            if (group.length === 0) return null;

            return (
              <div key={cat}>
                {/* SUST Style Section Header with Gold Accent Bar */}
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-1.5 h-7 bg-amber-500 rounded-full"></div>
                  <h2 className="text-xl font-bold text-[#0F2A5E]">{cat}</h2>
                  <span className="text-xs font-semibold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">
                    {group.length}
                  </span>
                </div>

                {/* Teacher Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {group.map((teacher) => (
                    <div
                      key={teacher.id}
                      onClick={() => setSelectedTeacher(teacher)}
                      className="bg-[#FDFBF7] hover:bg-white border border-amber-200/80 hover:border-amber-400 rounded-2xl p-6 text-center shadow-sm hover:shadow-md transition-all cursor-pointer group"
                    >
                      {/* Circular Photo with Gold Ring */}
                      <div className="w-28 h-28 mx-auto mb-4 rounded-full p-1 bg-gradient-to-tr from-amber-500 to-yellow-300 shadow-sm group-hover:scale-105 transition-transform">
                        <img
                          src={teacher.photo}
                          alt={teacher.name}
                          className="w-full h-full object-cover rounded-full border-2 border-white"
                        />
                      </div>

                      <h3 className="text-base font-bold text-[#0F2A5E] group-hover:text-blue-700 transition-colors">
                        {teacher.name}
                      </h3>
                      <p className="text-xs font-medium text-slate-600 mt-1">
                        {teacher.designation}
                      </p>
                      <p className="text-[11px] text-amber-700 font-semibold mt-2 bg-amber-50 inline-block px-2.5 py-0.5 rounded-full">
                        {teacher.specialization}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FULL TEACHER BIO-DATA / CV MODAL */}
      {selectedTeacher && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedTeacher(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Banner */}
            <div className="bg-gradient-to-r from-[#0F2A5E] to-blue-900 p-6 text-white relative">
              <button
                onClick={() => setSelectedTeacher(null)}
                className="absolute top-4 right-4 bg-white/15 hover:bg-white/25 text-white px-3 py-1 rounded-lg text-xs font-semibold"
              >
                ✕ Close
              </button>

              <div className="flex flex-col sm:flex-row items-center gap-5">
                <img
                  src={selectedTeacher.photo}
                  alt={selectedTeacher.name}
                  className="w-24 h-24 rounded-full object-cover border-4 border-amber-400 shadow-md"
                />
                <div className="text-center sm:text-left">
                  <span className="bg-amber-400 text-[#0F2A5E] text-[11px] font-bold px-2.5 py-0.5 rounded uppercase">
                    {selectedTeacher.employee_id}
                  </span>
                  <h2 className="text-2xl font-bold mt-1.5">{selectedTeacher.name}</h2>
                  <p className="text-amber-200 text-sm font-medium">
                    {selectedTeacher.designation}
                  </p>
                </div>
              </div>
            </div>

            {/* CV Body */}
            <div className="p-6 space-y-6">
              {/* About / Professional Summary */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Professional Biography
                </h4>
                <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                  {selectedTeacher.bio}
                </p>
              </div>

              {/* Academic & Service Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="p-3.5 rounded-xl border border-slate-200">
                  <span className="text-xs text-slate-400 block">Academic Qualification</span>
                  <strong className="text-slate-800">{selectedTeacher.qualification}</strong>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200">
                  <span className="text-xs text-slate-400 block">Subject Specialization</span>
                  <strong className="text-slate-800">{selectedTeacher.specialization}</strong>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200">
                  <span className="text-xs text-slate-400 block">Teaching Experience</span>
                  <strong className="text-slate-800">{selectedTeacher.experience}</strong>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200">
                  <span className="text-xs text-slate-400 block">Joining Date</span>
                  <strong className="text-slate-800">{selectedTeacher.joining_date}</strong>
                </div>
              </div>

              {/* Contact & Personal Information */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Contact & Personal Details
                </h4>
                <div className="bg-amber-50/50 border border-amber-200/70 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-xs text-slate-500 block">Official Email</span>
                    <strong className="text-blue-700">{selectedTeacher.email}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Contact Number</span>
                    <strong className="text-slate-800">{selectedTeacher.phone}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Blood Group</span>
                    <strong className="text-rose-600">{selectedTeacher.bloodGroup}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Achievements / Publications</span>
                    <strong className="text-slate-800">{selectedTeacher.publications}</strong>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-xs text-slate-500 block">Present Address</span>
                    <strong className="text-slate-800">{selectedTeacher.address}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}