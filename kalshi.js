// ============================================================
// KALSHI DATA PARSER — Maps snapshot data to app format
// ============================================================

const KALSHI_BASE = 'https://api.elections.kalshi.com/trade-api/v2';

const CATEGORY_MAP = {
    'Politics': 'Politics',
    'Elections': 'Elections',
    'Economics': 'Economy',
    'Financials': 'Finance',
    'Financial': 'Finance',
    'Companies': 'Business',
    'Climate and Weather': 'Climate',
    'Science and Technology': 'Sci/Tech',
    'Tech': 'Tech',
    'AI': 'AI',
    'Science': 'Science',
    'Entertainment': 'Culture',
    'Sports': 'Sports',
    'Health': 'Health',
    'World': 'World',
    'Crypto': 'Crypto',
    'Social': 'Social',
    'Transportation': 'Transport',
};

function mapCategory(raw) {
    if (!raw) return 'Other';
    for (const [key, label] of Object.entries(CATEGORY_MAP)) {
        if (raw.toLowerCase().includes(key.toLowerCase())) return label;
    }
    return raw.length > 12 ? raw.slice(0, 12) : raw;
}

// === GET ALL MARKETS FROM SNAPSHOT ===
function getAllKalshiMarkets() {
    if (typeof KALSHI_SNAPSHOT === 'undefined' || !KALSHI_SNAPSHOT.length) return [];
    return mapKalshiToSimFormat(KALSHI_SNAPSHOT);
}

function getSnapshotAge() {
    if (typeof SNAPSHOT_TIMESTAMP === 'undefined') return null;
    return Math.floor((Date.now() - SNAPSHOT_TIMESTAMP) / 1000);
}

// === MAP KALSHI DATA TO APP FORMAT ===
function mapKalshiToSimFormat(events) {
    const markets = [];

    for (const event of events) {
        if (!event.markets || event.markets.length === 0) continue;

        const activeMarkets = event.markets.filter(m =>
            m.status === 'active' || m.status === 'open'
        );
        if (activeMarkets.length === 0) continue;

        if (event.mutually_exclusive && activeMarkets.length >= 3) {
            // For large multi-outcome events, take top 8 by volume + bundle rest as "Other"
            let marketsToUse = activeMarkets;
            if (activeMarkets.length > 8) {
                marketsToUse = activeMarkets
                    .sort((a, b) => parseFloat(b.volume_fp || '0') - parseFloat(a.volume_fp || '0'))
                    .slice(0, 7);
                // Sum remaining probabilities into "Other"
                const otherProb = activeMarkets.slice(7).reduce((s, m) => s + parseFloat(m.last_price_dollars || '0'), 0);
                marketsToUse.push({ yes_sub_title: 'Other', last_price_dollars: String(otherProb), volume_fp: '0', ticker: 'other' });
            }
            const multiMarket = buildMultiOutcomeMarket(event, marketsToUse);
            if (multiMarket) markets.push(multiMarket);
        } else {
            const best = activeMarkets
                .filter(m => parseFloat(m.volume_fp || '0') > 0 || parseFloat(m.last_price_dollars || '0') > 0)
                .sort((a, b) => parseFloat(b.volume_fp || '0') - parseFloat(a.volume_fp || '0'))[0];
            if (best) {
                const binary = buildBinaryMarket(event, best);
                if (binary) markets.push(binary);
            }
        }
    }

    return markets;
}

function buildMultiOutcomeMarket(event, nestedMarkets) {
    const outcomes = [];
    const probs = [];

    for (const m of nestedMarkets) {
        let label = m.yes_sub_title || m.title || m.ticker;
        if (label.length > 30) label = label.slice(0, 28) + '...';
        outcomes.push(label);

        let p = parseFloat(m.last_price_dollars || '0');
        if (p <= 0) p = (parseFloat(m.yes_bid_dollars || '0') + parseFloat(m.yes_ask_dollars || '0')) / 2;
        if (p <= 0) p = 1 / nestedMarkets.length;
        probs.push(p);
    }

    const total = probs.reduce((s, v) => s + v, 0);
    const normalized = probs.map(p => Math.max(0.02, Math.min(0.96, p / total)));
    const normTotal = normalized.reduce((s, v) => s + v, 0);
    const final = normalized.map(p => p / normTotal);

    const vol = nestedMarkets.reduce((s, m) => s + parseFloat(m.volume_fp || '0'), 0);
    const closeTime = nestedMarkets[0].close_time || null;

    return {
        id: event.event_ticker || nestedMarkets[0].ticker,
        category: mapCategory(event.category),
        question: event.title,
        outcomes,
        startProb: final,
        closeTime,
        _volume: vol,
        _tickers: nestedMarkets.map(m => m.ticker), // individual tickers for history lookup
    };
}

function buildBinaryMarket(event, market) {
    let yesProb = parseFloat(market.last_price_dollars || '0');
    if (yesProb <= 0) {
        const bid = parseFloat(market.yes_bid_dollars || '0');
        const ask = parseFloat(market.yes_ask_dollars || '0');
        yesProb = (bid + ask) / 2;
    }
    if (yesProb <= 0) yesProb = 0.5;
    yesProb = Math.max(0.02, Math.min(0.98, yesProb));

    // Use event title if market title has blanks (e.g. "Will  become...")
    let question = market.title || event.title;
    if (question.includes('  ') || question.length < 10) question = event.title;

    return {
        id: market.ticker,
        category: mapCategory(event.category),
        question,
        outcomes: ['Yes', 'No'],
        startProb: [yesProb, 1 - yesProb],
        closeTime: market.close_time || null,
        _volume: parseFloat(market.volume_fp || '0'),
    };
}
