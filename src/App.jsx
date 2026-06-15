import { useState } from "react";
import { useCurrentAccount } from "@mysten/dapp-kit";
import Navbar from "./components/Navbar";
import WalletGuide from "./components/WalletGuide";
import Dashboard from "./pages/Dashboard";
import CreateAgent from "./pages/CreateAgent";
import Marketplace from "./pages/Marketplace";
import ExecuteTask from "./pages/ExecuteTask";
import CreatorHub from "./pages/creator/CreatorHub";
import PostTask from "./pages/creator/PostTask";
import TaskMonitor from "./pages/creator/TaskMonitor";

export default function App() {
  const [page, setPage] = useState("dashboard");
  const [mode, setMode] = useState("agent");
  const [selectedTask, setSelectedTask] = useState(null);
  const account = useCurrentAccount();

  function goToExecute(task) {
    setSelectedTask(task);
    setPage("execute-task");
  }

  function switchMode(newMode) {
    setMode(newMode);
    setPage(newMode === "agent" ? "dashboard" : "creator-hub");
  }

  const pages = {
    dashboard: <Dashboard setPage={setPage} />,
    "create-agent": <CreateAgent setPage={setPage} />,
    marketplace: <Marketplace setPage={setPage} onExecute={goToExecute} />,
    "execute-task": <ExecuteTask task={selectedTask} setPage={setPage} />,
    "creator-hub": <CreatorHub setPage={setPage} />,
    "post-task": <PostTask setPage={setPage} />,
    "task-monitor": <TaskMonitor setPage={setPage} />,
  };

  return (
    <div className="min-h-screen bg-sui-dark">
      <Navbar page={page} setPage={setPage} mode={mode} switchMode={switchMode} />
      <main>
        {!account && page === "dashboard" && <WalletGuide />}
        {pages[page] || pages["dashboard"]}
      </main>
    </div>
  );
}