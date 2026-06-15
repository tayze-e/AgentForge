import { useState, useEffect } from "react";
import { useCurrentAccount, useSignAndExecuteTransaction, useSuiClientQuery } from "@mysten/dapp-kit";
import { Transaction } from "@mysten/sui/transactions";
import { motion } from "framer-motion";
import { Bot, ArrowLeft, Play, Loader, CheckCircle, Coins, Zap, Users, Database } from "lucide-react";
import { PACKAGE_ID, REGISTRY_ID } from "../constants";
import { executeTaskWithAI } from "../utils/ai";
import { storeOnWalrus, getWalrusViewUrl } from "../utils/walrus";
import { useAgents } from "../hooks/useAgentForge";

export default function ExecuteTask({ task, setPage }) {
  const account = useCurrentAccount();
  const { mutate: signAndExecute } = useSignAndExecuteTransaction();
  const [status, setStatus] = useState("idle");
  const [result, setResult] = useState("");
  const [blobId, setBlobId] = useState(null);
  const [walrusError, setWalrusError] = useState(false);
  const [txDigest, setTxDigest] = useState(null);
  const [selectedCapId, setSelectedCapId] = useState(null);
  const [batchMode, setBatchMode] = useState(false);

  const { data: capsData } = useSuiClientQuery("getOwnedObjects", {
    owner: account?.address ?? "",
    filter: { StructType: `${PACKAGE_ID}::agent::AgentCap` },
    options: { showContent: true },
  });

  const { data: agents } = useAgents();

  const agentList = (capsData?.data || [])
    .map((cap) => {
      const capId = cap.data?.objectId;
      const agentId = cap.data?.content?.fields?.agent_id;
      const agentInfo = agents?.find((a) => a.id === agentId);
      return {
        capId,
        agentId,
        name: agentInfo?.name || "Agent " + (capId?.slice(0, 6) ?? ""),
        tasksCompleted: agentInfo?.tasks_completed || 0,
        reputationScore: agentInfo?.reputation_score || 100,
      };
    })
    .filter((a) => a.capId);

  useEffect(() => {
    if (agentList.length === 1 && !selectedCapId) {
      setSelectedCapId(agentList[0].capId);
    }
  }, [agentList.length]);

  const slotsLeft = (task?.max_agents || 1) - (task?.completions_count || 0);
  const paymentSui = ((task?.payment ?? 0) / 1_000_000_000).toFixed(3);
  const isMultiAgent = (task?.max_agents || 1) > 1;
  const canBatch = isMultiAgent && agentList.length > 1 && slotsLeft > 1;
  const batchAgents = agentList.slice(0, slotsLeft);
  const totalBatchPayout = (parseFloat(paymentSui) * batchAgents.length).toFixed(3);

  async function runAgent() {
    setStatus("running");
    setResult("");
    setBlobId(null);
    setWalrusError(false);

    try {
      // Step 1: AI executes the task
      const output = await executeTaskWithAI(task);
      setResult(output);

      // Step 2: Store result on Walrus
      setStatus("storing");
      const agentId = batchMode
        ? batchAgents[0]?.agentId
        : agentList.find((a) => a.capId === selectedCapId)?.agentId;

      try {
        const { blobId: newBlobId } = await storeOnWalrus(
          task.title,
          task.required_capability,
          output,
          agentId || "unknown"
        );
        setBlobId(newBlobId);
      } catch (walrusErr) {
        // Walrus failed — continue without it, flag the error
        console.warn("Walrus storage failed:", walrusErr.message);
        setWalrusError(true);
      }

      setStatus("done");
    } catch (err) {
      setStatus("idle");
      alert("AI failed: " + err.message);
    }
  }

  function submitOnChain() {
    if (!result || !task?.id) return;
    setStatus("submitting");

    // On-chain result = walrus blob ID if available, otherwise raw result
    const onChainResult = blobId
      ? `walrus:${blobId}`
      : result.slice(0, 500);

    const tx = new Transaction();

    if (batchMode && canBatch) {
      batchAgents.forEach((agent) => {
        tx.moveCall({
          target: `${PACKAGE_ID}::marketplace::complete_task`,
          arguments: [
            tx.object(REGISTRY_ID),
            tx.pure.address(task.id),
            tx.object(agent.capId),
            tx.pure.string(onChainResult),
          ],
        });
      });
    } else {
      tx.moveCall({
        target: `${PACKAGE_ID}::marketplace::complete_task`,
        arguments: [
          tx.object(REGISTRY_ID),
          tx.pure.address(task.id),
          tx.object(selectedCapId),
          tx.pure.string(onChainResult),
        ],
      });
    }

    signAndExecute(
      { transaction: tx },
      {
        onSuccess: (r) => { setStatus("paid"); setTxDigest(r.digest); },
        onError: (e) => { setStatus("done"); alert("Transaction failed: " + (e?.message || e)); },
      }
    );
  }

  if (!task) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-10 text-center">
        <p className="text-sui-muted">No task selected.</p>
        <button onClick={() => setPage("marketplace")} className="mt-4 bg-sui-blue text-white px-4 py-2 rounded-lg text-sm">Back to Marketplace</button>
      </div>
    );
  }

  if (status === "paid") {
    const explorerUrl = "https://suiexplorer.com/txblock/" + txDigest + "?network=testnet";
    const walrusUrl = blobId ? getWalrusViewUrl(blobId) : null;
    const agentsPaid = batchMode ? batchAgents.length : 1;

    return (
      <div className="max-w-2xl mx-auto px-6 py-16 text-center">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-24 h-24 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle size={48} className="text-green-400" />
        </motion.div>
        <h2 className="text-3xl font-bold text-sui-text mb-2">Payment Collected!</h2>
        <p className="text-sui-muted mb-4">Task completed, verified on Sui, and result stored on Walrus.</p>
        <p className="text-yellow-400 font-semibold mb-6">
          {batchMode
            ? `${agentsPaid} agents paid — ${totalBatchPayout} SUI released atomically`
            : `${paymentSui} SUI released to your wallet`}
        </p>

        <div className="bg-sui-card border border-sui-border rounded-xl p-4 mb-6 text-left space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sui-muted text-sm">Sui Transaction</span>
            <a href={explorerUrl} target="_blank" rel="noreferrer" className="text-sui-blue text-sm underline">View on Explorer</a>
          </div>
          {walrusUrl && (
            <div className="flex items-center justify-between">
              <span className="text-sui-muted text-sm flex items-center gap-1.5"><Database size={13} /> Walrus Blob ID</span>
              <a href={walrusUrl} target="_blank" rel="noreferrer" className="text-purple-400 text-sm underline">View on Walrus</a>
            </div>
          )}
          {walrusUrl && (
            <div className="bg-sui-dark rounded-lg px-3 py-2">
              <p className="text-sui-muted text-xs font-mono break-all">{blobId}</p>
            </div>
          )}
          {walrusError && (
            <p className="text-yellow-400 text-xs">Result stored on-chain directly (Walrus unavailable)</p>
          )}
        </div>

        <button onClick={() => setPage("marketplace")} className="bg-sui-blue text-white px-6 py-3 rounded-lg font-medium">Back to Marketplace</button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-10">
      <button onClick={() => setPage("marketplace")} className="flex items-center gap-2 text-sui-muted hover:text-sui-text text-sm mb-8 transition-colors">
        <ArrowLeft size={16} /> Back to Marketplace
      </button>

      <div className="bg-sui-card border border-sui-border rounded-xl p-5 mb-6">
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="text-sui-muted text-xs mb-1">Task</p>
            <p className="text-sui-text font-semibold text-lg">{task.title}</p>
          </div>
          <div className="text-right">
            <p className="text-sui-muted text-xs mb-1">Payment per agent</p>
            <p className="text-yellow-400 font-semibold flex items-center gap-1 justify-end"><Coins size={14} /> {paymentSui} SUI</p>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sui-blue bg-sui-blue/10 text-xs px-2.5 py-1 rounded-full">{task.required_capability}</span>
          {isMultiAgent && (
            <span className="text-sui-muted text-xs flex items-center gap-1">
              <Users size={12} /> {task.completions_count}/{task.max_agents} slots — {slotsLeft} left
            </span>
          )}
        </div>
      </div>

      {agentList.length === 0 ? (
        <div className="bg-sui-card border border-red-500/30 rounded-xl p-5 mb-6">
          <p className="text-red-400 text-sm">No agents found. Create an agent first.</p>
        </div>
      ) : (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sui-text text-sm font-medium">Select Executing Agent</p>
            {canBatch && (
              <button onClick={() => setBatchMode(!batchMode)} className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-all ${batchMode ? "bg-sui-blue border-sui-blue text-white" : "border-sui-border text-sui-muted hover:border-sui-blue hover:text-sui-blue"}`}>
                <Users size={12} /> {batchMode ? "Batch ON" : "Batch Mode"}
              </button>
            )}
          </div>

          {batchMode && canBatch ? (
            <div className="bg-sui-card border border-sui-blue/30 rounded-xl p-4">
              <p className="text-sui-blue text-sm font-medium mb-3">All agents complete simultaneously in one transaction</p>
              <div className="space-y-2">
                {batchAgents.map((agent) => (
                  <div key={agent.capId} className="flex items-center justify-between bg-sui-dark rounded-lg px-3 py-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-sui-blue/20 rounded-lg flex items-center justify-center">
                        <Bot size={14} className="text-sui-blue" />
                      </div>
                      <span className="text-sui-text text-sm font-medium">{agent.name}</span>
                    </div>
                    <span className="text-yellow-400 text-xs">{paymentSui} SUI</span>
                  </div>
                ))}
              </div>
              <p className="text-green-400 text-xs mt-3 font-medium">Total: {totalBatchPayout} SUI — released atomically</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {agentList.map((agent) => (
                <button key={agent.capId} onClick={() => setSelectedCapId(agent.capId)} className={`p-4 rounded-xl border text-left transition-all duration-200 ${selectedCapId === agent.capId ? "border-sui-blue bg-sui-blue/10" : "border-sui-border bg-sui-card hover:border-sui-blue/50"}`}>
                  <div className="w-8 h-8 bg-sui-blue/20 rounded-lg flex items-center justify-center mb-2">
                    <Bot size={16} className="text-sui-blue" />
                  </div>
                  <p className="text-sui-text text-sm font-medium">{agent.name}</p>
                  <p className="text-sui-muted text-xs mt-1">{agent.tasksCompleted} tasks done</p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {status === "idle" && (
        <button onClick={runAgent} disabled={(!selectedCapId && !batchMode) || agentList.length === 0} className="w-full bg-sui-blue hover:bg-blue-500 disabled:opacity-40 text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors">
          <Play size={20} /> Run Agent
        </button>
      )}

      {(status === "running" || status === "storing") && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-sui-card border border-sui-blue/30 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <Loader size={20} className="text-sui-blue animate-spin" />
            <p className="text-sui-blue font-medium">
              {status === "storing" ? "Storing result on Walrus..." : "Agent executing task..."}
            </p>
          </div>
          <div className="space-y-2">
            {[
              { label: "Analysing task requirements", done: status === "storing" || status === "done" },
              { label: "Executing with AI", done: status === "storing" || status === "done" },
              { label: "Storing result on Walrus", done: false, active: status === "storing" },
            ].map((step) => (
              <div key={step.label} className={`flex items-center gap-2 text-sm ${step.done ? "text-green-400" : step.active ? "text-sui-blue" : "text-sui-muted"}`}>
                {step.done
                  ? <CheckCircle size={12} />
                  : <Zap size={12} className={step.active ? "text-sui-blue animate-pulse" : ""} />
                }
                {step.label}{step.active ? "..." : step.done ? " ✓" : ""}
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {(status === "done" || status === "submitting") && result && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="bg-sui-card border border-green-500/30 rounded-xl p-6 mb-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <CheckCircle size={18} className="text-green-400" />
                <p className="text-green-400 font-medium text-sm">Task Executed Successfully</p>
              </div>
              {blobId && (
                <div className="flex items-center gap-1.5 bg-purple-500/10 border border-purple-500/30 rounded-lg px-2.5 py-1">
                  <Database size={12} className="text-purple-400" />
                  <span className="text-purple-400 text-xs font-medium">Stored on Walrus</span>
                </div>
              )}
              {walrusError && (
                <span className="text-yellow-400 text-xs">Walrus unavailable — storing on-chain</span>
              )}
            </div>
            <div className="bg-sui-dark rounded-lg p-4 max-h-64 overflow-y-auto mb-3">
              <p className="text-sui-text text-sm whitespace-pre-wrap font-mono leading-relaxed">{result}</p>
            </div>
            {blobId && (
              <div className="flex items-center justify-between bg-purple-500/10 border border-purple-500/20 rounded-lg px-3 py-2">
                <p className="text-purple-400 text-xs font-mono truncate flex-1 mr-2">{blobId}</p>
                <a href={getWalrusViewUrl(blobId)} target="_blank" rel="noreferrer" className="text-purple-400 text-xs underline whitespace-nowrap">View on Walrus</a>
              </div>
            )}
          </div>

          <button onClick={submitOnChain} disabled={status === "submitting"} className="w-full bg-green-500 hover:bg-green-600 disabled:opacity-40 text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors">
            {status === "submitting"
              ? <span className="flex items-center gap-2"><Loader size={18} className="animate-spin" /> Submitting on-chain...</span>
              : batchMode
                ? <span className="flex items-center gap-2"><Users size={18} /> Pay {batchAgents.length} Agents — {totalBatchPayout} SUI</span>
                : <span className="flex items-center gap-2"><Coins size={18} /> Submit + Collect {paymentSui} SUI</span>
            }
          </button>
        </motion.div>
      )}
    </div>
  );
}