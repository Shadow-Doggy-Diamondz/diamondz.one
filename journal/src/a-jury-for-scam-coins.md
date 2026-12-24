---
slug: a-jury-for-scam-coins
title: A jury for scam coins.
dek: Someone reports a token on Avalanche. A jury on zChain votes in secret. The verdict travels back and settles the bounty. Today it ran from end to end on testnet.
date: 2026-12-24
kicker: Scam Mercenaries on zChain
---
Anyone can copy a coin's name and ticker in a minute. The people who spot the copy first usually get nothing for it but an argument. We think finding a scam is work, and that calling something a scam should take more than one person's word. So we built a place for both: a bounty desk, and a jury.

It runs on testnet with test money, and today it handled its first cases from start to finish.

## How a case works

- **Report.** The person reporting, a Merc, puts down a small stake and names the token, with evidence.
- **Carry.** Avalanche's own messaging takes the case from its C-Chain test network to zChain.
- **Seal.** Jurors vote in secret. Each vote is sealed, so nobody can copy a neighbor.
- **Open.** The votes are revealed together. More than two thirds of the jury has to agree.
- **Settle.** The verdict travels back. If it's a scam, the Merc gets the stake back plus the bounty. If the report was wrong, the stake goes into the pool for the next case. If the jury can't agree, the stake goes home.

## Three cases, three endings

We played every part ourselves, to see whether the machine holds.

- **A copied token.** Three of four jurors said scam. The Merc was paid. We also crashed our own script on purpose halfway through, and the case picked up where it stopped.
- **A wrong report.** Three of four said it wasn't a scam. The Merc lost the stake.
- **A split jury.** Two against two. No bounty, and the stake went back.

Each case took under three minutes, and the desk's balance matched what it owed at the end.

## What a fair jury still needs

A working machine isn't a fair court yet. Before real money goes near it, we have to solve a few things in the open.

- **Jurors who aren't us.** Today's four jurors were our own test wallets.
- **Proof that someone was hurt.** Otherwise a person could make a bad coin, report it and collect.
- **More than one validator.** zChain has one today, and it's ours. A verdict is only as independent as the chain it's written on.

## Next: validators who stake SDM

That last one is what we're working on now. The plan is for people to lock SDM, run a zChain validator and get their SDM back when they stop.

We rehearsed it on a private copy of Avalanche's test network, using our real validator list. The rehearsal was worth it: with the standard setup, one large holder could have pushed every other validator out at once. So we wrote a gate that sits in front of the list. It's designed so that new validators are approved at first, join one at a time, and always get their stake back.

Staking isn't open yet. The contracts are in review, and testnet comes first.

## Check it yourself

- **The bounty desk (Fuji C-Chain):** [0xC0a6FBbe088de391b6a80A56B3473973F1f6a75C](https://testnet.snowtrace.io/address/0xC0a6FBbe088de391b6a80A56B3473973F1f6a75C)
- **The jury (zChain):** [0x02612F9A15E93675b468a4D6A5ddAaB339d817AF](https://explorer.diamondz.one/address/0x02612F9A15E93675b468a4D6A5ddAaB339d817AF)

Want to sit on the jury, or run a validator when staking opens on testnet? Tell us on [X](https://x.com/DiamondzShadoM).

[Build on zChain](https://diamondz.one/build/)
