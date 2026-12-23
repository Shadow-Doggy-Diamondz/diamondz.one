---
slug: zchain-is-live-on-avalanche
title: zChain is live.
dek: Our own EVM chain went up on Avalanche's Fuji testnet on December 23, 2026: chain ID 878317, its own gas coin, its own validators. It took 48 seconds.
date: 2026-12-23
kicker: zChain testnet
---
On December 23 we launched zChain, our own EVM chain, as an Avalanche L1 on the Fuji testnet. From the first transaction to a chain producing blocks took 48 seconds and seven transactions.

An Avalanche L1 is a blockchain of its own: it sets its own gas coin, its own fees and its own rules for who validates, and it can still talk to the rest of Avalanche. That's the whole point of zChain. Our products run on Arbitrum, Base and Robinhood Chain today, each on someone else's terms. zChain is the chain we control for them.

## What's running

- **An EVM chain.** Solidity contracts and existing wallets work unchanged. Developers use the same tools they use on Ethereum.
- **Its own gas coin.** Fees on the testnet are paid in ZCHN, a test coin with no value.
- **Validators we approve.** zChain runs Proof of Authority: a Validator Manager contract on Avalanche's C-Chain decides which nodes validate, and we hold the key to it.
- **Switched on from block one:** minting of the gas coin, adjustable fees without an upgrade, and Avalanche's cross-chain messaging (ICM), which lets zChain send messages and tokens to the C-Chain and to other L1s.

## The details

- **Network:** Avalanche Fuji testnet
- **EVM chain ID:** 878317
- **RPC:** https://rpc.diamondz.one (developers: https://dev-rpc.diamondz.one, with tracing)
- **Explorer:** [explorer.diamondz.one](https://explorer.diamondz.one)
- **Gas coin:** ZCHN
- **Validator Manager (Fuji C-Chain):** [0x2bec67eead9cb9f7e048d411644e727e6db082be](https://testnet.snowtrace.io/address/0x2bec67eead9cb9f7e048d411644e727e6db082be)

Add those to any EVM wallet and you're on zChain.

## What comes next

- **Our own validator and a block explorer.** A zChain node we run ourselves, next to the managed one, and a Blockscout explorer so anyone can read every block and every contract.
- **SDM as gas.** Avalanche's token bridge can take a token from the C-Chain and make it a chain's gas coin. That's how fees on zChain will be paid in SDM.
- **An open testnet for builders,** with our products deployed on it, test assets, quests and a faucet.
- **Audits, then mainnet.** Nothing on zChain holds real money until independent auditors have been through it.

This is a testnet. ZCHN has no value, and the chain can be reset while we build.
