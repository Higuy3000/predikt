@echo off
echo Fetching latest Kalshi market data...
curl -s "https://api.elections.kalshi.com/trade-api/v2/events?status=open&with_nested_markets=true&limit=200" -o kalshi-raw.json
if %errorlevel% neq 0 (
    echo ERROR: Failed to fetch data. Check your internet connection.
    pause
    exit /b 1
)
echo Processing data...
node -e "const fs=require('fs');const d=JSON.parse(fs.readFileSync('kalshi-raw.json','utf8'));const e=(d.events||[]).map(e=>({title:e.title,category:e.category,event_ticker:e.event_ticker,mutually_exclusive:e.mutually_exclusive,markets:(e.markets||[]).filter(m=>m.status==='active'||m.status==='open').map(m=>({ticker:m.ticker,title:m.title,status:m.status,last_price_dollars:m.last_price_dollars,yes_bid_dollars:m.yes_bid_dollars,yes_ask_dollars:m.yes_ask_dollars,volume_fp:m.volume_fp,yes_sub_title:m.yes_sub_title,close_time:m.close_time}))})).filter(e=>e.markets.length>0);fs.writeFileSync('kalshi-data.js','const KALSHI_SNAPSHOT='+JSON.stringify(e)+';\\nconst SNAPSHOT_TIMESTAMP='+Date.now()+';');console.log('Done! '+e.length+' events saved.')"
del kalshi-raw.json 2>nul
echo.
echo Data refreshed! Reload the app in your browser.
pause
