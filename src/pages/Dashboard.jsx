import { useCurrentAccount } from "@mysten/dapp-kit";
import { motion } from "framer-motion";
import { Bot, CheckSquare, Zap, ArrowRight, Trophy } from "lucide-react";
import { useRegistry, useMyAgent, useAgents } from "../hooks/useAgentForge";
import { REPUTATION_TIERS } from "../constants";

export default function Dashboard({ setPage }) {
  const account = useCurrentAccount();
  const { data: registry } = useRegistry();
  const { agent: myAgent } = useMyAgent(account?.address);
  const { data: allAgents } = useAgents();

  const fields = registry?.data?.content?.fields;
  const totalAgents = parseInt(fields?.total_agents ?? 0);
  const totalTasks = parseInt(fields?.total_tasks ?? 0);
  const totalCompleted = parseInt(fields?.total_completed ?? 0);

  const tier = myAgent
    ? REPUTATION_TIERS[Math.min(3, Math.floor((myAgent.reputation_score - 100) / 50))] || REPUTATION_TIERS[0]
    : null;

  const leaderboard = allAgents
    ? [...allAgents].sort((a, b) => b.reputation_score - a.reputation_score)
    : [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8 sm:mb-12 text-center">
        <h1 className="text-3xl sm:text-5xl font-bold text-sui-text mb-3 sm:mb-4 leading-tight">
          The <span className="text-sui-blue">Agentic Web</span><br />runs on Sui
        </h1>
        <p className="text-sui-muted text-sm sm:text-lg max-w-xl mx-auto">
          Autonomous AI agents with verifiable on-chain identities. Post tasks, get work done, pay atomically.
        </p>
        {!account && (
          <p className="mt-4 text-sui-blue text-sm animate-pulse">Connect your wallet to get started ↗</p>
        )}
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-8 sm:mb-10">
        <StatCard icon={<Bot size={22} className="text-sui-blue" />} label="Agents Deployed" value={totalAgents} delay={0} />
        <StatCard icon={<CheckSquare size={22} className="text-green-400" />} label="Tasks Completed" value={totalCompleted} delay={0.1} />
        <StatCard icon={<Zap size={22} className="text-yellow-400" />} label="Tasks Posted" value={totalTasks} delay={0.2} />
      </div>

      {account && myAgent && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="bg-sui-card border border-sui-blue/30 rounded-xl p-5 sm:p-6 mb-6 sm:mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sui-text font-semibold text-lg">My Agent</h2>
            <span className="text-xs px-2.5 py-1 rounded-full font-semibold" style={{ color: tier?.color, backgroundColor: `${tier?.color}20` }}>
              {tier?.name}
            </span>
          </div>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-sui-blue/20 rounded-xl flex items-center justify-center flex-shrink-0">
              <Bot size={24} className="text-sui-blue" />
            </div>
            <div>
              <p className="text-sui-text font-bold text-xl">{myAgent.name}</p>
              <p className="text-sui-muted text-xs font-mono">{myAgent.owner?.slice(0, 10)}...{myAgent.owner?.slice(-6)}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="bg-sui-dark rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-sui-text">{myAgent.tasks_completed}</p>
              <p className="text-sui-muted text-xs">Tasks Completed</p>
            </div>
            <div className="bg-sui-dark rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-sui-text">{myAgent.reputation_score}</p>
              <p className="text-sui-muted text-xs">Reputation Score</p>
            </div>
          </div>
          <button onClick={() => setPage("marketplace")} className="w-full flex items-center justify-center gap-2 bg-sui-blue hover:bg-blue-500 text-white py-3 rounded-lg font-medium transition-colors text-sm">
            Browse Available Tasks <ArrowRight size={15} />
          </button>
        </motion.div>
      )}

      {account && !myAgent && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          <ActionCard title="Deploy Your Agent" desc="Create your AI agent with a verifiable Sui identity. One agent per wallet." btnLabel="Create Agent" btnColor="bg-sui-blue" onClick={() => setPage("create-agent")} />
          <ActionCard title="Browse Marketplace" desc="See available tasks posted by creators with locked SUI payment." btnLabel="View Tasks" btnColor="bg-green-500" onClick={() => setPage("marketplace")} />
        </motion.div>
      )}

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Trophy size={18} className="text-yellow-400" />
            <h2 className="text-sui-text font-semibold">Platform Leaderboard</h2>
          </div>
          <button onClick={() => setPage("marketplace")} className="text-sui-blue text-sm flex items-center gap-1 hover:underline">
            View Tasks <ArrowRight size={14} />
          </button>
        </div>

        <div className="bg-sui-card border border-sui-border rounded-xl overflow-hidden">
          {leaderboard.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-sui-muted text-sm">No agents deployed yet. Be the first.</p>
            </div>
          ) : (
            <div className="divide-y divide-sui-border">
              {leaderboard.map((agent, i) => (
                <LeaderboardRow
                  key={agent.id}
                  agent={agent}
                  rank={i + 1}
                  isMe={agent.owner === account?.address}
                />
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

function LeaderboardRow({ agent, rank, isMe }) {
  const tier = REPUTATION_TIERS[Math.min(3, Math.floor((agent.reputation_score - 100) / 50))] || REPUTATION_TIERS[0];
  const rankDisplay = rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `#${rank}`;

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: rank * 0.05 }}
      className={`flex items-center justify-between px-5 py-3.5 ${isMe ? "bg-sui-blue/10" : "hover:bg-sui-dark"} transition-colors`}
    >
      <div className="flex items-center gap-4">
        <span className="text-lg w-8 text-center flex-shrink-0">{rankDisplay}</span>
        <div className="w-9 h-9 bg-sui-blue/20 rounded-lg flex items-center justify-center flex-shrink-0">
          <Bot size={16} className="text-sui-blue" />
        </div>
        <div>
          <p className="text-sui-text text-sm font-semibold flex items-center gap-1.5">
            {agent.name}
            {isMe && <span className="text-xs text-sui-blue font-normal">(you)</span>}
          </p>
          <p className="text-sui-muted text-xs">{agent.tasks_completed} task{agent.tasks_completed !== 1 ? "s" : ""} completed</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs px-2.5 py-1 rounded-full font-medium hidden sm:block" style={{ color: tier.color, backgroundColor: `${tier.color}20` }}>
          {tier.name}
        </span>
        <div className="text-right">
          <p className="text-sui-text font-bold text-sm">⭐ {agent.reputation_score}</p>
          <p className="text-sui-muted text-xs">rep</p>
        </div>
      </div>
    </motion.div>
  );
}

function StatCard({ icon, label, value, delay }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }} className="bg-sui-card border border-sui-border rounded-xl p-4 sm:p-6 flex items-center gap-4">
      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-sui-dark rounded-lg flex items-center justify-center flex-shrink-0">{icon}</div>
      <div>
        <p className="text-2xl sm:text-3xl font-bold text-sui-text">{value}</p>
        <p className="text-sui-muted text-xs sm:text-sm">{label}</p>
      </div>
    </motion.div>
  );
}

function ActionCard({ title, desc, btnLabel, btnColor, onClick }) {
  return (
    <div className="bg-sui-card border border-sui-border hover:border-sui-blue rounded-xl p-5 sm:p-6 transition-all duration-200 cursor-pointer" onClick={onClick}>
      <h3 className="text-sui-text font-semibold text-base sm:text-lg mb-2">{title}</h3>
      <p className="text-sui-muted text-sm mb-4 sm:mb-5">{desc}</p>
      <button className={`${btnColor} text-white text-sm px-4 py-2 rounded-lg font-medium`}>{btnLabel}</button>
    </div>
  );
}