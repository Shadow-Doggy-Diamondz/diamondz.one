---
slug: a-zero-knowledge-proof-on-stellar
title: A zero-knowledge proof, checked on Stellar.
dek: Case study. We ported SP1's proof verifier to Stellar and checked a real proof for 0.0011 XLM, using 7% of one transaction's CPU budget. Here's what it showed, and why zChain launched on Avalanche.
date: 2026-12-23
kicker: Case study
---
Before zChain became an Avalanche L1, we built it as a rollup that would settle on Stellar: an EVM chain whose blocks are proven correct with zero-knowledge proofs, with Stellar checking each proof before anything is final. The hardest unknown was the last step. Can a Stellar smart contract check a zero-knowledge proof at all, and at what cost?

## What we built

A Soroban contract that checks SP1 Groth16 proofs. SP1 is Succinct's zero-knowledge virtual machine: it runs ordinary code and outputs one small proof that the code ran correctly. We ported its Groth16 verifier, version 6.0.0, to Stellar's smart contract platform, and tested it against Succinct's own published test proof. All eight tests pass.

## What it cost

On December 19, 2026 the contract checked a real proof on Stellar testnet.

- **Fee:** 0.0011221 XLM, a fraction of a cent.
- **CPU:** 7% of one Stellar transaction's budget.
- **Memory:** 293 KB of a 40 MiB limit.

The [proof transaction](https://stellar.expert/explorer/testnet/tx/343a39b2f0bd0a35c2c84fe1e32f0bfc83f8676375e6cafdd4d8d092e9141c8b) and the [verifier contract](https://stellar.expert/explorer/testnet/contract/CAC3DYUWPDT3ZSJH5VO7TXKRWPAJQ7HGW3JCXCIYK7NTJZK7OE5X5XFV) are public on Stellar Expert.

## What it showed

Stellar can check zero-knowledge proofs cheaply, with plenty of room to spare in a single transaction. That makes Stellar a credible place to settle proven computation: a rollup, a private payment, or a proof that an off-chain calculation was done right.

## Why zChain launched on Avalanche

A rollup needs more than a verifier. It needs a sequencer to order transactions, a prover pipeline to turn every batch of blocks into a proof, and a bridge that only releases assets against a proven state. That's months of work before the first developer can deploy a contract.

An Avalanche L1 gave us a running EVM chain with validators, fee controls and cross-chain messaging in 48 seconds, so our products can move onto a chain of their own now. The Stellar verifier stays what it proved to be: research we can build on, for settlement, for privacy, and for Diamondz Quantum Shield, whose post-quantum wallet guard already runs on Stellar testnet.
