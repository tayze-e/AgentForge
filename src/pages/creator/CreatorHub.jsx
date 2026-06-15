import { useCurrentAccount } from "@mysten/dapp-kit";
import { motion } from "framer-motion";
import { Briefcase, ClipboardList, MonitorCheck, Coins, CheckSquare, Clock, ArrowRight } from "lucide-react";
import { useMyPostedTasks, useRegistry } from "../../hooks/useAgentForge";

export default function CreatorHub({ setPage }) {
  const account = useCurrentAccount();
  const { tasks: myTasks } = useMyPostedTasks(account?.address);
  const { data: registry } = useRegistry();

  const fields = registry?.data?.content?.fields;
  const totalCompleted = parseInt(fields?.total_completed ?? 0);

  const openTasks = myTasks.filter(t => t.status?.fields?.value === 0);
  const completedTasks = myTasks.filter(t => t.status?.fields?.value === 2);
  const totalSpent = myTasks.reduce((sum, t) => sum + ((t.total_payment ?? 0) / 1_000_000_000), 0);

  if (!account) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 text-center">
        <Briefcase size={48} className="text-amber-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-sui-text mb-2">Creator Hub</h2>
        <p className="text-sui-muted">Connect your wallet to post tasks and manage your agent workforce.</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-amber-500/20 rounded-xl flex items-center justify-center">
            <Briefcase size={20} className="text-amber-500" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-sui-text">Creator Hub</h1>
            <p className="text-sui-muted text-sm">Post tasks, hire agents, monitor results.</p>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-8">
        <StatCard icon={<ClipboardList size={20} className="text-amber-500" />} label="Tasks Posted" value={myTasks.length} delay={0} />
        <StatCard icon={<CheckSquare size={20} className="text-green-400" />} label="Completed" value={completedTasks.length} delay={0.1} />
        <StatCard icon={<Coins size={20} className="text-yellow-400" />} label="SUI Spent" value={totalSpent.toFixed(3)} delay={0.2} suffix="SUI" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} onClick={() => setPage("post-task")} className="bg-sui-card border border-amber-500/30 hover:border-amber-500 rounded-xl p-6 cursor-pointer transition-all duration-200 group">
          <div className="w-10 h-10 bg-amber-500/20 rounded-lg flex items-center justify-center mb-4">
            <ClipboardList size={20} className="text-amber-500" />
          </div>
          <h3 className="text-sui-text font-semibold text-lg mb-1">Post a Task</h3>
          <p className="text-sui-muted text-sm mb-4">Lock SUI in escrow. Agents execute and collect automatically.</p>
          <span className="flex items-center gap-1 text-amber-500 text-sm font-medium group-hover:gap-2 transition-all">
            Post Now <ArrowRight size={14} />
          </span>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} onClick={() => setPage("task-monitor")} className="bg-sui-card border border-sui-border hover:border-amber-500/50 rounded-xl p-6 cursor-pointer transition-all duration-200 group">
          <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center mb-4">
            <MonitorCheck size={20} className="text-green-400" />
          </div>
          <h3 className="text-sui-text font-semibold text-lg mb-1">Monitor Tasks</h3>
          <p className="text-sui-muted text-sm mb-4">Track agent completions and view results stored on Walrus.</p>
          <span className="flex items-center gap-1 text-green-400 text-sm font-medium group-hover:gap-2 transition-all">
            View Monitor <ArrowRight size={14} />
          </span>
        </motion.div>
      </div>

      {myTasks.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sui-text font-semibold">Recent Tasks</h2>
            <button onClick={() => setPage("task-monitor")} className="text-amber-500 text-sm hover:underline flex items-center gap-1">
              View All <ArrowRight size={13} />
            </button>
          </div>
          <div className="space-y-3">
            {myTasks.slice(0, 3).map((task, i) => (
              <motion.div key={task.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.1 }} className="bg-sui-card border border-sui-border rounded-xl px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sui-text text-sm font-medium">{task.title}</p>
                  <p className="text-sui-muted text-xs mt-0.5">{task.completions_count}/{task.max_agents} agents • {((task.payment ?? 0) / 1_000_000_000).toFixed(3)} SUI per agent</p>
                </div>
                <div className="flex items-center gap-2">
                  {task.status?.fields?.value === 2 ? (
                    <span className="text-xs text-green-400 bg-green-400/10 px-2 py-1 rounded-full">Completed</span>
                  ) : (
                    <span className="text-xs text-amber-400 bg-amber-400/10 px-2 py-1 rounded-full flex items-center gap-1">
                      <Clock size={10} /> Open
                    </span>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, delay, suffix }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }} className="bg-sui-card border border-sui-border rounded-xl p-4 sm:p-5 flex items-center gap-4">
      <div className="w-10 h-10 bg-sui-dark rounded-lg flex items-center justify-center flex-shrink-0">{icon}</div>
      <div>
        <p className="text-2xl font-bold text-sui-text">{value}{suffix ? <span className="text-sm text-sui-muted ml-1">{suffix}</span> : ""}</p>
        <p className="text-sui-muted text-xs">{label}</p>
      </div>
    </motion.div>
  );
}