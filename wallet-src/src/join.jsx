// diamondz.one/build/validator/join: a person puts their own node on zChain's validator list, from their own wallet.
//   01 Your node: paste its answer; the helper checks the proof and whether our node has met it (/api/validators/check)
//   02 Test SDM: 100,000 test SDM from the helper, asked for by a command on the node's own server, once per node
//   03 Stake and join: while the gate is by approval, first a request to us (this wallet with this node), then up to four transactions on Fuji. The rules live in ValidatorGate, not here.
// After that the helper (relay.mjs) carries the messages to the P-Chain and back.
import { useEffect, useState } from "react";
import { getContract, prepareContractCall, readContract, sendAndConfirmTransaction } from "thirdweb";
import { avalancheFuji } from "thirdweb/chains";
import { useActiveAccount, useActiveWalletChain, useSwitchActiveWalletChain } from "thirdweb/react";

const TSDM = "0x9FbDA73015Dff069e6FedE3272E516e3CaeA81a0", STSDM = "0x9f007da43a80e6191c2Bf344C9792b378cA80BBe", STAKING = "0xbee2d8D2f0bd8C3E74d4abdf77d50043b33Db31D", LIST = "0x2beC67eEAD9Cb9f7e048D411644E727e6Db082BE", GATE = "0x60B15d2470D463C6409ea350C9d7CFaC9DDE7828";
const HELPER = "0xc71b13a6fbba820dda2c41ad11ef73a3a3284089", DISABLER = "0x1e8cd32fc986230fe4f4e58f1630b9de12972d86"; // P-Chain owners of the balance we pay, and of the off switch
const STAKE = 100000n * 10n ** 18n, DAYS14 = 14n * 86400n, API = "/api/validators", LINK = "https://testnet.snowtrace.io/address/";
const BAL = "function balanceOf(address) view returns (uint256)", ALLOW = "function allowance(address,address) view returns (uint256)", OK = "function approve(address,uint256) returns (bool)";
const NAMES = { NotLive: "Joining isn't open yet.", Paused: "Joining is paused for the moment.", TooSoon: "Someone joined less than a day ago. One node can join per day: try again later.", OverCap: "All places for outside validators are taken right now.", NotApproved: "Joining is by approval right now. Write to labz@diamondz.one.", NodeAlreadyRegistered: "This node is already on the list.", MinStakeDurationNotPassed: "You can leave 14 days after joining.", ValidatorIneligibleForRewards: "Your node was online too little for a reward.", "rejected": "You closed the request in your wallet. Nothing was sent.", "insufficient funds": "Your wallet needs a little test AVAX for the fee." };
const plain = (e) => { const t = String(e?.shortMessage || e?.message || e); const k = Object.keys(NAMES).find((x) => t.toLowerCase().includes(x.toLowerCase())); return k ? NAMES[k] : t.replace(/\s+/g, " ").slice(0, 180); };
const fmt = (v) => (Number(v) / 1e18).toLocaleString("en-US", { maximumFractionDigits: 0 });
const when = (s) => new Date(Number(s) * 1000).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const ask = async (path, body) => { const r = await fetch(API + path, body && { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Our helper isn't answering. Try again in a minute."); return j; };
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
/** The node's 20 bytes, worked out here from what the person pasted: what they sign never comes from our server. */
const nodeHex = (id) => { let n = 0n; for (const ch of id.replace(/^NodeID-/, "")) { const i = B58.indexOf(ch); if (i < 0) throw new Error("That node ID is not in the right form."); n = n * 58n + BigInt(i); } return "0x" + n.toString(16).padStart(48, "0").slice(0, 40); };
const saved = () => { try { return localStorage.getItem("zval-answer") || ""; } catch { return ""; } };

export function JoinSteps({ client }) {
  const account = useActiveAccount(), chain = useActiveWalletChain(), switchChain = useSwitchActiveWalletChain(), me = account?.address;
  const [text, setText] = useState(saved), [node, setNode] = useState(null), [st, setSt] = useState(null), [down, setDown] = useState(false), [bal, setBal] = useState(null), [mine, setMine] = useState([]), [busy, setBusy] = useState(""), [msg, setMsg] = useState(""), [tick, setTick] = useState(0), [copied, setCopied] = useState(""), [okd, setOkd] = useState(null);
  const c = (address) => getContract({ client, chain: avalancheFuji, address });

  useEffect(() => {
    let live = true;
    const load = async () => {
      try { const s = await ask("/status" + (me ? `?wallet=${me}` : "")); if (live) { setSt(s); setDown(false); } if (me) { const m = await Promise.all(s.mine.map(async (x) => { const v = await readContract({ contract: c(LIST), method: "function getValidator(bytes32) view returns ((uint8 status, bytes nodeID, uint64 startingWeight, uint64 sentNonce, uint64 receivedNonce, uint64 weight, uint64 startTime, uint64 endTime))", params: [x.id] }); return { ...x, status: Number(v.status), start: v.startTime }; })); if (live) setMine(m); } }
      catch { if (live) setDown(true); }
      if (!me) { if (live) { setBal(null); setMine([]); } return; }
      try { const read = (a, method, params) => readContract({ contract: c(a), method, params }); const [sdm, st_, a1, a2] = await Promise.all([read(TSDM, BAL, [me]), read(STSDM, BAL, [me]), read(TSDM, ALLOW, [me, STSDM]), read(STSDM, ALLOW, [me, STAKING])]); if (live) setBal({ sdm, st: st_, a1, a2, for: me }); } catch { /* network busy: keep the last values */ }
    };
    load(); const t = setInterval(load, 15000); return () => { live = false; clearInterval(t); };
  }, [me, tick]);

  // Has the owner approved exactly this wallet with this node and key? Read from the gate itself. The approval is used up by joining, so also ask the list whether this node has signed up already.
  useEffect(() => {
    let live = true; if (!me || !node) { setOkd(null); return; }
    const k = `${me}${node.nodeID}`, look = async () => { try { const key = await readContract({ contract: c(GATE), method: "function approvalKey(address,bytes,bytes) view returns (bytes32)", params: [me, node.nodeHex, node.key] }), yes = await readContract({ contract: c(GATE), method: "function approved(bytes32) view returns (bool)", params: [key] }), id = await readContract({ contract: c(LIST), method: "function getNodeValidationID(bytes) view returns (bytes32)", params: [node.nodeHex] }); if (live) setOkd({ k, yes, listed: BigInt(id) !== 0n }); } catch { /* network busy: keep the last answer */ } };
    look(); const t = setInterval(look, 15000); return () => { live = false; clearInterval(t); };
  }, [me, node, tick]);

  const run = async (label, f, chainNeeded = true) => { setBusy(label); setMsg(""); try { if (chainNeeded && chain?.id !== avalancheFuji.id) await switchChain(avalancheFuji); await f(); } catch (e) { setMsg(plain(e)); } finally { setBusy(""); setTick((x) => x + 1); } };
  const send = (address, method, params) => sendAndConfirmTransaction({ account, transaction: prepareContractCall({ contract: c(address), method, params }) });
  const answer = () => { try { return JSON.parse(text); } catch { throw new Error("That isn't the whole answer. Copy everything from the first { to the last }."); } };
  const check = () => run("check", async () => { setNode(null); const n = await ask("/check", { answer: answer() }); try { localStorage.setItem("zval-answer", text); } catch {} const r = answer().result ?? answer(); setNode({ reached: n.reached, taken: n.taken, nodeID: r.nodeID, nodeHex: nodeHex(r.nodeID), key: r.nodePOP.publicKey, pop: r.nodePOP.proofOfPossession }); }, false);
  const join = () => run("join", async () => {
    const own = { threshold: 1, addresses: [HELPER] }, dis = { threshold: 1, addresses: [DISABLER] };
    if (st.balanceOwner !== HELPER || st.disableOwner !== DISABLER) throw new Error("This page is out of date. Reload it.");
    const read = (a, method, params) => readContract({ contract: c(a), method, params }), [have, a1, a2] = await Promise.all([read(STSDM, BAL, [me]), read(TSDM, ALLOW, [me, STSDM]), read(STSDM, ALLOW, [me, STAKING])]);
    if (have < STAKE) { const need = STAKE - have; setBusy("join1"); if (a1 < need) await send(TSDM, OK, [STSDM, need]); setBusy("join2"); await send(STSDM, "function deposit(uint256)", [need]); }
    if (a2 < STAKE) { setBusy("join3"); await send(STSDM, OK, [STAKING, STAKE]); }
    setBusy("join4"); await send(STAKING, "function initiateValidatorRegistration(bytes nodeID, bytes blsPublicKey, (uint32 threshold, address[] addresses) remainingBalanceOwner, (uint32 threshold, address[] addresses) disableOwner, uint16 delegationFeeBips, uint64 minStakeDuration, uint256 stakeAmount, address rewardRecipient) returns (bytes32)", [node.nodeHex, node.key, own, dis, 100, DAYS14, STAKE, me]);
  });
  const leave = (x, force) => run("leave" + x.id, () => send(STAKING, `function ${force ? "forceInitiateValidatorRemoval" : "initiateValidatorRemoval"}(bytes32,bool,uint32)`, [x.id, false, 0]));

  const active = mine.filter((x) => !x.done && x.status < 4), here = node && active.find((x) => x.nodeID === node.nodeID), ready = bal && bal.for === me;
  const nodeOk = node?.reached === "yes" && (!node.taken || here), funded = ready && bal.sdm + bal.st >= STAKE, known = okd?.k === `${me}${node?.nodeID}`, approved = known && okd.yes, signed = known && okd.listed && !here, byUs = st?.live && !st.paused && !st.open, open = st?.live && !st?.paused && (st?.open || approved), wait = st?.nextJoin && st.nextJoin * 1000 > Date.now();
  const s1 = nodeOk ? "done" : "now", s2 = !nodeOk ? "later" : funded || here || signed ? "done" : "now", s3 = here ? "done" : nodeOk && (funded || signed) ? "now" : "later", asking = s3 === "now" && byUs && known && !approved && !signed;
  const request = asking ? `Please approve my zChain validator.\n\nWallet: ${me}\nNode: ${node.nodeID}\nPublic key: ${node.key}\n\nAbout me and my server:\n` : "";
  const copy = (k, t) => navigator.clipboard.writeText(t).then(() => setCopied(k), () => setMsg("Copy it by hand: select the text and copy."));
  const gift = node && me ? `curl -4 -s https://diamondz.one/api/validators/test-sdm -H 'content-type: application/json' -d @- <<'EOF'\n${JSON.stringify({ wallet: me, answer: { nodeID: node.nodeID, nodePOP: { publicKey: node.key, proofOfPossession: node.pop } } })}\nEOF` : "";
  const Tag = ({ s }) => <span className="tag">{s === "done" ? "Done" : s === "now" ? "Now" : "Next"}</span>;
  const btn = (k, label, onClick, primary, off) => <button type="button" className={`ib${primary ? " p" : ""}`} disabled={!!busy || off} onClick={onClick}>{busy === k || (k === "join" && busy.startsWith("join")) ? "Working…" : label}</button>;

  return (
    <>
      {down && <p className="msg bad" role="alert">Our helper isn't answering right now, so you can't join this minute. Validators already on the list keep running.</p>}
      {st && (!st.live || st.paused || byUs) && <p className="msg shut">{byUs ? "We approve each validator ourselves right now. Check your node first, get your test SDM, then ask us in step 03." : st.live ? "Joining is paused for the moment." : "Joining isn't open yet. You can set up your node and check it here today."}</p>}
      <div className="steps">
        <section className={`st ${s1}`}><header><b>01</b><Tag s={s1} /></header><h3>Check your node</h3>
          <p>On your server, run the "Show the public details" command from step 5 of <a href="../">the guide</a> and paste the whole answer here. It holds nothing secret.</p>
          <label htmlFor="answer">Your node's answer</label>
          <textarea id="answer" rows="6" spellCheck="false" value={text} onChange={(e) => { setText(e.target.value); setNode(null); }} placeholder='{"jsonrpc":"2.0","result":{"nodeID":"NodeID-…' />
          {btn("check", "Check my node", check, !nodeOk, !text.trim())}
          {node && <p className={`note ${nodeOk ? "ok" : "bad"}`} role="status">{node.taken && !here ? `${node.nodeID} is already on the list.` : node.reached === "yes" ? `${node.nodeID} is online and follows zChain.` : node.reached === "not reached" ? "The details are right, but our node hasn't met yours yet. Is it synced, and is port 9651 open? A new node can take an hour." : "Our node sees yours, but it isn't following zChain. Check track-subnets in its settings."}</p>}
        </section>
        <section className={`st ${s2}`}><header><b>02</b><Tag s={s2} /></header><h3>Get test SDM</h3>
          <p>You stake 100,000 test SDM. It has no value, and it comes back when you leave. Run this on your node's server and we send the whole amount to your wallet.</p>
          {s2 === "now" && me && <><pre id="gift" tabIndex="0">{gift}</pre>{btn("copy", copied === "gift" ? "Copied" : "Copy the command", () => copy("gift", gift), true)}</>}
          {s2 === "now" && !me && <p className="note">Connect your wallet to get the command.</p>}
          {ready && <p className="note">You have {fmt(bal.sdm)} test SDM{bal.st > 0n ? ` and ${fmt(bal.st)} ready to stake` : ""}.</p>}
          <small className="hint">Your wallet also needs a little test AVAX for fees: <a href="/build/#s4">get some on the Build page</a>.</small>
        </section>
        <section className={`st ${s3}`}><header><b>03</b><Tag s={s3} /></header><h3>Stake and join</h3>
          <p>Your wallet asks you to confirm up to four steps on Avalanche Fuji. Then we register your node and pay its first two weeks. That takes a few minutes.</p>
          {busy.startsWith("join") && busy.length === 5 && <p className="note" role="status">Step {busy[4]} of 4: confirm in your wallet.</p>}
          {asking && <><p className="note">First we approve this wallet with this node. Send us this:</p><pre id="request" tabIndex="0">{request.trim()}</pre>
            {btn("mail", "Email the request", () => { window.location.href = `mailto:labz@diamondz.one?subject=${encodeURIComponent("Approve my zChain validator")}&body=${encodeURIComponent(request)}`; }, true)} {btn("copyreq", copied === "request" ? "Copied" : "Copy it", () => copy("request", request))}
            <p className="note">We write back to you. This step opens by itself once you're approved.</p></>}
          {signed && <p className="note" role="status">This node is signed up. If you just joined, it appears below in a minute or two.</p>}
          {s3 === "now" && approved && byUs && !signed && <p className="note ok">You're approved.</p>}
          {s3 === "now" && !signed && !asking && (known || !byUs) && btn("join", "Stake and join", join, true, !open || wait || !ready || !st)}
          {s3 === "now" && !signed && !asking && open && wait && <p className="note">One node can join per day. Next place: {when(st.nextJoin)}.</p>}
          {here && <p className="note ok">You're on the list. Follow it below.</p>}
        </section>
      </div>
      {!me && <p className="msg">You can check your node without a wallet. Connect one to stake and join.</p>}
      {msg && <p className="msg bad" role="alert">{msg}</p>}
      {me && (mine.length > 0 || (ready && bal.st > 0n)) && <section className="yours" aria-label="Your validators"><h2>Your validators</h2>
        {mine.map((x) => { const free = Number(x.start) + Number(DAYS14), can = x.status === 2 && Date.now() / 1000 > free; return <div className="v" key={x.id}><b>{x.nodeID || "New node"}</b>
          <p>{x.status === 2 ? `Validating since ${when(x.start)}.${x.uptime ? ` ${Math.floor(x.uptime / 3600).toLocaleString("en-US")} hours online so far.` : ""} ${can ? "You can leave whenever you like." : `You can leave from ${when(free)}.`}${x.days >= 0 && x.days < 4 ? ` Its network balance lasts about ${x.days} more days: write to labz@diamondz.one.` : ""}` : x.status === 1 ? "Joining. Our helper is registering your node: this takes a few minutes." : x.status === 3 ? "Leaving. Your stake comes back in a few minutes." : x.status === 5 ? "This sign-up ran out before it finished. Your stake is back." : "You left. Your stake is back."}</p>
          {x.status === 1 && x.note?.startsWith("waiting for their proof") && <p className="note bad">Paste your node's answer in step 01 and check it: we need its proof to go on.</p>}
          {can && btn("leave" + x.id, "Leave and take my stake back", () => leave(x, false))}
          {can && msg === NAMES.ValidatorIneligibleForRewards && btn("leave" + x.id, "Leave without a reward", () => leave(x, true))}</div>; })}
        {ready && bal.st > 0n && !active.some((x) => x.status === 1) && <div className="v"><p>{fmt(bal.st)} staked SDM is free in your wallet.</p>{btn("out", "Turn it back into test SDM", () => run("out", () => send(STSDM, "function withdraw(uint256)", [bal.st])))}</div>}
      </section>}
    </>
  );
}
