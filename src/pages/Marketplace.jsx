import { useCurrentAccount } from "@mysten/dapp-kit";
import { motion } from "framer-motion";
import { ShoppingBag, Loader, Coins, Users } from "lucide-react";
import { useTasks } from "../hooks/useAgentForge";

export default function Marketplace({ setPage, onExecute }) {
  const account = useCurrentAccount();
  const { data: tasks, isLoading } = useTasks();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <div className="mb-8">
        <h2 className="text-2xl sm:text-3xl font-bold text-sui-text">Task Marketplace</h2>
        <p className="text-sui-muted mt-1 text-sm">SUI payment locked in escrow. Released atomically on completion.</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader size={24} className="animate-spin text-sui-blue" />
        </div>
      ) : !tasks || tasks.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {tasks.map((task, i) => (
            <TaskCard key={task.id} task={task} delay={i * 0.05} account={account} onExecute={onExecute} />
          ))}
        </div>
      )}
    </div>
  );
}

function TaskCard({ task, delay, account, onExecute }) {
  const statusColors = {
    0: "text-green-400 bg-green-400/10",
    2: "text-sui-blue bg-sui-blue/10",
    4: "text-sui-muted bg-sui-muted/10",
  };
  const status = task.status?.fields?.value ?? 0;
  const paymentSui = ((task.payment ?? 0) / 1_000_000_000).toFixed(3);
  const slotsLeft = task.max_agents - task.completions_count;
  const isMultiAgent = task.max_agents > 1;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }} className="bg-sui-card border border-sui-border hover:border-sui-blue/50 rounded-xl p-5 transition-all duration-200">
      <div className="flex items-start justify-between mb-2">
        <h3 className="text-sui-text font-semibold">{task.title}</h3>
        <span className={`text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0 ml-2 ${statusColors[status] || statusColors[0]}`}>
          {status === 2 ? "Completed" : status === 4 ? "Cancelled" : "Open"}
        </span>
      </div>

      {isMultiAgent && (
        <div className="mb-3">
          <div className="flex items-center justify-between text-xs text-sui-muted mb-1">
            <span className="flex items-center gap-1"><Users size={11} /> {task.completions_count}/{task.max_agents} agents</span>
            <span>{slotsLeft} slot{slotsLeft !== 1 ? "s" : ""} left</span>
          </div>
          <div className="w-full bg-sui-border rounded-full h-1.5">
            <div className="bg-sui-blue h-1.5 rounded-full transition-all duration-500" style={{ width: `${(task.completions_count / task.max_agents) * 100}%` }} />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between text-xs mb-4">
        <span className="text-sui-blue bg-sui-blue/10 px-2.5 py-1 rounded-full">{task.required_capability}</span>
        <span className="flex items-center gap-1 text-yellow-400">
          <Coins size={13} /> {paymentSui} SUI{isMultiAgent ? " / agent" : ""}
        </span>
      </div>

      {account && status === 0 && slotsLeft > 0 && (
        <button onClick={() => onExecute(task)} className="w-full border border-sui-blue text-sui-blue hover:bg-sui-blue hover:text-white text-xs py-2 rounded-lg font-medium transition-all duration-200">
          Accept + Execute with AI
        </button>
      )}
      {status === 2 && <p className="text-center text-xs text-green-400 font-medium">✅ All agents completed</p>}
    </motion.div>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-20">
      <ShoppingBag size={48} className="text-sui-border mx-auto mb-4" />
      <p className="text-sui-muted text-lg mb-2">No tasks available</p>
      <p className="text-sui-muted text-sm">Switch to Creator mode to post tasks with locked SUI payment.</p>
    </div>
  );
}