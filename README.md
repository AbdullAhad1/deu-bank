<div align="center">

<img src="./public/logo.svg" alt="DEU Bank Logo" width="100" />

# DEU Bank — Modern Digital Banking Platform

### A full-featured online banking web application built with React, TypeScript & Vite

[![CI](https://github.com/AbdullAhad1/deu-bank/actions/workflows/ci.yml/badge.svg)](https://github.com/AbdullAhad1/deu-bank/actions/workflows/ci.yml)
[![E2E Tests](https://github.com/AbdullAhad1/deu-bank/actions/workflows/e2e.yml/badge.svg)](https://github.com/AbdullAhad1/deu-bank/actions/workflows/e2e.yml)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.2-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tests](https://img.shields.io/badge/Tests-36%20passing-16a34a?logo=vitest&logoColor=white)](#-testing)
[![PWA](https://img.shields.io/badge/PWA-Ready-5A0FC8?logo=pwa&logoColor=white)](#-progressive-web-app)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](#-license)

**Banking for a Better Tomorrow** — Secure. Reliable. Innovative.

[Live Demo](#) · [Features](#-features) · [Getting Started](#-getting-started) · [Tech Stack](#-tech-stack) · [Screenshots](#-screenshots)

</div>

---

## 📖 Overview

**DEU Bank** is a comprehensive, production-grade digital banking platform that simulates a complete online banking experience. It includes everything from secure authentication and money transfers to live investment trading, multi-currency support, analytics, and an open banking integration — all built as a modern single-page application.

This project demonstrates advanced front-end engineering: real-time API integration, biometric authentication (WebAuthn), state management with React Context, data visualization, internationalization, PWA capabilities, and a fully tested codebase.

> **Note:** This is a front-end demo application. All data is stored locally in the browser (localStorage). No real money or real bank connections are involved. Optional Firebase integration is available for cloud persistence.

---

## ✨ Features

### 🔐 Authentication & Security
- **Multi-method login** — Username/password, 4-digit PIN, biometric (Touch ID via WebAuthn), and camera-based Face Scan
- **Two-Factor Authentication (2FA)** — TOTP with scannable QR code (Google Authenticator / Authy compatible)
- **Session timeout** — Configurable auto-logout on inactivity
- **Login history** — Track device, browser, IP, and location for each session
- **Fraud detection** — Alerts on large transactions, rapid spending, and new recipients

### 💰 Banking Core
- **Account management** — Multiple accounts (checking, savings) starting at $0 balance
- **Money transfers** — Between own accounts, to other users, or external banks
- **Bill payments** — Electricity, water, internet, mobile, and more with cashback
- **Deposits & withdrawals** — Real-time balance updates with transaction history
- **Daily interest** — 4.5% APR auto-credited on savings accounts
- **Transaction disputes** — Flag and track disputed transactions

### 📈 Investments (Live Market Data)
- **Real-time crypto prices** — 15+ cryptocurrencies via [CoinGecko API](https://www.coingecko.com/en/api)
- **Stock & ETF trading** — Buy/sell with portfolio tracking
- **Auto-refresh** — Prices update every 30 seconds
- **Staking simulator** — Earn yield on locked crypto assets
- **Crypto wallet** — Generated wallet addresses for BTC, ETH, SOL

### 💳 Cards
- **Virtual card generator** — Disposable cards for secure online shopping
- **Card controls** — Freeze/unfreeze, spending limits (daily/monthly), PIN change, contactless toggle

### 🏦 Loans & Credit
- **5 loan types** — Personal, Home, Car, Education, Business
- **EMI calculator** — Real-time repayment estimates
- **Loan management** — Track outstanding balance, make EMI payments

### 📊 Analytics & Planning
- **Spending reports** — Income vs expenses bar charts (6-month trends)
- **Budget planner** — Category limits with overspend warnings
- **Financial goals** — Savings goals with progress tracking
- **Net worth tracker** — Assets vs liabilities over time

### 🌍 Open Banking
- **Korean bank integration (simulated)** — KB Kookmin, Shinhan, Hana, Woori, NH, Kakao, Toss
- **Linked accounts** — View external balances and transfer between banks

### 🎁 Engagement
- **Rewards system** — Loyalty points, cashback, 12 achievement badges
- **Referral program** — Earn points for inviting friends
- **In-app messaging** — Chat between DEU Bank users in real time
- **AI chatbot** — Smart help assistant with 20+ contextual responses

### 🎨 User Experience
- **Multi-language** — English, Korean (한국어), Bengali (বাংলা)
- **Multi-currency** — USD, EUR, KRW, AUD, BDT with live exchange rates
- **Dark / Light theme** — System-wide, including the login page
- **Customizable dashboard** — Drag-and-drop widgets, show/hide panels
- **Keyboard shortcuts** — Power-user navigation (`Cmd+D`, `Cmd+T`, etc.)
- **Onboarding tutorial** — Guided 5-step tour for new users
- **Polish** — Animated counters, confetti, toast notifications, sound effects, loading screen
- **PDF statements** — Downloadable formatted account statements

---

## 🛠 Tech Stack

| Category | Technologies |
|----------|-------------|
| **Framework** | React 18, TypeScript 5 |
| **Build Tool** | Vite 5 |
| **Routing** | React Router 6 |
| **Charts** | Recharts |
| **Icons** | Lucide React |
| **PDF** | jsPDF |
| **Auth** | WebAuthn API (biometrics), TOTP (2FA) |
| **Testing** | Vitest, React Testing Library, Playwright |
| **APIs** | CoinGecko (crypto), Open Exchange Rates (currency) |
| **Persistence** | localStorage (+ optional Firebase Firestore) |
| **PWA** | Service Worker, Web App Manifest |

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) 18 or higher
- npm (comes with Node.js)

### Installation

```bash
# Clone the repository
git clone https://github.com/AbdullAhad1/deu-bank.git
cd deu-bank

# Install dependencies
npm install

# Start the development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build for Production

```bash
npm run build      # Build the app
npm run preview    # Preview the production build locally
```

---

## 🧪 Testing

```bash
npm test           # Run unit tests (Vitest) — 36 tests
npm run test:watch # Unit tests in watch mode
npm run test:e2e   # Run end-to-end tests (Playwright)
npm run test:e2e:ui # E2E tests with interactive UI
```

**Coverage:** Database operations, rewards logic, analytics calculations, currency conversion, and full authentication/transaction E2E flows.

---

## 📱 Progressive Web App

DEU Bank is installable as a native-like app:

- **Desktop (Chrome/Edge):** Click the install icon in the address bar
- **iOS (Safari):** Share → Add to Home Screen
- **Android:** "Add to Home Screen" prompt appears automatically

Works offline after the first load thanks to a service worker.

---

## 🗂 Project Structure

```
deu-bank/
├── public/              # Static assets, manifest, service worker, logo
├── src/
│   ├── components/      # Reusable UI (Toast, Confetti, Skeleton, etc.)
│   ├── contexts/        # React Context (Currency, Language)
│   ├── pages/           # 20+ feature pages (Dashboard, Investments, etc.)
│   ├── utils/           # Business logic (database, auth, analytics, APIs)
│   ├── firebase/        # Optional Firebase cloud integration
│   ├── test/            # Unit tests
│   ├── App.tsx          # Root component & routing
│   └── main.tsx         # Entry point
├── e2e/                 # Playwright end-to-end tests
└── vite.config.ts       # Vite configuration
```

---

## ☁️ Deployment

### Vercel (recommended)

```bash
npm i -g vercel
vercel login
vercel --prod
```

### Netlify

```bash
npm i -g netlify-cli
npm run build
netlify deploy --prod --dir=dist
```

The included `vercel.json` handles SPA routing automatically.

---

## 🔥 Optional: Firebase Cloud Database

By default, all data is stored in the browser. To enable real cloud persistence and cross-device sync, see [`FIREBASE_SETUP.md`](./FIREBASE_SETUP.md) for step-by-step instructions to connect Firebase Authentication and Firestore.

---

## 🖼 Screenshots

<div align="center">

### 🔐 Login & Authentication
<img src="./screenshots/login.png" alt="Login Page" width="80%" />

### 📊 Dashboard
<img src="./screenshots/dashboard.png" alt="Dashboard" width="80%" />

### 🌙 Dashboard — Dark Mode
<img src="./screenshots/dashboard-dark.png" alt="Dashboard Dark Mode" width="80%" />

### 📈 Investments — Live Market Data
<img src="./screenshots/investments.png" alt="Investments" width="80%" />

### 📉 Analytics & Planning
<img src="./screenshots/analytics.png" alt="Analytics" width="80%" />

### 💳 Cards
<img src="./screenshots/cards.png" alt="Cards" width="80%" />

</div>

---

## 🤝 Contributing

Contributions are welcome! Feel free to open an issue or submit a pull request.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

Distributed under the MIT License. See [`LICENSE`](./LICENSE) for details.

---

## ⚠️ Disclaimer

DEU Bank is a **demonstration project** for educational and portfolio purposes only. It is not affiliated with any real financial institution, does not process real transactions, and should not be used to store real financial data. Bank names used in the Open Banking feature are for simulation only.

---

<div align="center">

**Built with ❤️ using React + TypeScript**

If you find this project useful, please consider giving it a ⭐ on GitHub!

</div>
