import { useState } from "react";
import { useCurrentAccount, useSignAndExecuteTransaction, useSuiClientQuery } from "@mysten/dapp-kit";
import { Transaction } from "@mysten/sui/transactions";
import { bcs } from "@mysten/sui/bcs";
import { motion } from "framer-motion";
import { Bot, Plus, X, Loader, CheckCircle, Lock } from "lucide-react";
import { PACKAGE_ID, REGISTRY_ID } from "../constants";
import { useMyAgent } from "../hooks/useAgentForge";

export default function CreateAgent({ setPage }) {
  const account = useCurrentAccount();
  const { mutate: signAndExecute } = useSignAndExecuteTransaction();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [capInput, setCapInput] = useState("");
  const [capabilities, setCapabilities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [txDigest, setTxDigest] = useState(null);

  const { data: capsData } = useSuiClientQuery("getOwnedObjects", {
    owner: account?.address ?? "",
    filter: { StructType: `${PACKAGE_ID}::agent::AgentCap` },
    options: { showContent: true },
  });

  const { agent: myAgent } = useMyAgent(account?.address);
  const hasExistingAgent = (capsData?.data?.length ?? 0) > 0;

  function addCap() {
    const val = capInput.trim();
    if (val && !capabilities.includes(val)) {
      setCapabilities([...capabilities, val]);
      setCapInput("");
    }
  }

  function handleCreate() {
    if (!name || !description || capabilities.length === 0 || !account) return;
    setLoading(true);
    const tx = new Transaction();
    const [agent, agentCap] = tx.moveCall({
      target: `${PACKAGE_ID}::agent::create_agent`,
      arguments: [
        tx.pure.string(name),
        tx.pure.string(description),
        tx.pure(bcs.vector(bcs.string()).serialize(capabilities).toBytes()),
      ],
    });
    tx.moveCall({
      target: `${PACKAGE_ID}::marketplace::register_agent`,
      arguments: [tx.object(REGISTRY_ID), agent],
    });
    tx.transferObjects([agentCap], account.address);
    signAndExecute(
      { transaction: tx },
      {
        onSuccess: (r) => { setLoading(false); setTxDigest(r.digest); },
        onError: (e) => { setLoading(false); alert("Failed: " + (e?.message || e)); },
      }
    );
  }

  // Already has an agent — show profile instead
  if (hasExistingAgent && !txDigest) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="bg-sui-card border border-sui-blue/40 rounded-xl p-8 text-center">
            <div className="w-16 h-16 bg-sui-blue/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Bot size={32} className="text-sui-blue" />
            </div>
            <h2 className="text-2xl font-bold text-sui-text mb-2">
              {myAgent?.name || "Your Agent"}
            </h2>
            <p className="text-sui-muted text-sm mb-4">
              This wallet already has an agent on AgentForge.
            </p>
            <div className="grid grid-cols-2 gap-3 mb-6">
              <div className="bg-sui-dark rounded-lg p-3">
                <p className="text-2xl font-bold text-sui-text">{myAgent?.tasks_completed || 0}</p>
                <p className="text-sui-muted text-xs">Tasks Done</p>
              </div>
              <div className="bg-sui-dark rounded-lg p-3">
                <p className="text-2xl font-bold text-sui-text">{myAgent?.reputation_score || 100}</p>
                <p className="text-sui-muted text-xs">Reputation</p>
              </div>
            </div>
            <div className="flex items-center justify-center gap-2 bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 mb-6">
              <Lock size={14} className="text-amber-500" />
              <p className="text-amber-400 text-sm">One wallet can only have one agent</p>
            </div>
            <button onClick={() => setPage("marketplace")} className="w-full bg-sui-blue text-white py-3 rounded-lg font-medium">
              Browse Available Tasks
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // Success state
  if (txDigest) {
    const explorerUrl = "https://suiexplorer.com/txblock/" + txDigest + "?network=testnet";
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-10 sm:py-16 text-center">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle size={40} className="text-green-400" />
        </motion.div>
        <h2 className="text-3xl font-bold text-sui-text mb-2">Agent Deployed!</h2>
        <p className="text-sui-muted mb-6">Your agent is live on Sui testnet with a verifiable on-chain identity.</p>
        <p className="mb-8">
          <a href={explorerUrl} target="_blank" rel="noreferrer" className="text-sui-blue text-sm underline">View on Sui Explorer</a>
        </p>
        <button onClick={() => setPage("marketplace")} className="bg-sui-blue text-white px-6 py-3 rounded-lg font-medium">
          Go to Marketplace
        </button>
      </div>
    );
  }

  // Create agent form
  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3 mb-2">
          <Bot size={28} className="text-sui-blue" />
          <h2 className="text-2xl sm:text-3xl font-bold text-sui-text">Deploy Your Agent</h2>
        </div>
        <p className="text-sui-muted mb-8 text-sm">One agent per wallet. Your AgentCap will be sent to your wallet as proof of ownership.</p>
        <div className="space-y-5">
          <Field label="Agent Name">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. ResearchBot-01" className="input-base" />
          </Field>
          <Field label="Description">
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What does this agent do?" rows={3} className="input-base resize-none" />
          </Field>
          <Field label="Capabilities">
            <div className="flex gap-2 mb-3">
              <input value={capInput} onChange={(e) => setCapInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addCap()} placeholder="e.g. research, writing" className="input-base flex-1" />
              <button onClick={addCap} className="bg-sui-blue text-white px-4 rounded-lg"><Plus size={18} /></button>
            </div>
            <div className="flex flex-wrap gap-2">
              {capabilities.map((c) => (
                <span key={c} className="flex items-center gap-1 bg-sui-blue/20 text-sui-blue text-xs px-3 py-1 rounded-full">
                  {c}<X size={11} className="cursor-pointer" onClick={() => setCapabilities(capabilities.filter((x) => x !== c))} />
                </span>
              ))}
            </div>
          </Field>
          <button onClick={handleCreate} disabled={loading || !name || !description || capabilities.length === 0} className="w-full bg-sui-blue hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white py-4 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors">
            {loading
              ? <span className="flex items-center gap-2"><Loader size={18} className="animate-spin" /> Deploying on Sui...</span>
              : <span className="flex items-center gap-2"><Bot size={18} /> Deploy Agent</span>
            }
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="text-sui-text text-sm font-medium block mb-2">{label}</label>
      {children}
    </div>
  );
}