import { useCurrentAccount } from "@mysten/dapp-kit";
import { Smartphone, Download } from "lucide-react";

const WALLETS = [
  { name: "Suiet", desc: "Recommended - No password issues", url: "https://chromewebstore.google.com/detail/suiet-sui-wallet/khpkpbbcccdmmclmpigdgddabeilkdpd" },
  { name: "Slush", desc: "Official Sui Wallet", url: "https://chromewebstore.google.com/detail/slush-a-sui-wallet/opcgpfmipidbgpenhmajoajpbobppdil" },
  { name: "Nightly", desc: "Multi-chain wallet with Sui support", url: "https://chromewebstore.google.com/detail/nightly/fiikommddbeccaoicoejoniammnkmdok" },
];

export default function WalletGuide() {
  const account = useCurrentAccount();
  if (account) return null;

  return (
    <div className="max-w-lg mx-auto px-4 py-8">
      <div className="bg-sui-card border border-sui-border rounded-xl p-6">
        <h3 className="text-sui-text font-semibold mb-1">Connect a Sui Wallet</h3>
        <p className="text-sui-muted text-sm mb-5">Install any Sui-compatible wallet to get started.</p>
        <div className="space-y-3 mb-5">
          {WALLETS.map((w) => (
            <a key={w.name} href={w.url} target="_blank" rel="noreferrer" className="flex items-center justify-between bg-sui-dark border border-sui-border hover:border-sui-blue rounded-lg px-4 py-3 transition-all duration-150 group">
              <div>
                <p className="text-sui-text text-sm font-medium">{w.name}</p>
                <p className="text-sui-muted text-xs">{w.desc}</p>
              </div>
              <Download size={15} className="text-sui-muted group-hover:text-sui-blue transition-colors" />
            </a>
          ))}
        </div>
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 flex items-start gap-2.5">
          <Smartphone size={15} className="text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-amber-400 text-xs font-medium">On Mobile?</p>
            <p className="text-amber-300/80 text-xs mt-0.5">Open this page from inside your wallet app's built-in browser. In Suiet or Slush mobile app, tap the browser icon and navigate to this URL.</p>
          </div>
        </div>
      </div>
    </div>
  );
}