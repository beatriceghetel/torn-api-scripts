// ==UserScript==
// @name         Torn War & Chain Payout Engine
// @namespace    http://tampermonkey.net/
// @version      3.7.2
// @description  War and chain payout calculator with configurable overlapping-hit bonuses.
// @author       beatrice
// @license      MIT
// @match        https://www.torn.com/factions.php*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_xmlhttpRequest
// @connect      api.torn.com
// ==/UserScript==

(function() {
    'use strict';

    const styles = `
        .war-payout-wrap { background: #222; color: #fff; padding: 12px; margin: 10px 0; border-radius: 5px; border: 1px solid #444; font-family: Arial, sans-serif; box-sizing: border-box; width: 100%; overflow: hidden; }
        .war-payout-title { font-size: 15px; font-weight: bold; margin-bottom: 10px; color: #ffca28; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }
        
        /* Mobile horizontal scroll container */
        .wp-table-container { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; margin-top: 10px; border: 1px solid #444; }
        .wp-table-container::-webkit-scrollbar { height: 8px; }
        .wp-table-container::-webkit-scrollbar-track { background: #1a1a1a; }
        .wp-table-container::-webkit-scrollbar-thumb { background: #555; border-radius: 4px; }

        .war-payout-table { width: 100%; border-collapse: collapse; font-size: 12px; white-space: nowrap; }
        .war-payout-table th, .war-payout-table td { border: 1px solid #444; padding: 8px 10px; text-align: center; }
        .war-payout-table th { background-color: #333; color: #aaa; font-size: 11px; position: sticky; top: 0; z-index: 2; }
        .war-payout-table td:first-child { text-align: left; position: sticky; left: 0; background-color: #222; z-index: 1; }
        .war-payout-table th:first-child { position: sticky; left: 0; z-index: 3; background-color: #333; }
        .war-payout-table td:last-child { text-align: left; white-space: normal; min-width: 200px; }
        .war-payout-table tr:nth-child(even) td:not(:first-child) { background-color: #2a2a2a; }
        .war-payout-table tr:nth-child(odd) td:not(:first-child) { background-color: #222; }
        .war-payout-table td strong, .war-payout-table td { color: #ffffff !important; }
        .war-payout-table tfoot td { background: #333 !important; border-top: 2px solid #777; font-weight: bold; }
        .war-payout-table tfoot td:first-child { position: sticky; left: 0; z-index: 1; background: #333 !important; }

        .wp-btn { background: #4caf50; color: white; border: none; padding: 6px 10px; cursor: pointer; border-radius: 3px; font-size: 11px; font-weight: bold; margin-right: 4px; }
        .wp-btn:hover { background: #45a049; }
        .wp-btn.scan { background: #2196f3; color: white; }
        .wp-btn.secondary { background: #444; color: #ccc; }
        .wp-btn.config { background: #ff9800; color: #111; }
        .wp-btn.export { background: #007acc; }

        .wp-panel { display: none; background: #1a1a1a; border: 1px solid #333; padding: 10px; margin-bottom: 12px; border-radius: 4px; }
        .wp-input { padding: 6px; background: #111; border: 1px solid #444; color: #fff; border-radius: 3px; font-size: 12px; width: 100%; box-sizing: border-box; }
        .wp-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; margin-bottom: 10px; }
        .wp-field { display: flex; flex-direction: column; font-size: 11px; color: #bbb; }
        .wp-field label { margin-bottom: 3px; }
        .wp-summary-bar { background: #181818; border: 1px solid #333; padding: 8px 10px; border-radius: 4px; margin-bottom: 8px; font-size: 11px; display: flex; flex-wrap: wrap; gap: 10px; justify-content: space-between; }
        .wp-id-bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; background: #1a1a1a; padding: 8px; border-radius: 4px; border: 1px solid #333; margin-bottom: 8px; }
        .wp-filter-row { background: #1a1a1a; border: 1px solid #333; padding: 8px; margin-bottom: 8px; border-radius: 4px; font-size: 11px; color: #ccc; }
        .wp-attack-breakdown { margin-top: 10px; background: #1a1a1a; border: 1px solid #333; border-radius: 4px; padding: 8px; color: #ccc; font-size: 11px; }
        .wp-attack-breakdown summary { cursor: pointer; color: #ffca28; font-weight: bold; }
        .wp-attack-legend { display: flex; flex-wrap: wrap; gap: 10px; margin: 8px 0; }
        .wp-attack-legend-item { display: inline-flex; align-items: center; gap: 4px; }
        .wp-attack-row { display: grid; grid-template-columns: minmax(130px, 190px) 1fr; gap: 8px; align-items: start; padding: 6px 0; border-top: 1px solid #333; }
        .wp-attack-player { overflow-wrap: anywhere; }
        .wp-attack-squares { display: flex; flex-wrap: wrap; gap: 3px; }
        .wp-attack-square { display: inline-block; width: 13px; height: 13px; border: 1px solid #111; border-radius: 2px; box-sizing: border-box; }
        .wp-attack-war { background: #43a047; }
        .wp-attack-chain { background: #1e88e5; }
        .wp-attack-war-chain { background: linear-gradient(135deg, #43a047 0 50%, #1e88e5 50% 100%); }
        .wp-attack-failed { background: #e53935; }
        .wp-attack-failed-paid { background: #ffb300; }
        .wp-attack-assist { background: #757575; }
        .wp-payout-has-tooltip { cursor: help; text-decoration: underline dotted #888; text-underline-offset: 2px; }
        .wp-payout-tooltip { position: fixed; z-index: 999999; box-sizing: border-box; max-width: min(360px, calc(100vw - 24px)); max-height: min(65vh, 480px); overflow: auto; padding: 10px 12px; border: 1px solid #888; border-radius: 5px; background: #111; color: #fff; box-shadow: 0 3px 12px #000b; font: 12px/1.45 Arial, sans-serif; text-align: left; white-space: pre-wrap; overflow-wrap: anywhere; pointer-events: none; }
        .wp-payout-tooltip[hidden] { display: none; }
        .wp-source-links { margin-top: 10px; padding-top: 8px; border-top: 1px solid #333; font-size: 11px; color: #ccc; }
        .wp-source-links a { color: #64b5f6; text-decoration: none; }
        .wp-source-links a:hover { text-decoration: underline; }
    `;
    const styleSheet = document.createElement("style");
    styleSheet.innerText = styles;
    document.head.appendChild(styleSheet);

    let compiledMemberStats = {};
    let lastChainDiagnostics = [];
    let lastRankedWarDiagnostics = [];
    let lastAttackFilterSummary = null;
    let lastAttackDetails = null;
    let lastChainWarnings = [];
    let lastSourceRankId = '';
    let lastSourceChainIds = [];
    let payoutTooltipElement = null;

    const successfulAttackResults = new Set(['Attacked', 'Hospitalized', 'Mugged']);
    const unsuccessfulAttackResults = new Set(['Lost', 'Stalemate', 'Escape', 'Interrupted', 'Timeout', 'Assist', 'Special']);

    function classifyPayoutAttack(attack, validMemberIds, warStart, warEnd, enemyFactionIds, chainWindows, includeWarHitsInChainBonus) {
        const timestamp = Number(attack.started);
        if (!Number.isFinite(timestamp)) {
            throw new Error('Torn attack history returned an attack without a valid start time.');
        }

        const attackerId = String(attack.attacker?.id || '');
        if (!validMemberIds.has(attackerId)) return null;

        const inWar = warStart > 0 && warEnd > 0 && timestamp >= warStart && timestamp <= warEnd;
        const defenderFactionId = String(attack.defender?.faction?.id || '');
        const isWarHit = inWar && enemyFactionIds.has(defenderFactionId);
        const chain = chainWindows.find(window => timestamp >= window.start && timestamp <= window.end);
        if (!isWarHit && !chain) return null;
        const isChainHit = Boolean(chain) && (includeWarHitsInChainBonus || !isWarHit);
        const type = isWarHit ? 'war' : 'chain';
        if (unsuccessfulAttackResults.has(attack.result)) {
            return { attackerId, type, isWarHit, isChainHit, chainId: chain?.chainId, counted: false };
        }
        if (!successfulAttackResults.has(attack.result)) {
            throw new Error(`Torn returned an unrecognized attack result "${attack.result}"; refusing to guess whether it should be paid.`);
        }

        return { attackerId, type, isWarHit, isChainHit, chainId: chain?.chainId, counted: true };
    }

    function apiGet(url) {
        return new Promise((resolve, reject) => {
            GM_xmlhttpRequest({
                method: "GET",
                url: url,
                onload: res => {
                    try {
                        const data = JSON.parse(res.responseText);
                        if (data.error) reject(`API Error (${data.error.code}): ${data.error.error}`);
                        else resolve(data);
                    } catch (e) {
                        reject("Invalid JSON response from Torn API.");
                    }
                },
                onerror: () => reject("Network connection failed.")
            });
        });
    }

    function detectIdsFromUrl() {
        const full = (window.location.hash || '') + '&' + (window.location.search || '');
        const rankMatch = full.match(/rankID=(\d+)/i);
        const chainMatch = full.match(/chain(?:ID)?[=/](\d+)/i);
        return {
            rankId: rankMatch ? rankMatch[1] : '',
            chainId: chainMatch ? chainMatch[1] : ''
        };
    }

    function appendChainIdToInput(newId) {
        if (!newId) return;
        const input = document.getElementById('wp-chain-ids');
        if (!input) return;
        const existing = input.value.split(',').map(s => s.trim()).filter(Boolean);
        if (!existing.includes(newId)) {
            existing.push(newId);
            input.value = existing.join(', ');
            GM_setValue('wp_chain_ids', input.value);
        }
    }

    function injectDashboard() {
        if (document.getElementById('war-payout-dashboard')) return;

        const target = document.querySelector('.content-wrapper');
        if (!target) return;

        const dashboard = document.createElement('div');
        dashboard.id = 'war-payout-dashboard';
        dashboard.className = 'war-payout-wrap';

        const savedKey = GM_getValue('wp_torn_api_key', '');
        const detected = detectIdsFromUrl();
        const savedRankId = detected.rankId || GM_getValue('wp_rank_id', '');
        let savedChainIds = GM_getValue('wp_chain_ids', '');

        if (detected.chainId) {
            const list = savedChainIds.split(',').map(s => s.trim()).filter(Boolean);
            if (!list.includes(detected.chainId)) {
                list.push(detected.chainId);
                savedChainIds = list.join(', ');
                GM_setValue('wp_chain_ids', savedChainIds);
            }
        }

        const cfg = {
            pool: GM_getValue('wp_pool', '1000000000'),
            factionCut: GM_getValue('wp_faction_cut', '0'),
            warHit: GM_getValue('wp_war_hit', '1000000'),
            chainHit: GM_getValue('wp_chain_hit', '120000'),
            retal: GM_getValue('wp_retal', '10000'),
            assist: GM_getValue('wp_assist', '25000'),
            respectRate: GM_getValue('wp_respect_rate', '0'),
            splitBasis: GM_getValue('wp_split_basis', 'score'),
            successfulHitsOnly: GM_getValue('wp_successful_hits_only', true),
            includeWarHitsInChainBonus: GM_getValue('wp_include_war_hits_in_chain_bonus', false)
        };

        dashboard.innerHTML = `
            <div class="war-payout-title">
                <span>⚔️ War & Chain Engine</span>
                <div style="display:flex; flex-wrap:wrap; gap:4px;">
                    <button id="wp-run-btn" class="wp-btn scan">🚀 Calculate</button>
                    <button id="wp-toggle-payout-btn" class="wp-btn config">💰 Rates</button>
                    <button id="wp-toggle-settings-btn" class="wp-btn secondary">⚙️ Key</button>
                    <button id="wp-export-btn" class="wp-btn export" style="display: none;">📥 CSV</button>
                    <button id="wp-export-api-details-btn" class="wp-btn secondary" style="display: none;">API Detail CSVs (per chain)</button>
                    <button id="wp-export-war-report-btn" class="wp-btn secondary" style="display: none;">Ranked War CSV</button>
                </div>
            </div>

            <!-- ID Input Bar -->
            <div class="wp-id-bar">
                <div style="flex: 1; min-width: 120px;">
                    <label style="font-size:10px; color:#aaa; display:block; margin-bottom:2px;">War ID (rankID):</label>
                    <input type="text" id="wp-quick-rankid" class="wp-input" value="${savedRankId}" placeholder="e.g. 52425">
                </div>
                <div style="flex: 2; min-width: 180px;">
                    <label style="font-size:10px; color:#aaa; display:block; margin-bottom:2px;">Chain IDs:</label>
                    <div style="display:flex; gap:4px;">
                        <input type="text" id="wp-chain-ids" class="wp-input" value="${savedChainIds}" placeholder="IDs...">
                        <button id="wp-auto-chains-btn" class="wp-btn secondary" style="margin:0;">Auto</button>
                        <button id="wp-clear-chains-btn" class="wp-btn secondary" style="margin:0;">X</button>
                    </div>
                </div>
            </div>
            <div class="wp-filter-row">
                <label><input type="checkbox" id="wp-successful-hits-only" ${cfg.successfulHitsOnly ? 'checked' : ''}>
                    Exclude failed war/chain attacks from payout (requires faction attack-history access).</label>
                <div style="color:#999; margin-top:4px;">When unchecked, failed hits are included. Re-run the engine after changing this setting. Assists and special events are never payable hits.</div>
                <label style="display:block; margin-top:8px;"><input type="checkbox" id="wp-include-war-hits-in-chain-bonus" ${cfg.includeWarHitsInChainBonus ? 'checked' : ''}>
                    Pay the chain bonus for hits already counted as war hits.</label>
                <div style="color:#999; margin-top:4px;">When enabled, an attack in both windows earns both rates. Off by default.</div>
            </div>

            <!-- Payout Config Panel -->
            <div id="wp-payout-panel" class="wp-panel">
                <div class="wp-grid">
                    <div class="wp-field">
                        <label>Total Reward Pool ($):</label>
                        <input type="number" id="wp-pool" class="wp-input" value="${cfg.pool}">
                    </div>
                    <div class="wp-field">
                        <label>Faction Cut (%):</label>
                        <input type="number" id="wp-faction-cut" class="wp-input" min="0" max="100" step="0.1" value="${cfg.factionCut}">
                    </div>
                    <div class="wp-field">
                        <label>Pay per War Hit ($):</label>
                        <input type="number" id="wp-war-hit" class="wp-input" value="${cfg.warHit}">
                    </div>
                    <div class="wp-field">
                        <label>Pay per Chain Hit ($):</label>
                        <input type="number" id="wp-chain-hit" class="wp-input" value="${cfg.chainHit}">
                    </div>
                    <div class="wp-field">
                        <label>Bonus per Retal ($):</label>
                        <input type="number" id="wp-retal" class="wp-input" value="${cfg.retal}">
                    </div>
                    <div class="wp-field">
                        <label>Bonus per Assist ($):</label>
                        <input type="number" id="wp-assist" class="wp-input" value="${cfg.assist}">
                    </div>
                    <div class="wp-field">
                        <label>Fixed $/Respect:</label>
                        <input type="number" id="wp-respect-rate" class="wp-input" value="${cfg.respectRate}">
                    </div>
                    <div class="wp-field" style="grid-column: 1 / -1;">
                        <label>Remaining Pool Split By:</label>
                        <select id="wp-split-basis" class="wp-input">
                            <option value="score" ${cfg.splitBasis === 'score' ? 'selected' : ''}>War Score (Scoreboard)</option>
                            <option value="warhits" ${cfg.splitBasis === 'warhits' ? 'selected' : ''}>War Hits % (Proportional)</option>
                            <option value="respect" ${cfg.splitBasis === 'respect' ? 'selected' : ''}>Chain Respect Gained</option>
                            <option value="none" ${cfg.splitBasis === 'none' ? 'selected' : ''}>Do Not Split Remainder</option>
                        </select>
                    </div>
                </div>
                <div style="text-align:right;">
                    <button id="wp-recalc-btn" class="wp-btn">Save & Recalculate</button>
                </div>
            </div>

            <!-- API Settings Panel -->
            <div id="wp-settings-panel" class="wp-panel">
                <p style="font-size:11px; margin-top:0; margin-bottom:6px; color:#aaa;">Enter your Torn API Key:</p>
                <div style="display:flex; gap:6px;">
                    <input type="password" id="wp-api-input" class="wp-input" value="${savedKey}" placeholder="Paste API Key...">
                    <button id="wp-save-settings-btn" class="wp-btn">Save</button>
                </div>
                <div id="wp-key-status" style="margin-top: 4px; font-size: 11px;"></div>
            </div>

            <div id="wp-results">
                ${savedKey ? 
                  '<p style="color: #aaa; font-size:11px;">Enter IDs above and click <b>🚀 Calculate</b>.</p>' : 
                  '<p style="color: #ff9800; font-size:11px;">⚠️ API Key missing. Click <b>⚙️ Key</b>.</p>'}
            </div>
        `;

        target.insertBefore(dashboard, target.firstChild);

        const panels = {
            payout: document.getElementById('wp-payout-panel'),
            settings: document.getElementById('wp-settings-panel')
        };

        function togglePanel(key) {
            Object.keys(panels).forEach(k => {
                panels[k].style.display = (k === key && panels[k].style.display !== 'block') ? 'block' : 'none';
            });
        }

        document.getElementById('wp-toggle-payout-btn').addEventListener('click', () => togglePanel('payout'));
        document.getElementById('wp-toggle-settings-btn').addEventListener('click', () => togglePanel('settings'));

        document.getElementById('wp-save-settings-btn').addEventListener('click', () => {
            GM_setValue('wp_torn_api_key', document.getElementById('wp-api-input').value.trim());
            const status = document.getElementById('wp-key-status');
            status.style.color = '#4caf50';
            status.innerText = '✅ Saved!';
            setTimeout(() => { status.innerText = ''; panels.settings.style.display = 'none'; }, 1000);
        });

        document.getElementById('wp-clear-chains-btn').addEventListener('click', () => {
            document.getElementById('wp-chain-ids').value = '';
            GM_setValue('wp_chain_ids', '');
        });
        document.getElementById('wp-successful-hits-only').addEventListener('change', event => {
            GM_setValue('wp_successful_hits_only', event.target.checked);
        });
        document.getElementById('wp-include-war-hits-in-chain-bonus').addEventListener('change', event => {
            GM_setValue('wp_include_war_hits_in_chain_bonus', event.target.checked);
        });

        document.getElementById('wp-auto-chains-btn').addEventListener('click', async () => {
            const apiKey = GM_getValue('wp_torn_api_key', '');
            if (!apiKey) { alert('Configure API Key first.'); togglePanel('settings'); return; }
            const resultsEl = document.getElementById('wp-results');
            try {
                resultsEl.innerHTML = `<p style="color:#ffca28; font-size:11px;">Fetching chains...</p>`;
                const data = await apiGet(`https://api.torn.com/faction/?selections=chains&key=${apiKey}`);
                const chains = data.chains || {};
                const recentIds = Object.keys(chains).slice(-10);
                if (recentIds.length === 0) { resultsEl.innerHTML = `<p style="color:#aaa; font-size:11px;">No chains returned.</p>`; return; }
                document.getElementById('wp-chain-ids').value = recentIds.join(', ');
                GM_setValue('wp_chain_ids', recentIds.join(', '));
                resultsEl.innerHTML = `<p style="color:#4caf50; font-size:11px;">✅ Loaded ${recentIds.length} Chain IDs!</p>`;
            } catch (err) {
                resultsEl.innerHTML = `<p style="color:#ff9800; font-size:11px;">⚠️ Auto-list failed (${err}).</p>`;
            }
        });

        document.getElementById('wp-recalc-btn').addEventListener('click', () => {
            GM_setValue('wp_pool', document.getElementById('wp-pool').value);
            GM_setValue('wp_faction_cut', document.getElementById('wp-faction-cut').value);
            GM_setValue('wp_war_hit', document.getElementById('wp-war-hit').value);
            GM_setValue('wp_chain_hit', document.getElementById('wp-chain-hit').value);
            GM_setValue('wp_retal', document.getElementById('wp-retal').value);
            GM_setValue('wp_assist', document.getElementById('wp-assist').value);
            GM_setValue('wp_respect_rate', document.getElementById('wp-respect-rate').value);
            GM_setValue('wp_split_basis', document.getElementById('wp-split-basis').value);
            panels.payout.style.display = 'none';
            if (Object.keys(compiledMemberStats).length > 0) renderPayslips();
        });

        document.getElementById('wp-run-btn').addEventListener('click', () => {
            const apiKey = GM_getValue('wp_torn_api_key', '');
            const rankId = document.getElementById('wp-quick-rankid').value.trim();
            const chainIdsRaw = document.getElementById('wp-chain-ids').value.trim();
            const successfulHitsOnly = document.getElementById('wp-successful-hits-only').checked;
            const includeWarHitsInChainBonus = document.getElementById('wp-include-war-hits-in-chain-bonus').checked;
            if (!apiKey) { alert('Configure API Key first.'); togglePanel('settings'); return; }
            if (!rankId && !chainIdsRaw) { alert('Enter War ID or Chain ID(s).'); return; }
            GM_setValue('wp_rank_id', rankId);
            GM_setValue('wp_chain_ids', chainIdsRaw);
            GM_setValue('wp_successful_hits_only', successfulHitsOnly);
            GM_setValue('wp_include_war_hits_in_chain_bonus', includeWarHitsInChainBonus);
            fetchAndFilterReports(apiKey, rankId, chainIdsRaw.split(',').map(s => s.trim()).filter(Boolean), successfulHitsOnly, includeWarHitsInChainBonus);
        });

        document.getElementById('wp-export-btn').addEventListener('click', exportPayslipsCSV);
        document.getElementById('wp-export-api-details-btn').addEventListener('click', exportChainDiagnosticsCSV);
        document.getElementById('wp-export-war-report-btn').addEventListener('click', exportRankedWarCSV);
    }

    async function fetchAndFilterReports(apiKey, rankId, chainIds, successfulHitsOnly, includeWarHitsInChainBonus) {
        const resultsEl = document.getElementById('wp-results');
        document.getElementById('wp-export-btn').style.display = 'none';
        document.getElementById('wp-export-api-details-btn').style.display = 'none';
        document.getElementById('wp-export-war-report-btn').style.display = 'none';
        lastAttackFilterSummary = null;
        lastAttackDetails = null;
        lastChainWarnings = [];
        lastSourceRankId = rankId ? String(rankId) : '';
        lastSourceChainIds = [];
        chainIds = [...new Set(chainIds)];

        try {
            resultsEl.innerHTML = `<p style="color:#ffca28; font-size:11px;">Fetching faction roster...</p>`;
            const profile = await apiGet(`https://api.torn.com/user/?selections=profile&key=${apiKey}`);
            const myFactionId = String(profile.faction?.faction_id || '');
            if (!myFactionId || myFactionId === '0') {
                resultsEl.innerHTML = `<p style="color:#f44336; font-size:11px;">Error: Not in a faction.</p>`;
                return;
            }

            const basicData = await apiGet(`https://api.torn.com/faction/${myFactionId}?selections=basic&key=${apiKey}`);
            const factionMembers = basicData.members || {};
            const validMemberIds = new Set(Object.keys(factionMembers));
            const stats = {};
            const chainDiagnostics = [];
            const rankedWarDiagnostics = [];
            const chainWindows = [];
            const enemyFactionIds = new Set();
            let reportChainHitCount = 0;

            Object.entries(factionMembers).forEach(([id, info]) => {
                stats[String(id)] = { id: String(id), name: info.name, warHits: 0, warScore: 0, chainHits: 0, retals: 0, assists: 0, respect: 0 };
            });

            let warStart = 0, warEnd = 0;
            if (rankId) {
                resultsEl.innerHTML = `<p style="color:#ffca28; font-size:11px;">Fetching War Report #${rankId}...</p>`;
                const rwData = await apiGet(`https://api.torn.com/torn/${rankId}?selections=rankedwarreport&key=${apiKey}`);
                const report = rwData.rankedwarreport;
                if (report?.factions?.[myFactionId]) {
                    warStart = report.war?.start || 0;
                    warEnd = report.war?.end || 0;
                    Object.keys(report.factions).forEach(id => {
                        if (String(id) !== myFactionId) enemyFactionIds.add(String(id));
                    });
                    Object.entries(report.factions[myFactionId].members || {}).forEach(([mId, mData]) => {
                        const sid = String(mId);
                        rankedWarDiagnostics.push({
                            rankId,
                            factionId: myFactionId,
                            memberId: sid,
                            memberName: mData.name || factionMembers[sid]?.name || '',
                            warReportStart: warStart,
                            warReportEnd: warEnd,
                            attacks: mData.attacks ?? '',
                            score: mData.score ?? '',
                            successfulWarHits: 0
                        });
                        if (validMemberIds.has(sid)) {
                            if (!stats[sid]) stats[sid] = { id: sid, name: mData.name, warHits: 0, warScore: 0, chainHits: 0, retals: 0, assists: 0, respect: 0 };
                            stats[sid].warHits = parseInt(mData.attacks, 10) || 0;
                            stats[sid].warScore = parseFloat(mData.score) || 0;
                        }
                    });
                } else {
                    throw new Error(`Ranked war #${rankId} has no report for faction ${myFactionId}.`);
                }
                if (!warStart || !warEnd || !enemyFactionIds.size) {
                    throw new Error(`Ranked war #${rankId} is missing its time window or opposing faction details.`);
                }
            }

            for (let i = 0; i < chainIds.length; i++) {
                const cId = chainIds[i];
                resultsEl.innerHTML = `<p style="color:#ffca28; font-size:11px;">Fetching Chain #${cId} (${i + 1}/${chainIds.length})...</p>`;
                const cData = await apiGet(`https://api.torn.com/torn/${cId}?selections=chainreport&key=${apiKey}`);
                const cReport = cData.chainreport;
                if (!cReport || !cReport.members) {
                    throw new Error(`Chain #${cId} returned no member report; attack-history payouts cannot verify its attacks.`);
                }

                const start = Number(cReport.start);
                const end = Number(cReport.end);
                if (!Number.isFinite(start) || !Number.isFinite(end) || start <= 0 || end < start) {
                    throw new Error(`Chain #${cId} is missing a valid time window; attack-history payouts cannot verify its attacks.`);
                }
                if (warStart > 0 && warEnd > 0) {
                    if (end < warStart || start > warEnd) {
                        lastChainWarnings.push(`Chain #${cId} excluded: it does not overlap the ranked war window.`);
                        continue;
                    }
                    const chainWarTotal = Object.values(cReport.members).reduce((sum, m) => sum + (parseInt(m.war, 10) || 0), 0);
                    if (chainWarTotal === 0) {
                        lastChainWarnings.push(`Chain #${cId} overlaps the war window but has 0 war hits; included.`);
                    }
                }
                chainWindows.push({ chainId: cId, start, end });
                lastSourceChainIds.push(String(cId));

                Object.entries(cReport.members).forEach(([mId, mStats]) => {
                    const sid = String(mId);
                    if (!validMemberIds.has(sid)) return;
                    if (!stats[sid]) stats[sid] = { id: sid, name: mStats.name || `Player [${sid}]`, warHits: 0, warScore: 0, chainHits: 0, retals: 0, assists: 0, respect: 0 };

                    const totalChainAtks = parseInt(mStats.attacks, 10) || 0;
                    const chainWarAtks = parseInt(mStats.war, 10) || 0;
                    const retals = parseInt(mStats.retaliation, 10) || parseInt(mStats.retaliations, 10) || parseInt(mStats.retal, 10) || parseInt(mStats.retals, 10) || 0;
                    const assists = parseInt(mStats.assist, 10) || parseInt(mStats.assists, 10) || 0;
                    const respect = parseFloat(mStats.respect) || 0;
                    const chainHitsForPayout = rankId
                        ? Math.max(0, totalChainAtks - chainWarAtks)
                        : totalChainAtks;
                    const payoutChainHits = includeWarHitsInChainBonus ? totalChainAtks : chainHitsForPayout;
                    reportChainHitCount += payoutChainHits;

                    chainDiagnostics.push({
                        rankId,
                        chainId: cId,
                        memberId: sid,
                        memberName: factionMembers[sid]?.name || mStats.name || '',
                        warReportStart: warStart,
                        warReportEnd: warEnd,
                        rankedWarAttacks: stats[sid].warHits,
                        rankedWarScore: stats[sid].warScore,
                        chainReportAttacks: mStats.attacks ?? '',
                        chainReportWar: mStats.war ?? '',
                        chainHitsForPayout: payoutChainHits,
                        successfulChainHits: 0,
                        assists: mStats.assist ?? mStats.assists ?? 0,
                        retaliation: mStats.retaliation ?? mStats.retaliations ?? mStats.retal ?? mStats.retals ?? 0,
                        respect: mStats.respect ?? 0
                    });

                    stats[sid].chainHits += payoutChainHits;
                    stats[sid].retals += retals;
                    stats[sid].assists += assists;
                    stats[sid].respect += respect;
                });
                if (i < chainIds.length - 1) await new Promise(r => setTimeout(r, 200));
            }

            const reportAttemptCount = Object.values(stats).reduce(
                (total, member) => total + member.warHits, 0
            ) + reportChainHitCount;
            const windows = [
                ...(warStart && warEnd ? [{ start: Number(warStart), end: Number(warEnd) }] : []),
                ...chainWindows
            ];
            if (!windows.length) {
                throw new Error('No valid war or chain time windows are available to calculate attack-history payouts.');
            } else {
                const from = Math.min(...windows.map(window => window.start));
                const to = Math.max(...windows.map(window => window.end));
                resultsEl.innerHTML = `<p style="color:#ffca28; font-size:11px;">Fetching attack history for payout calculation...</p>`;
                const loadAttackHistory = async () => {
                    const attacks = await fetchFactionAttacks(apiKey, from, to);
                    if (!attacks.length && reportAttemptCount > 0) {
                        throw new Error('Torn returned no attack records for a period with reported attacks.');
                    }

                    const countedChainHits = new Map();
                    const successfulWarHits = new Map();
                    const attackDetails = [];
                    let eligibleHits = 0;
                    let successfulHits = 0;
                    const classificationArgs = [validMemberIds, warStart, warEnd, enemyFactionIds, chainWindows, includeWarHitsInChainBonus];

                    for (const attack of attacks) {
                        const classified = classifyPayoutAttack(attack, ...classificationArgs);
                        if (!classified) continue;
                        const isHitAttempt = attack.result !== 'Assist' && attack.result !== 'Special';
                        const payable = isHitAttempt && (!successfulHitsOnly || classified.counted);
                        attackDetails.push({
                            attackerId: classified.attackerId,
                            type: classified.type,
                            isWarHit: classified.isWarHit,
                            isChainHit: classified.isChainHit,
                            counted: classified.counted,
                            payable,
                            chainId: classified.chainId || '',
                            code: attack.code || '',
                            started: Number(attack.started),
                            result: attack.result,
                            isHitAttempt,
                            target: attack.defender?.name || (attack.defender?.id ? `Player [${attack.defender.id}]` : 'Unknown target')
                        });
                        if (isHitAttempt) eligibleHits++;
                        if (classified.counted) successfulHits++;
                        if (!payable) continue;

                        if (classified.isWarHit && classified.counted) {
                            const key = classified.attackerId;
                            successfulWarHits.set(key, (successfulWarHits.get(key) || 0) + 1);
                        }

                        if (classified.isChainHit && classified.counted) {
                            const key = `${classified.chainId}_${classified.attackerId}`;
                            countedChainHits.set(key, (countedChainHits.get(key) || 0) + 1);
                        }
                    }

                    if (!attackDetails.length && reportAttemptCount > 0) {
                        throw new Error('No war or selected-chain attacks matched the downloaded history.');
                    }
                    rankedWarDiagnostics.forEach(row => {
                        row.successfulWarHits = successfulWarHits.get(row.memberId) || 0;
                    });
                    chainDiagnostics.forEach(row => {
                        row.successfulChainHits = countedChainHits.get(`${row.chainId}_${row.memberId}`) || 0;
                    });
                    const historyWarHits = [...successfulWarHits.values()].reduce((sum, count) => sum + count, 0);
                    const historyChainHits = [...countedChainHits.values()].reduce((sum, count) => sum + count, 0);
                    const reportWarHits = Object.values(stats).reduce((sum, member) => sum + member.warHits, 0);
                    lastAttackFilterSummary = {
                        eligibleHits,
                        successfulHits,
                        reportAttemptCount,
                        successfulHitsOnly,
                        historyWarHits,
                        historyChainHits,
                        reportWarHits,
                        reportChainHits: reportChainHitCount
                    };
                    lastAttackDetails = attackDetails;
                };

                await loadAttackHistory();
            }

            compiledMemberStats = stats;
            lastChainDiagnostics = chainDiagnostics;
            lastRankedWarDiagnostics = rankedWarDiagnostics;
            document.getElementById('wp-export-api-details-btn').style.display = chainDiagnostics.length ? 'inline-block' : 'none';
            document.getElementById('wp-export-war-report-btn').style.display = rankedWarDiagnostics.length ? 'inline-block' : 'none';
            renderPayslips();
        } catch (err) {
            resultsEl.innerHTML = `<p style="color:#f44336; font-size:11px;">${err}</p>`;
        }
    }

    async function fetchFactionAttacks(apiKey, from, to) {
        let nextUrl = `https://api.torn.com/v2/faction/attacks?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&sort=desc&limit=100&key=${encodeURIComponent(apiKey)}`;
        const visitedUrls = new Set();
        const attacks = [];

        while (nextUrl) {
            const url = new URL(nextUrl);
            if (visitedUrls.has(url.href)) {
                throw new Error('Torn attack-history pagination returned a repeated page link.');
            }
            visitedUrls.add(url.href);

            const page = await apiGet(url.href);
            if (!Array.isArray(page.attacks)) {
                throw new Error('Torn attack-history response did not contain an attacks list.');
            }
            attacks.push(...page.attacks);
            const previousPage = page._metadata?.links?.prev;
            if (!previousPage) {
                nextUrl = '';
            } else {
                const next = new URL(previousPage, url);
                next.searchParams.set('key', apiKey);
                nextUrl = next.href;
            }
        }

        return attacks;
    }

    function formatMoney(num) {
        const rounded = Math.round(num);
        return rounded < 0
            ? '-$' + Math.abs(rounded).toLocaleString()
            : '$' + rounded.toLocaleString();
    }

    function renderPayslips() {
        const resultsEl = document.getElementById('wp-results');
        const exportBtn = document.getElementById('wp-export-btn');

        const grossPool = parseFloat(GM_getValue('wp_pool', '1000000000')) || 0;
        const factionCutPercent = Math.min(100, Math.max(0, parseFloat(GM_getValue('wp_faction_cut', '0')) || 0));
        const factionCutAmount = grossPool * factionCutPercent / 100;
        const pool = grossPool - factionCutAmount;
        const rateWar = parseFloat(GM_getValue('wp_war_hit', '1000000')) || 0;
        const rateChain = parseFloat(GM_getValue('wp_chain_hit', '120000')) || 0;
        const rateRetal = parseFloat(GM_getValue('wp_retal', '10000')) || 0;
        const rateAssist = parseFloat(GM_getValue('wp_assist', '25000')) || 0;
        const rateRespect = parseFloat(GM_getValue('wp_respect_rate', '0')) || 0;
        const splitBasis = GM_getValue('wp_split_basis', 'score');

        const activeMembers = Object.values(compiledMemberStats).filter(m =>
            m.warHits > 0 || m.warScore > 0 || m.chainHits > 0 || m.retals > 0 || m.assists > 0 || m.respect > 0
        );

        if (activeMembers.length === 0) {
            resultsEl.innerHTML = `<p style="color:#aaa; font-size:11px;">No activity found.</p>`;
            exportBtn.style.display = 'none';
            return;
        }

        exportBtn.style.display = 'inline-block';

        let totalMetric = 0;
        let totalBasePay = 0;

        activeMembers.forEach(m => {
            if (splitBasis === 'score') totalMetric += m.warScore;
            else if (splitBasis === 'warhits') totalMetric += m.warHits;
            else if (splitBasis === 'respect') totalMetric += m.respect;

            m.basePay = (m.warHits * rateWar) +
                        (m.chainHits * rateChain) +
                        (m.retals * rateRetal) +
                        (m.assists * rateAssist) +
                        (m.respect * rateRespect);
            totalBasePay += m.basePay;
        });

        const remainderPool = pool - totalBasePay;
        const perUnitBonus = (splitBasis !== 'none' && totalMetric > 0)
            ? (remainderPool / totalMetric)
            : 0;
        const perWarHitPayout = rateWar + (splitBasis === 'warhits' ? perUnitBonus : 0);

        activeMembers.forEach(m => {
            let memberMetric = 0;
            if (splitBasis === 'score') memberMetric = m.warScore;
            else if (splitBasis === 'warhits') memberMetric = m.warHits;
            else if (splitBasis === 'respect') memberMetric = m.respect;

            m.poolBonus = memberMetric * perUnitBonus;
            m.finalPay = m.basePay + m.poolBonus;
        });

        activeMembers.sort((a, b) => b.finalPay - a.finalPay);
        const totalDistributed = activeMembers.reduce((sum, m) => sum + m.finalPay, 0);
        const totals = activeMembers.reduce((sum, m) => {
            sum.warHits += m.warHits;
            sum.warScore += m.warScore;
            sum.chainHits += m.chainHits;
            sum.retals += m.retals;
            sum.assists += m.assists;
            sum.respect += m.respect;
            return sum;
        }, { warHits: 0, warScore: 0, chainHits: 0, retals: 0, assists: 0, respect: 0 });
        
        let basisLabel = 'War Score';
        if (splitBasis === 'warhits') basisLabel = 'War Hits %';
        else if (splitBasis === 'respect') basisLabel = 'Chain Respect';
        else if (splitBasis === 'none') basisLabel = 'None';

        let html = `
            <div class="wp-summary-bar">
                <div><strong>Gross Pool:</strong> ${formatMoney(grossPool)}</div>
                <div><strong>Faction Cut (${factionCutPercent}%):</strong> ${formatMoney(factionCutAmount)}</div>
                <div><strong>Member Pool:</strong> ${formatMoney(pool)}</div>
                <div><strong>Direct:</strong> ${formatMoney(totalBasePay)}</div>
                <div><strong>Split (${basisLabel}):</strong> ${formatMoney(splitBasis !== 'none' ? remainderPool : 0)}</div>
                <div><strong>Per War Hit:</strong> ${formatMoney(perWarHitPayout)}</div>
                <div style="color:#4caf50;"><strong>Total:</strong> ${formatMoney(totalDistributed)}</div>
            </div>
            <div class="wp-table-container">
                <table class="war-payout-table">
                    <thead>
                        <tr>
                            <th style="text-align:left;">Member</th>
                            <th>War Hits</th>
                            <th>War Score</th>
                            <th>Chain Hits</th>
                            <th>Retals</th>
                            <th>Assists</th>
                            <th>Respect</th>
                            <th style="color:#ffca28;">Total Paycheck</th>
                            <th style="text-align:left;">Breakdown</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        activeMembers.forEach(m => {
            const parts = [];
            if (m.warHits > 0) {
                const warPay = rateWar > 0 ? ` (${formatMoney(m.warHits * rateWar)})` : '';
                parts.push(`${m.warHits} War Hits${warPay}`);
            }
            if (m.chainHits > 0 && rateChain > 0) parts.push(`${m.chainHits} Chain (${formatMoney(m.chainHits * rateChain)})`);
            if (m.retals > 0 && rateRetal > 0) parts.push(`${m.retals} Retal (${formatMoney(m.retals * rateRetal)})`);
            if (m.assists > 0 && rateAssist > 0) parts.push(`${m.assists} Assist (${formatMoney(m.assists * rateAssist)})`);
            if (m.respect > 0 && rateRespect > 0) parts.push(`${m.respect.toFixed(2)} Resp (${formatMoney(m.respect * rateRespect)})`);
            if (m.poolBonus !== 0) {
                const label = m.poolBonus < 0 ? 'Pool Deduction' : 'Pool Share';
                parts.push(`${label} (${formatMoney(m.poolBonus)})`);
            }

            const explanation = parts.length > 0 ? parts.join(' + ') : 'No payable actions';

            html += `
                <tr>
                    <td><strong>${m.name}</strong></td>
                    <td>${m.warHits}</td>
                    <td>${m.warScore.toFixed(2)}</td>
                    <td>${m.chainHits}</td>
                    <td>${m.retals}</td>
                    <td>${m.assists}</td>
                    <td>${m.respect.toFixed(2)}</td>
                    <td style="color:#4caf50 !important; font-weight:bold;">${formatMoney(m.finalPay)}</td>
                    <td style="font-size:11px; color:#ccc !important;">${explanation}</td>
                </tr>
            `;
        });

        html += `
                    </tbody>
                    <tfoot>
                        <tr class="wp-payout-total-row">
                            <td><strong>Totals</strong></td>
                            <td>${totals.warHits}</td>
                            <td>${totals.warScore.toFixed(2)}</td>
                            <td>${totals.chainHits}</td>
                            <td>${totals.retals}</td>
                            <td>${totals.assists}</td>
                            <td>${totals.respect.toFixed(2)}</td>
                            <td style="color:#4caf50 !important;">${formatMoney(totalDistributed)}</td>
                            <td>All active members</td>
                        </tr>
                    </tfoot>
                </table>
            </div>`;
        resultsEl.innerHTML = html;
        addPayoutTooltips(resultsEl, activeMembers, { rateWar, rateChain, rateRetal, rateAssist, rateRespect });
        addPayoutTotalTooltips(resultsEl, totals, totalDistributed, activeMembers.length);
        if (lastAttackFilterSummary) {
            const {
                eligibleHits, successfulHits, successfulHitsOnly,
                historyWarHits, historyChainHits, reportWarHits, reportChainHits
            } = lastAttackFilterSummary;
            const failedHits = eligibleHits - successfulHits;
            const warOk = historyWarHits === reportWarHits;
            const chainOk = historyChainHits === reportChainHits;
            const note = document.createElement('p');
            note.style.cssText = 'font-size:11px; margin:8px 0 0; color:' +
                (warOk && chainOk ? '#9ccc65' : '#ffca28');
            note.textContent = `${successfulHits} successful, ${failedHits} failed of ${eligibleHits} hit attempts. ` +
                `${successfulHitsOnly ? 'Failed hits excluded' : 'Failed hits included'}. ` +
                `War: ${historyWarHits} in history vs ${reportWarHits} in report${warOk ? '' : ' (mismatch)'}. ` +
                `Chain: ${historyChainHits} in history vs ${reportChainHits} in chain reports${chainOk ? '' : ' (mismatch)'}.`;
            resultsEl.appendChild(note);
        }
        if (lastChainWarnings.length) {
            const warn = document.createElement('p');
            warn.style.cssText = 'font-size:11px; margin:6px 0 0; color:#ffca28;';
            warn.textContent = lastChainWarnings.join(' ');
            resultsEl.appendChild(warn);
        }
        renderAttackBreakdown(resultsEl);
        renderSourceLinks(resultsEl);
    }

    function addPayoutTooltips(resultsEl, members, rates) {
        const rows = resultsEl.querySelectorAll('.war-payout-table tbody tr');
        members.forEach((member, index) => {
            const cells = rows[index]?.cells;
            if (!cells) return;
            setCellTooltip(cells[1], warHitsTooltip(member));
            setCellTooltip(cells[2], `Score: ${member.warScore.toFixed(2)}\nRanked-war report`);
            setCellTooltip(cells[3], chainHitsTooltip(member));
            setCellTooltip(cells[4], chainMetricTooltip(member, 'retaliation', 'Retaliations'));
            setCellTooltip(cells[5], chainMetricTooltip(member, 'assists', 'Assists'));
            setCellTooltip(cells[6], chainMetricTooltip(member, 'respect', 'Respect'));
            setCellTooltip(cells[7], paycheckTooltip(member, rates));
        });
    }

    function addPayoutTotalTooltips(resultsEl, totals, totalPay, memberCount) {
        const cells = resultsEl.querySelector('.war-payout-table tfoot tr')?.cells;
        if (!cells) return;
        setCellTooltip(cells[1], `War hits across ${memberCount} members: ${totals.warHits}`);
        setCellTooltip(cells[2], `War score across ${memberCount} members: ${totals.warScore.toFixed(2)}`);
        setCellTooltip(cells[3], `Chain hits across ${memberCount} members: ${totals.chainHits}`);
        setCellTooltip(cells[4], `Retals across ${memberCount} members: ${totals.retals}`);
        setCellTooltip(cells[5], `Assists across ${memberCount} members: ${totals.assists}`);
        setCellTooltip(cells[6], `Respect across ${memberCount} members: ${totals.respect.toFixed(2)}`);
        setCellTooltip(cells[7], `Total paycheck across ${memberCount} members: ${formatMoney(totalPay)}`);
    }

    function setCellTooltip(cell, text) {
        cell.removeAttribute('title');
        cell.setAttribute('aria-label', text);
        cell.tabIndex = 0;
        cell.classList.add('wp-payout-has-tooltip');
        cell.addEventListener('mouseenter', () => showPayoutTooltip(cell, text));
        cell.addEventListener('focus', () => showPayoutTooltip(cell, text));
        cell.addEventListener('mouseleave', hidePayoutTooltip);
        cell.addEventListener('blur', hidePayoutTooltip);
    }

    function showPayoutTooltip(cell, text) {
        if (!payoutTooltipElement) {
            payoutTooltipElement = document.createElement('div');
            payoutTooltipElement.className = 'wp-payout-tooltip';
            payoutTooltipElement.id = 'wp-payout-tooltip';
            payoutTooltipElement.setAttribute('role', 'tooltip');
            payoutTooltipElement.hidden = true;
            document.body.appendChild(payoutTooltipElement);
            window.addEventListener('scroll', hidePayoutTooltip, true);
            window.addEventListener('resize', hidePayoutTooltip);
        }

        payoutTooltipElement.textContent = text;
        payoutTooltipElement.hidden = false;
        cell.setAttribute('aria-describedby', payoutTooltipElement.id);

        const margin = 8;
        const gap = 8;
        const cellRect = cell.getBoundingClientRect();
        const tooltipRect = payoutTooltipElement.getBoundingClientRect();
        const left = Math.max(margin, Math.min(cellRect.left, window.innerWidth - tooltipRect.width - margin));
        const below = window.innerHeight - cellRect.bottom;
        const top = below >= tooltipRect.height + gap
            ? cellRect.bottom + gap
            : cellRect.top - tooltipRect.height - gap;
        payoutTooltipElement.style.left = `${left}px`;
        payoutTooltipElement.style.top = `${Math.max(margin, Math.min(top, window.innerHeight - tooltipRect.height - margin))}px`;
    }

    function hidePayoutTooltip() {
        if (payoutTooltipElement) payoutTooltipElement.hidden = true;
    }

    function warHitsTooltip(member) {
        const memberId = String(member.id);
        const report = lastRankedWarDiagnostics.find(row => row.memberId === memberId);
        if (!lastAttackDetails) {
            const lines = [
                `Report: ${Number.parseInt(report?.attacks, 10) || 0}`,
                `Displayed: ${member.warHits}`,
                '',
                'Outcomes unavailable',
                'Attack history not loaded'
            ];
            return lines.join('\n');
        }

        const attempts = lastAttackDetails.filter(attack =>
            attack.attackerId === memberId && attack.isWarHit && attack.isHitAttempt
        );
        const successful = attempts.filter(attack => attack.counted).length;
        const lines = [
            `Torn report hits: ${member.warHits}`,
            `Attack-history attempts: ${attempts.length}`,
            `Attack-history successes: ${successful}`,
            `Attack-history failed: ${attempts.length - successful}`,
            '',
            'Payout uses Torn report hits'
        ];
        if (report) lines.push(`Report reference: ${Number.parseInt(report.attacks, 10) || 0}`);
        lines.push(...unsuccessfulOutcomeLines(attempts));
        return lines.join('\n');
    }

    function chainHitsTooltip(member) {
        const memberId = String(member.id);
        const reportRows = lastChainDiagnostics.filter(row => row.memberId === memberId);
        const reportAttacks = reportRows.reduce((sum, row) => sum + (Number.parseInt(row.chainReportAttacks, 10) || 0), 0);
        const reportWar = reportRows.reduce((sum, row) => sum + (Number.parseInt(row.chainReportWar, 10) || 0), 0);
        const reportPayoutHits = reportRows.reduce((sum, row) => sum + (Number.parseInt(row.chainHitsForPayout, 10) || 0), 0);

        if (!lastAttackDetails) {
            const lines = [
                `Report attacks: ${reportAttacks}`,
                `Report war: ${reportWar}`,
                `Report chain hits: ${reportPayoutHits}`,
                `Displayed: ${member.chainHits}`,
                '',
                'Outcomes unavailable',
                'Attack history not loaded'
            ];
            reportRows.forEach(row => lines.push(
                '',
                `#${row.chainId}`,
                `Attacks: ${Number.parseInt(row.chainReportAttacks, 10) || 0}`,
                `War: ${Number.parseInt(row.chainReportWar, 10) || 0}`,
                `Chain hits: ${Number.parseInt(row.chainHitsForPayout, 10) || 0}`
            ));
            return lines.join('\n');
        }

        const chainAttempts = lastAttackDetails.filter(attack =>
            attack.attackerId === memberId && attack.chainId && attack.isHitAttempt
        );
        const warAttempts = chainAttempts.filter(attack => attack.isWarHit);
        const failedWarAttempts = warAttempts.filter(attack => !attack.counted);
        const failedChainAttempts = chainAttempts.filter(attack => attack.isChainHit && !attack.counted);
        const payableChainHits = chainAttempts.filter(attack => attack.isChainHit && attack.payable);
        const lines = [
            `Attempts: ${chainAttempts.length}`,
            `War: ${warAttempts.length} (${warAttempts.filter(attack => attack.counted).length} success)`,
            `Failed war: ${failedWarAttempts.length} (${lastAttackFilterSummary?.successfulHitsOnly ? 'excluded' : 'included'})`,
            `Failed chain: ${failedChainAttempts.length} (${lastAttackFilterSummary?.successfulHitsOnly ? 'excluded' : 'included'})`,
            `Payable chain: ${payableChainHits.length}`,
            `Displayed: ${member.chainHits}`,
            `Payout: ${lastAttackFilterSummary?.successfulHitsOnly ? 'successful only' : 'failed included'}`,
            '',
            `Report attacks: ${reportAttacks}`,
            `Report war: ${reportWar}`,
            `Report chain hits: ${reportPayoutHits}`
        ];

        const chainIds = new Set([
            ...reportRows.map(row => String(row.chainId)),
            ...chainAttempts.map(attack => String(attack.chainId))
        ]);
        for (const chainId of chainIds) {
            const attempts = chainAttempts.filter(attack => String(attack.chainId) === chainId);
            const wars = attempts.filter(attack => attack.isWarHit);
            const failed = attempts.filter(attack => attack.isChainHit && !attack.counted);
            const payable = attempts.filter(attack => attack.isChainHit && attack.payable);
            const report = reportRows.find(row => String(row.chainId) === chainId);
            lines.push('', `#${chainId}`, `Payable: ${payable.length}`);
            if (wars.length) lines.push(`War: ${wars.length}`);
            if (failed.length) lines.push(`Failed: ${failed.length}`);
            if (report) lines.push(`Report: ${Number.parseInt(report.chainReportAttacks, 10) || 0} total / ${Number.parseInt(report.chainReportWar, 10) || 0} war`);
            lines.push(...unsuccessfulOutcomeLines(failed));
        }
        return lines.join('\n');
    }

    function unsuccessfulOutcomeLines(attacks) {
        const counts = new Map();
        attacks.filter(attack => !attack.counted && attack.isHitAttempt).forEach(attack => {
            counts.set(attack.result, (counts.get(attack.result) || 0) + 1);
        });
        return counts.size
            ? ['Outcomes:', ...[...counts].map(([result, count]) => `${result}: ${count}`)]
            : [];
    }

    function chainMetricTooltip(member, field, label) {
        const rows = lastChainDiagnostics.filter(row => row.memberId === String(member.id));
        const total = rows.reduce((sum, row) => sum + (Number.parseFloat(row[field]) || 0), 0);
        const value = field === 'respect' ? total.toFixed(2) : String(total);
        const lines = [`${label}: ${value}`];
        rows.forEach(row => {
            const rowValue = Number.parseFloat(row[field]) || 0;
            if (rowValue) lines.push(`#${row.chainId}: ${field === 'respect' ? rowValue.toFixed(2) : rowValue}`);
        });
        return lines.join('\n');
    }

    function paycheckTooltip(member, rates) {
        return [
            `Paycheck: ${formatMoney(member.finalPay)}`,
            `Direct: ${formatMoney(member.basePay)}`,
            '',
            `War: ${member.warHits} × ${formatMoney(rates.rateWar)} = ${formatMoney(member.warHits * rates.rateWar)}`,
            `Chain: ${member.chainHits} × ${formatMoney(rates.rateChain)} = ${formatMoney(member.chainHits * rates.rateChain)}`,
            '',
            `Retal: ${member.retals} × ${formatMoney(rates.rateRetal)} = ${formatMoney(member.retals * rates.rateRetal)}`,
            `Assist: ${member.assists} × ${formatMoney(rates.rateAssist)} = ${formatMoney(member.assists * rates.rateAssist)}`,
            `Respect: ${member.respect.toFixed(2)} × ${formatMoney(rates.rateRespect)} = ${formatMoney(member.respect * rates.rateRespect)}`,
            '',
            `Pool: ${formatMoney(member.poolBonus)}`
        ].join('\n');
    }

    function renderAttackBreakdown(resultsEl) {
        const section = document.createElement('details');
        section.className = 'wp-attack-breakdown';
        const summary = document.createElement('summary');

        if (!lastAttackDetails) {
            summary.textContent = 'Attack breakdown unavailable';
            section.appendChild(summary);
            const note = document.createElement('p');
            note.textContent = 'Attack history could not be loaded for the selected reports.';
            section.appendChild(note);
            resultsEl.appendChild(section);
            return;
        }

        summary.textContent = `Attack breakdown (${lastAttackDetails.length} attacks)`;
        section.appendChild(summary);
        const legend = document.createElement('div');
        legend.className = 'wp-attack-legend';
        const failedClass = lastAttackFilterSummary.successfulHitsOnly ? 'wp-attack-failed' : 'wp-attack-failed-paid';
        const failedLabel = lastAttackFilterSummary.successfulHitsOnly ? 'Failed (excluded)' : 'Failed (included)';
        [
            ['wp-attack-war', 'Successful war hit'],
            ['wp-attack-chain', 'Successful chain hit'],
            ...(GM_getValue('wp_include_war_hits_in_chain_bonus', false)
                ? [['wp-attack-war-chain', 'Successful war + chain hit (both rates)']]
                : []),
            [failedClass, failedLabel],
            ['wp-attack-assist', 'Assist / special']
        ].forEach(([className, label]) => {
            const item = document.createElement('span');
            item.className = 'wp-attack-legend-item';
            const square = document.createElement('span');
            square.className = `wp-attack-square ${className}`;
            item.append(square, document.createTextNode(label));
            legend.appendChild(item);
        });
        section.appendChild(legend);

        const messages = [];
        if (lastAttackFilterSummary && !lastAttackFilterSummary.successfulHitsOnly) {
            messages.push('Failed hit attempts are included in payout; Assist and Special events are excluded.');
        }
        if (messages.length) {
            const note = document.createElement('p');
            note.textContent = messages.join('\n');
            section.appendChild(note);
        }

        const attacksByMember = new Map();
        for (const attack of lastAttackDetails) {
            if (!attacksByMember.has(attack.attackerId)) attacksByMember.set(attack.attackerId, []);
            attacksByMember.get(attack.attackerId).push(attack);
        }
        const members = [...attacksByMember.entries()].map(([id, attacks]) => ({
            id,
            name: compiledMemberStats[id]?.name || `Player [${id}]`,
            attacks,
            payable: attacks.filter(attack => attack.payable).length
        })).sort((a, b) => b.payable - a.payable || b.attacks.length - a.attacks.length || a.name.localeCompare(b.name));

        for (const member of members) {
            const row = document.createElement('div');
            row.className = 'wp-attack-row';
            const label = document.createElement('div');
            label.className = 'wp-attack-player';
            label.textContent = `${member.name} · ${member.attacks.length} attacks · ${member.payable} payable`;
            const squares = document.createElement('div');
            squares.className = 'wp-attack-squares';

            member.attacks.sort((a, b) => a.started - b.started);
            for (const attack of member.attacks) {
                const isNonHitEvent = attack.result === 'Assist' || attack.result === 'Special';
                const colorClass = isNonHitEvent
                    ? 'wp-attack-assist'
                    : attack.counted
                        ? attack.isWarHit && attack.isChainHit
                            ? 'wp-attack-war-chain'
                            : `wp-attack-${attack.type}`
                        : attack.payable
                            ? 'wp-attack-failed-paid'
                            : 'wp-attack-failed';
                const square = attack.code ? document.createElement('a') : document.createElement('span');
                square.className = `wp-attack-square ${colorClass}`;
                const time = new Date(attack.started * 1000).toLocaleString();
                const payoutTypes = [
                    ...(attack.isWarHit ? ['war'] : []),
                    ...(attack.isChainHit ? ['chain'] : [])
                ].join(' + ');
                square.title = `${time} · ${attack.result} · ${payoutTypes || attack.type} · ${attack.target}` +
                    ` · ${attack.payable ? 'Included in payout' : 'Excluded from payout'}` +
                    (attack.code ? ' · Open attack report' : ' · No attack report link returned');
                if (attack.code) {
                    square.href = `https://www.torn.com/loader.php?sid=attackLog&ID=${encodeURIComponent(attack.code)}`;
                    square.target = '_blank';
                    square.rel = 'noopener noreferrer';
                    square.setAttribute('aria-label', square.title);
                }
                squares.appendChild(square);
            }

            row.append(label, squares);
            section.appendChild(row);
        }

        if (!members.length) {
            const note = document.createElement('p');
            note.textContent = 'No war or selected-chain attacks were returned for these periods.';
            section.appendChild(note);
        }
        section.appendChild(document.createTextNode('Each square is one attack, oldest first. Click it to open the original Torn attack report; hover for details.'));
        resultsEl.appendChild(section);
    }

    function renderSourceLinks(resultsEl) {
        const entries = [];
        if (lastSourceRankId) {
            entries.push({
                label: `Ranked War #${lastSourceRankId}`,
                url: `https://www.torn.com/war.php?step=rankreport&rankID=${encodeURIComponent(lastSourceRankId)}`
            });
        }
        lastSourceChainIds.forEach(chainId => {
            entries.push({
                label: `Chain #${chainId}`,
                url: `https://www.torn.com/war.php?step=chainreport&chainID=${encodeURIComponent(chainId)}`
            });
        });
        if (!entries.length) return;
        const section = document.createElement('div');
        section.className = 'wp-source-links';
        const heading = document.createElement('strong');
        heading.textContent = 'Sources:';
        section.appendChild(heading);
        entries.forEach((entry, index) => {
            if (index > 0) section.appendChild(document.createTextNode(' · '));
            const link = document.createElement('a');
            link.href = entry.url;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = entry.label;
            section.appendChild(link);
        });
        resultsEl.appendChild(section);
    }

    function exportPayslipsCSV() {
        const activeMembers = Object.values(compiledMemberStats).filter(m => m.finalPay !== undefined);
        if (activeMembers.length === 0) return;

        let csv = "Member,War Hits,War Score,Chain Hits,Retals,Assists,Chain Respect,Base Pay,Pool Bonus,Total Paycheck\n";
        activeMembers.sort((a, b) => b.finalPay - a.finalPay).forEach(m => {
            csv += `"${m.name}",${m.warHits},${m.warScore.toFixed(2)},${m.chainHits},${m.retals},${m.assists},${m.respect.toFixed(2)},${Math.round(m.basePay)},${Math.round(m.poolBonus)},${Math.round(m.finalPay)}\n`;
        });

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `Faction_War_Payslips.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    function exportChainDiagnosticsCSV() {
        if (lastChainDiagnostics.length === 0) return;

        const columns = [
            'rankId', 'chainId', 'memberId', 'memberName', 'warReportStart', 'warReportEnd',
            'rankedWarAttacks', 'rankedWarScore', 'chainReportAttacks', 'chainReportWar',
            'chainHitsForPayout', 'successfulChainHits', 'assists', 'retaliation', 'respect'
        ];
        const csvCell = value => `"${String(value ?? '').replace(/"/g, '""')}"`;
        const diagnosticsByReport = new Map();

        lastChainDiagnostics.forEach(row => {
            const key = `${row.rankId}_${row.chainId}`;
            if (!diagnosticsByReport.has(key)) diagnosticsByReport.set(key, []);
            diagnosticsByReport.get(key).push(row);
        });

        diagnosticsByReport.forEach(rows => {
            const csv = [
                columns.map(csvCell).join(','),
                ...rows.map(row => columns.map(column => csvCell(row[column])).join(','))
            ].join('\n');
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `Faction_War_${rows[0].rankId}_Chain_${rows[0].chainId}_API_Diagnostics.csv`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        });
    }

    function exportRankedWarCSV() {
        if (lastRankedWarDiagnostics.length === 0) return;

        const columns = [
            'rankId', 'factionId', 'memberId', 'memberName',
            'warReportStart', 'warReportEnd', 'attacks', 'successfulWarHits', 'score'
        ];
        const csvCell = value => `"${String(value ?? '').replace(/"/g, '""')}"`;
        const csv = [
            columns.map(csvCell).join(','),
            ...lastRankedWarDiagnostics.map(row => columns.map(column => csvCell(row[column])).join(','))
        ].join('\n');

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Faction_Ranked_War_${lastRankedWarDiagnostics[0].rankId}_Report.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    window.addEventListener('hashchange', () => {
        const detected = detectIdsFromUrl();
        const rankInput = document.getElementById('wp-quick-rankid');
        if (detected.rankId && rankInput) {
            rankInput.value = detected.rankId;
            GM_setValue('wp_rank_id', detected.rankId);
        }
        if (detected.chainId) {
            appendChainIdToInput(detected.chainId);
        }
    });

    const observer = new MutationObserver(() => injectDashboard());
    observer.observe(document.body, { childList: true, subtree: true });
    injectDashboard();
})();
