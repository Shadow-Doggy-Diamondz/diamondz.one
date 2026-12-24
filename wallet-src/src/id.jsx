// diamondz.one/id: the three steps of the zChain ID Pass (owner-picked Figma option A "build sheet", 2026-12-24).
//   01 Get a pass on Fuji: stake test SDM (back after 6 months) or pay 5 test USDC
//   02 Prove it's you: sign → a Didit link (id-service.mjs) → the issuer job stamps KYC_VERIFIED on the Fuji hub
//   03 Send it to zChain: IdentityHub.share(...) on Fuji, delivered to zChain over ICM
// Reads /api/id/status every 15 s; every transaction is the holder's own, from their wallet.
import { useEffect, useState } from "react";
import { getContract, prepareContractCall, readContract, sendAndConfirmTransaction, keccak256, stringToBytes } from "thirdweb";
import { avalancheFuji } from "thirdweb/chains";
import { useActiveAccount, useActiveWalletChain, useSwitchActiveWalletChain } from "thirdweb/react";

const PASS = "0x6bBbfce818397fBb809b5e82D3c2106B893dDea1", HUB = "0x56C59acD10e6A34f9C82a9F6d94fd0BcE9f254E7";
const SDM = "0xcEbEd3F985cAb33b1afd3bc813566EfD1eF0dcF7", USDC = "0x5425890298aed601595a70AB815c96711a31Bc65";
const GATE = "0xf2c311b13C671F16c2d8C0c94a546c2e58798b81", ZCHAIN_ID = "0x48e46498cf5de07a06069d9dfafd44ad8644454498cb9031cc01a34b7c73b109";
const KYC = keccak256(stringToBytes("KYC_VERIFIED"));
const API = "/api/id";
const FAUCET = "https://core.app/tools/testnet-faucet/?subnet=c&token=c";
const USDC_FAUCET = "https://faucet.circle.com/";

const fujiRpc = async (method, params) => (await (await fetch("https://api.avax-test.network/ext/bc/C/rpc", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) })).json()).result;
/** Only ever follow a Didit link. */
const goDidit = (url) => { const u = new URL(url); if (u.protocol !== "https:" || !(u.hostname === "didit.me" || u.hostname.endsWith(".didit.me"))) throw new Error("Unexpected check link"); window.location.href = u.href; };
const ERRS = { HasPass: "You already have a pass.", CoolingDown: "Your last check was declined: wait for the 30-day cooldown.", StaleRate: "Staking is paused for a moment (price update). Try again later or pay instead.", NoRate: "Staking isn't open yet. Pay instead.", Slippage: "The SDM price moved. Try again.", Locked: "Your stake is still locked." };
const plain = (e) => { const t = String(e?.shortMessage || e?.message || e); const k = Object.keys(ERRS).find((x) => t.includes(x)); return k ? ERRS[k] : t.replace(/\s+/g, " ").slice(0, 180); };
const fmt = (v, d, dp = 2) => (Number(v) / 10 ** d).toLocaleString("en-US", { maximumFractionDigits: dp });

export function IdSteps({ client }) {
  const account = useActiveAccount(), chain = useActiveWalletChain(), switchChain = useSwitchActiveWalletChain();
  const [st, setSt] = useState(null), [fuji, setFuji] = useState(null), [busy, setBusy] = useState(""), [msg, setMsg] = useState(""), [tick, setTick] = useState(0), [fresh, setFresh] = useState(false);
  const [sent, setSent] = useState(() => { try { return localStorage.getItem("zid-share") || ""; } catch { return ""; } });
  const c = (address) => getContract({ client, chain: avalancheFuji, address });
  const me = account?.address;

  useEffect(() => {
    if (!me) { setSt(null); setFuji(null); return; }
    let live = true;
    const load = async () => {
      try {
        const [s, holder, avax, sdm, usdc, quote, sdmAllow, usdcAllow] = await Promise.all([
          fetch(`${API}/status?wallet=${me}`).then((r) => { if (!r.ok) throw new Error("status"); return r.json(); }),
          readContract({ contract: c(PASS), method: "function holderOf(address) view returns (bool,uint8,uint8,bool,uint64,uint256)", params: [me] }),
          fujiRpc("eth_getBalance", [me, "latest"]).then((x) => BigInt(x || "0x0")),
          readContract({ contract: c(SDM), method: "function balanceOf(address) view returns (uint256)", params: [me] }),
          readContract({ contract: c(USDC), method: "function balanceOf(address) view returns (uint256)", params: [me] }),
          readContract({ contract: c(PASS), method: "function quoteStake(uint8) view returns (uint256)", params: [0] }),
          readContract({ contract: c(SDM), method: "function allowance(address,address) view returns (uint256)", params: [me, PASS] }),
          readContract({ contract: c(USDC), method: "function allowance(address,address) view returns (uint256)", params: [me, PASS] }),
        ]);
        // the pass comes straight from Fuji (never offer a second pass because the status service hiccupped)
        const pass = holder[0] ? { kind: holder[1] === 1 ? "business" : "person", via: Number(holder[2]), declined: holder[3], unlockAt: Number(holder[4]), sdm: holder[5] } : null;
        if (live) { setSt({ ...s, pass }); setFuji({ avax, sdm, usdc, quote, sdmAllow, usdcAllow }); setFresh(true); }
      } catch { /* RPC busy: keep the last values */ }
    };
    load(); const t = setInterval(load, 15000); return () => { live = false; clearInterval(t); };
  }, [me, tick]);

  const onFuji = chain?.id === avalancheFuji.id;
  const run = async (label, f) => {
    setBusy(label); setMsg("");
    try {
      if (!onFuji && label !== "check") await switchChain(avalancheFuji);
      await f();
      setFresh(false); setTick((x) => x + 1); // buttons stay off until the next read shows the result
    } catch (e) { setMsg(plain(e)); }
    finally { setBusy(""); }
  };
  const send = (address, method, params) => sendAndConfirmTransaction({ account, transaction: prepareContractCall({ contract: c(address), method, params }) });
  const signed = async (purpose) => {
    const n = await (await fetch(`${API}/nonce?wallet=${me}${purpose === "gas" ? "&for=gas" : ""}`)).json();
    const sig = await account.signMessage({ message: n.message });
    const r = await fetch(`${API}/${purpose === "gas" ? "gas" : "start"}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ wallet: me, nonce: n.nonce, ts: n.ts, sig }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok && !j.status) throw new Error(j.error || `Error ${r.status}`);
    return j;
  };

  const pass = st?.pass, verified = !!st?.onFuji, onZ = !!st?.onZchain;
  const lowGas = fuji && fuji.avax < 500000000000000n; // 0.0005 AVAX
  const s1 = pass ? "done" : "now", s2 = !pass ? "later" : verified ? "done" : "now", s3 = onZ ? "done" : verified ? "now" : "later";
  const off = !me || !!busy || !fresh;

  const Btn = ({ k, children, onClick, primary }) => <button type="button" className={`ib${primary ? " p" : ""}`} disabled={off} onClick={onClick}>{busy === k ? "Waiting for your wallet…" : children}</button>;

  return (
    <>
      <div className="steps">
        <section className={`st ${s1}`}>
          <header><b>01</b><span className="tag">{s1 === "done" ? "Done" : "Now"}</span></header>
          <h3>Get a pass</h3>
          {pass ? (
            <>
              <p>You hold a {pass.kind} pass{pass.via === 0 ? `, staked ${fmt(pass.sdm, 18, 0)} SDM` : ""}. It covers your identity check.</p>
              {pass.declined && <p className="note">Your check was declined.{pass.via === 0 ? " Your stake is free to take back now." : ""}</p>}
              {pass.via === 0 && (pass.declined || Date.now() / 1000 > pass.unlockAt) && <Btn k="withdraw" onClick={() => run("withdraw", () => send(PASS, "function withdraw()", []))}>Take my SDM back</Btn>}
            </>
          ) : (
            <>
              <p>Stake {fuji ? `${fmt(fuji.quote, 18, 0)} ` : ""}test SDM for 6 months (you get it back), or pay 5 test USDC once. It covers the identity check. On Avalanche Fuji.</p>
              {lowGas && <><Btn k="gas" primary onClick={() => run("gas", async () => { const j = await signed("gas"); if (!j.ok) throw new Error(j.error || "No gas sent"); })}>Get test gas</Btn><small className="hint">Free, once per wallet: a little test AVAX for these steps. Or use the <a href={FAUCET} target="_blank" rel="noreferrer">Avalanche faucet</a>.</small></>}
              {!lowGas && fuji && fuji.quote > 0n && fuji.sdm < fuji.quote && <Btn k="sdm" onClick={() => run("sdm", () => send(SDM, "function faucet()", []))}>Get 10,000 test SDM</Btn>}
              {!lowGas && fuji && fuji.quote > 0n && fuji.sdm >= fuji.quote && <Btn k="stake" primary onClick={() => run("stake", async () => {
                if (fuji.sdmAllow < fuji.quote) await send(SDM, "function approve(address,uint256) returns (bool)", [PASS, fuji.quote]);
                await send(PASS, "function stake(uint8,uint256) returns (uint256)", [0, fuji.quote]);
              })}>Stake {fmt(fuji.quote, 18, 0)} SDM</Btn>}
              {!lowGas && fuji && (fuji.usdc >= 5000000n ? <Btn k="buy" onClick={() => run("buy", async () => {
                if (fuji.usdcAllow < 5000000n) await send(USDC, "function approve(address,uint256) returns (bool)", [PASS, 5000000n]);
                await send(PASS, "function buy(uint8) returns (uint256)", [0]);
              })}>Pay 5 USDC</Btn> : <small className="hint">To pay instead, get test USDC (Avalanche Fuji) from <a href={USDC_FAUCET} target="_blank" rel="noreferrer">Circle's faucet</a>.</small>)}
            </>
          )}
        </section>
        <section className={`st ${s2}`}>
          <header><b>02</b><span className="tag">{s2 === "done" ? "Done" : s2 === "now" ? "Now" : "Next"}</span></header>
          <h3>Prove it's you</h3>
          <p>A 2-minute check with Didit: a photo of your ID and a short selfie video. We never see or keep your ID: only a yes or no comes back.</p>
          {s2 === "now" && (st?.check === "started"
            ? <><p className="note">Check started. The result lands here within about 10 minutes of finishing on Didit.</p><Btn k="check" onClick={() => run("check", async () => { const j = await signed("verify"); if (j.url) goDidit(j.url); else if (j.status) setMsg(`Your check is ${j.status}.`); })}>Open my check again</Btn></>
            : <Btn k="check" primary onClick={() => run("check", async () => { const j = await signed("verify"); if (j.url) goDidit(j.url); else if (j.status) setMsg(`Your check is ${j.status}.`); })}>Start the check →</Btn>)}
        </section>
        <section className={`st ${s3}`}>
          <header><b>03</b><span className="tag">{s3 === "done" ? "Done" : s3 === "now" ? "Now" : "Next"}</span></header>
          <h3>Send it to zChain</h3>
          <p>One transaction on Fuji sends your "verified person" stamp to zChain, where quests and apps can read it.</p>
          {s3 === "now" && (sent === me
            ? <p className="note">Sent. Arriving on zChain in a minute or two…</p>
            : <Btn k="share" primary onClick={() => run("share", async () => { await send(HUB, "function share(bytes32 claimType, bytes32 blockchainID, address gate, address account) returns (bytes32)", [KYC, ZCHAIN_ID, GATE, me]); try { localStorage.setItem("zid-share", me); } catch {} setSent(me); })}>Send to zChain</Btn>)}
          {s3 === "done" && <p className="note ok">Verified on zChain ✓ You can win <a href="https://shadowtv.diamondz.one/quests">ShadowTV quests</a>.</p>}
        </section>
      </div>
      {!me && <p className="msg">Connect your wallet to start. Use the same wallet you sign in to ShadowTV with.</p>}
      {msg && <p className="msg bad" role="alert">{msg}</p>}
      {me && fuji && <p className="msg">Fuji: {fmt(fuji.avax, 18, 4)} AVAX · {fmt(fuji.sdm, 18, 0)} test SDM · {fmt(fuji.usdc, 6)} test USDC</p>}
    </>
  );
}
