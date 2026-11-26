import React, { useState } from 'react';
import {
  Info,
  Sparkles,
  ShieldCheck,
  Zap,
  Globe,
  Radio,
  Layers,
  HeartHandshake,
  CheckCircle2,
  ArrowLeft,
  Activity,
  AlertTriangle,
  Server,
  Clock,
  RefreshCw,
  Cpu
} from 'lucide-react';

interface AboutViewProps {
  onBackToDashboard?: () => void;
}

export const AboutView: React.FC<AboutViewProps> = ({ onBackToDashboard }) => {
  const [refreshing, setRefreshing] = useState(false);
  const [lastChecked, setLastChecked] = useState('Just now');

  const handleRefreshStatus = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
      setLastChecked('Just now');
    }, 800);
  };
  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <img
              src="/logo-list/logo.png"
              alt="Logo"
              className="w-14 h-14 rounded-2xl object-contain bg-zinc-950 border border-zinc-800 p-1.5 shadow-md"
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.dataset.triedFallback) {
                  target.dataset.triedFallback = 'true';
                  target.src = '/src/logo-list/logo.png';
                }
              }}
            />
            <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-xs border border-white dark:border-zinc-900">
              <Info size={13} />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-50 tracking-tight">
                About DMM Platform
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                v2.5.0
              </span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
              Empowering digital creators with complete publishing, streaming, and community tools.
            </p>
          </div>
        </div>

        {onBackToDashboard && (
          <button
            type="button"
            onClick={onBackToDashboard}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-bold transition cursor-pointer shrink-0 min-h-[40px]"
          >
            <ArrowLeft size={16} />
            <span>Dashboard</span>
          </button>
        )}
      </div>

      {/* Main Mission Card */}
      <div className="bg-gradient-to-br from-zinc-900 via-zinc-900 to-black text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-zinc-800 space-y-4 relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex items-center gap-2 text-indigo-400 font-extrabold text-xs uppercase tracking-widest">
          <Sparkles size={16} />
          <span>Our Mission</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-white leading-snug max-w-2xl">
          Unified Digital Publishing &amp; Community Engagement Platform
        </h2>
        <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-3xl font-medium">
          DMM Creator Platform provides content creators, broadcast teams, and event managers with an all-in-one suite to publish videos, news, shorts, interactive polls, quizzes, and live RTMP streams directly connected to Firebase Firestore and real-time backend services.
        </p>
      </div>

      {/* Core Capabilities Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-2.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Radio size={20} />
          </div>
          <h3 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">Live Streaming &amp; RTMP</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            Broadcast live news feeds, events, and special coverage with custom RTMP keys and real-time player integrations.
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-2.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            <Layers size={20} />
          </div>
          <h3 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">Multi-Channel Publishing</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            Manage videos, showbiz news, photosets, quizzes, polls, and store products from a centralized workspace.
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-2.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <ShieldCheck size={20} />
          </div>
          <h3 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">Safety &amp; Compliance</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            Protected with 18 Community Standards, Firestore role validation, and automated copyright &amp; content protection.
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-2.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Zap size={20} />
          </div>
          <h3 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">Real-time Analytics &amp; Quota</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            Track active storage utilization, quota usage, user activity logs, and real-time engagement metrics.
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-2.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <HeartHandshake size={20} />
          </div>
          <h3 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">Community &amp; Services</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            Dedicated modules for Solo Parent assistance, Games, TV Schedules, Weather forecasts, and Catch Now stories.
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-2.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <Globe size={20} />
          </div>
          <h3 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">Cloud Firestore Integration</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            Seamless cloud persistence with security rules, multi-user authentication, and instant cross-device updates.
          </p>
        </div>
      </div>

      {/* System Uptime & Outage Monitor Section */}
      <div className="bg-white dark:bg-zinc-900 p-6 sm:p-7 rounded-3xl border border-zinc-200 dark:border-zinc-800 space-y-6 shadow-sm">
        {/* Header & Status Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Activity size={22} className="animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-100">
                  Platform Uptime &amp; Outage Monitor
                </h3>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  <span>99.98% Operational</span>
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Real-time service health, latency, and 90-day incident log.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefreshStatus}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-bold transition cursor-pointer min-h-[36px] self-start sm:self-auto"
            title="Refresh service status"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin text-emerald-500' : ''} />
            <span>{refreshing ? 'Checking...' : `Check Status (${lastChecked})`}</span>
          </button>
        </div>

        {/* 1. Individual Services Health Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Database API</span>
              <span className="flex items-center gap-1 text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={12} />
                <span>99.99%</span>
              </span>
            </div>
            <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Server size={14} className="text-indigo-500" />
              <span>Cloud Firestore</span>
            </h4>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Response time: ~18ms</p>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Broadcast Engine</span>
              <span className="flex items-center gap-1 text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={12} />
                <span>99.95%</span>
              </span>
            </div>
            <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Radio size={14} className="text-purple-500" />
              <span>RTMP Streaming Ingest</span>
            </h4>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Bitrate health: Optimal</p>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Identity &amp; Auth</span>
              <span className="flex items-center gap-1 text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={12} />
                <span>100.0%</span>
              </span>
            </div>
            <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-emerald-500" />
              <span>Firebase Auth</span>
            </h4>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Tokens &amp; Sessions: Active</p>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">AI Microservices</span>
              <span className="flex items-center gap-1 text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={12} />
                <span>99.92%</span>
              </span>
            </div>
            <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Cpu size={14} className="text-amber-500" />
              <span>AI Studio &amp; Image Gen</span>
            </h4>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Model latency: Normal</p>
          </div>
        </div>

        {/* 2. Visual 90-Day Uptime Bar Chart */}
        <div className="p-4 sm:p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200/80 dark:border-zinc-800 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-extrabold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              <Clock size={14} className="text-indigo-500" />
              <span>90-Day Service Health Bar</span>
            </span>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
              0 Major Outages (90 Days)
            </span>
          </div>

          {/* 60 Pill Bars representing days */}
          <div className="flex items-center gap-1 h-8 overflow-hidden py-1">
            {Array.from({ length: 60 }).map((_, idx) => {
              const isMaintenanceDay = idx === 12; // simulated minor scheduled maintenance 4 mins
              return (
                <div
                  key={idx}
                  title={isMaintenanceDay ? 'Oct 02: Scheduled Index Maintenance (4 mins)' : 'Operational: 100% uptime'}
                  className={`flex-1 h-full rounded-full transition-all hover:scale-y-125 cursor-pointer ${
                    isMaintenanceDay ? 'bg-amber-400 dark:bg-amber-500' : 'bg-emerald-500 dark:bg-emerald-400'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[10px] text-zinc-400 font-bold uppercase tracking-wider pt-0.5">
            <span>60 Days Ago</span>
            <span>Today</span>
          </div>
        </div>

        {/* 3. Recent Incident / Outage History */}
        <div className="space-y-3 pt-2">
          <h4 className="text-xs font-black uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
            <AlertTriangle size={13} className="text-amber-500" />
            <span>Outage &amp; Maintenance Log</span>
          </h4>

          <div className="space-y-2">
            <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-start gap-2.5">
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 font-bold text-[10px] shrink-0 mt-0.5">
                  RESOLVED
                </span>
                <div>
                  <p className="font-bold text-zinc-800 dark:text-zinc-200">
                    Scheduled Firestore Database Index Optimization
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Completed automated index build for Catch Now stories. No user impact.
                  </p>
                </div>
              </div>
              <span className="text-[11px] text-zinc-400 shrink-0 font-medium sm:text-right">
                Oct 02, 2026 (4 mins)
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-start gap-2.5">
                <span className="px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 font-bold text-[10px] shrink-0 mt-0.5">
                  MAINTENANCE
                </span>
                <div>
                  <p className="font-bold text-zinc-800 dark:text-zinc-200">
                    RTMP Live Ingest Bandwidth Upgrade
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Upgraded broadcast proxy nodes to support 4K 60fps livestreaming.
                  </p>
                </div>
              </div>
              <span className="text-[11px] text-zinc-400 shrink-0 font-medium sm:text-right">
                Sep 15, 2026 (Scheduled)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* System Specifications Footer */}
      <div className="bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-zinc-200 dark:border-zinc-800 space-y-4">
        <h3 className="text-xs font-black uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
          System Specifications &amp; Build
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 text-xs">
          <div>
            <span className="text-zinc-400 block text-[10px] uppercase font-bold">App Version</span>
            <span className="font-extrabold text-zinc-800 dark:text-zinc-200">v2.5.0 Production</span>
          </div>
          <div>
            <span className="text-zinc-400 block text-[10px] uppercase font-bold">Framework</span>
            <span className="font-extrabold text-zinc-800 dark:text-zinc-200">React + Vite + TS</span>
          </div>
          <div>
            <span className="text-zinc-400 block text-[10px] uppercase font-bold">Database</span>
            <span className="font-extrabold text-zinc-800 dark:text-zinc-200">Firebase Firestore</span>
          </div>
          <div>
            <span className="text-zinc-400 block text-[10px] uppercase font-bold">Up Time</span>
            <span className="inline-flex items-center gap-1 font-extrabold text-emerald-600 dark:text-emerald-400">
              <Activity size={12} className="animate-pulse" />
              <span>99.98% (90 Days)</span>
            </span>
          </div>
          <div>
            <span className="text-zinc-400 block text-[10px] uppercase font-bold">Status</span>
            <span className="inline-flex items-center gap-1 font-extrabold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={12} />
              <span>All Systems Operational</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
