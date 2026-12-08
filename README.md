# Tech the Halls

A small React + TypeScript redemption dashboard for the family Christmas gift game. Built with Vite.

## Run

```sh
npm install
npm run dev
```

## Use on game day

1. Set the starting balance for Tyler, Amy, Brody, and Grace.
2. Select a player to open the full-page calculator. The calculator fills the screen with a large balance and a two-column touch keypad.
3. Tap S (2,100), A (1,300), B (800), C (500), or D (300) to redeem one gift. Unaffordable tiers are disabled.
4. Undo reverses the most recent gift, including a rounded gift.
5. Return to All players to switch players.

Balances and histories save in this browser's local storage. They do not sync between devices. Editing a starting balance clears that player's redemption history; Reset game clears all players after confirmation.

## Spending suggestions

After a player’s first redemption, show up to four unordered combinations that spend the entire remaining balance, ranked by average tier credit cost per gift (highest first). Ties prefer higher tiers. Undoing all redemptions hides suggestions again. A final balance of 100 or 200 can buy one D gift, consuming the balance. Zero cannot round up. This rule is included in both suggestions and deductions. For example, 800 can finish with B, C + D, or 3 D (the final D rounds up).

The app tracks tier credits, without gift stock, draft rounds, or redemption order enforcement. Starting balances must be multiples of 100, between 0 and 99,900. All players start at zero for setup.

## Check and build

```sh
npm test
npm run build
npm run preview
```

Tests cover deductions, round-up eligibility, undo arithmetic, the handoff scenario, and independent exhaustive suggestion enumeration for every 100-credit balance through 4,200.

The logo is supplied by the game host; forest green (#194e3b), cranberry (#b83139), and warm white (#f7f0e3) come from the SVG, with a gold accent. Numbers use bundled Share Tech Mono; other text uses the device’s system sans-serif font. The calculator itself does not need a backend or external APIs.

## GitHub Pages

The app is configured for https://tybenz.github.io/tech-the-halls/.
Enable **Settings → Pages → Source → GitHub Actions** in the repository.
The Deploy Pages workflow tests, builds, and deploys `dist` on pushes to `main`, and supports manual runs from the Actions tab.
Logo, favicon, scripts, and bundled fonts use the repository base path. Browser-local balances remain separate from localhost.
