'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Eye, EyeOff, ArrowLeft, Lock, Mail, AlertCircle, UserCheck, Shield } from 'lucide-react';
import { DEMO_CREDENTIALS, findUserForLogin, DemoUser } from '@/lib/auth';

export default function LoginPage() {
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [cpEmail, setCpEmail] = useState('');
  const [cpCurrent, setCpCurrent] = useState('');
  const [cpNew, setCpNew] = useState('');
  const [cpMsg, setCpMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'sales' | 'admin'>('sales');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const authResult = findUserForLogin(email, password);

    if (authResult.user) {
      const matchedUser = authResult.user;
      // Save user session
      localStorage.setItem('crm_user', JSON.stringify(matchedUser));
      // Redirect to user's assigned route
      router.push(matchedUser.redirectRoute);
    } else {
      setError(authResult.error || 'Invalid email or password');
    }
  };

  const salesUsers = DEMO_CREDENTIALS.filter((u) => u.role === 'SALES');
  const adminAndPortals = DEMO_CREDENTIALS.filter((u) => u.role !== 'SALES');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-center items-center px-4 py-8 relative overflow-hidden">
      {/* Background ambient gradient blur */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-400/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-emerald-400/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header Navigation */}
      <div className="w-full max-w-lg mb-4 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-blue-600 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
          Enterprise Access Control
        </span>
      </div>

      {/* Main Login Card */}
      <div className="w-full max-w-lg bg-white border border-slate-200 p-6 sm:p-8 space-y-6 shadow-2xl relative z-10 rounded-2xl">
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-3">
            <img
              src="/logo.png"
              alt="MapOut Logo"
              className="h-12 w-auto object-contain"
            />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Portal Authentication</h1>
          <p className="text-xs text-slate-500 font-medium">
            Sign in to access your designated role portal and personalized sales workspace.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
              <input
                type="email"
                placeholder="rajesh@crm.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition font-medium"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">Password</label>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition font-medium"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 transition"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition transform active:scale-[0.98] mt-2 flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" /> Sign In to Portal
          </button>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => {
                setCpEmail(email);
                setCpCurrent('');
                setCpNew('');
                setCpMsg(null);
                setIsChangePasswordOpen(true);
              }}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
            >
              Change Password
            </button>
          </div>
        </form>

        {isChangePasswordOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Change Password</h2>
                <button
                  type="button"
                  onClick={() => setIsChangePasswordOpen(false)}
                  className="text-slate-400 hover:text-slate-600 text-sm font-bold"
                >
                  ✕
                </button>
              </div>
              {cpMsg && (
                <div
                  className={`p-2.5 rounded-lg text-xs font-medium ${
                    cpMsg.type === 'success'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-red-50 text-red-700 border border-red-200'
                  }`}
                >
                  {cpMsg.text}
                </div>
              )}
              <div className="space-y-3">
                <input
                  type="email"
                  value={cpEmail}
                  onChange={(e) => setCpEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
                <input
                  type="password"
                  value={cpCurrent}
                  onChange={(e) => setCpCurrent(e.target.value)}
                  placeholder="Current password"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
                <input
                  type="password"
                  value={cpNew}
                  onChange={(e) => setCpNew(e.target.value)}
                  placeholder="New password"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsChangePasswordOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const { user, error: loginErr } = findUserForLogin(cpEmail.trim(), cpCurrent);
                    if (!user) {
                      setCpMsg({ type: 'error', text: loginErr || 'Invalid email or current password.' });
                      return;
                    }
                    if (!cpNew.trim()) {
                      setCpMsg({ type: 'error', text: 'Please enter a new password.' });
                      return;
                    }
                    user.password = cpNew;
                    try {
                      const stored = JSON.parse(localStorage.getItem('admin_managed_users_v1') || '[]');
                      const idx = stored.findIndex((u: any) => u.email?.toLowerCase() === user.email.toLowerCase());
                      if (idx >= 0) stored[idx].password = cpNew;
                      else stored.push({ ...user, password: cpNew });
                      localStorage.setItem('admin_managed_users_v1', JSON.stringify(stored));
                    } catch {}
                    setCpMsg({ type: 'success', text: 'Password updated! You can now sign in.' });
                    setPassword(cpNew);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                >
                  Update Password
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
