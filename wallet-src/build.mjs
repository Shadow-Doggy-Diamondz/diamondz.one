// Builds the wallet and the rewards page. Same as the old one-line commands, plus the two edits below.
//  1. "Connect an App" in thirdweb's Manage Wallet: a pasted code could sign with an email or social wallet, on any
//     network, without asking again. Everything else in the menu stays, key backup included.
//  2. Signing a visitor in from the address bar: a link could open somebody else's wallet here.
// If a thirdweb update changes either file, the build stops instead of quietly putting them back.
import { build } from "esbuild";
import { readFile } from "node:fs/promises";

const EDITS = [
  [/thirdweb\/dist\/esm\/react\/web\/ui\/ConnectWallet\/screens\/ManageWalletScreen\.js$/, /_jsxs\(MenuButton, \{ onClick: \(\) => \{\s*props\.setScreen\("wallet-connect-receiver"\);[\s\S]*?props\.locale\.manageWallet\.connectAnApp \}\)\] \}\)/, "null"],
  [/thirdweb\/dist\/esm\/wallets\/in-app\/web\/lib\/get-url-token\.js$/, /export function getUrlToken\(\) \{/, "export function getUrlToken() { return undefined;"],
];
const safeWalletMenu = { name: "safe-wallet-menu", setup(b) {
  const done = new Set();
  EDITS.forEach(([file, find, put], i) => b.onLoad({ filter: file }, async ({ path }) => {
    const code = await readFile(path, "utf8"), out = code.replace(find, () => put);
    if (out === code) throw new Error(`thirdweb changed ${path}. Look at it before shipping.`);
    done.add(i); return { contents: out, loader: "js" };
  }));
  b.onEnd(() => done.size === EDITS.length ? undefined : { errors: [{ text: "thirdweb moved the files safe-wallet-menu edits. Look for them before shipping." }] });
} };
for (const [entry, outdir] of [["src/wallet.jsx", "../build/wallet"], ["src/rewards.jsx", "../cut/rewards/app"]].filter(([e]) => !process.argv[2] || e.includes(process.argv[2])))
  await build({ entryPoints: [entry], bundle: true, format: "esm", splitting: true, outdir, target: "es2020", jsx: "automatic", minify: true, define: { "process.env.NODE_ENV": '"production"' }, plugins: [safeWalletMenu] });
