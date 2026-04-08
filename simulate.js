// ============================================================
// PREDICTION MARKET SIMULATOR — Realistic Mode
// LMSR Market Maker | Real-Time Days | No Skipping
// ============================================================

const B = 100; // liquidity parameter (higher = more realistic spreads)

// === LMSR MATH ===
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
    const newQ = [...q];
    newQ[idx] += shares;
    return lmsrCost(newQ) - before;
}

function lmsrSellRevenue(q, idx, shares) {
    return -lmsrBuyCost(q, idx, -shares);
}

// Seed LMSR quantities so prices start at desired probabilities
function seedQuantities(probs) {
    const logProbs = probs.map(p => B * Math.log(p));
    const minLog = Math.min(...logProbs);
    return logProbs.map(l => l - minLog);
}

// === HARDCODED FALLBACK MARKETS ===
function getHardcodedMarkets() {
    return [
        { id: 'gpt5', category: 'AI', question: 'Will OpenAI release GPT-5 by July 2026?', outcomes: ['Yes', 'No'], startProb: [0.62, 0.38], trueProb: [0.62, 0.38], resolveDay: 26 },
        { id: 'btc', category: 'Crypto', question: 'Bitcoin price at end of Q2 2026?', outcomes: ['Under $60k', '$60k-$100k', '$100k-$150k', 'Over $150k'], startProb: [0.08, 0.25, 0.38, 0.29], trueProb: [0.08, 0.25, 0.38, 0.29], resolveDay: 28 },
        { id: 'worldcup', category: 'Sports', question: '2026 FIFA World Cup Winner?', outcomes: ['Argentina', 'France', 'Brazil', 'Spain', 'England', 'Other'], startProb: [0.18, 0.16, 0.11, 0.14, 0.08, 0.33], trueProb: [0.18, 0.16, 0.11, 0.14, 0.08, 0.33], resolveDay: 27 },
        { id: 'fedrate', category: 'Economics', question: 'Will the Fed cut rates below 3.5% by end of 2026?', outcomes: ['Yes', 'No'], startProb: [0.42, 0.58], trueProb: [0.42, 0.58], resolveDay: 30 },
        { id: 'apple-ar', category: 'Tech', question: 'Will Apple announce consumer AR glasses in 2026?', outcomes: ['Yes', 'No'], startProb: [0.18, 0.82], trueProb: [0.18, 0.82], resolveDay: 23 },
        { id: 'starship', category: 'Space', question: 'Will SpaceX complete Starship orbital refueling in 2026?', outcomes: ['Yes', 'No'], startProb: [0.30, 0.70], trueProb: [0.30, 0.70], resolveDay: 25 },
        { id: 'ai-reg', category: 'Politics', question: 'Will the US pass federal AI safety legislation in 2026?', outcomes: ['Yes', 'No'], startProb: [0.20, 0.80], trueProb: [0.20, 0.80], resolveDay: 29 },
        { id: 'ev-sales', category: 'Energy', question: 'Will EVs exceed 30% of US new car sales in 2026?', outcomes: ['Yes', 'No'], startProb: [0.35, 0.65], trueProb: [0.35, 0.65], resolveDay: 24 },
    ];
}

function getHardcodedNews() {
    return [
        { marketId: 'gpt5', text: 'OpenAI CEO teases "something big" at upcoming developer conference', shift: [0.04, -0.04], minDay: 2, maxDay: 12 },
        { marketId: 'gpt5', text: 'Report: OpenAI facing GPU allocation issues, some projects delayed', shift: [-0.05, 0.05], minDay: 4, maxDay: 16 },
        { marketId: 'gpt5', text: 'Leaked benchmark results show significant improvement over GPT-4o', shift: [0.06, -0.06], minDay: 6, maxDay: 18 },
        { marketId: 'gpt5', text: 'Former OpenAI researcher cautions GPT-5 timeline "ambitious"', shift: [-0.03, 0.03], minDay: 3, maxDay: 14 },
        { marketId: 'gpt5', text: 'Microsoft Azure blog post references "next-generation model" integration', shift: [0.03, -0.03], minDay: 8, maxDay: 20 },
        { marketId: 'gpt5', text: 'OpenAI reportedly in talks with TSMC for custom AI chips, reducing dependency', shift: [0.02, -0.02], minDay: 10, maxDay: 22 },
        { marketId: 'btc', text: 'BlackRock Bitcoin ETF sees record $1.8B weekly inflow', shift: [-0.01, -0.04, 0.02, 0.03], minDay: 3, maxDay: 15 },
        { marketId: 'btc', text: 'SEC announces enhanced crypto exchange reporting requirements', shift: [0.03, 0.02, -0.02, -0.03], minDay: 5, maxDay: 18 },
        { marketId: 'btc', text: 'El Salvador reports strong returns on national Bitcoin reserves', shift: [-0.01, -0.02, 0.01, 0.02], minDay: 7, maxDay: 20 },
        { marketId: 'btc', text: 'Major DeFi protocol exploit causes $280M loss, market dips', shift: [0.04, 0.02, -0.03, -0.03], minDay: 9, maxDay: 22 },
        { marketId: 'btc', text: 'Federal Reserve governor: "Digital assets increasingly systemic"', shift: [0.02, 0.01, -0.01, -0.02], minDay: 12, maxDay: 25 },
        { marketId: 'btc', text: 'Bitcoin mining difficulty hits all-time high, hashrate surges', shift: [-0.01, -0.01, 0.01, 0.01], minDay: 4, maxDay: 24 },
        { marketId: 'worldcup', text: 'Messi confirms full fitness, Argentina squad looking strong in training', shift: [0.03, -0.01, -0.01, 0.0, -0.005, -0.005], minDay: 4, maxDay: 16 },
        { marketId: 'worldcup', text: 'France loses Mbappe to hamstring injury, out 4-6 weeks', shift: [0.02, -0.07, 0.01, 0.02, 0.01, 0.01], minDay: 6, maxDay: 20 },
        { marketId: 'worldcup', text: 'Brazil dominates friendly tournament, Endrick scores hat trick', shift: [-0.01, -0.01, 0.05, -0.01, -0.01, -0.01], minDay: 8, maxDay: 22 },
        { marketId: 'worldcup', text: 'Spain\'s youth squad impresses in pre-tournament warmups', shift: [-0.01, -0.01, 0.0, 0.04, -0.01, -0.01], minDay: 10, maxDay: 23 },
        { marketId: 'worldcup', text: 'England squad plagued by injuries ahead of World Cup', shift: [0.01, 0.01, 0.01, 0.01, -0.05, 0.01], minDay: 5, maxDay: 18 },
        { marketId: 'worldcup', text: 'Draw places favorites in tough group, upsets more likely', shift: [-0.01, -0.01, -0.01, -0.01, -0.01, 0.05], minDay: 12, maxDay: 24 },
        { marketId: 'fedrate', text: 'CPI report: headline inflation at 2.3%, slightly below forecast', shift: [0.04, -0.04], minDay: 3, maxDay: 14 },
        { marketId: 'fedrate', text: 'Non-farm payrolls beat expectations by 80k, wages tick up', shift: [-0.05, 0.05], minDay: 5, maxDay: 18 },
        { marketId: 'fedrate', text: 'Fed minutes reveal growing support for additional rate cuts', shift: [0.06, -0.06], minDay: 8, maxDay: 22 },
        { marketId: 'fedrate', text: 'Core PCE unexpectedly rises to 2.8%, above 2.6% consensus', shift: [-0.04, 0.04], minDay: 6, maxDay: 20 },
        { marketId: 'fedrate', text: 'Regional Fed president: "We have room to ease further"', shift: [0.03, -0.03], minDay: 10, maxDay: 24 },
        { marketId: 'fedrate', text: 'Oil prices spike 12% on Middle East tensions, inflation fears rise', shift: [-0.03, 0.03], minDay: 12, maxDay: 26 },
        { marketId: 'apple-ar', text: 'Supply chain report: Apple orders ultra-thin waveguide displays', shift: [0.05, -0.05], minDay: 3, maxDay: 14 },
        { marketId: 'apple-ar', text: 'Gurman: Apple smart glasses likely delayed to 2027 on battery issues', shift: [-0.04, 0.04], minDay: 5, maxDay: 16 },
        { marketId: 'apple-ar', text: 'Apple patent reveals lightweight AR glasses design with prescription support', shift: [0.03, -0.03], minDay: 7, maxDay: 18 },
        { marketId: 'apple-ar', text: 'Vision Pro sales disappoint, Apple reportedly reassessing AR strategy', shift: [-0.03, 0.03], minDay: 9, maxDay: 20 },
        { marketId: 'apple-ar', text: 'Meta launches Ray-Ban AI glasses v2, competitive pressure on Apple', shift: [0.02, -0.02], minDay: 4, maxDay: 15 },
        { marketId: 'starship', text: 'SpaceX Starship completes full orbital flight, booster caught successfully', shift: [0.05, -0.05], minDay: 3, maxDay: 14 },
        { marketId: 'starship', text: 'FAA launches environmental review of Starbase expansion, delays possible', shift: [-0.04, 0.04], minDay: 5, maxDay: 18 },
        { marketId: 'starship', text: 'Musk: "Orbital propellant transfer hardware in final testing phase"', shift: [0.04, -0.04], minDay: 8, maxDay: 20 },
        { marketId: 'starship', text: 'Starship upper stage experiences anomaly during coast phase', shift: [-0.06, 0.06], minDay: 10, maxDay: 22 },
        { marketId: 'starship', text: 'NASA selects SpaceX for additional Artemis mission, accelerating timeline', shift: [0.03, -0.03], minDay: 6, maxDay: 16 },
        { marketId: 'ai-reg', text: 'Bipartisan AI transparency bill gains 8 new Senate co-sponsors', shift: [0.05, -0.05], minDay: 4, maxDay: 18 },
        { marketId: 'ai-reg', text: 'Tech industry coalition lobbies against proposed AI regulations', shift: [-0.03, 0.03], minDay: 6, maxDay: 20 },
        { marketId: 'ai-reg', text: 'AI-generated deepfake causes diplomatic incident, renews regulation push', shift: [0.07, -0.07], minDay: 10, maxDay: 24 },
        { marketId: 'ai-reg', text: 'EU AI Act enforcement begins, pressure mounts on US to respond', shift: [0.03, -0.03], minDay: 8, maxDay: 22 },
        { marketId: 'ai-reg', text: 'House committee splits on AI bill scope, delays markup indefinitely', shift: [-0.04, 0.04], minDay: 12, maxDay: 26 },
        { marketId: 'ev-sales', text: 'Tesla cuts Model 3/Y prices by 8%, igniting EV price war', shift: [0.04, -0.04], minDay: 3, maxDay: 14 },
        { marketId: 'ev-sales', text: 'Updated EV tax credits take effect, up to $10k on qualifying vehicles', shift: [0.05, -0.05], minDay: 5, maxDay: 18 },
        { marketId: 'ev-sales', text: 'Gas prices fall to $2.40/gal nationally, narrowing EV cost advantage', shift: [-0.04, 0.04], minDay: 7, maxDay: 20 },
        { marketId: 'ev-sales', text: 'BYD enters US market with sub-$25k EV, shaking up competition', shift: [0.03, -0.03], minDay: 9, maxDay: 22 },
        { marketId: 'ev-sales', text: 'Major charging network reports 40% reliability issues, dampening EV adoption', shift: [-0.03, 0.03], minDay: 4, maxDay: 16 },
    ];
}

// === MARKET CREATION ===
function createMarkets(externalDefs) {
    const defs = externalDefs || getHardcodedMarkets();
    const markets = defs.map(d => ({
        ...d,
        quantities: seedQuantities(d.startProb),
        priceHistory: [d.startProb.slice()],
        volume: 0,
        resolved: false,
        resolvedOutcome: null,
        // ~35% of markets resolve with a winner, rest are trade-only (settle at market price)
        simType: Math.random() < 0.35 ? 'resolves' : 'trade-only',
    }));
    // Ensure at least 2 of each type
    const resolving = markets.filter(m => m.simType === 'resolves');
    const tradeOnly = markets.filter(m => m.simType === 'trade-only');
    if (resolving.length < 2) {
        for (let i = 0; i < 2 - resolving.length && i < tradeOnly.length; i++)
            tradeOnly[i].simType = 'resolves';
    }
    if (tradeOnly.length < 2) {
        for (let i = 0; i < 2 - tradeOnly.length && i < resolving.length; i++)
            resolving[i].simType = 'trade-only';
    }
    return markets;
}

// === NEWS POOL (set dynamically based on market source) ===
let NEWS_POOL = [];

// === GAME STATE ===
let sim = null;
let simInitialized = false;
let simDataSource = 'hardcoded'; // 'kalshi' or 'hardcoded'

async function createGameState() {
    let marketDefs, newsPool;

    // Try loading from Kalshi API (defined in kalshi.js)
    if (typeof loadMarketsWithFallback === 'function') {
        const result = await loadMarketsWithFallback();
        simDataSource = result.source;
        if (result.source === 'kalshi' && result.markets) {
            marketDefs = result.markets;
            newsPool = result.news || [];
        } else {
            marketDefs = getHardcodedMarkets();
            newsPool = getHardcodedNews();
        }
    } else {
        marketDefs = getHardcodedMarkets();
        newsPool = getHardcodedNews();
    }

    NEWS_POOL = newsPool;
    const markets = createMarkets(marketDefs);

    return {
        phase: 'ready',
        day: 0,
        maxDays: 30,
        balance: 1000,
        markets: markets,
        portfolio: {},
        history: [],
        newsLog: [],
        activeTab: 'markets',
        categoryFilter: 'All',
        selectedTrade: null,
        usedNews: new Set(),
    };
}

// === BOT TRADERS ===
function noiseStrategy() {
    const open = sim.markets.filter(m => !m.resolved);
    if (!open.length) return null;
    const m = open[Math.floor(Math.random() * open.length)];
    const mi = sim.markets.indexOf(m);
    const oi = Math.floor(Math.random() * m.outcomes.length);
    // Small random trades
    return { mi, oi, shares: 1 + Math.floor(Math.random() * 4) };
}

function informedStrategy() {
    let bestEdge = 0, best = null;
    sim.markets.forEach((m, mi) => {
        if (m.resolved) return;
        const prices = lmsrPrices(m.quantities);
        m.trueProb.forEach((tp, oi) => {
            const edge = tp - prices[oi];
            if (edge > bestEdge) {
                bestEdge = edge;
                best = { mi, oi, shares: Math.floor(2 + edge * 15) };
            }
        });
    });
    return bestEdge > 0.03 ? best : null;
}

function momentumStrategy() {
    let bestMom = 0, best = null;
    sim.markets.forEach((m, mi) => {
        if (m.resolved || m.priceHistory.length < 3) return;
        const latest = m.priceHistory[m.priceHistory.length - 1];
        const prev = m.priceHistory[m.priceHistory.length - 3];
        latest.forEach((p, oi) => {
            const mom = p - prev[oi];
            if (mom > bestMom) {
                bestMom = mom;
                best = { mi, oi, shares: 1 + Math.floor(mom * 20) };
            }
        });
    });
    return bestMom > 0.01 ? best : null;
}

function runBots() {
    // 2-4 bot actions per day
    const strategies = [noiseStrategy, informedStrategy];
    if (Math.random() > 0.4) strategies.push(noiseStrategy);
    if (Math.random() > 0.5) strategies.push(momentumStrategy);

    strategies.forEach(fn => {
        const action = fn();
        if (action) botTrade(action.mi, action.oi, action.shares);
    });
}

function botTrade(mi, oi, shares) {
    const m = sim.markets[mi];
    if (m.resolved) return;
    const cost = lmsrBuyCost(m.quantities, oi, shares);
    m.quantities[oi] += shares;
    m.volume += Math.abs(cost);
}

// === NEWS SYSTEM ===
function rollForNews() {
    const available = NEWS_POOL.filter(e =>
        !sim.usedNews.has(e) &&
        sim.day >= e.minDay &&
        sim.day <= e.maxDay
    );
    if (!available.length) return;

    // ~50% chance of news each day, more likely mid-game
    const newsChance = sim.day < 5 ? 0.35 : sim.day > 20 ? 0.55 : 0.45;
    if (Math.random() > newsChance) return;

    // Sometimes 2 news items in one day
    const count = Math.random() > 0.8 ? 2 : 1;
    for (let n = 0; n < count; n++) {
        const remaining = available.filter(e => !sim.usedNews.has(e));
        if (!remaining.length) break;

        const event = remaining[Math.floor(Math.random() * remaining.length)];
        sim.usedNews.add(event);

        const market = sim.markets.find(m => m.id === event.marketId);
        if (!market || market.resolved) continue;

        event.shift.forEach((s, i) => {
            market.trueProb[i] = Math.max(0.02, Math.min(0.96, market.trueProb[i] + s));
        });
        const sum = market.trueProb.reduce((a, b) => a + b, 0);
        market.trueProb = market.trueProb.map(p => p / sum);

        sim.newsLog.unshift({ day: sim.day, text: event.text, marketId: event.marketId });
    }
}

// === GAME FLOW ===
function startSimulation() {
    sim.phase = 'running';
    sim.day = 1;

    // Record initial prices
    sim.markets.forEach(m => {
        m.priceHistory = [[...lmsrPrices(m.quantities)]];
    });

    // First day: run initial news + bots
    rollForNews();
    runBots();
    sim.markets.forEach(m => {
        if (!m.resolved) m.priceHistory.push([...lmsrPrices(m.quantities)]);
    });

    renderSim();
}

function nextDay() {
    if (sim.phase !== 'running') return;

    sim.day++;

    if (sim.day > sim.maxDays) {
        sim.markets.forEach((m, i) => {
            if (!m.resolved && m.simType === 'resolves') resolveMarket(i);
            if (!m.resolved && m.simType === 'trade-only') settleMarket(i);
        });
        endSimulation();
        return;
    }

    rollForNews();
    runBots();

    sim.markets.forEach(m => {
        if (!m.resolved) m.priceHistory.push([...lmsrPrices(m.quantities)]);
    });

    // Check resolutions (only 'resolves' type markets resolve mid-game)
    sim.markets.forEach((m, i) => {
        if (!m.resolved && m.simType === 'resolves' && sim.day >= m.resolveDay) resolveMarket(i);
    });

    renderSim();
}

function endSimulation() {
    sim.phase = 'finished';
    renderSim();
}

// === PLAYER TRADING ===
function playerTrade() {
    if (!sim.selectedTrade || sim.phase !== 'running') return;
    const { mi, oi, direction, shares } = sim.selectedTrade;
    const m = sim.markets[mi];
    if (m.resolved) return;

    if (direction === 'buy') {
        const cost = lmsrBuyCost(m.quantities, oi, shares);
        if (cost > sim.balance) { showSimToast('Insufficient balance!', 'error'); return; }
        sim.balance -= cost;
        m.quantities[oi] += shares;
        m.volume += Math.abs(cost);
        if (!sim.portfolio[m.id]) sim.portfolio[m.id] = {};
        sim.portfolio[m.id][oi] = (sim.portfolio[m.id][oi] || 0) + shares;
        sim.history.unshift({ day: sim.day, market: m.question, marketId: m.id, outcome: m.outcomes[oi], direction: 'buy', shares, cost });
        showSimToast(`Bought ${shares} shares of "${m.outcomes[oi]}"`, 'success');
    } else {
        const held = (sim.portfolio[m.id] && sim.portfolio[m.id][oi]) || 0;
        if (held < shares) { showSimToast('Not enough shares to sell!', 'error'); return; }
        const revenue = lmsrSellRevenue(m.quantities, oi, shares);
        sim.balance += revenue;
        m.quantities[oi] -= shares;
        m.volume += Math.abs(revenue);
        sim.portfolio[m.id][oi] -= shares;
        sim.history.unshift({ day: sim.day, market: m.question, marketId: m.id, outcome: m.outcomes[oi], direction: 'sell', shares, cost: revenue });
        showSimToast(`Sold ${shares} shares of "${m.outcomes[oi]}"`, 'success');
    }
    renderSim();
}

// === RESOLUTION ===
function resolveMarket(mi) {
    const m = sim.markets[mi];
    if (m.resolved) return;

    let rand = Math.random(), cum = 0, winner = 0;
    for (let i = 0; i < m.trueProb.length; i++) {
        cum += m.trueProb[i];
        if (rand <= cum) { winner = i; break; }
    }

    m.resolved = true;
    m.resolvedOutcome = winner;

    if (sim.portfolio[m.id]) {
        for (const idx in sim.portfolio[m.id]) {
            if (parseInt(idx) === winner) {
                sim.balance += sim.portfolio[m.id][idx];
            }
        }
    }

    sim.newsLog.unshift({
        day: sim.day,
        text: `RESOLVED: "${m.question}" \u2192 ${m.outcomes[winner]}`,
        marketId: m.id,
        isResolution: true,
    });
}

// Settle trade-only markets: cash out all positions at final market price
function settleMarket(mi) {
    const m = sim.markets[mi];
    if (m.resolved) return;

    const prices = lmsrPrices(m.quantities);
    m.resolved = true;
    m.settled = true; // flag to distinguish from resolved markets

    if (sim.portfolio[m.id]) {
        for (const idx in sim.portfolio[m.id]) {
            const shares = sim.portfolio[m.id][idx];
            if (shares > 0) {
                sim.balance += shares * prices[parseInt(idx)];
            }
        }
    }

    sim.newsLog.unshift({
        day: sim.day,
        text: `SETTLED: "${m.question}" — positions cashed out at market price`,
        marketId: m.id,
        isResolution: true,
    });
}

// === HELPERS ===
function calcPnL() {
    let openValue = 0;
    for (const id in sim.portfolio) {
        const m = sim.markets.find(x => x.id === id);
        if (!m || m.resolved) continue;
        const prices = lmsrPrices(m.quantities);
        for (const oi in sim.portfolio[id]) {
            openValue += sim.portfolio[id][oi] * prices[parseInt(oi)];
        }
    }
    return sim.balance + openValue - 1000;
}

const OUTCOME_COLORS = ['#4d8bff', '#00c896', '#f5c842', '#ff4d6a', '#a855f7', '#ff8c42', '#14b8a6', '#e879f9'];
const BINARY_COLORS = ['#22c55e', '#ef4444']; // Yes = green, No = red
function oc(i, isBinary) { return isBinary ? BINARY_COLORS[i] : OUTCOME_COLORS[i % OUTCOME_COLORS.length]; }

// === RENDERING ===
function renderSim() {
    const root = document.getElementById('sim-root');

    if (sim.phase === 'ready') {
        root.innerHTML = renderStartScreen();
        return;
    }

    if (sim.phase === 'finished') {
        root.innerHTML = renderFinishedScreen();
        return;
    }

    const pnl = calcPnL();
    const resolvedCount = sim.markets.filter(m => m.resolved).length;

    root.innerHTML = `
        <div class="sim-header">
            <div class="sim-stats-row">
                <div class="sim-stat">
                    <div class="sim-stat-label">Balance</div>
                    <div class="sim-stat-value">$${sim.balance.toFixed(2)}</div>
                </div>
                <div class="sim-stat">
                    <div class="sim-stat-label">P&L</div>
                    <div class="sim-stat-value ${pnl >= 0 ? 'positive' : 'negative'}">${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)}</div>
                </div>
                <div class="sim-stat">
                    <div class="sim-stat-label">Day</div>
                    <div class="sim-stat-value">${sim.day} / ${sim.maxDays}</div>
                </div>
                <div class="sim-stat">
                    <div class="sim-stat-label">Resolved</div>
                    <div class="sim-stat-value">${resolvedCount} / ${sim.markets.length}</div>
                </div>
                <div class="sim-next-day">
                    <button class="btn-sim btn-next-day" onclick="nextDay()">Next Day &rarr;</button>
                </div>
            </div>
        </div>

        ${renderNewsTicker()}

        <div class="sim-tabs">
            <button class="sim-tab ${sim.activeTab === 'markets' ? 'active' : ''}" onclick="setSimTab('markets')">Markets</button>
            <button class="sim-tab ${sim.activeTab === 'portfolio' ? 'active' : ''}" onclick="setSimTab('portfolio')">Portfolio</button>
            <button class="sim-tab ${sim.activeTab === 'history' ? 'active' : ''}" onclick="setSimTab('history')">History</button>
        </div>

        <div class="sim-content">
            ${sim.activeTab === 'markets' ? renderSimMarkets() : ''}
            ${sim.activeTab === 'portfolio' ? renderSimPortfolio() : ''}
            ${sim.activeTab === 'history' ? renderSimHistory() : ''}
        </div>
    `;

    if (sim.activeTab === 'markets') {
        sim.markets.forEach((m, i) => {
            if (m.priceHistory.length > 1) {
                const canvas = document.getElementById('spark-' + i);
                if (canvas) drawSparkline(canvas, m.priceHistory.map(h => h[0]), oc(0, m.outcomes.length === 2));
            }
        });
    }
}

function renderStartScreen() {
    return `
    <div class="sim-start">
        <div class="sim-start-icon">
            <svg viewBox="0 0 64 64" width="72" height="72">
                <circle cx="32" cy="32" r="28" fill="none" stroke="var(--accent)" stroke-width="2.5" opacity="0.3"/>
                <path d="M16 42 L24 30 L32 36 L40 22 L48 28" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
                <circle cx="48" cy="28" r="3" fill="var(--accent)"/>
            </svg>
        </div>
        <h2>Market Simulation</h2>
        <span class="sim-data-badge ${simDataSource}">${simDataSource === 'kalshi' ? 'Live Data from Kalshi' : 'Practice Markets'}</span>
        <p class="sim-start-desc">
            Trade on ${sim.markets.length} prediction markets over 30 simulated days.
            You control the pace — click "Next Day" when you're ready to advance.
        </p>
        <div class="sim-start-details">
            <div class="sim-start-detail">
                <strong>$1,000</strong>
                <span>Starting balance</span>
            </div>
            <div class="sim-start-detail">
                <strong>30</strong>
                <span>Days</span>
            </div>
            <div class="sim-start-detail">
                <strong>${sim.markets.length}</strong>
                <span>Markets</span>
            </div>
        </div>
        <p class="sim-start-rules">
            Watch the news feed, read the odds, and place your bets. Click "Next Day" to advance. Markets resolve on their scheduled day. Bot traders will compete against you.
        </p>
        <button class="btn-sim btn-start" onclick="startSimulation()">Begin Trading</button>
    </div>`;
}

function renderFinishedScreen() {
    const pnl = calcPnL();
    const buys = sim.history.filter(h => h.direction === 'buy');
    const wins = buys.filter(h => {
        const m = sim.markets.find(x => x.id === h.marketId);
        return m && m.resolved && m.outcomes[m.resolvedOutcome] === h.outcome;
    }).length;
    const returnPct = ((pnl / 1000) * 100).toFixed(1);

    let grade, gradeColor;
    if (pnl >= 200) { grade = 'S'; gradeColor = '#f5c842'; }
    else if (pnl >= 100) { grade = 'A'; gradeColor = '#00c896'; }
    else if (pnl >= 30) { grade = 'B'; gradeColor = '#4d8bff'; }
    else if (pnl >= 0) { grade = 'C'; gradeColor = 'var(--text-secondary)'; }
    else if (pnl >= -100) { grade = 'D'; gradeColor = '#ff8c42'; }
    else { grade = 'F'; gradeColor = 'var(--error)'; }

    return `
    <div class="sim-finished">
        <div class="sim-finished-grade" style="color:${gradeColor};border-color:${gradeColor}">${grade}</div>
        <h2>Season Complete</h2>
        <div class="sim-final-stats">
            <div class="sim-final-stat">
                <div class="sim-final-value ${pnl >= 0 ? 'positive' : 'negative'}">${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)}</div>
                <div class="sim-final-label">Final P&L</div>
            </div>
            <div class="sim-final-stat">
                <div class="sim-final-value">${returnPct}%</div>
                <div class="sim-final-label">Return</div>
            </div>
            <div class="sim-final-stat">
                <div class="sim-final-value">${wins}/${buys.length}</div>
                <div class="sim-final-label">Winning Bets</div>
            </div>
            <div class="sim-final-stat">
                <div class="sim-final-value">${sim.history.length}</div>
                <div class="sim-final-label">Total Trades</div>
            </div>
        </div>

        <div class="sim-finished-results">
            <h3>Market Results</h3>
            ${sim.markets.map(m => {
                const held = sim.portfolio[m.id] || {};
                const totalShares = Object.values(held).reduce((a, b) => a + b, 0);
                if (m.settled) {
                    // Trade-only: show that positions were cashed out
                    return `
                    <div class="sim-result-row">
                        <div class="sim-result-question">${m.question}</div>
                        <div class="sim-result-answer">
                            <span class="sim-type-badge trade-only" style="font-size:0.7rem">Trade Only</span>
                            ${totalShares > 0 ? `<span class="st-open">Settled at market price</span>` : '<span class="st-open">No position</span>'}
                        </div>
                    </div>`;
                } else {
                    const winShares = held[m.resolvedOutcome] || 0;
                    const lostShares = totalShares - winShares;
                    return `
                    <div class="sim-result-row">
                        <div class="sim-result-question">${m.question}</div>
                        <div class="sim-result-answer">
                            <span class="sim-result-winner">${m.outcomes[m.resolvedOutcome]}</span>
                            ${winShares > 0 ? `<span class="st-won">+${winShares.toFixed(1)} won</span>` : ''}
                            ${lostShares > 0 ? `<span class="st-lost">-${lostShares.toFixed(1)} lost</span>` : ''}
                            ${totalShares === 0 ? '<span class="st-open">No position</span>' : ''}
                        </div>
                    </div>`;
                }
            }).join('')}
        </div>

        <button class="btn-sim btn-start" onclick="newSeason()">New Season</button>
    </div>`;
}

function renderNewsTicker() {
    const recent = sim.newsLog.slice(0, 4);
    if (!recent.length) return '<div class="news-ticker"><span class="news-empty">Waiting for market news...</span></div>';
    return `<div class="news-ticker">${recent.map(n => `
        <div class="news-item ${n.isResolution ? 'resolution' : ''}">
            <span class="news-day">Day ${n.day}</span>
            <span class="news-text">${n.text}</span>
        </div>`).join('')}</div>`;
}

function renderSimMarkets() {
    // Build category list
    const cats = ['All', ...new Set(sim.markets.map(m => m.category))];
    const filtered = (sim.categoryFilter === 'All'
        ? sim.markets
        : sim.markets.filter(m => m.category === sim.categoryFilter)
    ).slice().sort((a, b) => b.volume - a.volume);

    return `
    <div class="sim-cat-filters">
        ${cats.map(c => `<button class="sim-cat-pill ${sim.categoryFilter === c ? 'active' : ''}" onclick="setCategoryFilter('${c}')">${c}${c !== 'All' ? ` (${sim.markets.filter(m => m.category === c).length})` : ''}</button>`).join('')}
    </div>
    <div class="sim-markets">${filtered.map((m) => {
        const mi = sim.markets.indexOf(m);
        return renderCard(m, mi);
    }).join('')}</div>`;
}

function setCategoryFilter(cat) {
    sim.categoryFilter = cat;
    renderSim();
}

function renderCard(m, mi) {
    const prices = lmsrPrices(m.quantities);
    const sel = sim.selectedTrade;
    const isSelected = sel && sel.mi === mi;

    return `
    <div class="sim-card ${m.resolved ? 'resolved' : ''}">
        <div class="sim-card-top">
            <span class="sim-cat">${m.category}</span>
            <span class="sim-type-badge ${m.simType}">${m.simType === 'resolves' ? 'Resolves' : 'Trade Only'}</span>
            <div class="sim-card-meta-right">
                <canvas id="spark-${mi}" width="60" height="24" class="sim-sparkline"></canvas>
                <span class="sim-resolve-info">${m.resolved ? (m.settled ? 'Settled' : '\u2705 ' + m.outcomes[m.resolvedOutcome]) : (m.simType === 'resolves' ? 'Day ' + m.resolveDay : '')}</span>
            </div>
        </div>
        <div class="sim-question">${m.question}</div>
        <div class="sim-vol">Vol: $${m.volume.toFixed(0)}</div>
        <div class="sim-outcomes">
            ${m.outcomes.map((name, oi) => {
                const p = prices[oi];
                const pct = (p * 100).toFixed(1);
                const binary = m.outcomes.length === 2;
                const color = oc(oi, binary);
                const isWinner = m.resolved && m.resolvedOutcome === oi;
                const selected = isSelected && sel.oi === oi;
                return `
                <div class="sim-outcome ${selected ? 'selected' : ''}" ${!m.resolved ? `onclick="selectOutcome(${mi},${oi})"` : ''}>
                    <div class="sim-outcome-bar" style="width:${pct}%;background:${color}"></div>
                    <span class="sim-outcome-name">${isWinner ? '\u2713 ' : ''}${name}</span>
                    <span class="sim-outcome-price" style="color:${color}">${pct}%</span>
                </div>`;
            }).join('')}
        </div>
        ${isSelected && !m.resolved ? renderTradePanel(m, mi) : ''}
    </div>`;
}

function renderTradePanel(m, mi) {
    const sel = sim.selectedTrade;
    const dir = sel.direction;
    const shares = sel.shares;
    const cost = dir === 'buy'
        ? lmsrBuyCost(m.quantities, sel.oi, shares)
        : lmsrSellRevenue(m.quantities, sel.oi, shares);
    const held = (sim.portfolio[m.id] && sim.portfolio[m.id][sel.oi]) || 0;
    const canDo = dir === 'buy' ? sim.balance >= cost : held >= shares;

    return `
    <div class="sim-trade">
        <div class="sim-trade-info">
            <strong>${m.outcomes[sel.oi]}</strong>
            ${held > 0 ? `<span class="sim-held">(${held.toFixed(1)} held)</span>` : ''}
        </div>
        <div class="sim-trade-row">
            <div class="sim-dir-toggle">
                <button class="${dir === 'buy' ? 'active-buy' : ''}" onclick="event.stopPropagation();setDir('buy')">Buy</button>
                <button class="${dir === 'sell' ? 'active-sell' : ''}" onclick="event.stopPropagation();setDir('sell')">Sell</button>
            </div>
            <input type="number" class="sim-shares-input" value="${shares}" min="1" max="100"
                   onclick="event.stopPropagation()"
                   oninput="setShares(parseInt(this.value)||1)">
            <span class="sim-shares-label">shares</span>
            <div class="sim-trade-cost">
                ${dir === 'buy' ? 'Cost' : 'Revenue'}: <strong>${dir === 'buy' ? '-' : '+'}$${Math.abs(cost).toFixed(2)}</strong>
            </div>
            <button class="btn-execute ${dir}" onclick="event.stopPropagation();playerTrade()" ${!canDo ? 'disabled' : ''}>
                ${dir === 'buy' ? 'Buy' : 'Sell'}
            </button>
        </div>
    </div>`;
}

function renderSimPortfolio() {
    const rows = [];
    for (const id in sim.portfolio) {
        const m = sim.markets.find(x => x.id === id);
        if (!m) continue;
        const prices = lmsrPrices(m.quantities);
        for (const oi in sim.portfolio[id]) {
            const shares = sim.portfolio[id][oi];
            if (Math.abs(shares) < 0.01) continue;
            const i = parseInt(oi);
            rows.push({
                question: m.question, outcome: m.outcomes[i],
                shares, price: prices[i], value: shares * prices[i],
                resolved: m.resolved, won: m.resolved && m.resolvedOutcome === i,
            });
        }
    }
    if (!rows.length) return '<div class="sim-empty"><h3>No positions yet</h3><p>Click an outcome in Markets to start trading.</p></div>';
    return `
    <div class="sim-table-wrap">
    <table class="sim-table">
        <thead><tr><th>Market</th><th>Outcome</th><th>Shares</th><th>Price</th><th>Value</th><th>Status</th></tr></thead>
        <tbody>${rows.map(r => `
            <tr>
                <td class="sim-td-market">${r.question.slice(0, 42)}${r.question.length > 42 ? '...' : ''}</td>
                <td>${r.outcome}</td>
                <td>${r.shares.toFixed(1)}</td>
                <td>$${r.price.toFixed(3)}</td>
                <td>$${r.value.toFixed(2)}</td>
                <td>${r.resolved ? (r.won ? '<span class="st-won">Won</span>' : '<span class="st-lost">Lost</span>') : '<span class="st-open">Open</span>'}</td>
            </tr>`).join('')}
        </tbody>
    </table>
    </div>`;
}

function renderSimHistory() {
    if (!sim.history.length) return '<div class="sim-empty"><h3>No trades yet</h3><p>Buy or sell shares to see your trade history.</p></div>';
    return sim.history.map(h => `
        <div class="sim-hist-item">
            <span class="sim-hist-badge ${h.direction}">${h.direction.toUpperCase()}</span>
            <span class="sim-hist-detail"><strong>${h.outcome}</strong> in "${h.market.slice(0, 38)}..."</span>
            <span class="sim-hist-meta">Day ${h.day} &middot; ${h.shares}sh</span>
            <span class="sim-hist-cost ${h.direction === 'buy' ? 'negative' : 'positive'}">
                ${h.direction === 'buy' ? '-' : '+'}$${Math.abs(h.cost).toFixed(2)}
            </span>
        </div>`).join('');
}

// === SPARKLINE ===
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

// === EVENT HANDLERS ===
function selectOutcome(mi, oi) {
    if (sim.phase !== 'running') return;
    const sel = sim.selectedTrade;
    if (sel && sel.mi === mi && sel.oi === oi) {
        sim.selectedTrade = null;
    } else {
        sim.selectedTrade = { mi, oi, direction: 'buy', shares: 10 };
    }
    renderSim();
}

function setDir(dir) {
    if (sim.selectedTrade) sim.selectedTrade.direction = dir;
    renderSim();
}

function setShares(n) {
    if (sim.selectedTrade) sim.selectedTrade.shares = Math.max(1, Math.min(100, n));
    renderSim();
}

function setSimTab(tab) {
    sim.activeTab = tab;
    renderSim();
}

async function newSeason() {
    renderLoading();
    sim = await createGameState();
    renderSim();
}

function showSimToast(msg, type) {
    let toast = document.getElementById('sim-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'sim-toast';
        document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.className = 'sim-toast ' + type + ' show';
    setTimeout(() => toast.className = 'sim-toast', 2500);
}

// === LOADING SCREEN ===
function renderLoading() {
    const root = document.getElementById('sim-root');
    if (!root) return;
    root.innerHTML = `
    <div class="sim-loading">
        <div class="sim-loading-spinner"></div>
        <p>Loading markets...</p>
    </div>`;
}

// === INIT ===
async function initSim() {
    if (simInitialized && sim) { renderSim(); return; }
    renderLoading();
    try {
        sim = await createGameState();
    } catch (err) {
        console.error('[Sim] createGameState failed:', err);
        simDataSource = 'hardcoded';
        NEWS_POOL = getHardcodedNews();
        sim = {
            phase: 'ready', day: 0, maxDays: 30, balance: 1000,
            markets: createMarkets(getHardcodedMarkets()),
            portfolio: {}, history: [], newsLog: [],
            activeTab: 'markets', selectedTrade: null, usedNews: new Set(),
        };
    }
    simInitialized = true;
    console.log(`[Sim] Loaded ${sim.markets.length} markets (source: ${simDataSource})`);
    renderSim();
}
