// Wallet side of diamondz.one/cut/rewards: connect, claim test SDM, move it between zChain and Fuji.
// The page (index.html) draws everything; this file only talks to wallets and chains, through window.zr and "zchain:wallet".
import { createRoot } from "react-dom/client";
import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { createThirdwebClient, defineChain, getContract, readContract, prepareContractCall, sendAndConfirmTransaction } from "thirdweb";
import { avalancheFuji } from "thirdweb/chains";
import { ThirdwebProvider, ConnectButton, useActiveAccount, useActiveWallet, useConnectModal, lightTheme, darkTheme } from "thirdweb/react";
import { createWallet, inAppWallet } from "thirdweb/wallets";

const client = createThirdwebClient({ clientId: "b1c4d85a2601e8268c98039ccb1de1db" });
const zchain = defineChain({ id: 878317, name: "zChain Testnet", rpc: "https://rpc.diamondz.one", testnet: true,
  nativeCurrency: { name: "ZCHN", symbol: "ZCHN", decimals: 18 }, blockExplorers: [{ name: "zChain explorer", url: "https://explorer.diamondz.one" }] });
const fuji = defineChain({ ...avalancheFuji, rpc: "https://avalanche-fuji-c-chain-rpc.publicnode.com" });
const at = (chain, address) => getContract({ client, chain, address });
const rewards = at(zchain, "0x730d86179AC7D1291dA58698B5df3C56b70Fa658"), zSdm = at(zchain, "0x0f70821f135fbf1FC0157F0ab9edb4Af041324ac");
const fSdm = at(fuji, "0x9FbDA73015Dff069e6FedE3272E516e3CaeA81a0"), home = at(fuji, "0x1D81210520198cD2d7bd602661aa127Edb33D2c6");
const ID = { fuji: "0x7fc93d85c6d62c5b2ac0b519c87010ea5294012d1e407030d6acd0021cac10d5", zchain: "0x48e46498cf5de07a06069d9dfafd44ad8644454498cb9031cc01a34b7c73b109" };
const ZERO = "0x0000000000000000000000000000000000000000";
const wallets = [
  inAppWallet({ auth: { options: ["email", "google", "x", "apple", "discord", "telegram", "passkey"] } }),
  createWallet("io.metamask"), createWallet("app.core.extension"), createWallet("io.rabby"), createWallet("com.coinbase.wallet"), createWallet("walletConnect"),
];
const read = (contract, method, params = []) => readContract({ contract, method, params });
const bal = "function balanceOf(address) view returns (uint256)", allow = "function allowance(address,address) view returns (uint256)", appr = "function approve(address spender,uint256 amount) returns (bool)";
const SEND = "function send((bytes32 destinationBlockchainID,address destinationTokenTransferrerAddress,address recipient,address primaryFeeTokenAddress,uint256 primaryFee,uint256 secondaryFee,uint256 requiredGasLimit,address multiHopFallback) input,uint256 amount)";

let wallet = null, openModal = null;
const on = async (chain) => { if (!wallet) throw new Error("no wallet"); if (wallet.getChain()?.id !== chain.id) await wallet.switchChain(chain); return wallet.getAccount(); };
// a mined transaction can still have failed; thirdweb hands that back without throwing
const send = async (account, contract, method, params) => { const r = await sendAndConfirmTransaction({ account, transaction: prepareContractCall({ contract, method, params }) }); if (r.status !== "success") throw new Error("transaction reverted"); return r; };

window.zr = {
  connect: () => openModal?.(),
  // one failed read must not blank the page: each value is null when its chain can't be reached
  async read(a) {
    const safe = (p) => p.catch(() => null);
    const [root, paused, end, claimed, onZ, onF, gas] = await Promise.all([safe(read(rewards, "function root() view returns (bytes32)")), safe(read(rewards, "function paused() view returns (bool)")), safe(read(rewards, "function claimsEnd() view returns (uint64)")),
      a ? safe(read(rewards, "function claimed(address) view returns (uint256)", [a])) : null, a ? safe(read(zSdm, bal, [a])) : null, a ? safe(read(fSdm, bal, [a])) : null,
      a ? safe(fetch("https://rpc.diamondz.one", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getBalance", params: [a, "latest"] }) }).then((r) => r.json()).then((j) => BigInt(j.result))) : null]);
    return { root, paused, end, claimed, onZ, onF, gas };
  },
  async claim(earned, proof) { const acc = await on(zchain); return (await send(acc, rewards, "function claim(address account,uint256 earned,bytes32[] proof)", [acc.address, BigInt(earned), proof])).transactionHash; },
  // toFuji: burn on zChain, unlock on Fuji. Otherwise: lock on Fuji, mint on zChain.
  async move(toFuji, amount, say) {
    const from = toFuji ? zchain : fuji, token = toFuji ? zSdm : fSdm, bridge = toFuji ? zSdm : home, dest = toFuji ? fSdm : zSdm;
    const acc = await on(from), a = acc.address;
    if ((await read(token, allow, [a, bridge.address])) < amount) { say("Step 1 of 2: allow the bridge to move this amount."); await send(acc, token, appr, [bridge.address, amount]); }
    say("Confirm the move in your wallet.");
    const before = await read(dest, bal, [a]);
    const r = await send(acc, bridge, SEND, [{ destinationBlockchainID: toFuji ? ID.fuji : ID.zchain, destinationTokenTransferrerAddress: toFuji ? home.address : zSdm.address, recipient: a,
      primaryFeeTokenAddress: ZERO, primaryFee: 0n, secondaryFee: 0n, requiredGasLimit: 250000n, multiHopFallback: ZERO }, amount]);
    say("Sent. Waiting for it to arrive.");
    for (let i = 0; i < 45; i++) { await new Promise((f) => setTimeout(f, 4000)); if ((await read(dest, bal, [a]).catch(() => before)) >= before + amount) return { hash: r.transactionHash, arrived: true }; }
    return { hash: r.transactionHash, arrived: false };
  },
};

const night = () => document.body.classList.contains("night");
function App() {
  const account = useActiveAccount(), w = useActiveWallet(), { connect } = useConnectModal(), [dark, setDark] = useState(night());
  useEffect(() => { const f = () => setDark(night()); addEventListener("cut:theme", f); return () => removeEventListener("cut:theme", f); }, []);
  const c = dark ? { bg: "#06060A", ink: "#E8EBF0", line: "#23252F", hot: "#6AD7FF" } : { bg: "#F4F4F0", ink: "#1E2229", line: "#1E2229", hot: "#D93A22" };
  const theme = (dark ? darkTheme : lightTheme)({ colors: { accentButtonBg: c.ink, accentButtonText: c.bg, primaryButtonBg: c.ink, primaryButtonText: c.bg, modalBg: c.bg, borderColor: c.line, accentText: c.hot } });
  const look = { borderRadius: dark ? 999 : 0, border: `${dark ? 1 : 2}px solid ${c.line}`, background: "transparent", color: c.ink, fontFamily: dark ? "JetBrains Mono, monospace" : "IBM Plex Mono, monospace", fontWeight: 600, fontSize: 14, minHeight: 46, minWidth: 0 };
  const modal = { client, wallets, chain: zchain, theme, size: "compact", title: "Connect to zChain", showThirdwebBranding: false, appMetadata: { name: "zChain", url: "https://diamondz.one" } };
  useEffect(() => { openModal = () => connect(modal).catch(() => {}); });
  useEffect(() => { wallet = w || null; dispatchEvent(new CustomEvent("zchain:wallet", { detail: { address: account?.address || null } })); }, [w, account?.address]);
  return createPortal(<ConnectButton client={client} wallets={wallets} chain={zchain} chains={[zchain, fuji]} theme={theme} connectButton={{ label: "Connect wallet", style: look }} detailsButton={{ style: look }}
    connectModal={{ size: "compact", title: modal.title, showThirdwebBranding: false }} appMetadata={modal.appMetadata} />, document.getElementById("wallet-connect"));
}
const host = document.createElement("div"); document.body.appendChild(host);
createRoot(host).render(<ThirdwebProvider><App /></ThirdwebProvider>);
