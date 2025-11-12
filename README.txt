
CON_News_v5_integration
- This package adds the CONGRL v5 feed aggregation method into a demo frontend.
- app_v5_integration.js fetches RSS via https://api.rss2json.com (client-side). 
- Note: rss2json has rate limits; for production use a proxy (Cloudflare Worker) as discussed.
- To test locally: open index.html in a static server (GitHub Pages recommended).
