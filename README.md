# CloudOrder — Starter App

CloudOrder is a small order-tracking web app for the **Introduction to Cloud Computing — Part 2: Practical Deployment** assignment. Your job is **not** to write the app. Your job is to choose a cloud architecture, deploy the app, and explain your choice.

## What the app does

- A web page to add customer orders, change their status (New / In progress / Done) and delete them.
- A REST API under `/api`.
- A health page at `/api/health` that shows your name, student ID, business, the server name and which storage is used. **Your marker will open this page.**

## Project structure

```
cloudorder/
├── server.js        Web server + REST API (plain Node.js)
├── db.js            Storage: JSON file OR PostgreSQL
├── schema.sql       PostgreSQL table (created automatically)
├── public/          Frontend (HTML, CSS, JavaScript)
│   ├── index.html
│   ├── app.js
│   ├── config.js    Set API_BASE here if the frontend is hosted separately
│   └── style.css
├── package.json
├── Dockerfile       For container deployments
└── .env.example     Environment variables you must set
```

## Run it on your own computer first

You need Node.js 18 or newer.

```bash
npm install
npm start
```

Open http://localhost:3000. Orders are saved to `data/orders.json`.

On Windows (Command Prompt), set your details before `npm start`:

```bat
set STUDENT_NAME=Ali bin Ahmad
set STUDENT_ID=D2024001
set BUSINESS_NAME=Kopi Lane Cafe
npm start
```

On macOS / Linux:

```bash
STUDENT_NAME="Ali bin Ahmad" STUDENT_ID=D2024001 BUSINESS_NAME="Kopi Lane Cafe" npm start
```

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `STUDENT_NAME` | Yes | Shown on the page and at `/api/health` |
| `STUDENT_ID` | Yes | Shown on the page and at `/api/health` |
| `BUSINESS_NAME` | Yes | Your Part 1 business, shown as the page title |
| `PORT` | No | Port to listen on (most platforms set it for you) |
| `DATABASE_URL` | No | PostgreSQL connection string. Without it, data goes to a JSON file |
| `DB_SSL` | No | Set to `false` if your PostgreSQL does not use SSL |
| `ALLOWED_ORIGIN` | No | Frontend domain, only if the frontend is hosted separately |

## API reference

| Method | Path | Body | Result |
| --- | --- | --- | --- |
| GET | `/api/health` | — | Deployment info |
| GET | `/api/orders` | — | List of orders |
| POST | `/api/orders` | `{"customer":"Siti","item":"Latte","quantity":2}` | New order |
| PUT | `/api/orders/:id` | `{"status":"Done"}` | Updated order |
| DELETE | `/api/orders/:id` | — | `{"deleted":true}` |

## Things to think about when you deploy

1. **Where is the data stored?** With no `DATABASE_URL`, orders are saved on the server's own disk. On many PaaS and container platforms that disk is wiped on restart or redeploy. Test it: add orders, redeploy, and check whether they survive.
2. **Secrets.** Never put your `DATABASE_URL` password in code or in GitHub. Use the platform's environment variable settings.
3. **Cost.** Use free tiers. Stop or delete paid resources (VMs, databases) after marking.
4. **Container option.** `docker build -t cloudorder .` then `docker run -p 8080:8080 -e STUDENT_NAME="..." cloudorder`.
5. **Split frontend option.** Upload the `public/` folder to a static host, set `window.API_BASE` in `public/config.js` to your backend URL, and set `ALLOWED_ORIGIN` on the backend to your frontend URL.
