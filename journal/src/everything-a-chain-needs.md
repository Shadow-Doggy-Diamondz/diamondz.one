---
slug: everything-a-chain-needs
title: Everything a chain needs.
dek: Our Avalanche L1 now runs on our own node, with our own RPC, explorer and relayer, money moving in and out, and live Chainlink prices.
date: 2026-12-25
publish: 2026-12-25T18:00:00Z
kicker: The chain · 1 of 4
---
zChain went live on Avalanche's Fuji testnet on December 23. A launch is the easy part. The real work is everything a chain needs before anyone can build on it: a node you control, an RPC developers can hit, an explorer, a way to move money in and out, and prices you can trust. In the two days since, zChain got all of it.

## It runs on our own node

zChain launched with a validator managed by Avalanche's Builder Console. On launch day we added our own node, raised its weight step by step (the Validator Manager lets each change move at most 20% of the total), then removed the managed one. zChain now runs on our node alone. Nobody else can stop it, and nobody else sets its rules.

## Developers get the basics, done properly

- **RPC.** https://rpc.diamondz.one for everyone, https://dev-rpc.diamondz.one with tracing for builders. Both sit behind a gateway with a method allowlist and per-address limits, so nothing reaches the node that shouldn't.
- **Explorer.** [explorer.diamondz.one](https://explorer.diamondz.one), our own Blockscout, with verified contracts.
- **Faucet.** 5 test ZCHN a day from the [Build page](https://diamondz.one/build/), enough for hundreds of transactions.
- **Fees.** The minimum base fee is 0.01 gwei. A transaction costs a fraction of a cent of test gas.

## Money moves both ways

zChain talks to the rest of Avalanche with Interchain Messaging (ICM), and we run our own ICM relayer, so messages don't wait on anyone else's infrastructure.

- **USDC comes in** from Avalanche's C-Chain over Avalanche's token bridge, and from Base through Chainlink CCIP and then the same bridge.
- **ZCHN goes out.** Wrapped ZCHN now bridges to the C-Chain as "zChain ZCHN". Our first transfer arrived in about ten seconds.

With both directions live, Avalanche's own Builder Console now shows zChain fully configured and healthy.

## Prices you can build on

Every hour, Chainlink's AVAX/USD price, and gold and silver mirrored from Chainlink's Avalanche feeds, are published to zChain over ICM. Contracts on zChain read them like any Chainlink feed. A watchdog alerts us if a newer price hasn't arrived within two hours.

## The details

- **EVM chain ID:** 878317
- **RPC:** https://rpc.diamondz.one
- **Explorer:** [explorer.diamondz.one](https://explorer.diamondz.one)
- **USDC on zChain:** [0x0271468f8c1a09c88f517c13eeee38d6be7aedc5](https://explorer.diamondz.one/address/0x0271468f8c1a09c88f517c13eeee38d6be7aedc5)
- **Wrapped ZCHN on zChain:** [0x8B0e8894B16d685A7586A55cb9e76B0fFcEb096c](https://explorer.diamondz.one/address/0x8B0e8894B16d685A7586A55cb9e76B0fFcEb096c)
- **zChain ZCHN on the C-Chain:** [0x0BDdac7f2BcDD2E1C13d8F563A877E4c3025D205](https://testnet.snowtrace.io/address/0x0BDdac7f2BcDD2E1C13d8F563A877E4c3025D205)

Tomorrow: the building blocks we put on top, starting with a way to prove you're one real person.

[Build on zChain](https://diamondz.one/build/)
