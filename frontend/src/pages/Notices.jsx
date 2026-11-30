import React, { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';

export default function Notices() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotices();
  }, []);

  const fetchNotices = async () => {
    try {
      const res = await axiosClient.get('/notices');
      setNotices(res.data.data || res.data || []);
    } catch (err) {
      console.error('Failed to fetch notices:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Notice Board</h1>
        <p className="text-sm text-slate-500">Official circulars, exam dates, and announcements</p>
      </div>

      {loading ? (
        <p className="text-slate-500">Loading notices...</p>
      ) : notices.length === 0 ? (
        <div className="bg-white p-6 rounded-xl border border-slate-200 text-center text-slate-400">
          No notices found.
        </div>
      ) : (
        <div className="grid gap-4">
          {notices.map((n) => (
            <div key={n.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-lg font-bold text-slate-800">{n.title}</h3>
                <span className="text-xs font-semibold px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full">
                  Target: {n.target_audience || 'ALL'}
                </span>
              </div>
              <p className="text-slate-600 text-sm whitespace-pre-line mb-3">{n.content}</p>
              <div className="text-xs text-slate-400 font-mono">
                Published: {n.published_date || new Date(n.created_at).toLocaleDateString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}