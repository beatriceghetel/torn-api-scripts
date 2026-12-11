# torn-api-scripts

Repository with custom Torn API user scripts to enhance game experience.

## War payout tools

- [`torn-war-payout-engine.js`](./torn-war-payout-engine.js) is the userscript for Torn.
- The standalone Netlify website is now in the separate [Torn Faction Dashboard repository](https://github.com/beatriceghetel/torn-faction-dashboard). Its integrated page includes outcome-verified report payouts, attack breakdowns, the armory/activity/active-loan tracker, CSV exports, and local demo data.

The userscript uses Torn's ranked-war report hit counts for war-hit payouts; attack-history outcomes are shown separately for reconciliation. Successful-only filtering (on by default) applies to history-derived chain counts, and the opt-in dual-pay setting pays chain bonus for attacks that overlap war and chain windows. When attack history cannot be fetched or an outcome is unknown, the userscript reports an error.

## Forum poll chat preview

- [`torn-forum-poll-chat.js`](./torn-forum-poll-chat.js) adds a compact poll preview on Torn faction and forum pages. Enter a Torn forum thread URL once; the URL is saved in userscript storage and can be loaded by each faction member.
- The preview fetches the forum poll and submits votes through its form using the member's logged-in Torn session. The source thread remains available from the preview.

# Contributors

Feel free to request enhancements or create PR with improvements.
