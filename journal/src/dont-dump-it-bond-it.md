---
slug: dont-dump-it-bond-it
title: Don't dump it. Bond it.
dek: How a project can raise dollars without selling into its own chart, and why every Doggy Diamondz bond leaves a deeper pool behind it.
date: 2026-12-22
kicker: Doggy Diamondz · Arbitrum
---
Every token team hits the same wall. The project needs dollars, and the only dollars on offer come from selling its own token. So the treasury sells into the pool, the chart prints a red candle everyone can see, holders read it as an exit, and the pool comes out of it thinner than it went in. The raise works once and costs the project its market.

A Doggy Diamondz bond is a different way to raise. It went live on Arbitrum One on December 19.

## What a bond is

A project puts up to 5% of its supply into a bond. Buyers pay USDC and get the token a little under market, released to them every day over 14 to 90 days. The sale happens through the bond, off the chart: no market sell, no red candle, and no one receives the whole bag on day one.

The dollars don't sit in a wallet either. After our fee, the project chose up front how much of every dollar goes into its own pool: 50%, 60%, 75% or 100%. That share is held in the bond until it closes, then paired with the project's token in its Uniswap v4 pool and locked for 90, 180 or 365 days. The rest goes to the project's Safe on every buy.

So a project that raises $10,000 with 60% into the pool ends the bond with about $5,850 of new locked liquidity, about $3,900 in its Safe, and buyers who receive their tokens slowly instead of all at once. The raise deepens the market instead of draining it.

## The price follows the market

A bond that sells far under market is just a slow dump, so the price has two lines, and the bond takes the higher one.

- **The curve.** It starts 3%, 5% or 8% under market, the project's pick. It drifts down about 0.2% a day between buys, climbs a little with each buy, and never goes under the floor the project set.
- **The market line.** 8% under the token's market price. If the token runs up, the bond's price runs with it, so a rally never turns into a cheap sale.

The market price is the higher of the live Uniswap pool price and a reference price our keeper posts every 10 minutes from a median of the pool. A buy only goes through while the bond's price is at or under the pool's. When the price can't be trusted, buying pauses on its own: when the keeper's price is more than 45 minutes old, or when the pool sits more than 8% under it. Claims always work.

## The limits are in the contract

Some rules a project doesn't get to choose, because the bond contract enforces them:

- Each wallet can buy at most 10% of the bond.
- At most 10% of the bond sells in any one hour.
- One bond per token at a time.
- Unsold tokens go back to the project when the bond closes.

And if the liquidity can't be locked within 30 days of the bond closing, anyone can turn the pool share into refunds. Buyers take those dollars back, split by the tokens each bought. The project gets back only the tokens it set aside for the pool. A bond can't quietly become a treasury raise with no pool behind it.

## Where the liquidity lives

Pools without a hook lock in [Lockz](https://lockz.diamondz.one), owned by the project's Safe. Doggy Diamondz Launch pools, which carry the Launch fee hook, stay locked in the bond's own contract until the lock ends, then go to the project's Safe.

Tokens that graduate from [Doggy Diamondz Launch](https://dex.diamondz.one/launch) on Arbitrum don't wait for us at all. The creator picks the terms at [dex.diamondz.one/bonds/open](https://dex.diamondz.one/bonds/open), signs them, and the project's Safe opens the bond.

## What it costs

Our fee is 2.5% of what's raised, taken from the project's side of each buy: 2.0% to the Doggy Diamondz Safe and 0.5% to SDM liquidity. Buyers pay the price shown, with nothing added. Opening a bond costs nothing up front.

## The first one is open

We went first with our own token. The SDM bond is open on Arbitrum One until December 30, 2026. As of today nothing has sold, and we'd rather say so than dress it up. The bond, its factory and its code are public and verified:

- SDM bond: [0xf5E6B438128fde95749664e63598B30235298687](https://arbiscan.io/address/0xf5E6B438128fde95749664e63598B30235298687)
- Bond factory: [0xcB8FB9B550B5D68f3273A0B854Dc5D9A01564331](https://arbiscan.io/address/0xcB8FB9B550B5D68f3273A0B854Dc5D9A01564331)

The contracts are tested, including on forks of Arbitrum, and have not had an external audit. Read the full terms in the [bonds guide](https://diamondzshadowmovies.gitbook.io/doggy-diamondz/guides/bonds-for-projects) before you buy or open one.

If you run a token on Arbitrum and you're about to sell treasury into your own pool, try a bond first. What would you raise, and how much of it would you lock?

[See the SDM bond](https://dex.diamondz.one/bonds/42161/0xf5E6B438128fde95749664e63598B30235298687)
