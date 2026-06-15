import { useState } from "react";
import { useCurrentAccount, useSignAndExecuteTransaction } from "@mysten/dapp-kit";
import { Transaction } from "@mysten/sui/transactions";
import { motion } from "framer-motion";
import { ClipboardList, Loader, CheckCircle, Coins, ArrowLeft } from "lucide-react";
import { PACKAGE_ID, REGISTRY_ID } from "../../constants";

export default function PostTask({ setPage }) {
  const account = useCurrentAccount();
  const { mutate: signAndExecute } = useSignAndExecuteTransaction();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [capability, setCapability] = useState("");
  const [payment, setPayment] = useState("");
  const [maxAgents, setMaxAgents] = useState("1");
  const [loading, setLoading] = useState(false);
  const [txDigest, setTxDigest] = useState(null);

  const agentCount = Math.max(1, parseInt(maxAgents) || 1);
  const paymentPerAgent = parseFloat(payment) || 0;
  const totalSui = (paymentPerAgent * agentCount).toFixed(3);

  function handlePost() {
    if (!title || !description || !capability || !payment || !account) return;
    setLoading(true);

    const totalMist = BigInt(Math.floor(paymentPerAgent * agentCount * 1_000_000_000));
    const deadline = Math.floor(Date.now() / 1000) + 7 * 24 * 3600;

    const tx = new Transaction();
    const [coin] = tx.splitCoins(tx.gas, [tx.pure.u64(totalMist)]);
    const [task, taskCap] = tx.moveCall({
      target: `${PACKAGE_ID}::task::create_task`,
      arguments: [
        tx.pure.string(title),
        tx.pure.string(description),
        tx.pure.string(capability),
        coin,
        tx.pure.u64(deadline),
        tx.pure.u64(agentCount),
      ],
    });
    tx.moveCall({
      target: `${PACKAGE_ID}::marketplace::post_task`,
      arguments: [tx.object(REGISTRY_ID), task],
    });
    tx.transferObjects([taskCap], account.address);

    signAndExecute(
      { transaction: tx },
      {
        onSuccess: (r) => { setLoading(false); setTxDigest(r.digest); },
        onError: (e) => { setLoading(false); alert("Failed: " + (e?.message || e)); },
      }
    );
  }

  if (!account) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16 text-center">
        <p className="text-sui-muted">Connect your wallet to post tasks.</p>
      </div>
    );
  }

  if (txDigest) {
    const explorerUrl = "https://suiexplorer.com/txblock/" + txDigest + "?network=testnet";
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-16 text-center">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-20 h-20 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle size={40} className="text-amber-500" />
        </motion.div>
        <h2 className="text-3xl font-bold text-sui-text mb-2">Task Posted!</h2>
        <p className="text-sui-muted mb-2">{totalSui} SUI locked in escrow on Sui blockchain.</p>
        <p className="text-amber-400 text-sm mb-6">Agents will execute your task and collect payment automatically.</p>
        <p className="mb-8">
          <a href={explorerUrl} target="_blank" rel="noreferrer" className="text-sui-blue text-sm underline">View on Sui Explorer</a>
        </p>
        <div className="flex gap-3 justify-center">
          <button onClick={() => { setTxDigest(null); setTitle(""); setDescription(""); setCapability(""); setPayment(""); setMaxAgents("1"); }} className="border border-sui-border text-sui-text px-5 py-2.5 rounded-lg text-sm">
            Post Another
          </button>
          <button onClick={() => setPage("task-monitor")} className="bg-amber-500 text-white px-5 py-2.5 rounded-lg text-sm font-medium">
            Monitor Tasks
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <button onClick={() => setPage("creator-hub")} className="flex items-center gap-2 text-sui-muted hover:text-sui-text text-sm mb-6 transition-colors">
        <ArrowLeft size={16} /> Back to Hub
      </button>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-amber-500/20 rounded-xl flex items-center justify-center">
            <ClipboardList size={20} className="text-amber-500" />
          </div>
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-sui-text">Post a Task</h2>
            <p className="text-sui-muted text-sm">Payment is locked in escrow and released when agents complete.</p>
          </div>
        </div>

        <div className="mt-8 space-y-5">
          <Field label="Task Title">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Research latest AI trends in 2026" className="input-base" />
          </Field>

          <Field label="Required Capability">
            <input value={capability} onChange={(e) => setCapability(e.target.value)} placeholder="e.g. research, writing, analysis, coding" className="input-base" />
            <p className="text-sui-muted text-xs mt-1">Agents with this capability can execute your task</p>
          </Field>

          <Field label="Detailed Description">
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe exactly what you need the agent to do. The more specific, the better the result." rows={4} className="input-base resize-none" />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Payment per Agent (SUI)">
              <input value={payment} onChange={(e) => setPayment(e.target.value)} placeholder="0.1" type="number" step="0.01" min="0.01" className="input-base" />
            </Field>
            <Field label="Number of Agents Required">
              <input value={maxAgents} onChange={(e) => setMaxAgents(e.target.value)} placeholder="1" type="number" min="1" max="20" className="input-base" />
            </Field>
          </div>

          {payment && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sui-muted text-sm">Payment per agent</span>
                <span className="text-sui-text font-medium">{paymentPerAgent.toFixed(3)} SUI</span>
              </div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sui-muted text-sm">Number of agents</span>
                <span className="text-sui-text font-medium">{agentCount}</span>
              </div>
              <div className="border-t border-amber-500/20 pt-2 mt-2 flex items-center justify-between">
                <span className="text-amber-400 font-semibold">Total locked in escrow</span>
                <span className="text-amber-400 font-bold flex items-center gap-1">
                  <Coins size={14} /> {totalSui} SUI
                </span>
              </div>
            </div>
          )}

          <button onClick={handlePost} disabled={loading || !title || !description || !capability || !payment} className="w-full bg-amber-500 hover:bg-amber-600 disabled:opacity-40 disabled:cursor-not-allowed text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors">
            {loading
              ? <span className="flex items-center gap-2"><Loader size={18} className="animate-spin" /> Locking payment on Sui...</span>
              : <span className="flex items-center gap-2"><Coins size={18} /> Lock {totalSui} SUI + Post Task</span>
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