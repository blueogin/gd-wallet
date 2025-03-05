# GoodWallet V2 – Technical Design Document

## 1. Project Overview

GoodWallet V2 is a multi-chain cryptocurrency wallet built on Next.js 14. It supports multiple chains, token management with Alchemy, cross-chain swaps with Li.Fi, and integrates WalletConnect v2. It aims to provide a secure, user-friendly wallet experience with GoodDollar (G$) UBI claims.

## 2. Core Features

- **Multi-Chain Support**  
  Ethereum, Fuse, Celo, Polygon, BNB Chain, Optimism, Base
- **Token Management**  
  Alchemy-based balance tracking, Li.Fi swapping, QR code transactions, gasless mode
- **GoodDollar Ecosystem**  
  UBI claims, whitelisting, faucet integration, referrals
- **Authentication**  
  Web3Auth/Torus (Google, Facebook, Private Key), Auth0 (passwordless)
- **Monitoring & Analytics**  
  Sentry for error tracking, Amplitude for user analytics

## 3. Technical Stack

- **Frontend**: Next.js 14+ App Router, TypeScript
- **Blockchain**: Ethers.js, Alchemy, custom RPCs
- **State Management**: Valtio, SWR
- **Styling**: Tailwind CSS, CSS Modules

## 4. Key Integrations

- **Blockchain Services**: Li.Fi for cross-chain swaps, Alchemy for multi-chain data
- **Authentication**: Web3Auth/Torus social logins, Auth0 passwordless
- **Analytics**: Sentry for monitoring, Amplitude for user behavior

## 5. Components & Architecture

- **Wallet Infrastructure**  
  Multi-chain balances, token management, gas fee calculations
- **UI Components**  
  Drawers, modals, toast notifications, QR scanner, reusable forms
- **GoodDollar**  
  UBI claims, identity verification, multi-chain G$ token support
- **Project Structure**  
  Organized in `/src/app`, `/src/sections`, `/src/components`, `/src/hooks`, etc.

## 6. Development Tools

- ESLint, Prettier, Husky
- TypeScript for type safety
- Bundle analyzer for performance

## 7. Environment Support

- **PWA Capabilities**: installable on mobile and desktop
- **Internationalization**: i18n routing with `[locale]` directories
- **Cross-Browser & Cross-Platform**: consistent experience on major browsers

## 8. Requirements & Running

- Node.js 20.x
- Yarn 4.x
- Properly configured `.env` files for your environment

To install dependencies, run:

```sh
yarn install
```

To start the development server:

```sh
yarn dev
```

Then open http://localhost:3000 in your browser
