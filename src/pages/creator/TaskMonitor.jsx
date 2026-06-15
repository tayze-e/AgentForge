import { useCurrentAccount } from "@mysten/dapp-kit";
import { motion } from "framer-motion";
import { MonitorCheck, ArrowLeft, Users, Coins, ExternalLink, Database, CheckCircle, Clock, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { useMyPostedTasks, useTaskCompletions } from "../../hooks/useAgentForge";
import { getWalrusViewUrl } from "../../utils/walrus";

export default function TaskMonitor({ setPage }) {
  const account = useCurrentAccount();
  const { tasks: myTasks, isLoading } = useMyPostedTasks(account?.address);
  const { data: completions } = useTaskCompletions();
  const [expanded, setExpanded] = useState({});

  function toggleExpand(taskId) {
    setExpanded(prev => ({ ...prev, [taskId]: !prev[taskId] }));
  }

  if (!account) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 text-center">
        <p className="text-sui-muted">Connect your wallet to monitor your tasks.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <button onClick={() => setPage("creator-hub")} className="flex items-center gap-2 text-sui-muted hover:text-sui-text text-sm mb-6 transition-colors">
        <ArrowLeft size={16} /> Back to Hub
      </button>

      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 bg-green-500/20 rounded-xl flex items-center justify-center">
          <MonitorCheck size={20} className="text-green-400" />
        </div>
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-sui-text">Task Monitor</h2>
          <p className="text-sui-muted text-sm">Track completions and view agent results in real time.</p>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-sui-muted">Loading your tasks...</div>
      ) : myTasks.length === 0 ? (
        <div className="text-center py-20">
          <MonitorCheck size={48} className="text-sui-border mx-auto mb-4" />
          <p className="text-sui-muted text-lg mb-2">No tasks posted yet</p>
          <button onClick={() => setPage("post-task")} className="bg-amber-500 text-white px-5 py-2.5 rounded-lg text-sm font-medium mt-2">
            Post Your First Task
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {myTasks.map((task, i) => {
            const taskCompletions = completions?.[task.id] || [];
            const isComplete = task.status?.fields?.value === 2;
            const isExpanded = expanded[task.id];
            const paymentSui = ((task.payment ?? 0) / 1_000_000_000).toFixed(3);
            const totalSui = ((task.total_payment ?? 0) / 1_000_000_000).toFixed(3);

            return (
              <motion.div key={task.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="bg-sui-card border border-sui-border rounded-xl overflow-hidden">
                <div className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-sui-text font-semibold truncate">{task.title}</h3>
                        {isComplete ? (
                          <span className="flex items-center gap-1 text-xs text-green-400 bg-green-400/10 px-2 py-0.5 rounded-full flex-shrink-0">
                            <CheckCircle size={10} /> Done
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-xs text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full flex-shrink-0">
                            <Clock size={10} /> Open
                          </span>
                        )}
                      </div>
                      <p className="text-sui-muted text-xs">{task.required_capability} • {paymentSui} SUI per agent</p>
                    </div>
                    <div className="text-right flex-shrink-0 ml-3">
                      <p className="text-yellow-400 font-semibold text-sm">{totalSui} SUI</p>
                      <p className="text-sui-muted text-xs">total locked</p>
                    </div>
                  </div>

                  <div className="mb-3">
                    <div className="flex items-center justify-between text-xs text-sui-muted mb-1">
                      <span className="flex items-center gap-1"><Users size={11} /> {task.completions_count} of {task.max_agents} agents completed</span>
                      <span>{Math.round((task.completions_count / task.max_agents) * 100)}%</span>
                    </div>
                    <div className="w-full bg-sui-border rounded-full h-2">
                      <div className={`h-2 rounded-full transition-all duration-700 ${isComplete ? "bg-green-500" : "bg-amber-500"}`} style={{ width: `${(task.completions_count / task.max_agents) * 100}%` }} />
                    </div>
                  </div>

                  {taskCompletions.length > 0 && (
                    <button onClick={() => toggleExpand(task.id)} className="flex items-center gap-1.5 text-xs text-sui-blue hover:underline">
                      {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      {isExpanded ? "Hide" : "View"} {taskCompletions.length} completion{taskCompletions.length !== 1 ? "s" : ""}
                    </button>
                  )}
                </div>

                {isExpanded && taskCompletions.length > 0 && (
                  <div className="border-t border-sui-border bg-sui-dark">
                    {taskCompletions.map((c, ci) => {
                      const isWalrus = c.result?.startsWith("walrus:");
                      const blobId = isWalrus ? c.result.replace("walrus:", "") : null;
                      const walrusUrl = blobId ? getWalrusViewUrl(blobId) : null;

                      return (
                        <div key={ci} className="px-5 py-4 border-b border-sui-border/50 last:border-0">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <p className="text-sui-text text-sm font-medium">{c.agentName}</p>
                              <p className="text-sui-muted text-xs font-mono">{c.agentOwner?.slice(0, 8)}...{c.agentOwner?.slice(-6)}</p>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <span className="text-green-400 text-xs flex items-center gap-1">
                                <Coins size={11} /> {paymentSui} SUI paid
                              </span>
                            </div>
                          </div>

                          {isWalrus && walrusUrl ? (
                            <a href={walrusUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 bg-purple-500/10 border border-purple-500/20 rounded-lg px-3 py-2 hover:border-purple-500/50 transition-colors">
                              <Database size={13} className="text-purple-400 flex-shrink-0" />
                              <span className="text-purple-400 text-xs font-mono truncate">{blobId}</span>
                              <ExternalLink size={11} className="text-purple-400 flex-shrink-0 ml-auto" />
                            </a>
                          ) : c.result ? (
                            <div className="bg-sui-card rounded-lg px-3 py-2 max-h-20 overflow-y-auto">
                              <p className="text-sui-text text-xs font-mono whitespace-pre-wrap">{c.result}</p>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}