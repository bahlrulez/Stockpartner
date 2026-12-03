# Stockpartner Master Development Tasks

This document tracks the iterative development of the **Stockpartner** financial comparison platform.

---

## Phase 1: Architecture, Core Types & Styling Foundation
- [x] **Task 1.1: Directory Structure Alignment**
  - Create folders: `src/components`, `src/services`, `src/hooks`, `src/context`, `src/types`, `src/utils`
- [x] **Task 1.2: Core Styling & Theme Design System**
  - Setup standard Tailwind/Vanilla CSS variables (vibrant premium dark/light mode palette, modern typography, glassmorphism shadows).
- [x] **Task 1.3: Define Core TypeScript Schemas**
  - Create file `src/types/financial.ts` defining data structures for Stocks, Mutual Funds, and ETFs, including 1y/3y/5y returns, risk levels, and tags.
- [x] **Task 1.4: Firebase & Service Configuration**
  - Setup `src/services/firebase.ts` with Firestore & Auth initialization placeholders.

---

## Phase 2: Mock Data & Comparison Engine
- [x] **Task 2.1: Mock Data Generation**
  - Populate `src/services/mockData.ts` with diverse, realistic data for Indian, US, and Global markets.
- [x] **Task 2.2: Beginner-friendly Dashboard & Filters**
  - Build dashboard skeleton with region switcher (India, US, Global) and tabs for Asset Types (Stocks vs. Mutual Funds/ETFs).
  - Create search, filter (by risk, returns), and sort components.
- [x] **Task 2.3: Comparison Engine & Drawer**
  - Implement a React Context (`ComparisonContext`) to manage items added for comparison.
  - Create a bottom comparison drawer showing currently selected items.
- [x] **Task 2.4: Side-by-Side Comparison Table**
  - Design a comparison view highlighting key differences (returns, risk, tags, and expense ratios/P/E ratios) in an easy-to-read layout.

---

## Phase 3: Firebase Integration & API Fetching Services
- [x] **Task 3.1: Live API Integration Service**
  - Build `src/services/marketApi.ts` to fetch real-time and historical stock/fund prices using a free provider (e.g., Alpha Vantage, Yahoo Finance, or backup mock services).
- [ ] **Task 3.2: Firestore Caching Layer**
  - Implement caching mechanism to store API queries in Firestore, reducing external API hits and ensuring rapid load times.
- [ ] **Task 3.3: Firebase Authentication**
  - Set up User Sign-in/Sign-up context using Firebase Auth.
- [ ] **Task 3.4: Personalized Watchlist & Portfolio**
  - Enable authenticated users to save items to watchlists or persistent comparison templates stored in Firestore.

---

## Phase 4: Data Visualization & UI Polish
- [ ] **Task 4.1: Historical Return Charts**
  - Integrate a charting library (e.g., Recharts) to render performance timelines for 1-year, 3-year, and 5-year periods.
- [ ] **Task 4.2: Micro-animations & Transitions**
  - Add smooth transitions and micro-animations for card hovers, adding to comparison drawer, and page navigation.
- [ ] **Task 4.3: Responsive Layout & Mobile Check**
  - Conduct styling audit and implement breakpoints to ensure seamless experiences on mobile devices.

---

## Phase 5: Verification, SEO & Production Deployment
- [ ] **Task 5.1: Unit & Integration Tests**
  - Write test suites for comparison calculations and currency formatters.
- [ ] **Task 5.2: SEO Best Practices**
  - Populate dynamic Meta descriptions, Title tags, and JSON-LD schema for search engines.
- [ ] **Task 5.3: Production Build Optimization**
  - Configure lazy loading, tree shaking, and run production builds.
