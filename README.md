# Health Check + Auth API (Node.js, Cloudflare Workers, D1)

Stack: Hono, Cloudflare D1 (SQLite), JWT (HS256), PBKDF2 password hashing, Zod validation.

## Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | No | Health check |
| POST | `/api/auth/register` | No | Naya user banao (name, email, password) |
| POST | `/api/auth/login` | No | Login (email, password) -> JWT token |
| GET | `/api/auth/me` | Bearer token | Logged-in user ki details |

Validation rules:
- name: 2-50 chars
- email: valid format (lowercase me save hota hai)
- password: 8-64 chars, 1 uppercase, 1 lowercase, 1 number

Status codes: 201 created, 200 ok, 400 bad JSON, 401 unauthorized, 404 not found, 409 duplicate email, 422 validation failed.

## One-time setup (production)

### 1. D1 database banao
```bash
npx wrangler login
npx wrangler d1 create health-check-api-db
```
Output mein `database_id` milega. Usse `wrangler.toml` mein `REPLACE_WITH_YOUR_DATABASE_ID` ki jagah paste karo.

(Dashboard se bhi bana sakte ho: Storage & databases -> D1 -> Create database, naam `health-check-api-db`.)

### 2. JWT secret set karo
Cloudflare Dashboard -> Workers & Pages -> `health-check-api` -> Settings -> **Variables and Secrets** -> Add:
- Type: **Secret**
- Name: `JWT_SECRET`
- Value: koi lamba random string (kam se kam 32 characters)

Random secret banane ke liye: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

### 3. Deploy command change karo
Workers & Pages -> `health-check-api` -> Settings -> Build -> **Deploy command**:
```
npx wrangler d1 migrations apply health-check-api-db --remote && npx wrangler deploy
```
Isse har deploy par DB table apne aap ban/update ho jayegi.

Agar migration step permission error de, to ek baar local se chala lo:
```bash
npx wrangler d1 migrations apply health-check-api-db --remote
```
aur Deploy command wapas `npx wrangler deploy` kar do.

### 4. Git push
```bash
git add .
git commit -m "add auth api"
git push
```

## Local run
```bash
npm install
cp .dev.vars.example .dev.vars     # JWT_SECRET set hai
npm run db:migrate:local
npm run dev
```
Server: http://localhost:8787

## Postman
`postman/` folder mein 3 files hain: collection, Production environment, Local environment.
Postman -> Import -> teeno files select karo. Environment dropdown se Production ya Local chuno.
Order: Register -> Login -> Me. Token apne aap save ho jata hai.

## Security notes
- Password kabhi plain text save nahi hota (PBKDF2-SHA256, 100k iterations, random salt).
- Login par "Invalid email or password" hi aata hai (email enumeration se bachne ke liye).
- Production mein rate limiting ke liye Cloudflare Dashboard -> Security -> WAF -> Rate limiting rules lagao.
