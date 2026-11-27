# Health Check API (Node.js + Cloudflare Workers)

Endpoints:
- `GET /`        -> welcome message
- `GET /health`  -> `{ "status": "ok", "timestamp": "..." }`

## Local run
```bash
npm install
npm run dev
```
Phir browser mein kholo: http://localhost:8787/health

## Git se live (Cloudflare Workers Builds)
1. Is folder ko GitHub/GitLab repo mein push karo:
   ```bash
   git init
   git add .
   git commit -m "first commit"
   git branch -M main
   git remote add origin <your-repo-url>
   git push -u origin main
   ```
2. Cloudflare Dashboard -> Workers & Pages -> Create -> Import a repository
3. Repo select karo. Settings:
   - Build command: (khaali chhod do)
   - Deploy command: `npx wrangler deploy`
4. Deploy ho jayega. URL milega: `https://health-check-api.<your-subdomain>.workers.dev/health`

Note: Worker ka naam `wrangler.toml` ke `name` se match hona chahiye.

## Direct deploy (bina git ke)
```bash
npx wrangler login
npm run deploy
```
