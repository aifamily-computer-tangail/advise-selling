import {
  doc,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { BlogPost, Category, SiteSettings } from '../types/blog';

export interface ImagePreset {
  id: string;
  label: string;
  url: string;
  aspect: string;
}

export const EDITORIAL_IMAGE_PRESETS: ImagePreset[] = [
  {
    id: 'financial-skyline',
    label: 'Financial District at Dusk',
    url: '/src/assets/images/hero_business_finance_1797480437770.jpg',
    aspect: '16:9',
  },
  {
    id: 'founders-cashflow',
    label: 'Founders & Cash Flow Review',
    url: '/src/assets/images/post_startup_strategy_1797480438228.jpg',
    aspect: '4:3',
  },
  {
    id: 'ledger-broadsheet',
    label: 'Ledger & Financial Press',
    url: '/src/assets/images/post_capital_markets_1797480439076.jpg',
    aspect: '4:3',
  },
  {
    id: 'export-warehouse',
    label: 'Apparel & Export Operations',
    url: '/src/assets/images/post_supply_commerce_1797480440457.jpg',
    aspect: '4:3',
  },
  {
    id: 'wealth-desk',
    label: 'Private Wealth & Planning',
    url: '/src/assets/images/post_wealth_savings_1797480439084.jpg',
    aspect: '4:3',
  },
  {
    id: 'inflation-scale',
    label: 'Inflation & Real Returns',
    url: '/src/assets/images/post_inflation_real_yield_1797480638607.jpg',
    aspect: '4:3',
  },
  {
    id: 'debt-ledger',
    label: 'Debt Paydown Statements',
    url: '/src/assets/images/post_debt_freedom_ledger_1797480640534.jpg',
    aspect: '4:3',
  },
  {
    id: 'dividend-charts',
    label: 'Dividend & Balance Sheets',
    url: '/src/assets/images/post_dividend_equities_1797480640882.jpg',
    aspect: '4:3',
  },
  {
    id: 'remittance-bank',
    label: 'Commercial Banking Hall',
    url: '/src/assets/images/post_remittance_banking_1797480642228.jpg',
    aspect: '4:3',
  },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  featureImageUrl: '/src/assets/images/hero_business_finance_1797480437770.jpg',
  featureKicker: 'Issue No. 14 · Money & Business',
  featureTitle: 'Working Capital, Margins, and the Modern Dhaka Enterprise',
  featureSubtitle:
    'How disciplined cash-flow cycles, instant mobile settlement, and unit-level pricing separate enduring businesses from short-lived hype.',
  featurePostId: 'post-working-capital-dhaka',
  bkashNumber: '01711000000',
  rocketNumber: '01711000009',
};

export const STARTER_CATEGORIES: Omit<Category, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'cat-markets-banking',
    name: 'Markets & Banking',
    slug: 'markets-banking',
    description: 'Corporate liquidity, treasury yields, credit cycles, and mobile settlement.',
    orderIndex: 1,
  },
  {
    id: 'cat-startups-venture',
    name: 'Startups & Venture',
    slug: 'startups-venture',
    description: 'Bootstrapped software economics, unit margins, and founder governance.',
    orderIndex: 2,
  },
  {
    id: 'cat-small-business',
    name: 'Small Business & Trade',
    slug: 'small-business-trade',
    description: 'Wholesale trade, export supply chains, and retail pricing discipline.',
    orderIndex: 3,
  },
  {
    id: 'cat-personal-finance',
    name: 'Personal Finance',
    slug: 'personal-finance',
    description: 'Compound savings, fixed-income ladders, and household wealth resilience.',
    orderIndex: 4,
  },
];

export interface StarterPostBundle {
  post: Omit<BlogPost, 'createdAt' | 'updatedAt'>;
  lockedContent: string;
}

export const STARTER_POSTS: StarterPostBundle[] = [
  {
    post: {
      id: 'post-working-capital-dhaka',
      title: 'Working Capital, Margins, and the Modern Dhaka Enterprise',
      slug: 'working-capital-margins-dhaka-enterprise',
      categoryId: 'cat-markets-banking',
      categoryName: 'Markets & Banking',
      excerpt:
        'Why profitable companies still run out of cash—and how tightening receivables, supplier terms, and MFS collection cycles builds durable liquidity.',
      coverImage: '/src/assets/images/hero_business_finance_1797480437770.jpg',
      freeContent: `Revenue headlines make comfortable conversation at business mixers, yet seasoned operators know a quieter truth: profitable firms rarely fail from a lack of sales. They stall because cash gets trapped inside slow inventory and uncollected invoices while payroll and rent arrive on the first of every month.

Across commercial hubs from Motijheel to Gulshan, mid-sized companies that survived high-rate borrowing cycles did so by treating working capital as a daily operational metric rather than a year-end accounting footnote.

## The Cash Conversion Clock

Every business runs on a three-part clock: how many days stock sits on shelves, how many days customers take to settle invoices, and how many days suppliers wait to be paid. Shaving even ten days off receivables often releases more usable cash than a bank credit line—with zero interest expense.

> "Turnover is vanity, gross margin is sanity, and weekly net cash flow is survival."`,
      isPaywalled: true,
      priceBdt: 120,
      isPopular: true,
      isPublished: true,
      authorName: 'Mahmudul Hasan',
      readTimeMinutes: 9,
      publishedAt: 'December 14, 2026',
    },
    lockedContent: `## Instant Settlement via Mobile Wallets

Over the past five years, regional distributors replacing thirty-day paper checks with instant bKash and Rocket settlement at delivery cut bad-debt write-offs by nearly half. When route sales teams reconcile collections digitally before leaving a retailer's storefront, treasury teams gain real-time visibility into branch cash positions.

## Three Levers Every CFO Audits Monthly

First, segment SKUs by inventory velocity rather than total revenue—slow-moving stock ties up warehouse rent and bank interest simultaneously. Second, offer modest early-settlement discounts only to high-margin accounts that pay within seven days. Third, match short-term working-capital loans strictly to seasonal inventory peaks rather than funding permanent fixed overhead.

Businesses that master cash velocity scale on internal profits rather than expensive debt.`,
  },
  {
    post: {
      id: 'post-bootstrapped-b2b-playbook',
      title: 'Why Bootstrapped B2B Founders Outlast Venture Burn',
      slug: 'bootstrapped-b2b-founders-outlast-burn',
      categoryId: 'cat-startups-venture',
      categoryName: 'Startups & Venture',
      excerpt:
        'A unit-economics breakdown of profitable SaaS and B2B service firms scaling from customer revenue instead of dilutive fundraising rounds.',
      coverImage: '/src/assets/images/post_startup_strategy_1797480438228.jpg',
      freeContent: `For a decade, startup playbooks treated raising external capital as the finish line rather than an expensive financing choice. Today, with higher global cost of capital and tighter enterprise budgets, founders who charge real prices from month one hold all the leverage.

When your runway depends on paying customers instead of pitch decks, product roadmaps sharpen fast. Unnecessary features disappear, onboarding becomes personal, and every engineering hour maps directly to retention or expansion revenue.`,
      isPaywalled: true,
      priceBdt: 150,
      isPopular: true,
      isPublished: true,
      authorName: 'Tasnim Chowdhury',
      readTimeMinutes: 8,
      publishedAt: 'December 10, 2026',
    },
    lockedContent: `## The 70% Gross Margin Rule

Healthy B2B software and specialized advisory firms target at least 70% gross margin after hosting, payment fees, and direct support labor. Below that threshold, hiring an outbound sales team burns cash faster than annual contracts can replenish it.

> "Customer revenue is the cheapest, cleanest, and least dilutive capital a founder will ever raise."

## Structuring Annual Prepayments

Instead of discounting monthly plans indiscriminately, offer two months free when clients prepay annually. Three annual enterprise contracts signed in quarter one can finance an entire product sprint without surrendering a single percentage point of equity.`,
  },
  {
    post: {
      id: 'post-export-margin-discipline',
      title: 'Pricing Power and Margin Discipline in Apparel & Trade',
      slug: 'pricing-power-margin-discipline-trade',
      categoryId: 'cat-small-business',
      categoryName: 'Small Business & Trade',
      excerpt:
        'Inside mid-tier manufacturing and retail exporters protecting net margins through vertical fabric sourcing, shorter lead times, and direct-to-brand contracts.',
      coverImage: '/src/assets/images/post_supply_commerce_1797480440457.jpg',
      freeContent: `Competing solely on rock-bottom unit price leaves factories and wholesalers exposed to every spike in energy tariffs, yarn costs, or container freight. A one-taka mistake on raw material estimation across a fifty-thousand-unit order erases an entire month of operating profit.

Leading trade houses in Gazipur and Narayanganj are rewriting that equation by moving up the value chain: smaller minimum order quantities, faster sample turnarounds, and transparent cost-plus pricing tiers.`,
      isPaywalled: true,
      priceBdt: 100,
      isPopular: true,
      isPublished: true,
      authorName: 'Rafiqul Alam',
      readTimeMinutes: 10,
      publishedAt: 'December 6, 2026',
    },
    lockedContent: `## Cutting Fabric Waste at the Cutting Table

By upgrading CAD marker planning and standardizing fabric roll inspections prior to cutting, mid-sized workshops routinely recover 2.5% to 4% in raw material yield. On thin export margins, that single operational discipline often doubles bottom-line net profit.

## Diversifying Beyond Single-Buyer Dependency

No healthy trading business lets one wholesale buyer exceed 25% of annual capacity. Building a balanced portfolio across regional retail chains, European specialty labels, and domestic private-label brands insulates cash flow when one market slows down.`,
  },
  {
    post: {
      id: 'post-treasury-bills-compound-income',
      title: 'Treasury Bills, DPS, and Building Quiet Compound Income',
      slug: 'treasury-bills-dps-compound-income',
      categoryId: 'cat-personal-finance',
      categoryName: 'Personal Finance',
      excerpt:
        'A practical guide to laddering sovereign treasury bills, bank deposit schemes, and dividend equities for predictable inflation-beating returns.',
      coverImage: '/src/assets/images/post_capital_markets_1797480439076.jpg',
      freeContent: `Most personal finance mistakes happen at two extremes: leaving cash idle in zero-yield checking accounts where inflation quietly erodes purchasing power, or chasing speculative tips promising unrealistic monthly returns.

Sustainable wealth is almost always built in the disciplined middle—combining sovereign fixed-income instruments with steady savings habits and patient reinvestment.

> "True financial independence begins the day your passive yield covers your fixed monthly living expenses."`,
      isPaywalled: true,
      priceBdt: 80,
      isPopular: true,
      isPublished: true,
      authorName: 'Farzana Kabir',
      readTimeMinutes: 7,
      publishedAt: 'December 1, 2026',
    },
    lockedContent: `## How a 91-Day Treasury Ladder Works

Rather than locking all reserves into a single multi-year certificate, dividing capital across staggered 91-day, 182-day, and 364-day treasury bills ensures liquidity matures every quarter while capturing sovereign yields backed by central bank auctions.

## Avoiding Hidden Fee Drag

Before committing to any managed fund or insurance-linked savings policy, calculate the total annual expense ratio and early-surrender penalty. Saving 1.5% in annual fee drag compounds into tens of thousands of extra taka over a ten-year horizon.`,
  },
  {
    post: {
      id: 'post-cash-reserve-checklist',
      title: 'The Six-Month Business & Household Cash Buffer',
      slug: 'six-month-business-household-cash-buffer',
      categoryId: 'cat-personal-finance',
      categoryName: 'Personal Finance',
      excerpt:
        'Why separating business operating accounts from personal savings and keeping six months of liquid runway transforms every career and investment decision.',
      coverImage: '/src/assets/images/post_wealth_savings_1797480439084.jpg',
      freeContent: `The single highest-return habit for small business owners and salaried professionals alike is structural separation: never run household groceries, personal investments, and business supplier payments through the same bank account.

## Draw a Fixed Owner Salary

When founders pull cash erratically from business registers, neither the company nor the family knows its true burn rate. Pay yourself a modest, predictable monthly salary and let excess profit accumulate inside a dedicated business reserve account.

## Building Six Months of Runway

Calculate your non-negotiable monthly baseline—housing, utilities, groceries, school fees, and core debt service—and multiply by six. Keep that reserve in instant-access high-yield deposits or short-term bills, never in illiquid real estate or volatile stocks.

Once your six-month buffer is funded, you negotiate contracts, client fees, and career moves from a position of calm strength rather than urgency.`,
      isPaywalled: false,
      priceBdt: 0,
      isPopular: false,
      isPublished: true,
      authorName: 'Sadia Karim',
      readTimeMinutes: 5,
      publishedAt: 'November 24, 2026',
    },
    lockedContent: '',
  },
  {
    post: {
      id: 'post-inflation-hedges-real-returns',
      title: 'Inflation, Real Returns, and Why Nominal Yields Mislead',
      slug: 'inflation-real-returns-nominal-yields',
      categoryId: 'cat-personal-finance',
      categoryName: 'Personal Finance',
      excerpt:
        'Why an 8% bank deposit can still lose purchasing power—and how savers measure after-tax, inflation-adjusted real returns.',
      coverImage: '/src/assets/images/post_inflation_real_yield_1797480638607.jpg',
      freeContent: `When a bank banner advertises an 8.5% fixed deposit rate, most households treat the headline figure as pure profit. Yet money only matters in terms of what it can buy next year—groceries, tuition, medicine, and housing materials.

Subtract annual inflation and tax deducted at source from any deposit rate, and you uncover the single metric serious savers track: the real rate of return.

## The Silent Arithmetic of Purchasing Power

If consumer prices climb 9% in a given year while an account pays 8% before tax, your nominal balance grows on paper while your real basket of goods shrinks. Understanding this gap is the difference between feeling richer and actually preserving wealth.

> "Nominal interest flatters the statement balance; real return protects the household budget."`,
      isPaywalled: true,
      priceBdt: 90,
      isPopular: true,
      isPublished: true,
      authorName: 'Nadia Rahman',
      readTimeMinutes: 7,
      publishedAt: 'December 15, 2026',
    },
    lockedContent: `## Balancing Liquidity Against Real Yield

Keeping every taka in cash exposes you to inflation erosion, while locking everything into illiquid land leaves families vulnerable during emergencies. A practical barbell splits money into two buckets: liquid sovereign treasury bills for near-term security, and productive assets—dividend equities or profitable small enterprises—for long-term purchasing power.

## Tax-Aware Compounding

Always evaluate returns net of withholding tax and account maintenance charges. Over fifteen years, even a 1.2% annual spread between two tax-adjusted savings vehicles dramatically changes retirement flexibility.`,
  },
  {
    post: {
      id: 'post-high-interest-debt-paydown',
      title: 'The Arithmetic of Killing High-Interest Debt First',
      slug: 'arithmetic-killing-high-interest-debt',
      categoryId: 'cat-personal-finance',
      categoryName: 'Personal Finance',
      excerpt:
        'Comparing avalanche vs. snowball repayment schedules when credit cards, personal loans, and supplier credit compete for monthly cash.',
      coverImage: '/src/assets/images/post_debt_freedom_ledger_1797480640534.jpg',
      freeContent: `Every taka spent paying 24% revolving credit card interest is a guaranteed negative return that no stock portfolio can reliably out-earn. Yet households and small merchants routinely keep low-yield savings sitting beside expensive short-term debt out of psychological habit.

Clearing high-cost obligations first delivers an immediate, risk-free return equal to the interest rate you stop paying.

## Auditing Every Rate on One Sheet

List every credit facility—card balances, installment EMIs, personal loans, and informal supplier credit—ordered strictly from highest annual percentage rate to lowest. Before adding new discretionary investments, direct every surplus taka toward the costliest balance while paying minimums on the rest.`,
      isPaywalled: true,
      priceBdt: 70,
      isPopular: false,
      isPublished: true,
      authorName: 'Tanvir Ahmed',
      readTimeMinutes: 6,
      publishedAt: 'December 12, 2026',
    },
    lockedContent: `## Avoiding the Minimum-Payment Trap

Minimum monthly card payments are engineered to stretch principal over years while maximizing bank interest income. Adding just 50% above the minimum requirement onto your highest-rate balance can cut total payoff time by more than half.

## Negotiating Refinancing Windows

Once high-rate consumer cards drop below 30% utilization, approach your primary salary bank for a lower fixed-rate consolidation facility—then immediately freeze revolving card spending so the old balance never rebuilds.`,
  },
  {
    post: {
      id: 'post-dividend-stocks-dhaka-exchange',
      title: 'Reading Dividend Payout Ratios on Blue-Chip Balance Sheets',
      slug: 'reading-dividend-payout-ratios-balance-sheets',
      categoryId: 'cat-markets-banking',
      categoryName: 'Markets & Banking',
      excerpt:
        'How long-term income investors separate sustainable cash dividends from debt-funded payouts before committing capital.',
      coverImage: '/src/assets/images/post_dividend_equities_1797480640882.jpg',
      freeContent: `A high trailing dividend yield looks tempting on a stock screener, but experienced equity analysts treat unusually high yields as a warning sign until proven otherwise. Sometimes a yield looks generous only because the share price fell ahead of an earnings slowdown.

To know whether a company can keep mailing dividend checks through tougher quarters, look past net profit and check free cash flow.

## Cash Flow vs. Accounting Earnings

Net income includes non-cash adjustments and uncollected credit sales, whereas operating cash flow minus capital expenditure reveals true distributable cash. Healthy dividend payers fund distributions comfortably out of recurring cash generation rather than short-term bank overdrafts.

> "A sustainable 5% cash dividend backed by growing free cash flow beats a fragile 11% payout funded by new debt."`,
      isPaywalled: true,
      priceBdt: 140,
      isPopular: true,
      isPublished: true,
      authorName: 'Kamrul Hasan',
      readTimeMinutes: 9,
      publishedAt: 'December 9, 2026',
    },
    lockedContent: `## Three Ratios to Check Before Buying

First, verify that total cash dividends represent 35% to 65% of free cash flow, leaving ample capital to maintain factories and equipment. Second, inspect net debt-to-EBITDA over five consecutive annual reports to ensure leverage is shrinking rather than creeping higher. Third, check promoter and institutional shareholding stability for alignment with minority shareholders.

## Reinvesting Dividends During Quiet Markets

Automatically channeling annual cash payouts back into undervalued shares during quiet market quarters accelerates share-count accumulation without requiring fresh out-of-pocket savings.`,
  },
  {
    post: {
      id: 'post-remittance-fx-savings-rules',
      title: 'Remittance Flows, Exchange Buffers, and Cross-Border Family Budgets',
      slug: 'remittance-flows-exchange-buffers-budgets',
      categoryId: 'cat-markets-banking',
      categoryName: 'Markets & Banking',
      excerpt:
        'Practical banking structures for diaspora earners and remote freelancers managing multi-currency income, transfer spreads, and local family savings.',
      coverImage: '/src/assets/images/post_remittance_banking_1797480642228.jpg',
      freeContent: `Millions of households across Bangladesh rely on cross-border earnings—whether from overseas professionals sending monthly support home or software engineers billing international clients remotely. Yet hidden wire fees and poor exchange spreads quietly siphon away three to five percent of hard-earned income every month.

## Separating Receiving, Spending, and Long-Term Accounts

Rather than converting an entire foreign-currency invoice into instant household spending, disciplined earners route cross-border inflows through formal banking channels that qualify for official remittance incentives and transparent interbank rates.

## Timing Conversions Without Speculating

Nobody predicts currency markets consistently week to week. Instead of guessing daily exchange peaks, schedule transfers on fixed monthly dates to cover local living expenses while holding designated long-term emergency reserves in diversified, regulated instruments.

Clean banking records also unlock formal home mortgages, business credit lines, and smoother tax compliance whenever you decide to invest locally.`,
      isPaywalled: false,
      priceBdt: 0,
      isPopular: false,
      isPublished: true,
      authorName: 'Shirin Akter',
      readTimeMinutes: 6,
      publishedAt: 'November 28, 2026',
    },
    lockedContent: '',
  },
];

export const LEGACY_CATEGORY_IDS = [
  'cat-architecture',
  'cat-river-economy',
  'cat-typography',
  'cat-urban-culture',
];

export const LEGACY_POST_IDS = [
  'post-brick-monsoon-modernism',
  'post-cane-concrete-galleries',
  'post-boats-of-the-jamuna',
  'post-bengali-movable-type',
  'post-neighborhood-reading-rooms',
];

export async function seedJournalDatabase(): Promise<void> {
  const batch = writeBatch(db);

  // Clean up any legacy non-business starter documents
  for (const oldCatId of LEGACY_CATEGORY_IDS) {
    batch.delete(doc(db, 'categories', oldCatId));
  }
  for (const oldPostId of LEGACY_POST_IDS) {
    batch.delete(doc(db, 'posts', oldPostId, 'premium', 'content'));
    batch.delete(doc(db, 'posts', oldPostId));
  }

  // 1. Homepage settings
  batch.set(doc(db, 'siteSettings', 'homepage'), {
    ...DEFAULT_SITE_SETTINGS,
    updatedAt: serverTimestamp(),
  });

  // 2. Money & Business Categories
  for (const cat of STARTER_CATEGORIES) {
    batch.set(doc(db, 'categories', cat.id), {
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      orderIndex: cat.orderIndex,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // 3. Money & Business Posts + Premium Content sub-documents
  for (const item of STARTER_POSTS) {
    const { id, ...postFields } = item.post;
    batch.set(doc(db, 'posts', id), {
      ...postFields,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'posts', id, 'premium', 'content'), {
      lockedContent: item.lockedContent,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
  }
}
