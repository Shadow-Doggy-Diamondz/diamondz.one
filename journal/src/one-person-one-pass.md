---
slug: one-person-one-pass
title: One person, one pass.
dek: zChain's new building blocks: an ID Pass that proves you're a real person without putting your ID on chain, a public log of media activity, and a quest board only verified people can place on.
date: 2026-12-26
publish: 2026-12-26T18:00:00Z
kicker: The upgrades · 2 of 4
---
Every reward program online runs into the same wall: one person can be a thousand wallets. Airdrops get farmed, leaderboards fill with bots, and the people who actually showed up get a thousandth of what they earned. We wanted zChain to start from the opposite end: one person, one place. So the first upgrades are three building blocks any app on zChain can use.

## The ID Pass

The [ID Pass](https://diamondz.one/id/) is how you prove, once, that you're a real person.

- **Get a pass.** Stake $10 of SDM for six months (you get it back) or pay $5. The pass covers the cost of the check.
- **Prove it's you.** A two-minute check with Didit: a photo of your ID and a short selfie video.
- **Send it to zChain.** A "verified person" stamp lands on your wallet, and any app on zChain can ask yes or no.

What goes on chain is a yes, and a fingerprint of the check. Your name, photo and document number stay with Didit. The same ID, or the same person, on a second wallet is refused, so one person really is one wallet. On the testnet the page sends you a little free gas, so nobody has to find a faucet first.

## The quest board

The quest board is a contract that ranks fans on what they do. It's on testnet, so pots are test tokens for now.

- A creator funds a pot in testnet USDC and sets a rule, such as "listen 30 minutes to my show".
- When the quest ends, the top verified fans split the pot by rank, top-heavy, and claim it themselves.
- An hour after a pot is posted, it's locked: the funder can't pull it back once fans are working for it.
- Every payout publishes its evidence, so anyone can check who placed and why.

Only verified people can place. Fake accounts can sign up all they like; they never take a place on the board.

## The social log

The social log is where fans' activity becomes public record. Likes, shares, comments and listening sessions are written to zChain every ten minutes as counts, never as content. A comment's text never leaves the app it was written in. Any contract can read the running totals, so anything built on zChain can use them. Today our own job writes those counts; the last article this week is about changing that.

## The details

- **Quest board:** [0xb63D4deb58D9f24ad8143be663b6D0e1974028d8](https://explorer.diamondz.one/address/0xb63D4deb58D9f24ad8143be663b6D0e1974028d8)
- **ID check on zChain:** [0x8FBCd313deA6Ab41ecc0946381f3916cd9eD63F6](https://explorer.diamondz.one/address/0x8FBCd313deA6Ab41ecc0946381f3916cd9eD63F6)
- **Social log:** [0x602b869eEf1C9F0487F31776bad8Af3C4A173394](https://explorer.diamondz.one/address/0x602b869eEf1C9F0487F31776bad8Af3C4A173394)
- **ID Pass (Fuji C-Chain):** [0x6bBbfce818397fBb809b5e82D3c2106B893dDea1](https://testnet.snowtrace.io/address/0x6bBbfce818397fBb809b5e82D3c2106B893dDea1)

Building something? All of it is open to call on testnet: [start here](https://diamondz.one/build/).

Tomorrow: the first app to use it, ShadowTV.

[Get your ID Pass](https://diamondz.one/id/)
