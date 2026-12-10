# torn-api-scripts

Repository with custom Torn API user scripts to enhance game experience.

## War payout tools

- [`torn-war-payout-engine.js`](./torn-war-payout-engine.js) is the userscript for Torn.
- [`torn-war-payout.html`](./torn-war-payout.html) is the standalone page. It includes the attack-log ledger (with unsuccessful attacks excluded by default), charts, attack feed, armory deductions, and a separate official-report calculator with payout and diagnostics CSV exports.

The userscript can fetch faction attack history and count successful war/chain attacks only (enabled by default; requires API access to attack history). Turn the option off to use aggregate report counts for payouts; the attack history is still loaded for the per-player breakdown. Colored squares distinguish successful war hits, successful chain hits, unsuccessful attacks, and assists; clicking a square opens the Torn attack report. Hovering over payout-table values explains report counts, outcomes, per-chain totals, and paycheck components. If attack history cannot be fetched, the script reports that the breakdown is unavailable instead of silently using incomplete data. The standalone page's official-report ledger remains aggregate and cannot filter attack outcomes.

# Contributors

Feel free to request enhancements or create PR with improvements.
