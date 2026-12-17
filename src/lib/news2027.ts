import type { Content, News } from '@/types';

export interface SeasonMilestone {
  id: string;
  league: 'ipl' | 'wpl';
  title: string;
  subtitle: string;
  dateLabel: string;
  targetIso: string;
  location: string;
  badge: string;
}

export const SEASON_MILESTONES_2027: SeasonMilestone[] = [
  {
    id: 'ipl-retentions-locked',
    league: 'ipl',
    title: 'IPL 2027 Squads Finalized',
    subtitle: '249 players locked • 68 bought in Goa for ₹223.25 Cr',
    dateLabel: 'Auction Complete',
    targetIso: '2026-12-16T18:00:00.000Z',
    location: 'BCCI • Goa',
    badge: 'Squads Locked',
  },
  {
    id: 'ipl-goa-auction',
    league: 'ipl',
    title: 'TATA IPL 2027 Player Auction',
    subtitle: 'All 10 franchises completed bidding in Goa • Pathirana ₹28 Cr',
    dateLabel: 'Completed 16 Dec · Goa',
    targetIso: '2026-12-16T11:00:00+05:30',
    location: 'Goa, India',
    badge: 'Auction Done',
  },
  {
    id: 'wpl-s5-opener',
    league: 'wpl',
    title: 'WPL Season 5 Opener',
    subtitle: 'RCB-W vs MI-W • 22 fixtures across 2 venues',
    dateLabel: '14 Jan 2027',
    targetIso: '2027-01-14T14:00:00.000Z',
    location: 'Kotambi, Vadodara',
    badge: '7:30 PM IST',
  },
];

export const DEFAULT_NEWS_FALLBACK_IMAGE = '/news/dual-2027-champions.svg';

/**
 * Curated 2027-season editorial newsroom feed (IPL 2027 & WPL Season 5).
 * Stored in src/lib/news2027.ts as the canonical source of truth for offline fallback
 * and paired directly with Cloudflare KV `ipl:content`.
 */
export const NEWS_2027_ARTICLES: News[] = [
  {
    id: 'ipl-2027-goa-auction-complete-recap-68-players-223-crore',
    league: 'ipl',
    category: 'breaking',
    isImportant: true,
    publishedAt: '2026-12-17T10:00:00.000Z',
    createdAt: '2026-12-17T10:00:00.000Z',
    imageUrl: '/news/ipl-2027-goa-auction.svg',
    image: '/news/ipl-2027-goa-auction.svg',
    linkedTeamIds: ['1', '2', '3', '4', '4_gt', '5', '7', '8', '9', '10'],
    title: 'IPL 2027 Goa Auction Recap: 68 Players Sold for ₹223.25 Crore as Records Tumble Across All 10 Teams',
    summary:
      'All 10 IPL franchises finalized their 2027 squads in Goa, spending ₹223.25 Cr across 68 signings — headlined by Matheesha Pathirana (₹28 Cr), Sonny Baker (₹24 Cr), and uncapped record-breaker Siddharth Joon (₹19.75 Cr).',
    content: `The TATA IPL 2027 mini-auction in Goa delivered a day of record-shattering bids as all 10 franchises combined to spend ₹223.25 crore on 68 players — including 21 overseas stars and 43 uncapped Indian talents — to lock in their rosters for the landmark 20th edition of the league.

HEADLINE RECORD SIGNINGS OF THE GOA AUCTION
• Matheesha Pathirana (MI) — ₹28.00 Cr: Became the most expensive player in IPL auction history, eclipsing Rishabh Pant's ₹27.00 Cr mark.
• Sonny Baker (DC) — ₹24.00 Cr: England's express pacer triggered a fierce bidding war before joining Delhi Capitals.
• Siddharth Joon (LSG) — ₹19.75 Cr: Rewrote the all-time uncapped IPL auction record as Lucknow Super Giants landed the 20-year-old wicketkeeper.
• Bailapudi Yeswanth (SRH) — ₹15.25 Cr: Sunrisers Hyderabad invested heavily in the uncapped Indian pacer.
• Nahid Rana (RR) — ₹15.00 Cr: Bangladesh's tearaway fast bowler joined Rajasthan Royals for a marquee fee.
• Ben Stokes (KKR) — ₹14.00 Cr: Kolkata Knight Riders outbid RCB to secure England's star all-rounder.

FINAL SQUAD COUNTS & REMAINING PURSE BY TEAM
• Chennai Super Kings (CSK): 25 players | 7 bought | ₹19.35 Cr left
• Delhi Capitals (DC): 25 players | 9 bought | ₹2.70 Cr left
• Gujarat Titans (GT): 25 players | 3 bought | ₹5.25 Cr left
• Kolkata Knight Riders (KKR): 25 players | 8 bought | ₹10.25 Cr left
• Lucknow Super Giants (LSG): 25 players | 8 bought | ₹16.80 Cr left
• Mumbai Indians (MI): 24 players | 8 bought | ₹0.15 Cr left
• Punjab Kings (PBKS): 25 players | 7 bought | ₹11.95 Cr left
• Rajasthan Royals (RR): 25 players | 6 bought | ₹1.35 Cr left
• Royal Challengers Bengaluru (RCB): 25 players | 5 bought | ₹9.65 Cr left
• Sunrisers Hyderabad (SRH): 25 players | 7 bought | ₹10.60 Cr left`,
  },
  {
    id: 'ipl-2027-auction-mi-csk-kkr-squad-reloads',
    league: 'ipl',
    category: 'team',
    isImportant: true,
    publishedAt: '2026-12-17T09:30:00.000Z',
    createdAt: '2026-12-17T09:30:00.000Z',
    imageUrl: '/news/ipl-2027-strategy-board.svg',
    image: '/news/ipl-2027-strategy-board.svg',
    linkedTeamIds: ['2', '10', '4'],
    title: 'MI, CSK & KKR Reload: How the Heavyweights Built Around Pathirana, Stokes & Indian Pace',
    summary:
      'Mumbai Indians went all-in for Matheesha Pathirana (₹28 Cr), KKR landed Ben Stokes (₹14 Cr) and Dan Lawrence (₹9 Cr), while CSK reinforced their bowling with Avesh Khan and Tushar Deshpande.',
    content: `Three of the IPL's most decorated franchises took distinct tactical routes in Goa to complete their 2027 squads.

MUMBAI INDIANS (8 BUYS | ₹0.15 CR LEFT)
• Marquee Strike: Matheesha Pathirana (₹28.00 Cr) joins Jasprit Bumrah and Arshdeep Singh to form a fearsome death-overs trio.
• Depth Signings (₹0.30 Cr each): Krish Bhagat (Batter), SDNV Prasad (WK), Jhathavedh Subramanyan (Bowler), Rahul Kumar (Batter), Kartik Yadav (All-Rounder), Navpreet Singh (Bowler), and Divyansh Joshi (All-Rounder).

CHENNAI SUPER KINGS (7 BUYS | ₹19.35 CR LEFT)
• Indian Pace & All-Round Core: Samant Jakhar (₹5.20 Cr), Avesh Khan (₹3.20 Cr), and Tushar Deshpande (₹3.20 Cr) bolster CSK's bowling depth.
• Overseas & Batting Additions: Nathan Smith (₹2.00 Cr, NZ), Nitish Rana (₹0.50 Cr), Prashant Veer (₹0.30 Cr), and Daksh Kamra (₹0.30 Cr).

KOLKATA KNIGHT RIDERS (8 BUYS | ₹10.25 CR LEFT)
• High-Impact Core: Ben Stokes (₹14.00 Cr), Dan Lawrence (₹9.00 Cr), and Nehal Wadhera (₹6.00 Cr) add serious middle-order firepower.
• Supporting Cast: Shamar Joseph (₹0.75 Cr), Rahul Tripathi (₹0.75 Cr), Onkar Tarmale (₹0.30 Cr), Yudhvir Singh (₹0.30 Cr), and Sairaj Patil (₹0.30 Cr).`,
  },
  {
    id: 'ipl-2027-auction-dc-lsg-srh-biggest-spenders',
    league: 'ipl',
    category: 'team',
    isImportant: false,
    publishedAt: '2026-12-17T09:00:00.000Z',
    createdAt: '2026-12-17T09:00:00.000Z',
    imageUrl: '/news/ipl-2027-goa-auction.svg',
    image: '/news/ipl-2027-goa-auction.svg',
    linkedTeamIds: ['7', '9', '3'],
    title: 'DC, LSG & SRH Lead the Spending Charge: Baker, Joon & Yeswanth Headline Aggressive Bids',
    summary:
      'Delhi Capitals topped the auction spending chart (₹36.8 Cr for 9 players), Lucknow broke the uncapped record for Siddharth Joon (₹19.75 Cr), and Sunrisers Hyderabad landed Bailapudi Yeswanth (₹15.25 Cr).',
    content: `With the largest purse flexibility entering Goa, Delhi Capitals, Lucknow Super Giants, and Sunrisers Hyderabad drove the most aggressive bidding battles of the day.

DELHI CAPITALS (9 BUYS | ₹2.70 CR LEFT)
• Pace & English Core: Sonny Baker (₹24.00 Cr), Paul Walter (₹5.20 Cr), and Mahli Beardman (₹4.40 Cr) headlined DC's 9-player haul.
• Indian Depth: Sukhdeep Singh Bajwa (₹1.00 Cr), Jaydev Unadkat (₹1.00 Cr), Ashwin Hebbar (₹0.30 Cr), Vivek Shelar (₹0.30 Cr), Aryaman Singh (₹0.30 Cr), and Sahil Parakh (₹0.30 Cr).

LUCKNOW SUPER GIANTS (8 BUYS | ₹16.80 CR LEFT)
• Record Uncapped Buy: Siddharth Joon (WK, ₹19.75 Cr) became the costliest uncapped player in IPL history, joined by Uday Saharan (₹6.40 Cr) and Deepak Chahar (₹4.00 Cr).
• Pace & Utility: Spencer Johnson (₹2.00 Cr), Dushmantha Chameera (₹1.00 Cr), Raj Limbani (₹0.30 Cr), Emanjot Singh Chahal (₹0.30 Cr), and Rohan Rana (₹0.30 Cr).

SUNRISERS HYDERABAD (7 BUYS | ₹10.60 CR LEFT)
• Headline Buys: Bailapudi Yeswanth (₹15.25 Cr), Shai Hope (₹3.80 Cr), Ravi Singh (₹3.20 Cr), and Abishek Porel (₹3.00 Cr).
• Bargain Overseas Stars: Rachin Ravindra (₹2.00 Cr), Shimron Hetmyer (₹2.00 Cr), and Abhilash Shetty (₹0.30 Cr).`,
  },
  {
    id: 'ipl-2027-auction-rcb-gt-pbks-rr-value-buys',
    league: 'ipl',
    category: 'team',
    isImportant: false,
    publishedAt: '2026-12-17T08:30:00.000Z',
    createdAt: '2026-12-17T08:30:00.000Z',
    imageUrl: '/news/ipl-2027-strategy-board.svg',
    image: '/news/ipl-2027-strategy-board.svg',
    linkedTeamIds: ['1', '4_gt', '5', '8'],
    title: 'RCB, GT, PBKS & RR Complete 25-Man Squads: Boult, Nortje & Nahid Rana Anchor Targeted Picks',
    summary:
      'Punjab Kings snapped up Trent Boult for ₹5.20 Cr, Gujarat Titans added Anrich Nortje for ₹3.20 Cr, Rajasthan Royals bet ₹15 Cr on Nahid Rana, and RCB added Tom Curran and Shahrukh Khan.',
    content: `With strong retained cores already locked in, RCB, Gujarat Titans, Punjab Kings, and Rajasthan Royals used the Goa mini-auction to plug specific gaps.

PUNJAB KINGS (7 BUYS | ₹11.95 CR LEFT)
• Experience & Pace: Trent Boult (₹5.20 Cr) and Akash Deep (₹3.20 Cr) lead PBKS's new-ball boost alongside Richard Gleeson (₹1.50 Cr).
• Squad Depth: Nikhil Chaudhary (₹1.00 Cr), Tejasvi Dahiya (₹0.80 Cr), Kartik Chadha (₹0.65 Cr), and Aman Khan (₹0.30 Cr).

RAJASTHAN ROYALS (6 BUYS | ₹1.35 CR LEFT)
• High-Ceiling Pace & All-Rounders: Nahid Rana (₹15.00 Cr), James Coles (₹7.20 Cr), and Vikalp Tiwari (₹2.60 Cr).
• Base-Price Picks: Pukhraj Mann (₹0.30 Cr), Kodimela Himateja (₹0.30 Cr), and JJ Basson (₹0.30 Cr).

ROYAL CHALLENGERS BENGALURU (5 BUYS | ₹9.65 CR LEFT)
• Targeted Additions: Tom Curran (₹2.00 Cr) and Shahrukh Khan (₹1.60 Cr) strengthen RCB's lower-order finishing, joined by Pratyush Kumar, Badal Rawat, and Manvanth Kumar (₹0.30 Cr each).

GUJARAT TITANS (3 BUYS | ₹5.25 CR LEFT)
• Finishing Touches: Having retained 22 players, GT needed just three signings — Anrich Nortje (₹3.20 Cr), Yash Rathod (₹0.30 Cr), and Md Kounain Quraishi (₹0.30 Cr).`,
  },
  {
    id: 'ipl-2027-auction-uncapped-millionaires-and-overseas-steals',
    league: 'ipl',
    category: 'player',
    isImportant: false,
    publishedAt: '2026-12-17T08:00:00.000Z',
    createdAt: '2026-12-17T08:00:00.000Z',
    imageUrl: '/news/ipl-2027-goa-auction.svg',
    image: '/news/ipl-2027-goa-auction.svg',
    linkedTeamIds: ['9', '3', '5', '4_gt', '10', '1'],
    title: 'Uncapped Millionaires & Bargain Steals: How Joon, Yeswanth, Boult & Nortje Stole the Show',
    summary:
      '43 uncapped Indian players earned IPL 2027 contracts in Goa led by Siddharth Joon (₹19.75 Cr) and Bailapudi Yeswanth (₹15.25 Cr), while Trent Boult, Anrich Nortje, Rachin Ravindra, and Shimron Hetmyer proved massive value steals.',
    content: `Beyond the ₹20+ crore headlines, the IPL 2027 mini-auction will be remembered for two defining trends: franchise willingness to back uncapped Indian match-winners and smart bargain hunting for proven international stars.

TOP UNCAPPED BREAKOUTS
• Siddharth Joon (LSG) — ₹19.75 Cr: Shattered the all-time uncapped IPL auction record.
• Bailapudi Yeswanth (SRH) — ₹15.25 Cr: One of the most sought-after domestic fast bowlers in the room.
• Uday Saharan (LSG) — ₹6.40 Cr: India's rising batting talent commanded fierce interest.
• Samant Jakhar (CSK) — ₹5.20 Cr: Handed a major payday by Chennai Super Kings.
• Vikalp Tiwari (RR) — ₹2.60 Cr: Secured by Rajasthan Royals to boost their all-round core.

BIGGEST BARGAIN STEALS OF THE AUCTION
• Trent Boult (PBKS) — ₹5.20 Cr: World-class left-arm swing at a fraction of marquee pace prices.
• Anrich Nortje (GT) — ₹3.20 Cr: Express 150+ kmph pace added to Gujarat's already lethal attack.
• Rachin Ravindra & Shimron Hetmyer (SRH) — ₹2.00 Cr each: Two proven match-winners acquired at base-value territory.
• Tom Curran (RCB) — ₹2.00 Cr & Nitish Rana (CSK) — ₹0.50 Cr: High-experience T20 campaigners at minimal purse impact.`,
  },
  {
    id: 'ipl-2027-auction-matheesha-pathirana-mumbai-indians-28-crore',
    league: 'ipl',
    category: 'breaking',
    isImportant: true,
    publishedAt: '2026-12-16T08:45:00.000Z',
    createdAt: '2026-12-16T08:45:00.000Z',
    imageUrl: '/news/ipl-2027-goa-auction.svg',
    image: '/news/ipl-2027-goa-auction.svg',
    linkedTeamIds: ['2', '10', '5'],
    title: 'IPL 2027 Auction Record: Mumbai Indians Sign Matheesha Pathirana for Historic ₹28 Crore',
    summary:
      'Sri Lankan sling-arm pacer Matheesha Pathirana becomes the most expensive player in IPL auction history as Mumbai Indians outlast Chennai Super Kings and Punjab Kings in Goa for ₹28.00 Cr.',
    content: `History was rewritten in Goa on December 16 as Mumbai Indians (MI) landed Sri Lankan death-overs sensation Matheesha Pathirana for a staggering ₹28.00 crore at the IPL 2027 mini-auction, eclipsing Rishabh Pant's previous all-time auction mark of ₹27.00 crore.

HOW THE BIDDING WAR UNFOLDED IN GOA
• Opening Duel: Former franchise Chennai Super Kings (CSK) and Punjab Kings (PBKS) traded rapid paddles early, pushing Pathirana past the ₹18 crore mark within minutes.
• Mumbai's Decisive Strike: Entering late with targeted purse room, Mumbai Indians went toe-to-toe until the hammer fell at ₹28.00 crore — cementing Pathirana alongside Jasprit Bumrah and Arshdeep Singh in arguably the tournament's most lethal pace trio.

WHAT THE BCCI OVERSEAS SALARY CAP MEANS
• Purse vs. Take-Home: Under the BCCI's mini-auction overseas player salary cap rule, Pathirana's actual seasonal payout is capped at ₹18.00 crore.
• Purse Deduction: Mumbai Indians still have the full ₹28.00 crore deducted from their 2027 auction wallet, with the ₹10.00 crore differential routed to the BCCI player-welfare fund.

TACTICAL IMPACT FOR MI IN 2027
At Wankhede Stadium — where death-overs execution often separates playoff contenders from champions — pairing Pathirana's slingy yorkers with Jasprit Bumrah gives MI unmatched firepower across overs 16 to 20.`,
  },
  {
    id: 'ipl-2027-auction-ben-stokes-kkr-14-crore',
    league: 'ipl',
    category: 'breaking',
    isImportant: true,
    publishedAt: '2026-12-16T08:15:00.000Z',
    createdAt: '2026-12-16T08:15:00.000Z',
    imageUrl: '/news/ipl-2027-goa-auction.svg',
    image: '/news/ipl-2027-goa-auction.svg',
    linkedTeamIds: ['4', '1'],
    title: 'IPL 2027 Mini-Auction: Kolkata Knight Riders Snap Up Ben Stokes for ₹14 Crore After Fierce Battle',
    summary:
      'Kolkata Knight Riders outbid Royal Challengers Bengaluru in the opening session in Goa to secure England star all-rounder Ben Stokes for ₹14.00 Cr ahead of the 2027 season.',
    content: `Kolkata Knight Riders (KKR) made one of the headline tactical acquisitions of the IPL 2027 mini-auction in Goa, signing England marquee all-rounder Ben Stokes for ₹14.00 crore.

KEY HIGHLIGHTS FROM THE BIDDING TABLE
• Intense Two-Way Contest: Royal Challengers Bengaluru (RCB) pushed hard to bring Stokes into their middle order, driving the price steadily past ₹10 crore before KKR landed the winning paddle at ₹14.00 crore.
• High-Value Marquee Return: Returning to the IPL auction table as a premier seam-bowling all-rounder, Stokes gives Kolkata proven big-match temperament and leadership presence in high-pressure chases.

HOW STOKES FITS INTO KKR'S 2027 XI
• Middle-Order Muscle: Provides left-handed power and composure through the middle overs at Eden Gardens.
• Crucial Seam Option: Adds heavy-ball overs through the middle phase, balancing KKR's spin-heavy attack and giving the franchise an extra all-round dimension.`,
  },
  {
    id: 'ipl-2027-bcci-next-step-marco-jansen-mitchell-marsh-retirements-row',
    league: 'ipl',
    category: 'breaking',
    isImportant: true,
    publishedAt: '2026-12-14T09:00:00.000Z',
    createdAt: '2026-12-14T09:00:00.000Z',
    imageUrl: '/news/ipl-2027-bcci-retirements-row.svg',
    image: '/news/ipl-2027-bcci-retirements-row.svg',
    linkedTeamIds: ['5', '9', '7', '1', '2', '3', '4', '6', '8', '10'],
    title: 'IPL Retirement Row: BCCI Restores PBKS & LSG Purses and Calls Goa Franchise Meeting After Marco Jansen, Mitchell Marsh Exits',
    summary:
      'Following post-retention IPL exits by Marco Jansen (PBKS) and Mitchell Marsh (LSG), the BCCI has restored ₹7.00 Cr and ₹3.40 Cr to their respective auction purses and convened franchise owners in Goa on December 15 to tighten contract rules.',
    content: `A major pre-auction governance row has erupted ahead of the December 16 IPL 2027 mini-auction in Goa after overseas all-rounders Marco Jansen and Mitchell Marsh unexpectedly retired/withdrew from the tournament weeks after being retained by their franchises.

HOW THE CONTROVERSY UNFOLDED
• Marco Jansen (Punjab Kings): Retained by PBKS for ₹7.00 crore ahead of the November 17 retention deadline, the South African left-arm pace all-rounder pulled out citing mental well-being, workload management, and international duties.
• Mitchell Marsh (Lucknow Super Giants): Retained by LSG for ₹3.40 crore, Australia white-ball skipper Marsh announced his IPL retirement citing family commitments and the 11-week league calendar — drawing intense scrutiny after signing a lucrative multi-year deal in the Pakistan Super League (PSL).

BCCI PURSE RESTORATION & GOA STAKEHOLDERS MEETING
Both exits came after the official retention and trading windows had closed, leaving Punjab Kings and Lucknow Super Giants scrambling to rework overseas team balance days before bidding begins in Goa.

To prevent franchises from being penalized over sudden post-retention withdrawals, the BCCI cleared financial relief for both teams ahead of the mini-auction:
• Punjab Kings (PBKS): ₹7.00 crore restored back to their auction wallet, taking PBKS's remaining purse up from ₹18.60 crore to ₹25.60 crore (with 7 open slots and 3 overseas vacancies).
• Lucknow Super Giants (LSG): ₹3.40 crore restored back to their auction wallet, lifting LSG's remaining purse from ₹47.45 crore to ₹50.85 crore (with 8 open slots and 4 overseas vacancies).

IPL Chairman Arun Dhumal expressed strong displeasure over the timing, noting that while retirement is a personal decision, retained players ought to inform franchises prior to the November retention cutoff rather than disrupting squad planning weeks before the auction.

WHAT HAPPENS NEXT IN GOA (DECEMBER 15)
• Franchise Consultation: BCCI officials will meet all 10 franchise owners in Goa on December 15 — 24 hours before the mini-auction — to close contractual loopholes around late "IPL retirements."
• Tightening Retention Rules: Existing 2025–27 regulations penalize players picked at auction who withdraw without valid reasons (including multi-season bans), but late exits by retained players exposed a regulatory grey area that owners want addressed before the 2027–28 cycle.`,
  },
  {
    id: 'ipl-2027-dhoni-retires-playing-career-csk-team-mentor',
    league: 'ipl',
    category: 'breaking',
    isImportant: true,
    publishedAt: '2026-11-19T10:30:00.000Z',
    createdAt: '2026-11-19T10:30:00.000Z',
    imageUrl: '/news/ipl-2027-dhoni-legacy.svg',
    image: '/news/ipl-2027-dhoni-legacy.svg',
    linkedTeamIds: ['10'],
    title: 'End of an Era: MS Dhoni Officially Retires from Playing in IPL; Named Chennai Super Kings Team Mentor',
    summary:
      'Following an unmatched 19-season playing tenure featuring five IPL championships, MS Dhoni draws the curtain on his competitive career and steps into the Chennai Super Kings dugout as full-time Team Mentor.',
    content: `In a defining watershed moment for Indian cricket, MS Dhoni has officially retired from playing in the Indian Premier League, bringing an iconic 19-season playing career to a close ahead of the IPL 2027 mini-auction.

The 45-year-old stalwart will not enter the player pool or feature on the team sheet for the 2027 campaign. Instead, Chennai Super Kings management confirmed that Dhoni will immediately transition into the role of full-time Team Mentor, working closely with captain Ruturaj Gaikwad, Head Coach Stephen Fleming, and the franchise backroom staff.

DHONI'S MONUMENTAL IPL PLAYING LEGACY
• 5 IPL Championships Lifted: 2010, 2011, 2018, 2021, and 2023
• 10 Final Appearances & 12 Playoff Qualifications as Captain
• Record Dismissals: Over 190 dismissals behind the stumps as wicketkeeper
• Legendary Finisher: Renowned for masterminding unforgettable last-over chases and ice-cool tactical maneuvers

Persistent physical wear and tear — culminating in recurring knee concerns and a severe calf injury that sidelined him throughout the 2026 tournament — drove Dhoni's measured choice to step aside from active competition. Franchise officials noted that while his presence on the turf will be deeply missed by millions of fans worldwide, his tactical brain and dressing-room composure will continue steering Chennai Super Kings into their next era.

"Thala has given everything to this franchise since the inaugural whistle in 2008," CSK CEO Kasi Viswanathan stated. "His mentorship will be the guiding compass as Ruturaj and our new generation build toward another championship cycle."`,
  },
  {
    id: 'ipl-2027-official-team-wise-retentions-and-releases-complete-list',
    league: 'ipl',
    category: 'breaking',
    isImportant: true,
    publishedAt: '2026-11-18T18:45:00.000Z',
    createdAt: '2026-11-18T18:45:00.000Z',
    imageUrl: '/news/ipl-2027-retention-board.svg',
    image: '/news/ipl-2027-retention-board.svg',
    linkedTeamIds: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
    title: 'IPL 2027 Retentions & Released List Revealed: 182 Active Players Retained, ₹308.35 Cr Purse After BCCI Restorations',
    summary:
      'BCCI confirms updated rosters ahead of the December 16 Goa mini-auction — 182 active retained players and 68 open slots after PBKS (₹25.60 Cr) and LSG (₹50.85 Cr) received purse restorations following Marco Jansen and Mitchell Marsh IPL exits.',
    content: `All ten Indian Premier League franchises submitted their official player retention, trade, and release rosters to the BCCI ahead of the December 16, 2026 mini-auction in Goa — with two late pre-auction purse restorations approved on December 14 after Marco Jansen (PBKS) and Mitchell Marsh (LSG) exited the league.

Following those late withdrawals, franchises enter Goa with an updated aggregate remaining purse of ₹308.35 crore across 68 open slots (including 23 overseas vacancies) under the ₹157 crore salary cap.

COMPLETE 10-FRANCHISE RETENTION & PURSE STATUS

1. LUCKNOW SUPER GIANTS (LSG)
• Retained (17 Active): Nicholas Pooran, Mayank Yadav, Mohsin Khan, Ayush Badoni, Josh Inglis, and traded-in wrist-spinner Kuldeep Yadav.
• Late Exit: Mitchell Marsh (₹3.40 Cr) retired from IPL ahead of the Goa auction; BCCI restored ₹3.40 Cr to LSG's purse.
• Remaining Purse: ₹50.85 crore (Highest in IPL 2027) • 8 Slots Open (4 Overseas).

2. KOLKATA KNIGHT RIDERS (KKR)
• Retained (13): Rinku Singh, Sunil Narine, Varun Chakaravarthy, Harshit Rana, Ramandeep Singh.
• Key Releases: Matheesha Pathirana (₹18 Cr), Mustafizur Rahman, Rachin Ravindra, Ajinkya Rahane, Rahul Tripathi.
• Remaining Purse: ₹42.20 crore • 12 Slots Open.

3. MUMBAI INDIANS (MI)
• Retained (16): Jasprit Bumrah, Rohit Sharma, Suryakumar Yadav, Tilak Varma, and trade-in pacer Arshdeep Singh.
• Key Releases: Trent Boult (₹12.5 Cr), Deepak Chahar (₹9.25 Cr), Allah Ghazanfar, Mayank Markande.
• Remaining Purse: ₹35.10 crore • 9 Slots Open.

4. DELHI CAPITALS (DC)
• Retained (16): Axar Patel, KL Rahul, Rishabh Pant (homecoming trade), Prithvi Shaw, Mukesh Kumar, Ashutosh Sharma.
• Key Releases: Mitchell Starc (opted out/unavailable), Nitish Rana, Abishek Porel, Pathum Nissanka.
• Remaining Purse: ₹32.60 crore • 9 Slots Open.

5. SUNRISERS HYDERABAD (SRH)
• Retained (17): Heinrich Klaasen, Pat Cummins, Abhishek Sharma, Nitish Kumar Reddy, and traded-in T. Natarajan.
• Key Releases: Travis Head, Kamindu Mendis, Gerald Coetzee, Jaydev Unadkat, Shivam Mavi.
• Remaining Purse: ₹25.50 crore • 8 Slots Open.

6. CHENNAI SUPER KINGS (CSK)
• Retained (19): Ruturaj Gaikwad (c), Sanju Samson, Shivam Dube, Rahul Chahar, Noor Ahmad, Dewald Brevis, Jamie Overton, plus trade arrivals Liam Livingstone & Jack Edwards.
• Transition / Releases: MS Dhoni officially retired as player to assume Team Mentor role. Released Spencer Johnson, Akash Madhwal, Matt Henry, Prashant Veer.
• Remaining Purse: ₹23.80 crore • 6 Slots Open.

7. PUNJAB KINGS (PBKS)
• Retained (18 Active): Shreyas Iyer (c), Yuzvendra Chahal, Shashank Singh, Prabhsimran Singh, Ben Dwarshuis, and blockbuster trade arrival Hardik Pandya.
• Key Releases & Late Exits: Marco Jansen (₹7.00 Cr — retired/withdrew from IPL; purse restored by BCCI), Lockie Ferguson, Nehal Wadhera, Mitchell Owen.
• Remaining Purse: ₹25.60 crore • 7 Slots Open (3 Overseas).

8. RAJASTHAN ROYALS (RR)
• Retained (19): Riyan Parag, Yashasvi Jaiswal, Sandeep Sharma, Dhruv Jurel, Shimron Hetmyer.
• Key Releases: Tushar Deshpande, Kwena Maphaka, Kuldeep Sen.
• Remaining Purse: ₹19.40 crore • 6 Slots Open.

9. ROYAL CHALLENGERS BENGALURU (RCB)
• Retained (20): Rajat Patidar (c), Virat Kohli, Josh Hazlewood, Phil Salt, Krunal Pandya, Yash Dayal, Tim David (retained 7 overseas players).
• Key Releases: Jacob Bethell (withdrew due to knee surgery), Richard Gleeson, Mangesh Yadav.
• Remaining Purse: ₹18.25 crore • 5 Slots Open.

10. GUJARAT TITANS (GT)
• Retained (22): Shubman Gill (c), Rashid Khan, Sai Sudharsan, Rahul Tewatia, R. Sai Kishore, Mohammed Siraj.
• Key Releases: Ishant Sharma, Shahrukh Khan, Luke Wood.
• Remaining Purse: ₹8.75 crore (Smallest in IPL 2027) • 3 Slots Open.`,
  },
  {
    id: 'ipl-2027-jacob-bethell-pulls-out-knee-surgery-rcb-release',
    league: 'ipl',
    category: 'player',
    isImportant: true,
    publishedAt: '2026-11-17T14:15:00.000Z',
    createdAt: '2026-11-17T14:15:00.000Z',
    imageUrl: '/news/ipl-2027-bethell-rcb.svg',
    image: '/news/ipl-2027-bethell-rcb.svg',
    linkedTeamIds: ['1'],
    title: 'Jacob Bethell Pulls Out of IPL 2027 Due to Knee Surgery; Defending Champions RCB Release Young All-Rounder',
    summary:
      'England rising star Jacob Bethell withdraws from the IPL 2027 season to undergo right-knee cartilage surgery, prompting Royal Challengers Bengaluru to release him ahead of the Goa mini-auction.',
    content: `England all-rounder Jacob Bethell has formally pulled out of the upcoming IPL 2027 tournament to undergo corrective surgery and comprehensive rehabilitation for a chronic right-knee cartilage injury.

Following detailed medical consultations between the England & Wales Cricket Board (ECB) and RCB's sports science division, defending champions Royal Challengers Bengaluru agreed to release Bethell ahead of the November 17 retention cutoff.

THE MEDICAL CONTEXT & RECOVERY TIMELINE
• Nature of Injury: Chronic cartilage defect (chondral lesion) in his right knee that flared up repeatedly during recent international assignments
• Medical Action: Undergoing arthroscopic reparative surgery followed by an estimated four-to-six month recovery and strengthening program
• IPL Impact: Opted out of the player auction registry to focus fully on returning to peak physical fitness for the English summer and future cycles

RCB Director of Cricket Mo Bobat acknowledged the emotional difficulty of the decision:
"Releasing Jacob was an incredibly hard call because of his world-class ceiling, high character, and the immense affection the squad has for him. However, with surgery scheduled and significant uncertainty around his match availability in March and April, prioritizing Jacob's long-term well-being was the only responsible decision. We will monitor his recovery closely and wish him a swift rehabilitation."

Bethell, who was part of Bengaluru's back-to-back championship squads, posted an emotional message to fans on social media:
"Deeply gutted to miss IPL 2027. Playing in front of the Chinnaswamy crowd has been the greatest thrill of my young career. Thank you to everyone at RCB for the love, support, and memories. I will be cheering the boys on from home and hope to wear the red and gold again down the road."

Bethell's release frees up an overseas berth and ₹2.60 crore in auction capital for RCB as they prepare their scouting shortlist for Goa on December 16.`,
  },
  {
    id: 'ipl-2027-trade-window-deep-dive-pandya-arshdeep-pant',
    league: 'ipl',
    category: 'team',
    isImportant: false,
    publishedAt: '2026-11-16T11:00:00.000Z',
    createdAt: '2026-11-16T11:00:00.000Z',
    imageUrl: '/news/ipl-2027-trades.svg',
    image: '/news/ipl-2027-trades.svg',
    linkedTeamIds: ['2', '5', '6', '7', '10', '3'],
    title: 'Tactical Trade Analysis: How Hardik-Arshdeep Swap & Pant’s Return Rebalance the IPL Power Axis',
    summary:
      'Dissecting the trade mechanics and tactical ripple effects of Mumbai Indians parting with Hardik Pandya for Arshdeep Singh, Rishabh Pant’s homecoming to Delhi, and CSK’s twin acquisitions from Hyderabad.',
    content: `The IPL 2027 pre-auction trading window produced unprecedented seismic shifts as four marquee franchises reshuffled high-profile Indian and overseas match-winners in one-for-one direct transfers.

THE HARDIK PANDYA ↔ ARSHDEEP SINGH SWAP (₹18 CR EQUAL VALUE)
Mumbai Indians and Punjab Kings concluded one of the most consequential trades in tournament history. For Mumbai, landing India's premier T20 death bowler Arshdeep Singh solves their longstanding need for a left-arm wicket-taker to partner Jasprit Bumrah in the Powerplay and death overs. For Punjab Kings, securing Hardik Pandya gives captain Shreyas Iyer an experienced pace-bowling all-rounder capable of batting at No. 5 or No. 6 and closing out tight games.

RISHABH PANT RETURNS TO DELHI; KULDEEP YADAV JOINS LSG
In another blockbuster exchange, wicketkeeper-batter Rishabh Pant returned to Delhi Capitals at ₹15 crore after a single campaign with Lucknow. Under Head Coach Sourav Ganguly, Pant reassumes leadership duties in Delhi's batting engine room. In return, Lucknow Super Giants acquired world-class left-arm wrist-spinner Kuldeep Yadav (₹13.50 crore), handing coach Justin Langer an elite spin weapon perfectly tailored for the Ekana Stadium surface.

CSK & SRH MULTI-PLAYER ALIGNMENT
Chennai Super Kings fortified their middle-order power by acquiring England star Liam Livingstone (₹6 Cr) and Australian pace all-rounder Jack Edwards (₹3 Cr) from Sunrisers Hyderabad. In parallel transactions, Hyderabad bolstered their seam arsenal by welcoming back left-arm specialist T. Natarajan alongside Khaleel Ahmed and Nathan Ellis.

These dynamic pre-auction exchanges ensure that several heavyweights walk into the Goa auction with settled starting elevens, allowing them to bid with surgical precision on December 16.`,
  },
  {
    id: 'ipl-2027-team-wise-auction-purses-slots-outlook',
    league: 'ipl',
    category: 'team',
    isImportant: false,
    publishedAt: '2026-11-15T15:20:00.000Z',
    createdAt: '2026-11-15T15:20:00.000Z',
    imageUrl: '/news/ipl-2027-strategy-board.svg',
    image: '/news/ipl-2027-strategy-board.svg',
    linkedTeamIds: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
    title: 'Goa Mini-Auction War Chests: Complete Team-Wise Purse Balances, Open Slots & Target Strategies',
    summary:
      'Financial breakdown and tactical needs for all 10 franchises ahead of December 16 in Goa — who has the bidding power, who needs overseas quicks, and who will drive the price wars.',
    content: `Ahead of the December 16 IPL 2027 mini-auction in Goa, franchises enter the ITC Grand Goa bidding hall with an updated aggregate wallet of ₹308.35 crore to fill 68 open slots following BCCI's late purse restorations to Punjab Kings and Lucknow Super Giants.

AUCTION WAR CHESTS RANKED BY PURSE REMAINING

1. Lucknow Super Giants: ₹50.85 Cr (8 slots, 4 overseas — +₹3.40 Cr restored after Mitchell Marsh's IPL exit)
• Target: High-impact overseas opener/all-rounder and express bowling depth alongside Nicholas Pooran.

2. Kolkata Knight Riders: ₹42.20 Cr (12 slots, 4 overseas)
• Target: With Matheesha Pathirana released, KKR possesses massive bidding power to pursue frontline international quicks.

3. Mumbai Indians: ₹35.10 Cr (9 slots, 4 overseas)
• Target: Rebuilding pace backups after releasing Trent Boult and Deepak Chahar to partner Bumrah and Arshdeep.

4. Delhi Capitals: ₹32.60 Cr (9 slots, 4 overseas)
• Target: An elite overseas strike bowler following Mitchell Starc's absence, plus middle-overs power hitting.

5. Sunrisers Hyderabad: ₹25.50 Cr (8 slots, 3 overseas)
• Target: Overseas explosive opener to replace Travis Head, plus spin backups.

6. Chennai Super Kings: ₹23.80 Cr (6 slots, 2 overseas)
• Target: Domestic pace all-rounder and middle-order insurance under Ruturaj Gaikwad and Team Mentor MS Dhoni.

7. Punjab Kings: ₹25.60 Cr (7 slots, 3 overseas — +₹7.00 Cr restored after Marco Jansen's IPL exit)
• Target: Overseas left-arm pace all-rounder, specialist death bowler, and middle-order depth.

8. Rajasthan Royals: ₹19.40 Cr (6 slots, 2 overseas)
• Target: Experienced middle-order finisher following Shimron Hetmyer's release.

9. Royal Challengers Bengaluru: ₹18.25 Cr (5 slots, 1 overseas)
• Target: Overseas seam all-rounder following Jacob Bethell's injury withdrawal to reinforce the title defense.

10. Gujarat Titans: ₹8.75 Cr (3 slots, 1 overseas)
• Target: Surgical domestic backups with the tightest salary cap in the room.

The presence of headline released stars like Trent Boult, Matheesha Pathirana, Deepak Chahar, and Travis Head guarantees fierce bidding duels right from Set 1 in Goa.`,
  },
  {
    id: 'ipl-2027-goa-auction-purse-retentions',
    league: 'ipl',
    category: 'breaking',
    isImportant: true,
    publishedAt: '2026-11-11T10:30:00.000Z',
    createdAt: '2026-11-11T10:30:00.000Z',
    imageUrl: '/news/ipl-2027-goa-auction.svg',
    image: '/news/ipl-2027-goa-auction.svg',
    linkedTeamIds: ['1', '2', '10', '6'],
    title: 'IPL 2027 Mini-Auction Moves to Goa on Dec 16; Retention Deadline Extended to Nov 17',
    summary:
      'BCCI brings the IPL 2027 mini-auction back to India at ITC Grand Goa with a ₹157 crore salary cap after pushing retention submissions back by 48 hours to avoid an India vs New Zealand ODI clash.',
    content: `The road to IPL 2027 accelerates this month after the BCCI confirmed a December 16, 2026 mini-auction in Goa, returning the marquee bidding table to India following three consecutive overseas editions.

Originally pencilled in for November 15, the mandatory franchise retention and release submission deadline has been pushed to November 17 to give Indian national selectors and franchise operations breathing room around India's international ODI fixture against New Zealand. Player auction registration closes on November 23, with the mid-season pre-auction trading window wrapping up a week prior to bidding on December 9.

KEY 2027 AUCTION PARAMETERS
• Date & Venue: December 16, 2026 at ITC Grand Goa
• Salary Purse Ceiling: ₹157 crore total squad cap
• Squad Size Rules: Maximum 25 players (up to 8 overseas stars)
• Cycle Significance: Final mini-auction before the full 2028 Mega-Auction reset
• Tentative Tournament Window: March 10 to May 15, 2027

Because the 2027 season closes out the current three-year cycle before next winter's mega-reset, franchises have favoured surgical squad balancing over wholescale teardowns. Teams holding surplus purse from last year's released international quicks are tipped to target proven death bowlers and multi-phase top-order finishers in Goa.`,
  },
  {
    id: 'wpl-2027-full-schedule-vadodara-mumbai',
    league: 'wpl',
    category: 'match',
    isImportant: true,
    publishedAt: '2026-11-10T14:00:00.000Z',
    createdAt: '2026-11-10T14:00:00.000Z',
    imageUrl: '/news/wpl-2027-schedule.svg',
    image: '/news/wpl-2027-schedule.svg',
    linkedTeamIds: ['14', '13', '11', '12', '15'],
    linkedMatchId: 'wpl-2027-m01',
    title: 'WPL 2027 Full Schedule Confirmed: Season 5 Runs Jan 14 to Feb 7 Across Vadodara & Mumbai',
    summary:
      'All 22 fixtures will start at 7:30 PM IST with zero double-headers, kicking off with reigning champions Royal Challengers Bengaluru vs Mumbai Indians in Vadodara before closing at Brabourne Stadium.',
    content: `The Women's Premier League has locked in the complete blueprint for Season 5, running from January 14 to February 7, 2027 across two iconic cricket hubs: Vadodara's BCA Stadium in Kotambi and Mumbai's historic Brabourne Stadium (CCI).

Every single one of the 22 T20 fixtures will follow a prime-time 7:30 PM IST start with zero double-headers across the 25-day tournament. Defending champions Royal Challengers Bengaluru take center stage on opening night against two-time winners Mumbai Indians under the Vadodara lights.

SEASON 5 TOURNAMENT STRUCTURE
• Opening Leg (Jan 14 – Jan 24): BCA Stadium, Kotambi, Vadodara
• Closing Leg & Playoffs (Jan 26 – Feb 7): Brabourne Stadium, CCI, Mumbai
• Format: Double round-robin league stage (20 matches, each franchise plays 8 games)
• Eliminator (Feb 5): 2nd-placed vs 3rd-placed finisher in Mumbai
• Final (Feb 7): Table-toppers earn direct entry to the title clash vs Eliminator winners

Moving all playoff nights to Brabourne rewards clean high-scoring batting tracks and guarantees packed Mumbai evening crowds for the business end of WPL 2027.`,
  },
  {
    id: 'ipl-2027-blockbuster-trades-pandya-pant-csk-srh',
    league: 'ipl',
    category: 'team',
    isImportant: true,
    publishedAt: '2026-11-09T11:15:00.000Z',
    createdAt: '2026-11-09T11:15:00.000Z',
    imageUrl: '/news/ipl-2027-trades.svg',
    image: '/news/ipl-2027-trades.svg',
    linkedTeamIds: ['2', '5', '6', '7', '10', '3'],
    title: 'Blockbuster IPL 2027 Trades: Pandya-Arshdeep & Pant-Kuldeep Headline Pre-Retention Window',
    summary:
      'Franchises strike historic all-player swaps ahead of the Nov 17 retention cutoff — Hardik Pandya joins Punjab Kings for Arshdeep Singh while Rishabh Pant returns to Delhi Capitals.',
    content: `Even before the November 17 retention sheet hits the league desk, the IPL 2027 pre-auction trading window has delivered the biggest structural reshuffle of the entire cycle.

Mumbai Indians and Punjab Kings executed a landmark ₹18 crore marquee swap sending star all-rounder Hardik Pandya north to PBKS in exchange for spearhead left-arm seamer Arshdeep Singh. Meanwhile, wicketkeeper-captain Rishabh Pant returns to Delhi Capitals at ₹15 crore as wrist-spinner Kuldeep Yadav moves in the opposite direction to Lucknow Super Giants for ₹13.50 crore.

VERIFIED PRE-AUCTION TRADES
• MI ↔ PBKS: Hardik Pandya (₹18 Cr) to Punjab Kings; Arshdeep Singh (₹18 Cr) to Mumbai Indians
• LSG ↔ DC: Rishabh Pant (₹15 Cr) to Delhi Capitals; Kuldeep Yadav (₹13.50 Cr) to Lucknow Super Giants
• CSK ↔ SRH Multi-Deal: Liam Livingstone (₹6 Cr) & Jack Edwards (₹3 Cr) to Chennai Super Kings; Khaleel Ahmed (₹4.8 Cr) & Nathan Ellis (₹2 Cr) to Sunrisers Hyderabad
• DC → SRH: Left-arm yorker specialist T. Natarajan returns to Hyderabad (₹5 Cr) with Zeeshan Ansari moving to Delhi Capitals

With trading open until December 9, analysts expect further fringe purse-balancing swaps as teams lock down specialist roles before flying to Goa.`,
  },
  {
    id: 'wpl-2027-kochi-auction-molineux-kashvi-prendergast',
    league: 'wpl',
    category: 'player',
    isImportant: true,
    publishedAt: '2026-11-08T16:20:00.000Z',
    createdAt: '2026-11-08T16:20:00.000Z',
    imageUrl: '/news/wpl-2027-kochi-auction.svg',
    image: '/news/wpl-2027-kochi-auction.svg',
    linkedTeamIds: ['15', '12', '11', '13'],
    title: 'WPL 2027 Auction Recap: Molineux Tops ₹1.10 Cr as Prendergast & 15-Year-Old Uma Kashvi Make History',
    summary:
      'Twenty-five players found franchises at Kochi’s inaugural WPL auction, led by Sophie Molineux joining UP Warriorz, Ireland’s Orla Prendergast signing for Gujarat Giants, and record youth signing Uma Kashvi.',
    content: `Kochi hosted its first ever Women's Premier League auction at the Grand Hyatt on October 28, producing record-breaking milestones across both marquee overseas acquisitions and fearless teenage Indian talent.

Following September 28 squad retentions, five franchises filled 25 remaining slots — including seven overseas berths — from a curated shortlist of nearly 150 athletes. Australian left-arm spin all-rounder Sophie Molineux commanded the highest bid of the afternoon at ₹1.10 crore to headline UP Warriorz's bowling attack under skipper Meg Lanning.

HIGHLIGHTS FROM THE KOCHI AUCTION TABLE
• Highest Buy: Sophie Molineux to UP Warriorz for ₹1.10 crore
• Historic First: All-rounder Orla Prendergast becomes the first Irish cricketer drafted into WPL (₹30 lakh, Gujarat Giants)
• Top Uncapped Indian Buy: Shweta Sehrawat signed by Mumbai Indians (₹20 lakh), adding to Tara Norris's earlier trade from UPW
• Youngest Signing: 15-year-old Uma Kashvi picked up by Delhi Capitals for ₹10 lakh

Every franchise leaves Kochi with near-complete 2027 combinations, turning focus squarely toward tactical camps before January 14 in Vadodara.`,
  },
  {
    id: 'ipl-2027-coaching-overhaul-pollard-ganguly-zaheer',
    league: 'ipl',
    category: 'team',
    isImportant: false,
    publishedAt: '2026-11-06T09:45:00.000Z',
    createdAt: '2026-11-06T09:45:00.000Z',
    imageUrl: '/news/ipl-2027-coaching.svg',
    image: '/news/ipl-2027-coaching.svg',
    linkedTeamIds: ['2', '6', '10'],
    title: 'New Dugout Era for IPL 2027: Pollard Leads MI, Ganguly Takes DC Helm & Zaheer Drives CSK Reset',
    summary:
      'Powerhouse franchises appoint iconic T20 thinkers ahead of the Goa mini-auction as Mumbai, Delhi, and Chennai retool their tactical leadership.',
    content: `Squad changes on the grass are matched by headline transformations in IPL 2027's coaching dugouts, as five-time champions Mumbai Indians and Chennai Super Kings lean into institutional icons for the cycle's decisive final year.

Kieron Pollard steps up from batting specialist to full-time Head Coach at Mumbai Indians, tasked with pairing newly traded strike bowler Arshdeep Singh alongside Mumbai's returning fast-bowling core. In the capital, former India skipper Sourav Ganguly formally takes charge as Delhi Capitals Head Coach — reuniting immediately with incoming wicketkeeper Rishabh Pant.

NOTABLE DUGOUT UPDATES FOR 2027
• Mumbai Indians: Kieron Pollard promoted to Head Coach
• Delhi Capitals: Sourav Ganguly installed as Head Coach alongside Rishabh Pant's return
• Chennai Super Kings: Zaheer Khan leads CSK's backroom evolution, pairing tactical firepower with Ruturaj Gaikwad's captaincy and retained mystery spinner Noor Ahmad

Expect distinct philosophical shifts in powerplay aggression and match-up bowling when pre-season strategies go live at the Goa auction table.`,
  },
  {
    id: 'rcb-back-to-back-champions-2027-title-defence',
    league: 'ipl',
    category: 'general',
    isImportant: false,
    publishedAt: '2026-11-04T12:30:00.000Z',
    createdAt: '2026-11-04T12:30:00.000Z',
    imageUrl: '/news/ipl-2027-rcb-dynasty.svg',
    image: '/news/ipl-2027-rcb-dynasty.svg',
    linkedTeamIds: ['1'],
    title: 'Defending the Crown: Inside Back-to-Back Champions RCB’s Calm 2027 Continuity Plan',
    summary:
      'Having matched CSK and MI by lifting back-to-back titles in 2025 and 2026, Rajat Patidar and Virat Kohli approach the Nov 17 retention lock seeking continuity over chaos.',
    content: `Royal Challengers Bengaluru walk into the IPL 2027 build-up with rare championship composure. By defeating Gujarat Titans by five wickets in the May 31, 2026 Ahmedabad final — powered by Virat Kohli's composed Player of the Match 75* off 42 deliveries under captain Rajat Patidar — RCB joined Chennai Super Kings (2010–11) and Mumbai Indians (2019–20) as consecutive champions.

That rare pedigree transforms how Bengaluru handles November's retention deadline. Unlike rivals reshaping core personnel through blockbuster swaps, RCB's focus lies in preserving balance across middle-overs spin control, death pace execution, and Kohli-Patidar top-order stability.

WHY CONTINUITY IS RCB'S WEAPON
• Proven Championship Core: Captain Rajat Patidar stays central to squad identity
• Targeted Auction Purse: Selective domestic backup additions rather than expensive overhauls in Goa
• Historic Benchmark: A three-peat in 2027 would stand unmatched in IPL history

While nine franchises look to disrupt the hierarchy in Goa, keeping a double-title dressing room hungry will define Bengaluru's pre-season mission.`,
  },
  {
    id: 'wpl-2027-rcb-mandhana-mi-rivalry-opener',
    league: 'wpl',
    category: 'match',
    isImportant: false,
    publishedAt: '2026-11-02T15:00:00.000Z',
    createdAt: '2026-11-02T15:00:00.000Z',
    imageUrl: '/news/wpl-2027-opener-rivalry.svg',
    image: '/news/wpl-2027-opener-rivalry.svg',
    linkedTeamIds: ['14', '13'],
    linkedMatchId: 'wpl-2027-m01',
    title: 'Champions Meet on Opening Night: Mandhana’s RCB vs Harmanpreet’s MI Set to Ignite Vadodara',
    summary:
      'WPL’s only two-time champions collide on January 14 at BCA Stadium as Smriti Mandhana’s titleholders meet Harmanpreet Kaur’s recharged Mumbai Indians.',
    content: `WPL Season 5 could not ask for a grander curtain-raiser. On January 14, 2027, Vadodara's BCA Stadium hosts a heavyweight collision between the league's only dual champions: Smriti Mandhana's reigning holders Royal Challengers Bengaluru and Harmanpreet Kaur's Mumbai Indians.

RCB enter Season 5 riding memories of one of cricket's great finals, when Mandhana (87 off 41) and Georgia Voll (79 off 54) orchestrated a record 204-run chase against Delhi Capitals last February to seal Bengaluru's second crown. Standing across from them in Match 1 is a hungry Mumbai setup fortified by Shweta Sehrawat and traded pacer Tara Norris.

HEAD-TO-HEAD SPOTLIGHT FOR MATCH 1
• When & Where: Thursday, January 14, 2027 • 7:30 PM IST at BCA Stadium, Kotambi
• Rivalry Stakes: Both sides boast two WPL trophies apiece entering Season 5
• Early Momentum: In an eight-match double round-robin sprint, finishing top grants direct entry to the Feb 7 Final in Mumbai

Fans can already preview every fixture, stadium venue, and head-to-head matchup across all 22 games in the WPL Schedule hub.`,
  },
  {
    id: 'wpl-2027-irish-breakthrough-youth-wave',
    league: 'wpl',
    category: 'player',
    isImportant: false,
    publishedAt: '2026-10-31T10:15:00.000Z',
    createdAt: '2026-10-31T10:15:00.000Z',
    imageUrl: '/news/wpl-2027-youth-wave.svg',
    image: '/news/wpl-2027-youth-wave.svg',
    linkedTeamIds: ['12', '11', '13'],
    title: 'Global & Youth Wave at WPL 2027: Orla Prendergast’s Landmark Deal & Teenage Star Uma Kashvi',
    summary:
      'Season 5 widens WPL’s international footprint and talent pipeline as Ireland all-rounder Orla Prendergast joins Gujarat Giants and 15-year-old Uma Kashvi earns a DC breakthrough.',
    content: `One major narrative from the Kochi auction goes far beyond big-ticket bidding wars: WPL 2027's rapid expansion into fresh cricketing territories and next-generation domestic scouting.

At ₹30 lakh, Gujarat Giants signed versatile all-rounder Orla Prendergast — writing history as the first Irish cricketer ever picked in the Women's Premier League. Capable of swinging the new ball and accelerating through the middle order alongside skipper Ashleigh Gardner, Prendergast embodies WPL's expanding Associate and Full Member reach.

NEW FACES TO TRACK IN SEASON 5
• Orla Prendergast (Gujarat Giants): First Irish player in WPL history, strengthening GG's pace all-round depth
• Uma Kashvi (Delhi Capitals): Youngest auction signing at just 15 years old for ₹10 lakh under Jemimah Rodrigues's side
• Shweta Sehrawat (Mumbai Indians): Top uncapped Indian acquisition (₹20 lakh), adding explosive top-order pedigree

Pair those arrivals with India's established core and Season 5 promises the deepest domestic-overseas blend the league has staged.`,
  },
  {
    id: 'ipl-2027-ten-franchise-captains-retention-outlook',
    league: 'ipl',
    category: 'team',
    isImportant: false,
    publishedAt: '2026-10-29T13:40:00.000Z',
    createdAt: '2026-10-29T13:40:00.000Z',
    imageUrl: '/news/ipl-2027-strategy-board.svg',
    image: '/news/ipl-2027-strategy-board.svg',
    linkedTeamIds: ['1', '4', '8', '5', '3', '9', '7'],
    title: 'Retention War Room: Leadership Picture & Auction Strategy Across All 10 IPL 2027 Franchises',
    summary:
      'From Shubman Gill at Gujarat Titans and Riyan Parag leading Rajasthan Royals to MI and DC’s blockbuster trade moves, how all ten IPL clubs approach Nov 17.',
    content: `As front offices crunch cap math ahead of November 17's retention deadline, clarity has emerged around captaincy continuity and tactical needs across the ten-team IPL 2027 grid.

Gujarat Titans continue backing Shubman Gill after guiding the 2026 finalists, while Rajasthan Royals entrust the long-term reins to homegrown all-rounder Riyan Parag. Defending champions RCB stay led by Rajat Patidar, Chennai Super Kings rally around Ruturaj Gaikwad and retained Afghan spinner Noor Ahmad, and Delhi Capitals hand the armband spotlight back to Rishabh Pant under coach Sourav Ganguly.

HOW CONTENDERS ALLOCATE THE ₹157 CR PURSE
• Core Lock-Ins: Franchises retain five-to-eight proven starters rather than flooding Goa's smaller mini-auction pool
• Death Bowling Demand: Expect intense competition in December for genuine 140+ km/h strike quicks and skiddy wrist spinners
• Trade Leverage: PBKS (adding Hardik Pandya) and SRH (reloading Khaleel Ahmed, Nathan Ellis & T. Natarajan) enter December with dramatically transformed match-ups`,
  },
  {
    id: 'wpl-2027-upw-gg-title-push-lanning-gardner',
    league: 'wpl',
    category: 'team',
    isImportant: false,
    publishedAt: '2026-10-27T09:00:00.000Z',
    createdAt: '2026-10-27T09:00:00.000Z',
    imageUrl: '/news/wpl-2027-challengers.svg',
    image: '/news/wpl-2027-challengers.svg',
    linkedTeamIds: ['15', '12', '11'],
    title: 'Lanning’s UP Warriorz & Gardner’s Gujarat Giants Plot Maiden WPL Crown in Season 5',
    summary:
      'Backed by marquee signing Sophie Molineux and all-round Irish pioneer Orla Prendergast, UPW, GG, and four-time finalists Delhi Capitals chase their breakthrough title.',
    content: `While RCB and Mumbai Indians have shared all four previous trophies equally, Season 5 looms as the most wide-open championship race yet as WPL's three uncrowned contenders sharpen formidable rosters.

UP Warriorz made the boldest statement in Kochi by paying ₹1.10 crore for Sophie Molineux to complement captain Meg Lanning's championship tactical acumen. Gujarat Giants under Ashleigh Gardner bolstered overseas versatility by adding Orla Prendergast, while Delhi Capitals — now steered by Jemimah Rodrigues after four consecutive runner-up heartbreaks — seek that final clinical step across Vadodara and Mumbai.

WHO BREAKS THE TWO-TEAM DUOPOLY?
• UP Warriorz: Power-packed tactical core led by Meg Lanning & top auction buy Sophie Molineux
• Gujarat Giants: Ashleigh Gardner spearheads a balanced batting-heavy outfit targeting fast Vadodara totals
• Delhi Capitals: Four-time finalists hungry to turn consistency into silverware on Feb 7 at Brabourne`,
  },
  {
    id: 'ipl-2027-tentative-window-rules-cycle',
    league: 'ipl',
    category: 'general',
    isImportant: false,
    publishedAt: '2026-10-24T17:10:00.000Z',
    createdAt: '2026-10-24T17:10:00.000Z',
    imageUrl: '/news/ipl-2027-roadmap.svg',
    image: '/news/ipl-2027-roadmap.svg',
    linkedTeamIds: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
    title: 'Road to IPL 2027: Key Dates from Nov 17 Retentions to Tentative March 10 Season Opener',
    summary:
      'Bookmark every pivotal off-season milestone — retention cutoffs, player registration, trade deadlines, Goa’s mini-auction, and the tentative March–May 2027 championship calendar.',
    content: `Planning your IPL 2027 build-up? With the current cycle heading into its decisive final year before the 2028 mega-auction, the off-season timeline is packed with pivotal administrative and squad-building milestones.

KEY IPL 2027 ROADMAP DATES
• November 17, 2026: Official franchise retention & release deadline
• November 23, 2026: Domestic & overseas player auction registration cutoff
• December 9, 2026: Pre-auction player trading window closes
• December 16, 2026: IPL 2027 Mini-Auction live from ITC Grand Goa
• March 10 – May 15, 2027 (Tentative Window): Anticipated 20th edition tournament calendar across home & away Indian venues

SportsUP99's live tracker will update every retention sheet, purse remaining gauge, and official match schedule as BCCI announces final fixtures early next year.`,
  },
  {
    id: 'dual-league-2027-bengaluru-reigning-double',
    league: 'both',
    category: 'general',
    isImportant: false,
    publishedAt: '2026-10-20T11:00:00.000Z',
    createdAt: '2026-10-20T11:00:00.000Z',
    imageUrl: '/news/dual-2027-champions.svg',
    image: '/news/dual-2027-champions.svg',
    linkedTeamIds: ['1', '14'],
    title: 'Champions’ Year Ahead: How Bengaluru Enters 2027 Holding Both IPL & WPL Crowns',
    summary:
      'One franchise city holds both Indian franchise T20 titles heading into 2027 — with Smriti Mandhana’s WPL champions kicking off January 14 ahead of Rajat Patidar’s IPL title defence.',
    content: `Rarely in franchise cricket history has one city held simultaneous command of both marquee T20 trophies entering a new year. Bengaluru walks into 2027 wearing double gold: Smriti Mandhana's RCB Women captured Season 4 in Vadodara last February, and Rajat Patidar's men followed by conquering IPL 2026 in Ahmedabad on May 31.

That rare city double raises the stakes across both calendars over the next six months. Mandhana's titleholders open WPL Season 5 first on January 14 against Mumbai Indians, giving the Bengaluru faithful an immediate spotlight before Patidar and Virat Kohli defend consecutive men's crowns starting in March.

TWO LEAGUES, ONE PACKED 2027 CALENDAR
• First Up (Jan 14 – Feb 7, 2027): WPL Season 5 in Vadodara & Mumbai
• Next Up (Tentative Mar 10 – May 15, 2027): IPL Season 20 following December 16's Goa Mini-Auction

Track both campaigns live on SportsUP99 — switching seamlessly between IPL 2027 and WPL 2027 news, rosters, live match centers, and schedules.`,
  },
];

/**
 * Full Content API seed objects for Cloudflare KV (`ipl:content`) & Admin Content Hub.
 */
export const CONTENT_2027_SEED: Content[] = NEWS_2027_ARTICLES.map((article) => ({
  id: article.id,
  type: 'news',
  league: article.league || 'ipl',
  season: 2027,
  title: article.title,
  summary: article.summary,
  content: article.content,
  imageUrl: article.imageUrl || article.image || DEFAULT_NEWS_FALLBACK_IMAGE,
  isActive: true,
  isImportant: Boolean(article.isImportant),
  category: (article.category || 'general') as Content['category'],
  linkedTeamIds: article.linkedTeamIds,
  linkedMatchId: article.linkedMatchId,
  linkedPlayerIds: article.linkedPlayerIds,
  publishedAt: article.publishedAt,
  createdAt: article.createdAt || article.publishedAt || '2026-11-11T00:00:00.000Z',
  updatedAt: '2026-11-11T12:00:00.000Z',
})) as unknown as Content[];

export function getNewsImageSrc(
  input?: string | { imageUrl?: string; image?: string; image_url?: string; img?: string }
): string {
  try {
    let url: string | undefined;
    if (!input) return DEFAULT_NEWS_FALLBACK_IMAGE;
    if (typeof input === 'string') {
      url = input;
    } else if (typeof input === 'object') {
      url = input.image || input.imageUrl || input.image_url || input.img;
    }
    if (!url || typeof url !== 'string') return DEFAULT_NEWS_FALLBACK_IMAGE;
    const trimmed = url.trim();
    if (!trimmed) return DEFAULT_NEWS_FALLBACK_IMAGE;
    if (trimmed.startsWith('data:') || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }
    if (trimmed.startsWith('//')) {
      return typeof window !== 'undefined' ? `${window.location.protocol}${trimmed}` : `https:${trimmed}`;
    }
    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  } catch {
    return DEFAULT_NEWS_FALLBACK_IMAGE;
  }
}

export function getArticleReadTime(content?: string): number {
  if (!content) return 2;
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.ceil(words / 180));
}

export function formatNewsDate(dateString?: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function getCategoryLabel(category?: string): string {
  switch (category) {
    case 'breaking':
      return 'Breaking';
    case 'match':
      return 'Schedule & Match';
    case 'team':
      return 'Squads & Trades';
    case 'player':
      return 'Player Watch';
    case 'behind-the-scenes':
      return 'Inside Story';
    case 'inspiration':
      return 'Feature';
    default:
      return '2027 Outlook';
  }
}
