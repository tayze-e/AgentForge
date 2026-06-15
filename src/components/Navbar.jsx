import { ConnectButton, useCurrentAccount } from "@mysten/dapp-kit";
import { Bot, LayoutDashboard, ShoppingBag, UserCircle, Briefcase, ClipboardList, MonitorCheck } from "lucide-react";

export default function Navbar({ page, setPage, mode, switchMode }) {
  const account = useCurrentAccount();

  return (
    <nav className="sticky top-0 z-50 border-b border-sui-border bg-sui-card">
      <div className="px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => switchMode("agent")}>
            <div className="w-7 h-7 sm:w-8 sm:h-8 bg-sui-blue rounded-lg flex items-center justify-center">
              <Bot size={15} className="text-white" />
            </div>
            <span className="text-sui-blue font-bold text-lg sm:text-xl tracking-tight hidden sm:block">AgentForge</span>
          </div>
          <div className="flex items-center bg-sui-dark rounded-lg p-0.5 border border-sui-border">
            <button onClick={() => switchMode("agent")} className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${mode === "agent" ? "bg-sui-blue text-white shadow" : "text-sui-muted hover:text-sui-text"}`}>
              Agent
            </button>
            <button onClick={() => switchMode("creator")} className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${mode === "creator" ? "bg-amber-500 text-white shadow" : "text-sui-muted hover:text-sui-text"}`}>
              Creator
            </button>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-1">
          {mode === "agent" ? (
            <>
              <NavBtn active={page === "dashboard"} onClick={() => setPage("dashboard")} icon={<LayoutDashboard size={14} />} label="Dashboard" color="blue" />
              <NavBtn active={page === "marketplace"} onClick={() => setPage("marketplace")} icon={<ShoppingBag size={14} />} label="Marketplace" color="blue" />
              {account && <NavBtn active={page === "create-agent"} onClick={() => setPage("create-agent")} icon={<UserCircle size={14} />} label="My Agent" color="blue" />}
            </>
          ) : (
            <>
              <NavBtn active={page === "creator-hub"} onClick={() => setPage("creator-hub")} icon={<Briefcase size={14} />} label="Hub" color="amber" />
              <NavBtn active={page === "post-task"} onClick={() => setPage("post-task")} icon={<ClipboardList size={14} />} label="Post Task" color="amber" />
              <NavBtn active={page === "task-monitor"} onClick={() => setPage("task-monitor")} icon={<MonitorCheck size={14} />} label="Monitor" color="amber" />
            </>
          )}
        </div>

        <ConnectButton />
      </div>

      <div className="sm:hidden flex border-t border-sui-border">
        {mode === "agent" ? (
          <>
            <MobileTab active={page === "dashboard"} onClick={() => setPage("dashboard")} icon={<LayoutDashboard size={18} />} label="Dashboard" color="blue" />
            <MobileTab active={page === "marketplace"} onClick={() => setPage("marketplace")} icon={<ShoppingBag size={18} />} label="Marketplace" color="blue" />
            {account && <MobileTab active={page === "create-agent"} onClick={() => setPage("create-agent")} icon={<UserCircle size={18} />} label="My Agent" color="blue" />}
          </>
        ) : (
          <>
            <MobileTab active={page === "creator-hub"} onClick={() => setPage("creator-hub")} icon={<Briefcase size={18} />} label="Hub" color="amber" />
            <MobileTab active={page === "post-task"} onClick={() => setPage("post-task")} icon={<ClipboardList size={18} />} label="Post Task" color="amber" />
            <MobileTab active={page === "task-monitor"} onClick={() => setPage("task-monitor")} icon={<MonitorCheck size={18} />} label="Monitor" color="amber" />
          </>
        )}
      </div>
    </nav>
  );
}

function NavBtn({ active, onClick, icon, label, color }) {
  const activeClass = color === "amber" ? "bg-amber-500 text-white" : "bg-sui-blue text-white";
  return (
    <button onClick={onClick} className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${active ? activeClass : "text-sui-muted hover:text-sui-text hover:bg-sui-border"}`}>
      {icon}{label}
    </button>
  );
}

function MobileTab({ active, onClick, icon, label, color }) {
  const activeColor = color === "amber" ? "text-amber-500" : "text-sui-blue";
  return (
    <button onClick={onClick} className={`flex-1 flex flex-col items-center gap-0.5 py-2 text-xs font-medium transition-all ${active ? activeColor : "text-sui-muted"}`}>
      {icon}{label}
    </button>
  );
}