# Physaurus Technical Writer Agent

> Voice → Article · Modern physics for curious young minds

---

## Deploy to Vercel (5 minutes)

### 1. Unzip and enter the folder
```bash
unzip physaurus-writer.zip
cd physaurus-writer
```

### 2. Run the deploy script
```bash
bash deploy.sh
```

This installs deps, installs the Vercel CLI, and walks you through login + deploy.
**Or do it manually:**

```bash
npm install
npm install -g vercel
vercel --prod --name physaurus-writer
```

When Vercel asks questions, press **Enter** to accept all defaults.

### 3. Add your Anthropic API key

After deploy you'll get a URL like `https://physaurus-writer.vercel.app`.

1. Go to [vercel.com/dashboard](https://vercel.com/dashboard)
2. Click your project → **Settings** → **Environment Variables**
3. Add this variable:

| Name | Value |
|---|---|
| `REACT_APP_ANTHROPIC_API_KEY` | `sk-ant-api03-...` |

4. Then redeploy so the key takes effect:
```bash
vercel --prod
```

Get an API key at [console.anthropic.com](https://console.anthropic.com).

---

## Embed in Squarespace

### Step 1 — Copy this iframe code

Replace `YOUR_VERCEL_URL` with your actual Vercel URL:

```html
<iframe
  src="https://YOUR_VERCEL_URL"
  width="100%"
  height="900"
  frameborder="0"
  style="border:none; border-radius:16px;"
  allow="microphone"
></iframe>
```

> The `allow="microphone"` attribute is required for voice recording to work inside the iframe.

### Step 2 — Paste into Squarespace

1. Open your Squarespace site editor
2. Navigate to the page where you want the agent
3. Click **+** to add a block → choose **Code**
4. Paste the iframe HTML above
5. Click **Apply** → **Save**

---

## Custom domain (optional)

To use `writer.physaurus.com` instead of `physaurus-writer.vercel.app`:

1. Vercel dashboard → your project → **Settings** → **Domains**
2. Add `writer.physaurus.com`
3. In your DNS settings, add:
   ```
   CNAME   writer   cname.vercel-dns.com
   ```
4. Update your iframe `src` to `https://writer.physaurus.com`

---

## Project files

```
physaurus-writer/
├── public/index.html     # App shell + Google Fonts
├── src/
│   ├── App.jsx           # Voice capture, Claude API, article rendering
│   ├── App.css           # Physaurus design system
│   ├── index.js          # React entry
│   └── index.css         # Global resets + CSS variables
├── vercel.json           # Enables iframe embedding
├── deploy.sh             # One-command deploy script
├── .env.example          # Environment variable template
└── package.json
```

---

*Physaurus · Quenching your curiosity · physaurus.com*
