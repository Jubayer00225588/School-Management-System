import React, { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';

export default function Library() {
  const [books, setBooks] = useState([]);
  const [issues, setIssues] = useState([]);
  const [activeTab, setActiveTab] = useState('catalog'); // 'catalog' or 'issued'
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activeTab === 'catalog') {
      fetchBooks();
    } else {
      fetchIssuedBooks();
    }
  }, [activeTab, search]);

  const fetchBooks = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get(`/library/books?search=${search}`);
      setBooks(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchIssuedBooks = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/library/issues');
      setIssues(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleReturnBook = async (issueId) => {
    const returnDate = new Date().toISOString().split('T')[0];
    try {
      await axiosClient.put(`/library/issues/${issueId}/return`, {
        return_date: returnDate,
        fine_amount: 0,
      });
      alert('Book marked as returned!');
      fetchIssuedBooks();
    } catch (err) {
      alert(err.response?.data?.message || 'Return failed');
    }
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Library Management</h1>
          <p className="text-sm text-slate-500">Track book catalog, stock availability and active loans</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('catalog')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
              activeTab === 'catalog' ? 'bg-blue-600 text-white shadow-sm' : 'bg-white border text-slate-700'
            }`}
          >
            Book Catalog
          </button>
          <button
            onClick={() => setActiveTab('issued')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
              activeTab === 'issued' ? 'bg-blue-600 text-white shadow-sm' : 'bg-white border text-slate-700'
            }`}
          >
            Issued Books
          </button>
        </div>
      </div>

      {activeTab === 'catalog' && (
        <>
          <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-6">
            <input
              type="text"
              placeholder="Search by title, author, or ISBN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-slate-600">
                  <th className="p-4">Title</th>
                  <th className="p-4">Author</th>
                  <th className="p-4">ISBN</th>
                  <th className="p-4">Shelf No</th>
                  <th className="p-4 text-center">Available / Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {books.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="p-4 font-semibold text-slate-800">{b.title}</td>
                    <td className="p-4 text-slate-600">{b.author}</td>
                    <td className="p-4 font-mono text-xs text-slate-500">{b.isbn}</td>
                    <td className="p-4 text-slate-600">{b.shelf_number || 'N/A'}</td>
                    <td className="p-4 text-center">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${
                        b.available > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}>
                        {b.available} / {b.quantity}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeTab === 'issued' && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-600">
                <th className="p-4">Book Title</th>
                <th className="p-4">Student</th>
                <th className="p-4">Issue Date</th>
                <th className="p-4">Due Date</th>
                <th className="p-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {issues.length === 0 ? (
                <tr><td colSpan="5" className="text-center p-6 text-slate-400">No active book loans.</td></tr>
              ) : (
                issues.map((issue) => (
                  <tr key={issue.id} className="hover:bg-slate-50">
                    <td className="p-4 font-medium text-slate-800">{issue.book?.title}</td>
                    <td className="p-4 text-slate-600">{issue.student?.user?.name}</td>
                    <td className="p-4 text-slate-500">{issue.issue_date}</td>
                    <td className="p-4 text-rose-600 font-semibold">{issue.due_date}</td>
                    <td className="p-4 text-center">
                      <button
                        onClick={() => handleReturnBook(issue.id)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm"
                      >
                        Accept Return
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}