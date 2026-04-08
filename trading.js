// ============================================================
// TRADING ENGINE — LMSR pricing + real Kalshi data
// Replaces simulate.js
// ============================================================

const B = 100; // LMSR liquidity parameter

// === LMSR MATH (kept from simulate.js) ===
function lmsrCost(q) {
    const maxQ = Math.max(...q);
    return B * (Math.log(q.reduce((s, qi) => s + Math.exp((qi - maxQ) / B), 0)) + maxQ / B);
}
function lmsrPrices(q) {
    const maxQ = Math.max(...q);
    const exps = q.map(qi => Math.exp((qi - maxQ) / B));
    const sum = exps.reduce((s, v) => s + v, 0);
    return exps.map(e => e / sum);
}
function lmsrBuyCost(q, idx, shares) {
    const before = lmsrCost(q);
    const newQ = [...q]; newQ[idx] += shares;
    return lmsrCost(newQ) - before;
}
function lmsrSellRevenue(q, idx, shares) {
    return -lmsrBuyCost(q, idx, -shares);
}
function seedQuantities(probs) {
    const logProbs = probs.map(p => B * Math.log(Math.max(0.001, p)));
    const minLog = Math.min(...logProbs);
    return logProbs.map(l => l - minLog);
}

// === COLORS ===
const OUTCOME_COLORS = ['#4d8bff', '#00c896', '#f5c842', '#ff4d6a', '#a855f7', '#ff8c42', '#14b8a6', '#e879f9'];
const BINARY_COLORS = ['#22c55e', '#ef4444'];
function oc(i, isBinary) { return isBinary ? BINARY_COLORS[i] : OUTCOME_COLORS[i % OUTCOME_COLORS.length]; }

// === STATE ===
let allMarkets = []; // parsed from kalshi snapshot
let marketFilter = 'All';
let searchQuery = '';
let detailMarketId = null;
let tradeSelection = null; // { marketId, oi, direction, shares }

function loadBalance() {
    return parseFloat(localStorage.getItem('ec_balance') || '10000');
}
function saveBalance(bal) {
    localStorage.setItem('ec_balance', bal.toFixed(2));
    updateNavBalance();
}
function getPortfolio() {
    return JSON.parse(localStorage.getItem('ec_portfolio') || '{}');
}
function savePortfolio(p) {
    localStorage.setItem('ec_portfolio', JSON.stringify(p));
}
function getTradeHistory() {
    return JSON.parse(localStorage.getItem('ec_trade_history') || '[]');
}
function saveTradeHistory(h) {
    localStorage.setItem('ec_trade_history', JSON.stringify(h));
}
function getMarketState() {
    return JSON.parse(localStorage.getItem('ec_market_state') || '{}');
}
function saveMarketState(s) {
    localStorage.setItem('ec_market_state', JSON.stringify(s));
}

function updateNavBalance() {
    const el = document.getElementById('navBalance');
    if (el) el.textContent = '$' + loadBalance().toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

// === INIT MARKETS FROM SNAPSHOT ===
function initMarkets() {
    if (typeof getAllKalshiMarkets === 'function') {
        allMarkets = getAllKalshiMarkets();
    } else {
        allMarkets = [];
    }

    // Initialize LMSR state for any new markets
    const state = getMarketState();
    let changed = false;
    for (const m of allMarkets) {
        if (!state[m.id]) {
            state[m.id] = { quantities: seedQuantities(m.startProb) };
            changed = true;
        }
    }
    if (changed) saveMarketState(state);

    // Detect snapshot update and record price history
    detectSnapshotUpdate();
}

function detectSnapshotUpdate() {
    if (typeof SNAPSHOT_TIMESTAMP === 'undefined') return;
    const stored = localStorage.getItem('ec_snapshot_ts');
    if (stored === String(SNAPSHOT_TIMESTAMP)) return;

    // New snapshot — record prices and re-seed LMSR
    console.log('[Trading] New snapshot detected, updating prices');
    localStorage.setItem('ec_snapshot_ts', String(SNAPSHOT_TIMESTAMP));

    const state = getMarketState();
    const history = JSON.parse(localStorage.getItem('ec_price_history') || '{}');

    for (const m of allMarkets) {
        // Re-seed LMSR quantities to match new snapshot prices
        state[m.id] = { quantities: seedQuantities(m.startProb) };

        // Append to price history
        if (!history[m.id]) history[m.id] = [];
        history[m.id].push({ ts: SNAPSHOT_TIMESTAMP, prices: m.startProb.slice() });
        // Keep last 100 history entries per market
        if (history[m.id].length > 100) history[m.id] = history[m.id].slice(-100);
    }

    saveMarketState(state);
    localStorage.setItem('ec_price_history', JSON.stringify(history));
}

function getMarketPrices(marketId) {
    const state = getMarketState();
    if (state[marketId]) return lmsrPrices(state[marketId].quantities);
    const m = allMarkets.find(x => x.id === marketId);
    return m ? m.startProb : [];
}

function getPriceHistory(marketId) {
    if (typeof KALSHI_HISTORY === 'undefined') {
        const history = JSON.parse(localStorage.getItem('ec_price_history') || '{}');
        return history[marketId] || [];
    }

    const market = allMarkets.find(m => m.id === marketId);
    if (!market) return [];

    // Binary market — single ticker in history
    if (market.outcomes.length === 2 && KALSHI_HISTORY[marketId]) {
        return KALSHI_HISTORY[marketId].map(c => ({ ts: c.t, prices: [c.p, 1 - c.p] }));
    }

    // Multi-outcome market — merge individual ticker histories
    if (market._tickers && market._tickers.length > 1) {
        const tickerHistories = market._tickers.map(t => KALSHI_HISTORY[t] || []);
        // Find the ticker with the most data points to use as the time axis
        const longest = tickerHistories.reduce((a, b) => a.length > b.length ? a : b, []);
        if (longest.length < 2) return [];

        return longest.map((point, i) => {
            const prices = tickerHistories.map(th => {
                // Find closest point by index (they should align since all are daily)
                const p = th[i] || th[th.length - 1] || { p: 0 };
                return p.p;
            });
            return { ts: point.t, prices };
        });
    }

    // Fallback: try any matching ticker
    for (const ticker in KALSHI_HISTORY) {
        if (ticker.startsWith(marketId)) {
            return KALSHI_HISTORY[ticker].map(c => ({ ts: c.t, prices: [c.p, 1 - c.p] }));
        }
    }

    return [];
}

// === TRADING ===
function executeTrade(marketId, outcomeIdx, direction, shares) {
    const state = getMarketState();
    const ms = state[marketId];
    if (!ms) return { error: 'Market not found' };

    let balance = loadBalance();
    const portfolio = getPortfolio();
    const market = allMarkets.find(m => m.id === marketId);
    if (!market) return { error: 'Market not found' };

    if (direction === 'buy') {
        const cost = lmsrBuyCost(ms.quantities, outcomeIdx, shares);
        if (cost > balance) return { error: 'Insufficient balance' };
        balance -= cost;
        ms.quantities[outcomeIdx] += shares;

        if (!portfolio[marketId]) portfolio[marketId] = {};
        portfolio[marketId][outcomeIdx] = (portfolio[marketId][outcomeIdx] || 0) + shares;

        const history = getTradeHistory();
        history.unshift({ ticker: marketId, question: market.question, outcome: market.outcomes[outcomeIdx], dir: 'buy', shares, cost, timestamp: Date.now() });
        saveTradeHistory(history);
        saveBalance(balance);
        savePortfolio(portfolio);
        saveMarketState(state);
        return { error: null, cost };
    } else {
        const held = (portfolio[marketId] && portfolio[marketId][outcomeIdx]) || 0;
        if (held < shares) return { error: 'Not enough shares' };
        const revenue = lmsrSellRevenue(ms.quantities, outcomeIdx, shares);
        balance += revenue;
        ms.quantities[outcomeIdx] -= shares;
        portfolio[marketId][outcomeIdx] -= shares;
        if (portfolio[marketId][outcomeIdx] <= 0) delete portfolio[marketId][outcomeIdx];
        if (Object.keys(portfolio[marketId] || {}).length === 0) delete portfolio[marketId];

        const history = getTradeHistory();
        history.unshift({ ticker: marketId, question: market.question, outcome: market.outcomes[outcomeIdx], dir: 'sell', shares, cost: revenue, timestamp: Date.now() });
        saveTradeHistory(history);
        saveBalance(balance);
        savePortfolio(portfolio);
        saveMarketState(state);
        return { error: null, cost: revenue };
    }
}

function calculatePortfolioValue() {
    const portfolio = getPortfolio();
    let totalValue = 0;
    let totalCost = 0;
    const positions = [];

    for (const marketId in portfolio) {
        const market = allMarkets.find(m => m.id === marketId);
        if (!market) continue;
        const prices = getMarketPrices(marketId);

        for (const oi in portfolio[marketId]) {
            const shares = portfolio[marketId][oi];
            if (shares <= 0) continue;
            const idx = parseInt(oi);
            const value = shares * prices[idx];
            totalValue += value;
            positions.push({
                marketId, question: market.question,
                outcome: market.outcomes[idx], outcomeIdx: idx,
                shares, price: prices[idx], value,
                category: market.category,
            });
        }
    }

    return { totalValue, positions };
}

// === LIVE REFRESH ===
function refreshKalshiData() {
    showToast('Run refresh-data.bat in the app folder, then click OK to reload.', 'success');
    setTimeout(() => {
        if (confirm('Have you run refresh-data.bat?\n\nClick OK to reload with fresh data.\nClick Cancel if you still need to run it.')) {
            location.reload();
        }
    }, 500);
}

function resetTrading() {
    if (!confirm('Reset your balance and all positions?')) return;
    localStorage.removeItem('ec_balance');
    localStorage.removeItem('ec_portfolio');
    localStorage.removeItem('ec_trade_history');
    localStorage.removeItem('ec_market_state');
    localStorage.removeItem('ec_price_history');
    localStorage.removeItem('ec_snapshot_ts');
    initMarkets();
    updateNavBalance();
    if (typeof renderHome === 'function') renderHome();
    showToast('Trading reset!', 'success');
}

// === NEWS TICKER ===
function renderNewsTicker() {
    const news = [];

    for (const m of allMarkets) {
        if (typeof KALSHI_HISTORY === 'undefined') break;
        const binary = m.outcomes.length === 2;
        const hist = KALSHI_HISTORY[m.id];
        if (!hist || hist.length < 7) continue;

        const recent = hist[hist.length - 1].p;
        const weekAgo = hist[Math.max(0, hist.length - 7)].p;
        const change = recent - weekAgo;
        const absCh = Math.abs(change);

        if (absCh >= 0.03) {
            const dir = change > 0 ? 'up' : 'down';
            const arrow = change > 0 ? '\u2191' : '\u2193';
            const pct = (absCh * 100).toFixed(0);
            const shortQ = m.question.length > 55 ? m.question.slice(0, 53) + '...' : m.question;
            news.push({
                text: `${shortQ}`,
                change: `${arrow} ${pct}%`,
                dir,
                vol: m._volume || 0,
                marketId: m.id,
            });
        }
    }

    // Sort by biggest movers
    news.sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
    const top = news.slice(0, 6);

    if (!top.length) return '';

    return `
    <div class="news-ticker">
        <div class="news-ticker-label">Trending</div>
        <div class="news-ticker-items">
            ${top.map(n => `
                <div class="news-ticker-item" onclick="openMarketDetail('${n.marketId}')">
                    <span class="news-ticker-text">${n.text}</span>
                    <span class="news-ticker-change ${n.dir}">${n.change}</span>
                </div>
            `).join('')}
        </div>
    </div>`;
}

// === MARKETS BROWSE VIEW ===
function renderMarketsView() {
    const root = document.getElementById('markets-root');
    if (!root) return;

    const cats = ['All', ...new Set(allMarkets.map(m => m.category))];
    const filtered = allMarkets
        .filter(m => marketFilter === 'All' || m.category === marketFilter)
        .filter(m => !searchQuery || m.question.toLowerCase().includes(searchQuery.toLowerCase()))
        .sort((a, b) => (b._volume || 0) - (a._volume || 0));

    const snapshotAge = typeof getSnapshotAge === 'function' ? getSnapshotAge() : null;
    const ageText = snapshotAge !== null
        ? (snapshotAge < 60 ? 'just now' : snapshotAge < 3600 ? Math.floor(snapshotAge / 60) + 'm ago' : Math.floor(snapshotAge / 3600) + 'h ago')
        : 'unknown';

    root.innerHTML = `
        <div class="markets-header">
            <h2>Markets</h2>
            <div class="markets-header-right">
                <span class="data-age">Data: ${ageText}</span>
                <button class="btn-refresh" onclick="refreshKalshiData()" title="Refresh market data from Kalshi">
                    <svg viewBox="0 0 24 24" width="16" height="16"><path d="M1 4v6h6M23 20v-6h-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M20.49 9A9 9 0 005.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 013.51 15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                    Refresh
                </button>
            </div>
        </div>
        ${renderNewsTicker()}
        <div class="markets-search">
            <input type="text" class="search-input" placeholder="Search markets..." value="${searchQuery}" oninput="searchQuery=this.value;renderMarketsView()">
        </div>
        <div class="cat-filters">
            ${cats.map(c => `<button class="cat-pill ${marketFilter === c ? 'active' : ''}" onclick="marketFilter='${c}';renderMarketsView()">${c}${c !== 'All' ? ' (' + allMarkets.filter(m => m.category === c).length + ')' : ''}</button>`).join('')}
        </div>
        <div class="market-count">${filtered.length} market${filtered.length !== 1 ? 's' : ''}</div>
        <div class="markets-grid">
            ${filtered.map(m => renderMarketCard(m)).join('')}
        </div>
    `;
}

function renderMarketCard(m) {
    const prices = getMarketPrices(m.id);
    const binary = m.outcomes.length === 2;
    const portfolio = getPortfolio();
    const hasPosition = portfolio[m.id] && Object.values(portfolio[m.id]).some(s => s > 0);

    return `
    <div class="mkt-card ${hasPosition ? 'has-position' : ''}" onclick="openMarketDetail('${m.id}')">
        <div class="mkt-card-top">
            <span class="mkt-cat">${m.category}</span>
            ${hasPosition ? '<span class="mkt-owned-badge">Owned</span>' : ''}
            ${m._volume ? `<span class="mkt-vol">${formatVol(m._volume)}</span>` : ''}
        </div>
        <div class="mkt-question">${m.question}</div>
        <div class="mkt-outcomes">
            ${m.outcomes.map((name, oi) => {
                const p = prices[oi];
                const pct = (p * 100).toFixed(1);
                const color = oc(oi, binary);
                return `
                <div class="mkt-outcome">
                    <div class="mkt-outcome-bar" style="width:${pct}%;background:${color}"></div>
                    <span class="mkt-outcome-name">${name}</span>
                    <span class="mkt-outcome-price" style="color:${color}">${pct}%</span>
                </div>`;
            }).join('')}
        </div>
    </div>`;
}

function formatVol(v) {
    if (v >= 1000000) return '$' + (v / 1000000).toFixed(1) + 'M';
    if (v >= 1000) return '$' + (v / 1000).toFixed(1) + 'K';
    return '$' + Math.round(v);
}

// === MARKET DETAIL VIEW ===
function openMarketDetail(marketId) {
    detailMarketId = marketId;
    tradeSelection = { marketId, oi: 0, direction: 'buy', shares: 10 };
    switchView('detail');
}

function renderMarketDetail() {
    const root = document.getElementById('detail-root');
    if (!root || !detailMarketId) return;

    const m = allMarkets.find(x => x.id === detailMarketId);
    if (!m) { root.innerHTML = '<p>Market not found</p>'; return; }

    const prices = getMarketPrices(m.id);
    const binary = m.outcomes.length === 2;
    const portfolio = getPortfolio();
    const history = getPriceHistory(m.id);
    const balance = loadBalance();

    // Trade panel
    const sel = tradeSelection || { marketId: m.id, oi: 0, direction: 'buy', shares: 10 };
    const cost = sel.direction === 'buy'
        ? lmsrBuyCost(getMarketState()[m.id].quantities, sel.oi, sel.shares)
        : lmsrSellRevenue(getMarketState()[m.id].quantities, sel.oi, sel.shares);
    const held = (portfolio[m.id] && portfolio[m.id][sel.oi]) || 0;
    const canTrade = sel.direction === 'buy' ? balance >= cost : held >= sel.shares;

    root.innerHTML = `
        <button class="back-btn" onclick="switchView('markets')">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M19 12H5M12 19l-7-7 7-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            Back to Markets
        </button>

        <div class="detail-header">
            <span class="mkt-cat">${m.category}</span>
            ${m.closeTime ? `<span class="detail-close">Closes: ${new Date(m.closeTime).toLocaleDateString()}</span>` : ''}
        </div>
        <h2 class="detail-question">${m.question}</h2>
        ${m._volume ? `<div class="detail-meta">Volume: ${formatVol(m._volume)}</div>` : ''}

        <div class="detail-chart-wrap">
            <canvas id="detail-chart" width="600" height="200"></canvas>
            ${history.length < 2 ? '<div class="chart-placeholder">Price history builds as data refreshes</div>' : ''}
        </div>

        <div class="detail-outcomes">
            ${m.outcomes.map((name, oi) => {
                const p = prices[oi];
                const pct = (p * 100).toFixed(1);
                const color = oc(oi, binary);
                const selected = sel.oi === oi;
                const heldShares = (portfolio[m.id] && portfolio[m.id][oi]) || 0;
                return `
                <div class="detail-outcome ${selected ? 'selected' : ''}" onclick="selectDetailOutcome(${oi})">
                    <div class="mkt-outcome-bar" style="width:${pct}%;background:${color}"></div>
                    <span class="mkt-outcome-name">${name}</span>
                    <span class="mkt-outcome-price" style="color:${color}">${pct}%</span>
                    ${heldShares > 0 ? `<span class="detail-held">${heldShares.toFixed(1)} shares</span>` : ''}
                </div>`;
            }).join('')}
        </div>

        <div class="detail-trade">
            <div class="trade-header">
                <strong>Trade: ${m.outcomes[sel.oi]}</strong>
                ${held > 0 ? `<span class="trade-held">(${held.toFixed(1)} held)</span>` : ''}
            </div>
            <div class="trade-row">
                <div class="trade-dir-toggle">
                    <button class="${sel.direction === 'buy' ? 'active-buy' : ''}" onclick="setTradeDir('buy')">Buy</button>
                    <button class="${sel.direction === 'sell' ? 'active-sell' : ''}" onclick="setTradeDir('sell')">Sell</button>
                </div>
                <input type="number" class="trade-shares-input" value="${sel.shares}" min="1" max="500" oninput="setTradeShares(parseInt(this.value)||1)">
                <span class="trade-shares-label">shares</span>
                <div class="trade-cost">
                    ${sel.direction === 'buy' ? 'Cost' : 'Revenue'}: <strong>${sel.direction === 'buy' ? '-' : '+'}$${Math.abs(cost).toFixed(2)}</strong>
                </div>
                <button class="btn-execute ${sel.direction}" onclick="handleTrade()" ${!canTrade ? 'disabled' : ''}>
                    ${sel.direction === 'buy' ? 'Buy' : 'Sell'}
                </button>
            </div>
        </div>

        ${renderDetailPosition(m)}
    `;

    // Draw chart
    if (history.length >= 2) {
        const canvas = document.getElementById('detail-chart');
        if (canvas) drawPriceChart(canvas, history, m.outcomes, binary);
    }
}

function renderDetailPosition(m) {
    const portfolio = getPortfolio();
    const positions = portfolio[m.id];
    if (!positions || Object.keys(positions).length === 0) return '';

    const prices = getMarketPrices(m.id);
    return `
    <div class="detail-position">
        <h3>Your Position</h3>
        <div class="position-rows">
            ${Object.entries(positions).map(([oi, shares]) => {
                if (shares <= 0) return '';
                const idx = parseInt(oi);
                const value = shares * prices[idx];
                return `
                <div class="position-row">
                    <span class="pos-outcome">${m.outcomes[idx]}</span>
                    <span class="pos-shares">${shares.toFixed(1)} shares</span>
                    <span class="pos-value">$${value.toFixed(2)}</span>
                </div>`;
            }).join('')}
        </div>
    </div>`;
}

function selectDetailOutcome(oi) {
    if (tradeSelection) tradeSelection.oi = oi;
    renderMarketDetail();
}
function setTradeDir(dir) {
    if (tradeSelection) tradeSelection.direction = dir;
    renderMarketDetail();
}
function setTradeShares(n) {
    if (tradeSelection) tradeSelection.shares = Math.max(1, Math.min(500, n));
    renderMarketDetail();
}

function handleTrade() {
    if (!tradeSelection) return;
    const { marketId, oi, direction, shares } = tradeSelection;
    const result = executeTrade(marketId, oi, direction, shares);
    if (result.error) {
        showToast(result.error, 'error');
    } else {
        const action = direction === 'buy' ? 'Bought' : 'Sold';
        const m = allMarkets.find(x => x.id === marketId);
        showToast(`${action} ${shares} shares of "${m.outcomes[oi]}"`, 'success');
    }
    renderMarketDetail();
}

// === PRICE CHART ===
function drawPriceChart(canvas, history, outcomes, binary) {
    drawPriceChartBase(canvas, history, outcomes, binary);

    // Attach hover listener once
    if (!canvas._hoverBound) {
        canvas._hoverBound = true;
        canvas.addEventListener('mousemove', handleChartHover);
        canvas.addEventListener('mouseleave', handleChartLeave);
    }
}

function handleChartHover(e) {
    const canvas = e.target;
    const cd = canvas._chartData;
    if (!cd || cd.data.length < 2) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const { data, history, outcomes, numLines, pad, cw, ch, w, h, binary } = cd;

    const ratio = Math.max(0, Math.min(1, (mouseX - pad.left) / cw));
    const idx = Math.round(ratio * (data.length - 1));
    const pointX = pad.left + (idx / Math.max(1, data.length - 1)) * cw;

    // Redraw base chart
    const m = allMarkets.find(x => x.id === detailMarketId);
    if (m) {
        const hist = getPriceHistory(m.id);
        drawPriceChartBase(canvas, hist, m.outcomes, m.outcomes.length === 2);
    }

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    ctx.save();
    ctx.scale(dpr, dpr);

    // Vertical crosshair
    ctx.strokeStyle = 'rgba(128,128,128,0.3)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(pointX, pad.top);
    ctx.lineTo(pointX, pad.top + ch);
    ctx.stroke();
    ctx.setLineDash([]);

    // Dots on each line at this index
    const lineCount = numLines || 1;
    for (let oi = 0; oi < lineCount; oi++) {
        const val = (history[idx] && history[idx].prices[oi]) || 0;
        const y = pad.top + ch - val * ch;
        const color = oc(oi, binary);
        ctx.beginPath();
        ctx.arc(pointX, y, 4, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
    }

    // Build tooltip text
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    let dateStr = '';
    if (history[idx] && history[idx].ts) {
        const d = new Date(history[idx].ts);
        dateStr = months[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
    }

    const lines = [];
    if (dateStr) lines.push(dateStr);
    const displayOutcomes = (m && m.outcomes) || outcomes || ['Yes', 'No'];
    for (let oi = 0; oi < lineCount; oi++) {
        const val = (history[idx] && history[idx].prices[oi]) || 0;
        const name = displayOutcomes[oi] || ('Option ' + (oi + 1));
        const shortName = name.length > 18 ? name.slice(0, 16) + '..' : name;
        lines.push(shortName + ': ' + (val * 100).toFixed(1) + '%');
    }

    // Draw tooltip box
    ctx.font = '11px Inter, sans-serif';
    const lineH = 16;
    const maxTextW = Math.max(...lines.map(l => ctx.measureText(l).width));
    const boxW = maxTextW + 20;
    const boxH = lines.length * lineH + 10;
    let boxX = pointX + 12;
    if (boxX + boxW > w - 4) boxX = pointX - boxW - 12;
    let boxY = pad.top + 10;

    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 6);
    ctx.fill();

    lines.forEach((line, i) => {
        if (i === 0 && dateStr) {
            ctx.fillStyle = 'rgba(255,255,255,0.6)';
            ctx.font = '10px Inter, sans-serif';
        } else {
            const oi = dateStr ? i - 1 : i;
            ctx.fillStyle = oc(oi, binary);
            ctx.font = 'bold 11px Inter, sans-serif';
        }
        ctx.textAlign = 'left';
        ctx.fillText(line, boxX + 10, boxY + 14 + i * lineH);
    });

    ctx.restore();
}

function handleChartLeave(e) {
    const canvas = e.target;
    const m = allMarkets.find(x => x.id === detailMarketId);
    if (m) {
        const hist = getPriceHistory(m.id);
        drawPriceChartBase(canvas, hist, m.outcomes, m.outcomes.length === 2);
    }
}

function drawPriceChartBase(canvas, history, outcomes, binary) {
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    const w = rect.width, h = rect.height;
    const numLines = binary ? 1 : Math.min(outcomes.length, 8);
    const legendH = binary ? 0 : 20;
    const pad = { top: 24 + legendH, right: 14, bottom: 32, left: 48 };
    const cw = w - pad.left - pad.right;
    const ch = h - pad.top - pad.bottom;
    ctx.clearRect(0, 0, w, h);

    // Title
    ctx.font = 'bold 12px Inter, sans-serif';
    ctx.fillStyle = 'rgba(128,128,128,0.6)';
    ctx.textAlign = 'left';
    ctx.fillText(binary ? 'Probability over time' : 'Probability per outcome over time', pad.left, 14);

    // Legend for multi-outcome
    if (!binary && outcomes.length > 1) {
        let legendX = pad.left;
        ctx.font = '10px Inter, sans-serif';
        for (let oi = 0; oi < numLines; oi++) {
            const color = oc(oi, false);
            ctx.fillStyle = color;
            ctx.fillRect(legendX, 22, 10, 10);
            ctx.fillStyle = 'rgba(128,128,128,0.7)';
            const label = outcomes[oi].length > 15 ? outcomes[oi].slice(0, 13) + '..' : outcomes[oi];
            ctx.fillText(label, legendX + 13, 31);
            legendX += ctx.measureText(label).width + 22;
            if (legendX > w - 40) break;
        }
    }

    // Y-axis grid
    ctx.font = '11px Inter, sans-serif';
    for (let p = 0; p <= 100; p += 20) {
        const y = pad.top + ch - (p / 100) * ch;
        ctx.strokeStyle = 'rgba(128,128,128,0.1)';
        ctx.lineWidth = 0.5;
        ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(w - pad.right, y); ctx.stroke();
        ctx.fillStyle = 'rgba(128,128,128,0.5)';
        ctx.textAlign = 'right';
        ctx.fillText(p + '%', pad.left - 6, y + 4);
    }

    // X-axis dates
    if (history.length >= 2 && history[0].ts) {
        ctx.fillStyle = 'rgba(128,128,128,0.45)';
        ctx.textAlign = 'center';
        ctx.font = '10px Inter, sans-serif';
        const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        const step = Math.max(1, Math.floor(history.length / Math.min(6, history.length)));
        for (let i = 0; i < history.length; i += step) {
            const d = new Date(history[i].ts);
            ctx.fillText(months[d.getMonth()] + ' ' + d.getDate(), pad.left + (i / Math.max(1, history.length - 1)) * cw, h - 8);
        }
    }

    // Draw lines
    for (let oi = 0; oi < numLines; oi++) {
        const data = history.map(h => (h.prices && h.prices[oi]) || 0);
        const color = oc(oi, binary);
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = binary ? 2 : 1.8;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        data.forEach((v, i) => {
            const x = pad.left + (i / Math.max(1, data.length - 1)) * cw;
            const y = pad.top + ch - v * ch;
            i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        });
        ctx.stroke();

        // End dot + label
        if (data.length > 0) {
            const lastVal = data[data.length - 1];
            const lastX = pad.left + cw;
            const lastY = pad.top + ch - lastVal * ch;
            ctx.beginPath(); ctx.arc(lastX, lastY, 3, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
            if (binary || numLines <= 4) {
                ctx.font = 'bold 11px Inter, sans-serif'; ctx.fillStyle = color; ctx.textAlign = 'left';
                ctx.fillText((lastVal * 100).toFixed(0) + '%', lastX + 6, lastY + 4);
            }
        }
    }

    // Store chart info for hover (use first outcome's data for hover snap)
    const data = history.map(h => h.prices[0]);
    const color = oc(0, binary);
    canvas._chartData = { data, history, outcomes, numLines, pad, cw, ch, w, h, color, binary };
}

// === SPARKLINE (small, for cards) ===
function drawSparkline(canvas, data, color) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (data.length < 2) return;
    const min = Math.min(...data) - 0.03;
    const max = Math.max(...data) + 0.03;
    const range = max - min || 1;
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    data.forEach((v, i) => {
        const x = (i / (data.length - 1)) * w;
        const y = h - ((v - min) / range) * h;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.stroke();
}

// === PORTFOLIO SUMMARY (for home page) ===
function renderPortfolioSummary() {
    const balance = loadBalance();
    const { totalValue, positions } = calculatePortfolioValue();
    const totalPnL = balance + totalValue - 10000;
    const topPositions = positions.sort((a, b) => b.value - a.value).slice(0, 4);

    return `
    <div class="home-section portfolio-section">
        <div class="section-header">
            <h3>Your Portfolio</h3>
            <span class="portfolio-total ${totalPnL >= 0 ? 'positive' : 'negative'}">${totalPnL >= 0 ? '+' : ''}$${totalPnL.toFixed(0)}</span>
        </div>
        <div class="portfolio-stats">
            <div class="pf-stat">
                <div class="pf-stat-value">$${balance.toFixed(0)}</div>
                <div class="pf-stat-label">Cash</div>
            </div>
            <div class="pf-stat">
                <div class="pf-stat-value">$${totalValue.toFixed(0)}</div>
                <div class="pf-stat-label">Positions</div>
            </div>
            <div class="pf-stat">
                <div class="pf-stat-value">${positions.length}</div>
                <div class="pf-stat-label">Markets</div>
            </div>
        </div>
        ${topPositions.length > 0 ? `
            <div class="portfolio-positions">
                ${topPositions.map(p => `
                    <div class="pf-position" onclick="openMarketDetail('${p.marketId}')">
                        <span class="pf-pos-name">${p.outcome} in ${p.question.slice(0, 35)}${p.question.length > 35 ? '...' : ''}</span>
                        <span class="pf-pos-value">$${p.value.toFixed(2)}</span>
                    </div>
                `).join('')}
            </div>` : '<p class="section-desc">No positions yet. Go to Markets to start trading!</p>'}
        <button class="btn-sm btn-secondary" onclick="switchView('markets')">Browse Markets</button>
    </div>`;
}

// === TOAST ===
function showToast(msg, type) {
    let toast = document.getElementById('ec-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'ec-toast';
        document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.className = 'ec-toast ' + type + ' show';
    setTimeout(() => toast.className = 'ec-toast', 2500);
}
