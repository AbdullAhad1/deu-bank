# Deploy DEU Bank to Vercel

## Option 1: CLI (fastest)

Open your terminal and run:

```bash
cd "/Users/abdulahad/Desktop/REAL DEU BANK"
vercel --prod
```

It will:
1. Open your browser to log in (create free account if needed)
2. Ask project settings — just press Enter for all defaults
3. Deploy and give you a live URL like `deu-bank.vercel.app`

## Option 2: GitHub + Vercel (auto-deploy on push)

1. Push this project to GitHub:
```bash
cd "/Users/abdulahad/Desktop/REAL DEU BANK"
git init
git add .
git commit -m "DEU Bank - Full Banking App"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/deu-bank.git
git push -u origin main
```

2. Go to [vercel.com](https://vercel.com)
3. Click "Import Project" → Select your GitHub repo
4. Click "Deploy" — done!

Every time you push to GitHub, it auto-deploys.

## Option 3: Netlify

```bash
npm install -g netlify-cli
netlify deploy --prod --dir=dist
```

## After Deployment

Your app will be live at a URL like:
- `https://deu-bank.vercel.app`
- `https://deu-bank.netlify.app`

### PWA Installation
Once deployed on HTTPS, users can:
- **Chrome**: Click the install icon in the address bar
- **Safari (iOS)**: Share → Add to Home Screen
- **Android**: "Add to Home Screen" banner appears automatically

The app works offline after first load!
