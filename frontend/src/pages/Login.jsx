import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await login(identifier.trim(), password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    }
  };

  return (
    <div className="flex h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-lg border border-slate-200">
        <div className="text-center mb-6">
          <span className="bg-blue-50 text-blue-700 text-xs font-extrabold px-3 py-1 rounded-full uppercase">
            EduManage School Portal
          </span>
          <h2 className="text-2xl font-bold text-slate-800 mt-2">Sign In to Your Portal</h2>
          <p className="text-xs text-slate-500 mt-1">
            Students login with <strong>Admission No</strong> • Teachers & Admin login with <strong>Email</strong>
          </p>
        </div>
        
        {error && (
          <div className="p-3 mb-4 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
            {error}
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
              Student Admission No OR Teacher/Admin Email
            </label>
            <input
              type="text"
              placeholder="e.g. 60101 or farhana.bangla@edumanage.edu.bd"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="mt-1 w-full px-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
              Password
            </label>
            <input
              type="password"
              placeholder="Default for Students & Teachers: 12345"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full px-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm"
              required
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow transition duration-200 text-sm"
          >
            Sign In to Portal
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
          <div><strong>Student Demo:</strong> Admission No <code className="bg-slate-100 px-1 rounded">60101</code> | Password: <code className="bg-slate-100 px-1 rounded">12345</code></div>
          <div><strong>Teacher Demo:</strong> Email <code className="bg-slate-100 px-1 rounded">farhana.bangla@edumanage.edu.bd</code> | Password: <code className="bg-slate-100 px-1 rounded">12345</code></div>
        </div>
      </div>
    </div>
  );
}
