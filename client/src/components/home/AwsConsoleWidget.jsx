import React, { useState, useEffect } from 'react';
import {
  Terminal,
  Search,
  Bell,
  Globe,
  Cpu,
  Server,
  ShieldCheck,
  CheckCircle2,
  Activity,
  Layers,
  ChevronRight,
  Maximize2,
  Minus,
  Square,
  Sparkles,
  Zap,
  Award
} from 'lucide-react';

// Official AWS Smile Glyph
const AwsLogoMark = ({ className = 'h-4 w-auto' }) => (
  <svg
    viewBox="0 0 300.73 179.82"
    className={className}
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    aria-label="AWS"
  >
    <path d="M84.74 65.27C84.74 69.01 85.12 71.98 85.88 74.19 86.64 76.41 87.72 78.8 89.12 81.37 89.58 82.19 89.82 82.94 89.82 83.64 89.82 84.69 89.18 85.68 87.89 86.62L81.59 90.82C80.66 91.4 79.78 91.7 78.97 91.7 77.92 91.7 76.93 91.24 76 90.3 74.6 88.9 73.4 87.35 72.41 85.66 71.42 83.97 70.4 82.02 69.35 79.8 61.53 89.02 51.73 93.63 39.95 93.63 31.55 93.63 24.9 91.24 20 86.45 15.1 81.67 12.65 75.25 12.65 67.2 12.65 58.69 15.68 51.83 21.75 46.64 27.81 41.45 35.98 38.85 46.25 38.85 49.63 38.85 53.16 39.11 56.84 39.64 60.52 40.17 64.34 40.9 68.3 41.83L68.3 34.48C68.3 26.9 66.72 21.56 63.58 18.47 60.43 15.38 55 13.83 47.3 13.83 43.8 13.83 40.21 14.27 36.54 15.14 32.87 16.02 29.28 17.15 25.78 18.55 24.15 19.25 22.98 19.69 22.28 19.86 21.58 20.03 21.06 20.12 20.71 20.12 19.31 20.12 18.61 19.07 18.61 16.97L18.61 12.07C18.61 10.44 18.84 9.27 19.31 8.57 19.77 7.87 20.71 7.17 22.11 6.47 25.61 4.72 29.81 3.21 34.71 1.92 39.61 0.64 44.8-0.01 50.28-0.01 62.18-0.01 70.9 2.7 76.44 8.13 81.98 13.55 84.75 21.75 84.75 32.72L84.75 65.27ZM44.14 80.5C47.41 80.5 50.85 79.89 54.47 78.66 58.09 77.44 61.23 75.31 63.92 72.27 65.55 70.41 66.69 68.27 67.33 65.88 67.97 63.49 68.29 60.6 68.29 57.22L68.29 53.02C65.37 52.32 62.31 51.77 59.1 51.36 55.89 50.95 52.77 50.75 49.74 50.75 43.09 50.75 38.13 52.09 34.86 54.77 31.59 57.46 29.96 61.31 29.96 66.32 29.96 70.99 31.19 74.52 33.63 76.91 36.08 79.3 39.58 80.5 44.13 80.5ZM124.47 91.35C122.72 91.35 121.43 91.03 120.62 90.39 119.8 89.75 119.1 88.44 118.52 86.45L95.07 9.1C94.48 7.12 94.2 5.77 94.2 5.08 94.2 3.45 95.01 2.63 96.65 2.63L106.45 2.63C108.31 2.63 109.63 2.95 110.39 3.59 111.15 4.23 111.82 5.55 112.4 7.53L129.2 73.68 144.77 7.53C145.23 5.55 145.88 4.24 146.7 3.59 147.51 2.95 148.86 2.63 150.72 2.63L158.77 2.63C160.64 2.63 161.98 2.95 162.8 3.59 163.61 4.23 164.26 5.55 164.72 7.53L180.47 74.56 197.79 7.52C198.37 5.54 199.04 4.23 199.8 3.58 200.56 2.94 201.87 2.62 203.74 2.62L213.01 2.62C214.64 2.62 215.46 3.44 215.46 5.07 215.46 5.54 215.4 6.06 215.29 6.64 215.17 7.23 214.94 8.04 214.59 9.09L190.44 86.44C189.85 88.43 189.15 89.74 188.34 90.38 187.52 91.02 186.24 91.34 184.49 91.34L175.91 91.34C174.04 91.34 172.7 90.99 171.88 90.29 171.06 89.59 170.42 88.25 169.96 86.26L154.38 21.86 138.98 86.26C138.51 88.25 137.87 89.59 137.06 90.29 136.24 90.99 134.9 91.34 133.03 91.34L124.45 91.34ZM252.92 93.98C247.67 93.98 242.54 93.4 237.52 92.23 232.5 91.07 228.65 89.72 225.97 88.2 224.34 87.27 223.31 86.34 222.91 85.4 222.5 84.47 222.3 83.54 222.3 82.6L222.3 77.52C222.3 75.42 223.06 74.37 224.58 74.37 225.16 74.37 225.77 74.49 226.42 74.72 227.06 74.96 227.91 75.31 228.96 75.77 232.34 77.29 236.02 78.46 239.98 79.27 243.94 80.09 247.91 80.5 251.88 80.5 258.18 80.5 263.05 79.39 266.49 77.17 269.93 74.96 271.65 71.8 271.65 67.72 271.65 64.92 270.75 62.59 268.94 60.72 267.13 58.85 263.78 57.1 258.88 55.47L244.35 50.92C237 48.59 231.66 45.21 228.34 40.77 225.02 36.34 223.35 31.5 223.35 26.25 223.35 22.05 224.25 18.35 226.06 15.14 227.87 11.93 230.26 9.19 233.23 6.91 236.2 4.64 239.68 2.91 243.64 1.75 247.6 0.59 251.8 3.55271e-15 256.24 3.55271e-15 258.45 3.55271e-15 260.7 0.15 262.98 0.44 265.26 0.73 267.41 1.11 269.45 1.58 271.49 2.05 273.39 2.57 275.14 3.15 276.89 3.74 278.29 4.32 279.34 4.9 280.74 5.72 281.73 6.54 282.32 7.35 282.9 8.17 283.19 9.27 283.19 10.68L283.19 15.4C283.19 17.5 282.43 18.55 280.91 18.55 280.09 18.55 278.81 18.14 277.06 17.32 271.34 14.76 264.92 13.47 257.81 13.47 252.09 13.47 247.66 14.41 244.51 16.27 241.36 18.14 239.79 21.11 239.79 25.2 239.79 28 240.78 30.36 242.76 32.29 244.74 34.21 248.42 36.05 253.79 37.8L267.96 42.35C275.19 44.69 280.36 47.89 283.45 51.98 286.54 56.06 288.09 60.73 288.09 65.98 288.09 70.3 287.22 74.18 285.47 77.62 283.72 81.06 281.3 84.01 278.21 86.46 275.12 88.91 271.41 90.78 267.1 92.06 262.78 93.34 258.06 93.98 252.93 93.98ZM267.05 134.91C230.14 150.57 190.02 158.14 153.53 158.14 99.43 158.14 47.06 143.3 4.71 118.65 1 116.49-1.74 120.3 1.34 123.08 40.6 158.53 92.47 179.82 150.08 179.82 191.18 179.82 238.92 166.9 271.84 142.6 277.29 138.57 272.62 132.55 267.05 134.91ZM276.87 164.5C275.67 167.5 278.25 168.71 280.97 166.44 298.63 151.66 303.2 120.7 299.58 116.23 295.99 111.8 265.11 107.98 246.26 121.21 243.36 123.24 243.86 126.05 247.08 125.67 257.7 124.4 281.32 121.56 285.53 126.95 289.75 132.35 280.85 154.57 276.87 164.49Z" />
  </svg>
);

export const AwsConsoleWidget = ({ className = '' }) => {
  const [activeTab, setActiveTab] = useState('cloudshell'); // 'cloudshell', 'services', 'metrics'
  const [cursorVisible, setCursorVisible] = useState(true);
  const [uptimeSeconds, setUptimeSeconds] = useState(14820);

  // Blinking cursor
  useEffect(() => {
    const cursorInterval = setInterval(() => {
      setCursorVisible((v) => !v);
    }, 530);

    const uptimeInterval = setInterval(() => {
      setUptimeSeconds((s) => s + 1);
    }, 1000);

    return () => {
      clearInterval(cursorInterval);
      clearInterval(uptimeInterval);
    };
  }, []);

  const formatUptime = (total) => {
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    return `${hrs}h ${mins}m ${secs}s`;
  };

  return (
    <div
      className={`relative w-full max-w-[500px] select-none rounded-none bg-[#0D1117] border border-white/20 shadow-2xl shadow-[#A855F7]/15 overflow-hidden font-mono ${className}`}
    >
      {/* 1. AWS MANAGEMENT CONSOLE TOP NAVIGATION BAR */}
      <div className="bg-[#161B22] border-b border-white/15 px-3 py-2 flex items-center justify-between text-xs gap-2">
        {/* Left: AWS Logo Mark & Console Title */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-1.5 text-white">
            <AwsLogoMark className="w-6 h-auto text-white" />
            <span className="font-bold text-[13px] tracking-tight">Console</span>
          </div>

          <div className="hidden sm:flex items-center gap-1 px-2 py-0.5 bg-[#21262D] border border-white/10 text-[10px] text-text-secondary">
            <Search className="w-3 h-3 text-[#A855F7]" />
            <span>Search [Alt+S]</span>
          </div>
        </div>

        {/* Right: CloudShell icon, Region, Account */}
        <div className="flex items-center gap-2 text-[11px] shrink-0">
          {/* CloudShell prompt toggle */}
          <div className="hidden xs:flex items-center gap-1 px-2 py-0.5 bg-[#A855F7]/15 border border-[#A855F7]/40 text-[#A855F7]">
            <Terminal className="w-3 h-3" />
            <span className="text-[10px] font-bold">Shell</span>
          </div>

          {/* Region selector pill */}
          <div className="flex items-center gap-1.5 px-2 py-0.5 bg-[#21262D] border border-white/10 text-white">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] font-semibold">ap-south-1</span>
          </div>

          {/* Account name */}
          <div className="hidden sm:block text-[10px] text-text-secondary truncate max-w-[90px]">
            aimt-sbg
          </div>

          {/* Window control dots */}
          <div className="flex items-center gap-1 pl-1">
            <div className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
          </div>
        </div>
      </div>

      {/* 2. CONSOLE BREADCRUMB / SERVICE BAR */}
      <div className="bg-[#11151D] border-b border-white/10 px-3.5 py-1.5 flex items-center justify-between text-[11px] text-text-secondary">
        <div className="flex items-center gap-1.5 overflow-hidden">
          <span className="text-white font-bold">AWS SBG</span>
          <span>&gt;</span>
          <span className="text-[#A855F7] font-semibold truncate">AIMT Chapter Cockpit</span>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-[10px]">
          <span className="text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            <span>100% OPERATIONAL</span>
          </span>
        </div>
      </div>

      {/* 3. SUB-TABS: CLOUDSHELL, CLOUD SERVICES, TELEMETRY */}
      <div className="bg-[#161B22]/80 border-b border-white/10 flex items-center text-xs">
        <button
          onClick={() => setActiveTab('cloudshell')}
          className={`flex items-center gap-1.5 px-4 py-2 border-b-2 font-bold text-[11px] uppercase transition-colors ${
            activeTab === 'cloudshell'
              ? 'border-[#A855F7] text-white bg-white/5'
              : 'border-transparent text-text-secondary hover:text-white'
          }`}
        >
          <Terminal className="w-3.5 h-3.5 text-[#A855F7]" />
          <span>CloudShell CLI</span>
        </button>

        <button
          onClick={() => setActiveTab('services')}
          className={`flex items-center gap-1.5 px-4 py-2 border-b-2 font-bold text-[11px] uppercase transition-colors ${
            activeTab === 'services'
              ? 'border-[#EC45E8] text-white bg-white/5'
              : 'border-transparent text-text-secondary hover:text-white'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-[#EC45E8]" />
          <span>Architecture</span>
        </button>

        <button
          onClick={() => setActiveTab('metrics')}
          className={`flex items-center gap-1.5 px-4 py-2 border-b-2 font-bold text-[11px] uppercase transition-colors ${
            activeTab === 'metrics'
              ? 'border-[#FF9800] text-white bg-white/5'
              : 'border-transparent text-text-secondary hover:text-white'
          }`}
        >
          <Activity className="w-3.5 h-3.5 text-[#FF9800]" />
          <span>Cloud Quests</span>
        </button>
      </div>

      {/* 4. MAIN CONSOLE CONTENT AREA */}
      <div className="p-4 sm:p-5 min-h-[260px] bg-[#0A0D12] text-xs">
        
        {/* TAB 1: CLOUDSHELL TERMINAL */}
        {activeTab === 'cloudshell' && (
          <div className="space-y-3 font-mono text-[11px] sm:text-xs">
            <div className="text-text-secondary text-[10px] pb-1 border-b border-white/10 flex items-center justify-between">
              <span>Linux 6.1.0-aws-sbg (x86_64) • bash 5.2.15</span>
              <span className="text-emerald-400">SESSION: ESTABLISHED</span>
            </div>

            {/* Command 1: Cluster Info */}
            <div className="space-y-1">
              <div className="text-zinc-300 flex items-center gap-1.5 flex-wrap">
                <span className="text-[#A855F7] font-bold">builder@aimt:~$</span>
                <span className="text-white font-semibold">aws sbg cluster-status --verbose</span>
              </div>
              <div className="pl-3 sm:pl-4 space-y-0.5 text-zinc-400 text-[11px] leading-relaxed border-l-2 border-[#A855F7]/40">
                <div className="text-emerald-300">
                  ✔ REGION       : ap-south-1 (Mumbai, India)
                </div>
                <div>✔ CHAPTER      : Ambalika Institute of Management & Technology</div>
                <div>✔ IDENTITY     : IAM Role / AWS Student Builder Group</div>
                <div>✔ LIVE NODES   : 500+ Community Builders Connected</div>
              </div>
            </div>

            {/* Command 2: Quests & Weekly Quiz Engine */}
            <div className="space-y-1 pt-1">
              <div className="text-zinc-300 flex items-center gap-1.5 flex-wrap">
                <span className="text-[#A855F7] font-bold">builder@aimt:~$</span>
                <span className="text-white font-semibold">aws sbg weekly-quiz --inspect</span>
              </div>
              <div className="pl-3 sm:pl-4 space-y-0.5 text-zinc-400 text-[11px] leading-relaxed border-l-2 border-[#EC45E8]/40">
                <div className="text-[#FF9800] font-bold">
                  ★ WEEKLY QUIZ : WEEK 01 LIVE • 5 MCQs
                </div>
                <div>★ LEADERBOARD : Real-time Sync Active (Leader: 5/5 PTS)</div>
                <div>★ SECURITY    : Zero Client-Key Exposure • Strict 1-Attempt</div>
              </div>
            </div>

            {/* Active Command Prompt with Blinking Cursor */}
            <div className="pt-2 flex items-center gap-1.5 text-zinc-300">
              <span className="text-[#A855F7] font-bold">builder@aimt:~$</span>
              <span className="text-white">aws sbg build --innovate</span>
              <span
                className={`w-2 h-4 bg-[#FF9800] inline-block ${
                  cursorVisible ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </div>
          </div>
        )}

        {/* TAB 2: ARCHITECTURE HEALTH & SERVICES */}
        {activeTab === 'services' && (
          <div className="space-y-2.5 font-mono">
            <div className="text-text-secondary text-[10px] pb-1 border-b border-white/10 flex items-center justify-between">
              <span>Cloud Architecture Stack</span>
              <span className="text-[#EC45E8]">ALL AZs HEALTHY</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 bg-[#161B22] border border-white/10 hover:border-[#A855F7]/50 transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-white font-bold text-[11px]">AWS Lambda</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                </div>
                <div className="text-[10px] text-text-secondary">Serverless Engine</div>
                <div className="text-[11px] text-[#A855F7] font-semibold mt-1">24k Invocations</div>
              </div>

              <div className="p-2.5 bg-[#161B22] border border-white/10 hover:border-[#EC45E8]/50 transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-white font-bold text-[11px]">Amazon S3</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                </div>
                <div className="text-[10px] text-text-secondary">CertifyHub Storage</div>
                <div className="text-[11px] text-[#EC45E8] font-semibold mt-1">11 9s Durability</div>
              </div>

              <div className="p-2.5 bg-[#161B22] border border-white/10 hover:border-[#FF9800]/50 transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-white font-bold text-[11px]">Amazon EC2</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                </div>
                <div className="text-[10px] text-text-secondary">Compute Nodes</div>
                <div className="text-[11px] text-[#FF9800] font-semibold mt-1">VPC Subnets Active</div>
              </div>

              <div className="p-2.5 bg-[#161B22] border border-white/10 hover:border-emerald-400/50 transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-white font-bold text-[11px]">Amazon Bedrock</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                </div>
                <div className="text-[10px] text-text-secondary">GenAI Foundry</div>
                <div className="text-[11px] text-emerald-400 font-semibold mt-1">Models Loaded</div>
              </div>
            </div>

            <div className="p-2 bg-[#161B22]/70 border border-white/10 text-[10px] text-text-secondary flex items-center justify-between">
              <span>Security: IAM RBAC + MFA Enforced</span>
              <span className="text-white font-semibold">Encryption: KMS AES-256</span>
            </div>
          </div>
        )}

        {/* TAB 3: CLOUD QUESTS & WEEKLY CHALLENGES */}
        {activeTab === 'metrics' && (
          <div className="space-y-3 font-mono">
            <div className="text-text-secondary text-[10px] pb-1 border-b border-white/10 flex items-center justify-between">
              <span>Weekly Quiz & Leaderboard Telemetry</span>
              <span className="text-[#FF9800] animate-pulse">WEEK 01 LIVE</span>
            </div>

            <div className="p-3 bg-[#161B22] border border-[#FF9800]/40 flex items-center justify-between">
              <div>
                <div className="text-[10px] text-text-secondary uppercase">Current Challenge</div>
                <div className="text-white font-bold text-xs sm:text-sm">
                  AWS Cloud Fundamentals & Core Services
                </div>
                <div className="text-[10px] text-[#A855F7] mt-0.5">
                  15 Minutes • 5 MCQs • Beginner
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 text-[10px] font-bold border border-emerald-500/30">
                  ACCEPTING
                </span>
              </div>
            </div>

            {/* Quick Leaderboard Snippet */}
            <div className="space-y-1.5 text-[11px]">
              <div className="text-text-secondary text-[10px] uppercase">
                Podium Highlights (Live)
              </div>
              <div className="p-2 bg-[#11151D] border border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 bg-[#FF9800] text-black font-bold flex items-center justify-center text-[10px]">
                    #1
                  </span>
                  <span className="text-white font-semibold">Aarav Patel</span>
                  <span className="text-text-secondary text-[10px]">(2100••••012)</span>
                </div>
                <div className="text-emerald-400 font-bold">5 / 5 PTS (4m 00s)</div>
              </div>

              <div className="p-2 bg-[#11151D] border border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 bg-zinc-300 text-black font-bold flex items-center justify-center text-[10px]">
                    #2
                  </span>
                  <span className="text-white font-semibold">Sanya Gupta</span>
                  <span className="text-text-secondary text-[10px]">(2100••••049)</span>
                </div>
                <div className="text-zinc-300 font-bold">4 / 5 PTS (5m 30s)</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 5. BOTTOM TELEMETRY STATUS BAR */}
      <div className="bg-[#161B22] border-t border-white/10 px-3.5 py-2 flex flex-wrap items-center justify-between text-[10px] text-text-secondary gap-2">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-white">
            <Cpu className="w-3 h-3 text-[#A855F7]" />
            <span>CPU: 0.14%</span>
          </span>
          <span className="flex items-center gap-1 text-white">
            <Server className="w-3 h-3 text-[#EC45E8]" />
            <span>MEM: 384MB</span>
          </span>
          <span className="flex items-center gap-1 text-emerald-400">
            <Zap className="w-3 h-3 text-[#FF9800]" />
            <span>LATENCY: 14ms</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span>UPTIME: {formatUptime(uptimeSeconds)}</span>
        </div>
      </div>
    </div>
  );
};

export default AwsConsoleWidget;
