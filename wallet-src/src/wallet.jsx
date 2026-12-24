// Wallet connection for diamondz.one/build (owner-picked Figma option 1, 2026-12-23):
// header "Connect wallet" (thirdweb: browser wallets, phone QR via WalletConnect, email/social sign-in), and once
// connected a wallet row under the title block: WALLET · NETWORK · ZCHN · USDC · ID PASS, with "Switch to zChain".
// The page's faucet and KYC forms are filled with the connected address (event "zchain:wallet").
import { createRoot } from "react-dom/client";
import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { createThirdwebClient, defineChain, getContract, readContract } from "thirdweb";
import { avalancheFuji } from "thirdweb/chains";
import { ThirdwebProvider, ConnectButton, useActiveAccount, useActiveWalletChain, useSwitchActiveWalletChain, lightTheme } from "thirdweb/react";
import { createWallet, inAppWallet } from "thirdweb/wallets";
import { IdSteps } from "./id.jsx";
import { JoinSteps } from "./join.jsx";

const client = createThirdwebClient({ clientId: "b1c4d85a2601e8268c98039ccb1de1db" });
const zchain = defineChain({ id: 878317, name: "zChain Testnet", rpc: "https://rpc.diamondz.one", testnet: true,
  nativeCurrency: { name: "ZCHN", symbol: "ZCHN", decimals: 18 }, blockExplorers: [{ name: "zChain explorer", url: "https://explorer.diamondz.one" }] });
const USDC = getContract({ client, chain: zchain, address: "0x0271468f8c1a09c88f517c13eeee38d6be7aedc5" });
const IDPASS = getContract({ client, chain: avalancheFuji, address: "0x6bBbfce818397fBb809b5e82D3c2106B893dDea1" });
const wallets = [
  inAppWallet({ auth: { options: ["email", "google", "x", "apple", "discord", "telegram", "passkey"] } }),
  createWallet("io.metamask"), createWallet("app.core.extension"), createWallet("io.rabby"), createWallet("com.coinbase.wallet"), createWallet("walletConnect"),
];
const ink = "#1E2229", vel = "#F4F4F0", red = "#D93A22";
const theme = lightTheme({ colors: { accentButtonBg: ink, accentButtonText: vel, primaryButtonBg: ink, primaryButtonText: vel, modalBg: vel, borderColor: ink, accentText: red } });

function Connect() {
  const account = useActiveAccount();
  useEffect(() => { window.dispatchEvent(new CustomEvent("zchain:wallet", { detail: { address: account?.address || null } })); }, [account?.address]);
  return <ConnectButton client={client} wallets={wallets} chain={document.getElementById("join-steps") ? avalancheFuji : zchain} chains={[zchain, avalancheFuji]} theme={theme}
    connectButton={{ label: "Connect wallet", style: { borderRadius: 0, background: ink, color: vel, fontFamily: "IBM Plex Mono, monospace", fontWeight: 600, fontSize: 14, minHeight: 46 } }}
    detailsButton={{ style: { borderRadius: 0, border: `2px solid ${ink}`, background: vel, color: ink } }}
    connectModal={{ size: "compact", title: "Connect to zChain", showThirdwebBranding: false }} appMetadata={{ name: "zChain", url: "https://diamondz.one" }} />;
}

const fmt = (v, d) => (Number(v) / 10 ** d).toLocaleString("en-US", { maximumFractionDigits: d === 6 ? 2 : 4 });
function Row() {
  const account = useActiveAccount(), chain = useActiveWalletChain(), switchChain = useSwitchActiveWalletChain();
  const [s, setS] = useState(null);
  useEffect(() => {
    if (!account) { setS(null); return; }
    let live = true;
    const load = async () => {
      try {
        const zchn = BigInt(await (await fetch("https://rpc.diamondz.one", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getBalance", params: [account.address, "latest"] }) })).json().then(j => j.result || "0x0"));
        const usdc = await readContract({ contract: USDC, method: "function balanceOf(address) view returns (uint256)", params: [account.address] }).catch(() => 0n);
        const pass = await readContract({ contract: IDPASS, method: "function holderOf(address) view returns (bool,uint8,uint8,bool,uint64,uint256)", params: [account.address] }).catch(() => null);
        if (live) setS({ zchn, usdc, pass });
      } catch { /* RPC busy: keep the last values */ }
    };
    load(); const t = setInterval(load, 30000); return () => { live = false; clearInterval(t); };
  }, [account?.address]);
  if (!account) return null;
  const onZ = chain?.id === zchain.id;
  const pass = s?.pass ? (s.pass[0] ? `${s.pass[1] === 1 ? "Business" : "Person"} · ${s.pass[3] ? "check declined" : s.pass[2] === 0 ? "staked" : s.pass[2] === 1 ? "paid" : "granted"}` : "none yet") : "…";
  const cells = [["WALLET", account.address], ["NETWORK", onZ ? "zChain ✓" : `${chain?.name || "another network"}`], ["ZCHN", s ? fmt(s.zchn, 18) : "…"], ["USDC", s ? fmt(s.usdc, 6) : "…"], ["ID PASS", pass]];
  return (
    <div className={`wrow${onZ ? "" : " wrong"}`} role="region" aria-label="Your wallet">
      {cells.map(([k, v]) => <div key={k}>{k}<b className={k === "NETWORK" ? (onZ ? "ok" : "bad") : ""}>{v}</b></div>)}
      <div className="act">{onZ ? <a href="#s4">Get 5 ZCHN</a> : <button type="button" onClick={() => switchChain(zchain).catch(() => {})}>Switch to zChain</button>}</div>
    </div>
  );
}

// one provider for both spots, so they share the same connection
const btnEl = document.getElementById("wallet-connect"), rowEl = document.getElementById("wallet-row"), idEl = document.getElementById("id-steps"), joinEl = document.getElementById("join-steps");
for (const el of [idEl, joinEl]) el?.replaceChildren(); // the static placeholder steps give way to the live ones
const host = document.createElement("div"); document.body.appendChild(host);
createRoot(host).render(<ThirdwebProvider>{btnEl && createPortal(<Connect />, btnEl)}{rowEl && createPortal(<Row />, rowEl)}{idEl && createPortal(<IdSteps client={client} />, idEl)}{joinEl && createPortal(<JoinSteps client={client} />, joinEl)}</ThirdwebProvider>);
