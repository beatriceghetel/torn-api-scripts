# torn-api-scripts

Repository with custom Torn API user scripts to enhance game experience.

## War payout tools

- [`torn-war-payout-engine.js`](./torn-war-payout-engine.js) is the userscript for Torn.
- [`torn-war-payout.html`](./torn-war-payout.html) is the standalone page. It includes the attack-log ledger (with unsuccessful attacks excluded by default), charts, attack feed, armory deductions, and a separate official-report calculator with payout and diagnostics CSV exports.

The userscript uses faction attack history for payout counts (requires API access to attack history). With the option enabled, only successful war/chain attacks count; when disabled, failed hit attempts are included. A separate opt-in setting lets attacks inside both war and selected-chain windows earn both rates; it is off by default. Colored squares distinguish successful war hits, chain hits, dual-paid hits, included/excluded failed attacks, and assists; clicking a square opens the Torn attack report. Hovering over payout-table values explains report counts, outcomes, per-chain totals, and paycheck components. If attack history cannot be fetched, the script reports an error rather than silently reverting to aggregate counts. The standalone page's official-report ledger remains aggregate and cannot filter attack outcomes.

# Contributors

Feel free to request enhancements or create PR with improvements.
