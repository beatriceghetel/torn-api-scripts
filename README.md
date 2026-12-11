# torn-api-scripts

Repository with custom Torn API user scripts to enhance game experience.

## War payout tools

- [`torn-war-payout-engine.js`](./torn-war-payout-engine.js) is the userscript for Torn.
- The standalone Netlify website is now in the separate [Torn Faction Dashboard repository](https://github.com/beatriceghetel/torn-faction-dashboard). Its integrated page includes outcome-verified report payouts, attack breakdowns, the armory/activity/active-loan tracker, CSV exports, and local demo data.

The userscript and website support successful-only filtering (on by default) and an opt-in dual-pay setting for attacks that overlap war and chain windows. When attack history cannot be fetched or an outcome is unknown, the userscript reports an error instead of silently falling back to aggregate counts.

## Forum poll chat preview

- [`torn-forum-poll-chat.js`](./torn-forum-poll-chat.js) adds a compact poll preview on Torn faction and forum pages. Enter a Torn forum thread URL once; the URL is saved in userscript storage and can be loaded by each faction member.
- The preview fetches the forum poll and submits votes through its form using the member's logged-in Torn session. The source thread remains available from the preview.

# Contributors

Feel free to request enhancements or create PR with improvements.
