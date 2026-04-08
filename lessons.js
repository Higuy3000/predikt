const lessons = [
    {
        title: "What Are Prediction Markets?",
        steps: [
            {
                type: "teach",
                title: "Welcome to Prediction Markets",
                body: `
                    <p>A <strong>prediction market</strong> lets you trade on <strong>what you think will happen</strong> in the future.</p>
                    <div class="highlight-box">Think of it like a stock market, but instead of buying shares in a company, you buy shares in an outcome &mdash; like "Will it rain tomorrow?"</div>
                    <p>The price reflects how likely everyone thinks the event is.</p>
                `
            },
            {
                type: "teach",
                title: "How Do They Work?",
                body: `
                    <div class="example">
                        <div class="example-label">Example</div>
                        <p>Market: <strong>"Will Team A win the championship?"</strong></p>
                        <p>Buy <strong>Yes</strong> at 70 cents. If they win, you get $1.00 &mdash; profit 30 cents. If they lose, you get $0.</p>
                    </div>
                    <p>The price = the market's estimated probability. <strong>70 cents = ~70% chance.</strong></p>
                `
            },
            {
                type: "quiz",
                question: "What does a prediction market allow you to trade on?",
                options: [
                    "Company stocks and bonds",
                    "The outcomes of future events",
                    "Physical commodities like gold",
                    "Foreign currencies"
                ],
                correct: 1,
                explanation: "Prediction markets let you trade contracts on future events like elections, sports, or weather."
            },
            {
                type: "teach",
                title: "Why Do They Matter?",
                body: `
                    <p>Prediction markets are one of the <strong>best forecasting tools</strong> because people put money where their mouth is.</p>
                    <div class="highlight-box">
                        They outperform:<br><br>
                        <strong>Polls</strong> &mdash; no accountability<br>
                        <strong>Expert panels</strong> &mdash; groupthink<br>
                        <strong>Models</strong> &mdash; limited by old data
                    </div>
                    <p>Real money = motivation to be <strong>accurate, not optimistic</strong>.</p>
                `
            },
            {
                type: "quiz",
                question: "Why are prediction markets considered good forecasting tools?",
                options: [
                    "They use advanced AI algorithms",
                    "They are run by government agencies",
                    "People with money at stake are incentivized to be accurate",
                    "They only allow experts to participate"
                ],
                correct: 2,
                explanation: "When real money is on the line, people are motivated to be accurate. This collective wisdom beats most other methods."
            },
            {
                type: "quiz",
                question: "If a Yes contract is trading at 70 cents, what does that imply?",
                options: [
                    "30% chance of happening",
                    "You'll always profit 70 cents",
                    "About a 70% chance the event will happen",
                    "Only 70 people have placed bets"
                ],
                correct: 2,
                explanation: "The price directly reflects probability. 70 cents = ~70% chance."
            }
        ]
    },
    {
        title: "Prices & Probabilities",
        steps: [
            {
                type: "teach",
                title: "Price = Probability",
                body: `
                    <p>Contracts trade from <strong>$0.00 to $1.00</strong>. The price <em>is</em> the probability:</p>
                    <div class="highlight-box">
                        <strong>$0.01</strong> = 1% &nbsp;(very unlikely)<br>
                        <strong>$0.50</strong> = 50% (coin flip)<br>
                        <strong>$0.99</strong> = 99% (near certain)
                    </div>
                    <p>Think the real odds are <strong>higher</strong> than the price? Buy. <strong>Lower</strong>? Sell.</p>
                `
            },
            {
                type: "quiz",
                question: "A contract is priced at $0.35. What probability does the market assign?",
                options: [
                    "65%",
                    "35%",
                    "$35",
                    "3.5%"
                ],
                correct: 1,
                explanation: "$0.35 = 35% probability. Price in cents = percentage."
            },
            {
                type: "teach",
                title: "Yes + No = $1.00",
                body: `
                    <p>Every market has <strong>Yes</strong> and <strong>No</strong>. Their prices always add up to $1.00.</p>
                    <div class="example">
                        <div class="example-label">Example</div>
                        <p>"Will Mars mission launch by 2028?"</p>
                        <p><strong>Yes = $0.40</strong> &rarr; <strong>No = $0.60</strong></p>
                    </div>
                    <p>Buying No at $0.60 means you think there's <strong>more than 60% chance it won't happen</strong>.</p>
                `
            },
            {
                type: "quiz",
                question: "If Yes is priced at $0.82, what is No priced at?",
                options: [
                    "$0.82",
                    "$0.28",
                    "$0.18",
                    "$1.82"
                ],
                correct: 2,
                explanation: "Yes + No = $1.00. So No = $1.00 - $0.82 = $0.18."
            },
            {
                type: "teach",
                title: "Finding Your Edge",
                body: `
                    <p>You profit when you <strong>know something the market doesn't</strong>.</p>
                    <div class="example">
                        <div class="example-label">Example</div>
                        <p>"New iPhone have USB-C?" priced at <strong>$0.45</strong>.</p>
                        <p>You've seen leaked photos &mdash; you think it's <strong>90%</strong>. Buy Yes at $0.45, profit <strong>$0.55</strong> if right.</p>
                    </div>
                    <p>The gap between market price and your estimate = your <strong>"edge."</strong></p>
                `
            },
            {
                type: "quiz",
                question: "You think an event is 80% likely, but the market says $0.50. What do you do?",
                options: [
                    "Buy No contracts",
                    "Do nothing, the market is always right",
                    "Buy Yes &mdash; the market is underpricing it",
                    "Wait until the price reaches $0.80"
                ],
                correct: 2,
                explanation: "You'd pay $0.50 for something you think is worth $0.80. That's a good edge."
            },
            {
                type: "quiz",
                question: "What is 'edge' in prediction market trading?",
                options: [
                    "The maximum you can invest",
                    "The gap between market price and your estimated true probability",
                    "The platform fee",
                    "Time left before the market closes"
                ],
                correct: 1,
                explanation: "Edge = the difference between market price and what you think the real probability is. Bigger edge = more potential profit."
            }
        ]
    },
    {
        title: "How Trading Works",
        steps: [
            {
                type: "teach",
                title: "Buying Contracts",
                body: `
                    <div class="highlight-box">
                        <strong>Buy Yes:</strong> Pay the price. Event happens &rarr; get $1.00. Doesn't &rarr; get $0.<br><br>
                        <strong>Buy No:</strong> Pay the No price. Event doesn't happen &rarr; get $1.00. Does &rarr; get $0.
                    </div>
                    <p>Your <strong>max loss</strong> = what you paid. Your <strong>max gain</strong> = $1.00 minus what you paid.</p>
                `
            },
            {
                type: "quiz",
                question: "You buy 10 Yes contracts at $0.30 each. The event happens. Total profit?",
                options: [
                    "$3.00",
                    "$7.00",
                    "$10.00",
                    "$0.70"
                ],
                correct: 1,
                explanation: "Paid: 10 x $0.30 = $3. Received: 10 x $1 = $10. Profit: $7.00."
            },
            {
                type: "teach",
                title: "Selling Early",
                body: `
                    <p>You can <strong>sell anytime</strong> &mdash; you don't have to wait for the outcome.</p>
                    <div class="example">
                        <div class="example-label">Example</div>
                        <p>Bought Yes at <strong>$0.30</strong>. Good news pushes price to <strong>$0.75</strong>. Sell now for <strong>$0.45 profit</strong> per contract.</p>
                    </div>
                    <p>Just like stocks &mdash; prices move with new information.</p>
                `
            },
            {
                type: "quiz",
                question: "You bought Yes at $0.60. Price drops to $0.40. You sell. What happens?",
                options: [
                    "You profit $0.20",
                    "You lose $0.20",
                    "You break even",
                    "You can't sell at a loss"
                ],
                correct: 1,
                explanation: "Bought at $0.60, sold at $0.40 = $0.20 loss. You can always sell at a loss to cut losses."
            },
            {
                type: "teach",
                title: "How Markets Resolve",
                body: `
                    <p>Every market has <strong>resolution criteria</strong> &mdash; a clear rule for determining the outcome.</p>
                    <div class="highlight-box">
                        <strong>Binary:</strong> Yes pays $1 or No pays $1<br>
                        <strong>Source:</strong> Official results, government data, etc.<br>
                        <strong>Date:</strong> When trading stops and payouts happen
                    </div>
                    <p>Clear rules prevent disputes about what "really" happened.</p>
                `
            },
            {
                type: "quiz",
                question: "Why are clear resolution criteria important?",
                options: [
                    "They look more professional",
                    "They prevent disputes and ensure fair payouts",
                    "They increase trading volume",
                    "They're required by law everywhere"
                ],
                correct: 1,
                explanation: "Clear criteria ensure everyone agrees on the outcome, preventing disputes at payout time."
            },
            {
                type: "quiz",
                question: "What happens to a Yes contract if the event does NOT happen?",
                options: [
                    "Pays out $0.50",
                    "Pays out $1.00",
                    "Worth $0",
                    "Refunded at purchase price"
                ],
                correct: 2,
                explanation: "If the event doesn't happen: Yes = $0, No = $1.00."
            }
        ]
    },
    {
        title: "Market Mechanics",
        steps: [
            {
                type: "teach",
                title: "Liquidity",
                body: `
                    <p><strong>Liquidity</strong> = how easily you can trade without moving the price.</p>
                    <div class="highlight-box">
                        <strong>High liquidity:</strong> Many traders, stable prices, tight spreads<br><br>
                        <strong>Low liquidity:</strong> Few traders, volatile prices, wide spreads
                    </div>
                    <p>Low liquidity means prices may be <strong>unreliable</strong> &mdash; one big trader can distort them.</p>
                `
            },
            {
                type: "quiz",
                question: "In a market with very low liquidity, what happens?",
                options: [
                    "Prices are always accurate",
                    "Small trades can move the price a lot",
                    "You always get good deals",
                    "The market closes automatically"
                ],
                correct: 1,
                explanation: "Low liquidity = fewer traders, so even small orders can push prices around."
            },
            {
                type: "teach",
                title: "The Bid-Ask Spread",
                body: `
                    <div class="example">
                        <div class="example-label">Example</div>
                        <p><strong>Bid:</strong> $0.58 (highest buyer will pay)<br>
                        <strong>Ask:</strong> $0.62 (lowest seller will accept)<br>
                        <strong>Spread:</strong> $0.04</p>
                    </div>
                    <p><strong>Narrow spread</strong> ($0.01) = high liquidity. <strong>Wide spread</strong> ($0.10) = low liquidity.</p>
                    <p>The spread is essentially your <strong>cost to trade</strong>.</p>
                `
            },
            {
                type: "quiz",
                question: "Bid = $0.45, Ask = $0.55. What's the spread?",
                options: [
                    "$1.00",
                    "$0.50",
                    "$0.10",
                    "$0.45"
                ],
                correct: 2,
                explanation: "Spread = Ask - Bid = $0.55 - $0.45 = $0.10. That's quite wide."
            },
            {
                type: "teach",
                title: "Automated Market Makers",
                body: `
                    <p>Many platforms (Polymarket, Manifold) use <strong>AMMs</strong> &mdash; algorithms that automatically set prices.</p>
                    <div class="highlight-box">
                        Instead of matching buyers with sellers, you trade against a formula that adjusts prices based on demand.
                    </div>
                    <p><strong>More Yes buyers</strong> &rarr; Yes price goes up<br>
                    <strong>More No buyers</strong> &rarr; No price goes up</p>
                    <p>This means there's <strong>always someone to trade with</strong>.</p>
                `
            },
            {
                type: "quiz",
                question: "What's the main advantage of an AMM?",
                options: [
                    "Guaranteed profits",
                    "Always available liquidity for trading",
                    "Prices never change",
                    "Only experts can trade"
                ],
                correct: 1,
                explanation: "AMMs provide constant liquidity &mdash; you can always buy or sell, even without other active traders."
            },
            {
                type: "quiz",
                question: "Many people buy Yes in an AMM market. What happens to the Yes price?",
                options: [
                    "Stays the same",
                    "Goes down",
                    "Goes up",
                    "Resets to $0.50"
                ],
                correct: 2,
                explanation: "More buying pressure = higher price. The AMM adjusts automatically."
            }
        ]
    },
    {
        title: "Strategy & Analysis",
        steps: [
            {
                type: "teach",
                title: "Start With Base Rates",
                body: `
                    <p>A <strong>base rate</strong> = how often similar things have happened historically.</p>
                    <div class="example">
                        <div class="example-label">Example</div>
                        <p>"Will the incumbent win?" &mdash; historically, <strong>~60% do</strong>. Start there, then adjust.</p>
                    </div>
                    <p>Always ask: <strong>"How often does this type of thing usually happen?"</strong></p>
                `
            },
            {
                type: "quiz",
                question: "What is a 'base rate'?",
                options: [
                    "Minimum contract price",
                    "How often similar events have happened historically",
                    "Central bank interest rate",
                    "Platform trading fee"
                ],
                correct: 1,
                explanation: "Base rate = historical frequency. It's your starting point before adjusting for specifics."
            },
            {
                type: "teach",
                title: "Update Your Beliefs",
                body: `
                    <p>Good forecasters <strong>update as new info arrives</strong>:</p>
                    <div class="highlight-box">
                        <strong>Start</strong> with a base rate<br>
                        <strong>Update</strong> proportionally to evidence strength<br>
                        <strong>Don't overreact</strong> to one piece of news<br>
                        <strong>Don't ignore</strong> strong evidence either
                    </div>
                    <p>Rumor? Small update. Official confirmation? Big update.</p>
                `
            },
            {
                type: "quiz",
                question: "You estimate 50%. A moderately reliable source says it'll happen. What do you do?",
                options: [
                    "Jump to 95%",
                    "Stay at 50% &mdash; never change your mind",
                    "Move up moderately, maybe 60-65%",
                    "Sell everything immediately"
                ],
                correct: 2,
                explanation: "Moderate evidence = moderate update. Don't overreact or ignore it."
            },
            {
                type: "teach",
                title: "Common Mistakes",
                body: `
                    <div class="highlight-box">
                        <strong>Overconfidence:</strong> "100% sure" = almost certainly wrong<br><br>
                        <strong>Anchoring:</strong> Fixating on market price instead of thinking independently<br><br>
                        <strong>Confirmation bias:</strong> Only seeking info that agrees with you<br><br>
                        <strong>Sunk cost fallacy:</strong> Holding losers because you already invested
                    </div>
                    <p>Best traders stay <strong>humble</strong> and <strong>cut losses fast</strong>.</p>
                `
            },
            {
                type: "quiz",
                question: "You bought Yes at $0.80. New evidence says it won't happen. Price is $0.30. What do you do?",
                options: [
                    "Hold &mdash; you've lost too much to sell",
                    "Buy more to average down",
                    "Sell to cut losses &mdash; the evidence changed",
                    "Wait and hope it recovers"
                ],
                correct: 2,
                explanation: "Holding just because you already invested = sunk cost fallacy. If evidence changed, cut losses."
            },
            {
                type: "teach",
                title: "Manage Your Risk",
                body: `
                    <div class="highlight-box">
                        <strong>Diversify:</strong> Spread bets across multiple markets<br><br>
                        <strong>Size by confidence:</strong> Small edge = small bet. Big edge = bigger bet (never all-in)<br><br>
                        <strong>Kelly Criterion:</strong> Bet a fraction proportional to your edge. Most pros use half-Kelly for safety.
                    </div>
                `
            },
            {
                type: "quiz",
                question: "You have $100 and a small edge in a market. How much should you bet?",
                options: [
                    "All $100 to maximize profit",
                    "A small portion &mdash; small edge means small bet",
                    "$50 because always bet half",
                    "Nothing &mdash; small edges aren't worth it"
                ],
                correct: 1,
                explanation: "Small edge = small bet. Preserve your bankroll for future opportunities."
            },
            {
                type: "quiz",
                question: "What's the BEST habit for a prediction market trader?",
                options: [
                    "Always trust the market price",
                    "Never change your prediction",
                    "Form your own estimate before looking at the market",
                    "Only trade markets you feel emotional about"
                ],
                correct: 2,
                explanation: "Form your estimate first to avoid anchoring to the market price. Then compare to find edges."
            }
        ]
    }
];
