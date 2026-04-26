#!/bin/bash
# ─────────────────────────────────────────────────────────
# Physaurus Writer Agent — Vercel Deploy Script
# Run this once from inside the physaurus-writer/ folder
# ─────────────────────────────────────────────────────────

echo ""
echo "▶ Step 1: Installing dependencies..."
npm install

echo ""
echo "▶ Step 2: Installing Vercel CLI..."
npm install -g vercel

echo ""
echo "▶ Step 3: Deploying to Vercel..."
echo "   You'll be asked to log in — use GitHub, GitLab, or email."
echo "   When asked project questions, press Enter to accept defaults."
echo ""

vercel --prod \
  --name physaurus-writer \
  --yes

echo ""
echo "✅ Deployed! Your URL will be shown above."
echo ""
echo "▶ Step 4: Add your Anthropic API key in Vercel dashboard:"
echo "   1. Go to https://vercel.com/dashboard"
echo "   2. Click your project → Settings → Environment Variables"
echo "   3. Add:  REACT_APP_ANTHROPIC_API_KEY  =  sk-ant-..."
echo "   4. Redeploy: vercel --prod"
echo ""
echo "▶ Step 5: Squarespace iframe embed code:"
echo "   Replace YOUR_VERCEL_URL below with your actual URL, then"
echo "   paste into a Squarespace Code Block on any page:"
echo ""
echo '   <iframe'
echo '     src="https://YOUR_VERCEL_URL"'
echo '     width="100%"'
echo '     height="900"'
echo '     frameborder="0"'
echo '     style="border:none; border-radius:16px;"'
echo '     allow="microphone"'
echo '   ></iframe>'
echo ""
