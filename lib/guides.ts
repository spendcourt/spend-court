export type GuideSection = { h: string; paras: string[]; list?: string[] };
export type Guide = {
  slug: string;
  kanji: string;
  title: string;
  description: string;
  updated: string;
  takeaways: string[];
  sections: GuideSection[];
  faq: { q: string; a: string }[];
  related: string[];
};

export const GUIDES: Guide[] = [
  {
    slug: "should-i-buy-it",
    kanji: "買",
    title: "Should I Buy It? A Decision Framework That Actually Works",
    description:
      "A practical framework for answering 'should I buy it?' — cost per use, the 72-hour test, opportunity cost, and letting strangers vote before you spend.",
    updated: "2026-12-25",
    takeaways: [
      "Most bad purchases fail one of four tests: need, frequency of use, total cost, or timing.",
      "Cost per use beats sticker price. A $300 item used 200 times is cheaper than a $40 item used twice.",
      "Waiting 72 hours removes most impulse pressure without removing genuinely good purchases.",
      "Writing your case down — item, price, reason, cheaper alternative — exposes weak justifications fast.",
      "An outside vote works because strangers have no reason to protect your feelings or your cart.",
    ],
    sections: [
      {
        h: "Why 'should I buy it?' is so hard to answer alone",
        paras: [
          "The question sounds simple, but the person asking it is the worst possible judge. You found the item, you imagined owning it, and your brain has already started spending the money. Psychologists call this the endowment effect: once we mentally own something, giving it up feels like a loss rather than a saving. Retailers know this, which is why carts, countdown timers, and 'only 2 left' warnings exist — they are designed to shorten the gap between wanting and paying, because that gap is where rational decisions live.",
          "A useful framework therefore does two things. First, it slows the decision down just enough for the emotional spike to fade. Second, it replaces vague feelings ('I deserve it', 'it's a good deal') with concrete numbers you can compare. The four tests below do both, and they take about five minutes. If an item passes all four, buy it without guilt. If it fails even one, that failure is usually the honest answer. This is the same logic behind [the cooling-off period rule](/guides/cooling-off-period-rule), which we cover in its own guide.",
        ],
      },
      {
        h: "Test 1: Is it a need, a want, or a mood?",
        paras: [
          "Needs are boring and specific: your shoes have a hole, your laptop battery dies in an hour, winter is coming and you own no coat. Wants are legitimate too — nobody should live on needs alone — but they should be admitted as wants, because wants compete with every other want for the same money. The dangerous third category is the mood purchase: buying to fix boredom, stress, loneliness, or a bad day at work. Mood purchases feel urgent and age terribly, because the mood passes and the object remains.",
          "A quick diagnostic: name the problem the item solves in one sentence, without mentioning the item itself. 'My feet get wet when it rains' is a problem. 'These limited-edition sneakers would look great' is not a problem, it is an advertisement you are running on yourself. If you cannot state the problem, you are probably shopping for a feeling. That does not automatically mean no — but it means the purchase belongs in an entertainment budget, judged against dinners, trips, and concerts, not against necessities. Our guide on [impulse buying psychology](/guides/how-to-stop-impulse-buying) explains why mood purchases spike at particular times of day.",
        ],
      },
      {
        h: "Test 2: Cost per use, not sticker price",
        paras: [
          "Divide the price by the number of times you will realistically use the item in its life. A $240 pair of boots worn 120 times costs $2 per wear. A $60 novelty gadget used three times costs $20 per use. Suddenly the 'expensive' item is the bargain and the 'cheap' one is the waste. Be brutally honest about frequency: use your past behaviour, not your aspirational self. If you went to the gym four times last year, the home treadmill's cost per use is not low, whatever the sale price says.",
          "Cost per use also handles quality. Cheap versions of frequently used things — shoes, mattresses, cookware, a work laptop — often cost more over time because they are replaced sooner and perform worse every day in between. The reverse is true for rare-use items: renting, borrowing, or buying the basic version usually wins. When you [file a case on Spend Court](/) you are asked for the price and your plea; voters instinctively apply cost-per-use reasoning, and their reasons often surface the usage estimate you were avoiding.",
        ],
        list: [
          "Daily-use items: buy quality, optimise cost per use.",
          "Weekly-use items: mid-range is usually the sweet spot.",
          "Monthly or rarer: rent, borrow, or buy used first.",
          "One-time use: almost never buy new.",
        ],
      },
      {
        h: "Test 3: Total cost, including the costs nobody mentions",
        paras: [
          "The price tag is the entry fee, not the total. A cheap printer drinks expensive ink. A car brings insurance, fuel, parking, and repairs. A puppy is a fifteen-year subscription. Even small items carry costs: storage space, cleaning, maintenance, accessories, and the mental overhead of owning one more thing. Before buying, list every cost the item will generate in its first year and add it to the price. If that number changes your feelings, your feelings were based on incomplete information.",
          "There is also opportunity cost: money spent here cannot be spent elsewhere. $500 is not just $500 — it is also a weekend trip, a month of groceries, or a meaningful chunk of an emergency fund. Naming the alternative out loud ('this jacket, or the train tickets to see my friend') makes the trade-off real. This is exactly why Spend Court asks for a cheaper alternative when you file a case: forcing yourself to name one alternative breaks the tunnel vision that makes the first option feel inevitable.",
        ],
      },
      {
        h: "Test 4: Timing — would you buy it next month at full price?",
        paras: [
          "Sales create artificial deadlines. Ask instead: if this item were full price and available any time, would I still buy it next month? If yes, the purchase is probably real and the discount is a bonus. If no, you are not buying the item, you are buying the discount — and a discount on something you do not need is not a saving, it is spending with extra steps. Genuinely good purchases survive delay; that is the entire premise of [the 30-day no-buy challenge](/guides/no-buy-challenge-30-days).",
          "Timing also includes your own finances. The same purchase can be sensible after payday with savings intact and reckless on a credit card balance at 20% interest. A simple guardrail: if buying it means carrying a card balance, the true price includes interest, and almost no consumer item is worth financing at credit-card rates. Wait, save, then buy — the item will almost certainly still exist, and so will your money.",
        ],
      },
      {
        h: "The five-minute written case",
        paras: [
          "Writing is the cheapest decision tool available. Before any purchase over your personal threshold — pick a number, say $50 or $100 — write four lines: what it is, what it costs in total, why you want it, and what the cheaper alternative is. Weak purchases collapse at the 'why' line, where 'because it's on sale' and 'because I had a bad week' look as thin on paper as they are. Strong purchases get stronger, because the reasons hold up.",
          "This written case is literally the Spend Court format. You [post the item, price, plea, and alternative](/), and strangers vote ○ APPROVE or × REJECT with reasons over six hours. The six-hour window is deliberate: long enough for the impulse to cool and for votes to arrive, short enough that a genuinely time-sensitive purchase is not ruined. Ties go to your wallet. Whether you use the site or a notebook, the act of stating your case to an audience — even an imaginary one — is what does the work.",
        ],
      },
      {
        h: "When the answer is clearly yes",
        paras: [
          "This framework is not an argument for never buying anything. Under-buying has costs too: the worn-out shoes that hurt your knees, the slow laptop that wastes an hour a day, the trip you keep postponing until the people you wanted to travel with have moved on. If an item solves a real problem, will be used often, fits your budget in total, and still appeals after a wait, buy it and enjoy it fully. Guilt-free spending on the right things is the goal; the framework exists to protect that, not to replace it with permanent abstinence.",
          "Notice, too, that experiences often pass these tests better than objects. A cooking class, a train journey, a concert with a friend: high use in memory, no storage cost, no maintenance. Our guide to [travel spending decisions](/guides/travel-spending-decisions) applies the same four tests to flights, hotels, and upgrades, where the numbers get bigger and the marketing gets louder.",
        ],
      },
      {
        h: "How Spend Court fits in",
        paras: [
          "Spend Court turns this framework into a habit with an audience. Filing a case forces the written step. The six-hour vote enforces the cooling-off step. Strangers supply the outside perspective that friends, as we explain in [strangers vs friends advice](/guides/strangers-vs-friends-advice), often cannot give honestly. And the verdict — approved or rejected, with reasons you can read — gives you a decision you can accept either way, because you watched it being made fairly.",
          "You do not need an account to vote, and filing a case takes under a minute. Demo cases on the site are labelled DEMO so you can see the format without fake activity. Next time you are hovering over a checkout button asking 'should I buy it?', [file the case](/) instead and let the court decide. Your wallet keeps the money either way until the verdict arrives — and that pause alone is worth more than most discounts.",
        ],
      },
    ],
    faq: [
      {
        q: "What is a good rule for deciding whether to buy something?",
        a: "Use four tests: state the problem it solves, calculate cost per use, add up the total first-year cost including accessories and maintenance, and check whether you would still buy it next month at full price. Passing all four is a reliable yes; failing one is usually a no.",
      },
      {
        q: "How long should I wait before buying something I want?",
        a: "72 hours works for most purchases. For expensive items, 30 days is better. Genuinely good purchases survive the wait; impulse purchases usually do not, which is the point.",
      },
      {
        q: "Is cost per use a reliable way to judge a purchase?",
        a: "Yes, if your usage estimate is honest. Base it on your past behaviour, not your intentions. A $300 item used 200 times ($1.50 per use) beats a $40 item used twice ($20 per use).",
      },
      {
        q: "Can strangers really help me decide what to buy?",
        a: "Strangers have no social reason to spare your feelings and no stake in your purchase, so their reasons tend to be blunter and more practical. On Spend Court they must give a reason with every vote, and the verdict arrives in 6 hours.",
      },
    ],
    related: ["cooling-off-period-rule", "how-to-stop-impulse-buying", "strangers-vs-friends-advice"],
  },
  {
    slug: "how-to-stop-impulse-buying",
    kanji: "衝",
    title: "How to Stop Impulse Buying: The Psychology and the Fixes",
    description:
      "Why impulse buying happens — dopamine, friction, and design tricks — and practical ways to stop: cooling-off rules, wish lists, and stranger votes.",
    updated: "2026-12-25",
    takeaways: [
      "Impulse buying is driven by anticipation, not ownership: the dopamine peak is before you pay.",
      "Retailers remove friction on purpose; adding friction back is the most reliable defence.",
      "A written wish list with a waiting rule converts impulses into decisions.",
      "Tired, hungry, stressed, and late-night shopping produces the worst purchases.",
      "External accountability — a person or a public vote — beats willpower alone.",
    ],
    sections: [
      {
        h: "The purchase is the least exciting part",
        paras: [
          "Brain-imaging studies of shopping consistently show that the reward response peaks during anticipation — browsing, imagining, adding to cart — and drops after purchase. That is why the package arriving often feels flat compared with the thrill of ordering it, and why the cycle repeats: you are not really buying objects, you are buying the feeling of almost owning them. Understanding this reframes the problem. If the pleasure is in the anticipation, you can get most of it for free by browsing, wish-listing, and imagining — and then simply not completing the transaction.",
          "This also explains buyer's remorse so precisely. The emotional reward was front-loaded; the costs — money gone, space taken, guilt — arrive afterwards, when the dopamine has left. Any system that inserts time between anticipation and payment lets you keep the enjoyable part and skip the regret. That is the logic of [the cooling-off period rule](/guides/cooling-off-period-rule) and of Spend Court's six-hour verdict window alike.",
        ],
      },
      {
        h: "Friction was removed on purpose",
        paras: [
          "One-click checkout, saved cards, buy-now-pay-later, free returns, and same-day delivery share one goal: minimise the seconds in which you might reconsider. Every removed step was a moment where your rational brain could intervene. The counter-strategy is to reintroduce friction deliberately. Remove saved payment details so buying requires finding your card. Log out of shopping apps. Delete the apps that trigger you most and use the website, where checkout is slower. Turn off sale notifications, which exist purely to manufacture urgency in your pocket.",
          "Friction works because impulses are short-lived. The urge to buy a specific item typically peaks and fades within minutes to hours if it is not fed. You do not need to win an argument with yourself forever; you need to delay the transaction until the urge passes. Even a ten-minute delay — make tea, walk around the block, [file the purchase as a case](/) and read the first votes — changes outcomes measurably in everyday life, if not in controlled trials.",
        ],
        list: [
          "Remove saved cards from browsers and shopping apps.",
          "Unsubscribe from sale emails; mute shopping notifications.",
          "Keep a 72-hour wish list instead of a cart.",
          "Shop from a list, never from a feed, when you actually need something.",
        ],
      },
      {
        h: "Your state matters more than the product",
        paras: [
          "Impulse purchases cluster in predictable states: tired, hungry, stressed, bored, lonely, celebrating, or scrolling late at night. Self-control is a depletable resource across a day of decisions, which is why evening shopping is so dangerous — you are making spending decisions with the weakest version of your judgement. Alcohol, obviously, makes it worse. So does a bad day at work, when buying feels like compensation you have earned.",
          "The practical fix is a personal curfew and a state check. No non-essential purchases after, say, 10 p.m. No purchases in the hour after bad news. If you notice you are shopping to change how you feel, name the feeling first and treat that directly: food, rest, a walk, a message to a friend. The item was never going to fix the state; it was only going to invoice you for it. Our [should-I-buy-it framework](/guides/should-i-buy-it) includes this mood test as its first step.",
        ],
      },
      {
        h: "The wish list method",
        paras: [
          "A wish list is not a shopping list; it is a cooling rack. When you want something, write it down with the date and price instead of buying it. Review the list weekly. Most entries will embarrass you within days — you will not remember why you wanted them. The survivors, items you still want after two or three weeks, are real candidates, and buying them then feels calm rather than compulsive. This single habit converts impulse buying into deliberate buying without any sense of deprivation, because nothing is forbidden, only delayed.",
          "Make the list visible and the cart invisible. Keep the wish list in your notes app; empty online carts immediately so they do not sit there radiating unfinished business. Retailers email you about abandoned carts precisely because an open cart feels like an incomplete task. Closing the loop by moving the item to your own list, on your own terms, removes that pressure. For a stricter reset, combine the wish list with a [30-day no-buy challenge](/guides/no-buy-challenge-30-days).",
        ],
      },
      {
        h: "Social proof, scarcity, and other design tricks",
        paras: [
          "Modern product pages are persuasion machines. 'Only 3 left' may mean three left at that price, in that warehouse, or nothing at all. Countdown timers often reset. Review counts are gamed, star ratings inflated, and 'people also bought' sections exist to expand your basket, not to help you. Influencer hauls are advertisements wearing the costume of friendship. None of this makes the products bad; it means the environment is adversarial, and your defences should be procedural rather than emotional.",
          "Procedures beat persuasion. Decide your budget and criteria before opening the app. Compare the cheaper alternative every time — Spend Court literally requires you to name one when you [file a case](/). Read the one-star reviews first; they describe failure modes, while five-star reviews often describe delivery speed. And treat any deadline shorter than your cooling-off period as a reason to walk away, not to hurry: a seller who will not let you think is telling you what thinking would conclude.",
        ],
      },
      {
        h: "Accountability beats willpower",
        paras: [
          "Willpower is unreliable precisely when you need it most, so outsource the checkpoint. Tell a friend your rule and report breaches. Or use a public mechanism: on Spend Court, your purchase becomes a case, strangers vote ○ APPROVE or × REJECT, and every vote requires a written reason. Knowing that strangers will read your justification changes the justification you write — weak reasons get edited out before they are even submitted, which means many impulse purchases die at the drafting stage.",
          "There is a reason the original Chinese mini-program this idea comes from grew so fast: people discovered that strangers are more honest than friends. Friends say 'treat yourself'; strangers ask why you need a third pair of headphones. We explore that dynamic in [strangers vs friends advice](/guides/strangers-vs-friends-advice). The verdict is advisory — nobody controls your wallet — but the pause plus the audience is usually enough.",
        ],
      },
      {
        h: "If impulse buying is hurting you",
        paras: [
          "For most people impulse buying is a habit, not a disorder, and friction plus delay fixes it. But if you are hiding purchases, borrowing to shop, or feeling genuine distress and loss of control, treat it seriously: talk to your bank about spending blocks, consider a trusted person holding you accountable, and look for local debt or behavioural support services. There is no shame in it; the entire retail industry is engineered against your self-control, and some people are more vulnerable to that engineering than others.",
          "Start small either way. Pick one defence this week — remove saved cards, start the wish list, or [file your next temptation as a case](/) instead of checking out. Measure success by purchases avoided, not by perfection. Every impulse that fades during a delay is money that stays available for things you actually chose, which is the whole point.",
        ],
      },
    ],
    faq: [
      {
        q: "Why do I impulse buy even when I know I shouldn't?",
        a: "Because the reward is in anticipation, not ownership, and retailers remove every pause between wanting and paying. Tiredness, stress, and late-night scrolling weaken self-control further. Adding friction and delay is more effective than relying on willpower.",
      },
      {
        q: "What is the fastest way to stop an impulse purchase?",
        a: "Delay it. Put the item on a dated wish list, close the tab, and wait 72 hours. Most urges fade within hours; items you still want after three days are deliberate purchases, not impulses.",
      },
      {
        q: "Does deleting shopping apps help?",
        a: "Yes. Apps are optimised for frictionless, notification-driven buying. Using websites instead, removing saved cards, and muting sale alerts reintroduce the pauses where rational decisions happen.",
      },
      {
        q: "How does a stranger vote stop impulse buying?",
        a: "Filing a case forces you to write your reason, the six-hour window enforces a cooling-off period, and strangers give blunt reasons friends won't. The verdict is advisory, but the pause and audience usually break the impulse.",
      },
    ],
    related: ["should-i-buy-it", "cooling-off-period-rule", "no-buy-challenge-30-days"],
  },
  {
    slug: "no-buy-challenge-30-days",
    kanji: "禁",
    title: "The 30-Day No-Buy Challenge: Rules, Exceptions, and What Happens",
    description:
      "How to run a 30-day no-buy challenge that works: set your rules, allowed exceptions, wish-list method, and how to handle temptations and slip-ups.",
    updated: "2026-12-25",
    takeaways: [
      "A no-buy month works because it replaces daily decisions with one decision made in advance.",
      "Define allowed categories (food, bills, replacements) before day one; ambiguity is where challenges die.",
      "Keep a dated wish list — most items will not survive 30 days of wanting.",
      "Slip-ups are data, not failure. Note the trigger and continue.",
      "The real prize is not the money saved; it is learning which purchases you never miss.",
    ],
    sections: [
      {
        h: "What a no-buy challenge actually is",
        paras: [
          "A no-buy challenge is a fixed period — 30 days is the classic length — during which you buy nothing beyond agreed essentials. It is not a vow of poverty and it is not forever. Its power comes from removing negotiation. Normally every tempting item triggers an internal debate you sometimes lose. During a no-buy month the answer is pre-decided, so temptation has nothing to argue with. People consistently report that the wanting itself quiets down after the first week, once the brain learns that browsing no longer leads to buying.",
          "Thirty days is long enough to cover a full pay cycle, several weekends, at least one stressful week, and one social occasion where spending is expected — all the situations that normally produce purchases. It is short enough to feel achievable. Shorter versions, like a no-buy week, are a fine warm-up, but they end before the interesting part: the moment you realise how many 'needs' were actually habits. If 30 days sounds impossible, that is diagnostic information, not a reason to avoid it.",
        ],
      },
      {
        h: "Set the rules before day one",
        paras: [
          "Write your rules down, specifically. Allowed: groceries, rent, bills, transport, medicine, and genuine replacements for broken essentials. Not allowed: clothes, gadgets, homeware, takeaway upgrades, sale items, 'small' treats that add up. Decide the grey zones in advance — gifts for others, work expenses, social meals — because grey zones encountered mid-challenge will be resolved by the part of you that wants to shop. A rule written on day zero, when you are calm, outranks a rationalisation invented on day twelve.",
          "Also decide what happens to the money. A challenge with a destination — a debt payment, an emergency fund, a trip — is far easier to sustain than abstract saving, because every resisted purchase visibly moves a number you care about. Track the running total of money not spent; it becomes a score you do not want to break. This is the same psychology as a streak, applied to your bank account instead of an app.",
        ],
        list: [
          "Allowed: food at home, bills, transport, health, true replacements.",
          "Banned: clothes, tech, decor, beauty, hobby gear, sale 'bargains'.",
          "Decide in advance: eating out, gifts, subscriptions, travel bookings.",
          "Name the destination for the money you save.",
        ],
      },
      {
        h: "The wish list is the safety valve",
        paras: [
          "Nothing is forbidden forever; it is postponed. Every item you want during the month goes on a dated wish list with its price. This matters because a flat 'no' creates rebellion, while 'not yet, write it down' satisfies the part of you that fears losing the opportunity. At the end of 30 days, review the list with the [should-I-buy-it framework](/guides/should-i-buy-it). Typically most entries look pointless, a few look reasonable, and one or two are genuinely worth buying — now with money you actually have.",
          "The wish list also generates your personal data. You will see your trigger categories in black and white: perhaps it is kitchen gadgets, or shoes, or in-game purchases, or late-night food delivery. That pattern is worth more than the month's savings, because it tells you where your permanent defences — friction, app deletion, a [cooling-off rule](/guides/cooling-off-period-rule) — should be installed after the challenge ends.",
        ],
      },
      {
        h: "Week by week: what to expect",
        paras: [
          "Week one is the hardest. You will reach for shopping apps out of pure habit, notice every sale email, and feel oddly deprived by rules you chose yourself. This is withdrawal from a cue-reward loop, and it passes. Delete or log out of the worst apps, unsubscribe from marketing email, and fill the browsing slot with something else — a walk, a book, cooking from what you already own. Many people discover their pantry and wardrobe contain far more than they remembered.",
          "Weeks two and three usually feel surprisingly good. Money accumulates, the wish list grows but the urgency shrinks, and you start using things you already own with more attention. Week four brings a different temptation: 'I've been so good, I deserve a reward purchase.' That is the old pattern wearing a medal. Decide your end-of-challenge reward in advance, keep it modest and experiential, and let the wish-list review — not euphoria — decide any bigger purchase.",
        ],
      },
      {
        h: "Social life, gifts, and other people's spending",
        paras: [
          "The challenge is yours; do not impose it on friends or family, and do not become unbearable about it. Decide beforehand how you will handle meals out and group activities: perhaps one social meal a week is allowed, or you suggest free alternatives — a walk, a picnic, cooking together. People are usually more supportive than expected when you frame it as a one-month experiment rather than a judgement of their habits. Birthdays and obligations you knew about should be budgeted as exceptions, not treated as ambushes.",
          "Travel deserves its own rule because bookings are large and time-sensitive. Many people run a no-buy month for everyday spending while keeping a separate, pre-planned travel budget — that is legitimate, as long as it is decided in advance. Our guide to [travel spending decisions](/guides/travel-spending-decisions) covers how to judge flights and upgrades when you do spend. What breaks challenges is not a planned exception; it is an unplanned one reclassified after the fact.",
        ],
      },
      {
        h: "Slip-ups: the correct response",
        paras: [
          "Most people slip at least once. The correct response is to write down what happened — item, price, trigger, time of day, emotional state — and continue the next morning. The incorrect response is the 'what-the-hell effect': declaring the month ruined and bingeing. A challenge with one slip and 29 good days is a success by any honest accounting. The slip log is also your best data: it shows exactly which situation your rules failed to cover, so you can patch the rule rather than blame your character.",
          "If you slip repeatedly in the same category, shrink the challenge rather than abandoning it: a no-buy month for clothes only, or for food delivery only. Targeted challenges still build the core skill — noticing an urge, delaying it, and watching it fade — which is the entire mechanism behind [stopping impulse buying](/guides/how-to-stop-impulse-buying) in general.",
        ],
      },
      {
        h: "After day 30: keeping the gains",
        paras: [
          "Do not celebrate by buying the whole wish list. Review it cold, apply cost-per-use and total-cost tests, and buy at most the top item or two if they still make sense. Then convert the temporary rules into permanent light-touch ones: a 72-hour cooling-off period for non-essentials, a monthly discretionary budget, one no-buy week per quarter. The goal was never permanent abstinence; it was recalibrating your sense of normal spending, which drifts upward silently if never challenged.",
          "And keep an accountability tool for the big temptations. When an item survives your wish list and still calls to you, [file it as a case on Spend Court](/) and let strangers vote with reasons. A month of no-buy discipline plus an outside verdict on the survivors is about as close to a foolproof spending system as exists — and it costs nothing, which is very much in the spirit of the challenge.",
        ],
      },
    ],
    faq: [
      {
        q: "What are the rules of a 30-day no-buy challenge?",
        a: "For 30 days you buy only agreed essentials — groceries, bills, transport, health, genuine replacements — and nothing else. Write the rules and exceptions down before day one, keep a dated wish list for everything you want, and decide where the saved money goes.",
      },
      {
        q: "What if I slip up during a no-buy month?",
        a: "Log the item, price, and trigger, then continue. One slip does not ruin the month; abandoning the challenge after a slip does. The slip log shows which rule needs patching.",
      },
      {
        q: "How much money does a no-buy challenge save?",
        a: "It varies, but people are usually surprised: the wish list total at day 30 shows exactly what would have been spent. The bigger gain is learning which purchases you never miss, which lowers spending permanently.",
      },
      {
        q: "Can I do a no-buy challenge if I have a trip planned?",
        a: "Yes — decide in advance whether travel is a separate pre-planned budget or paused for the month. Planned exceptions are fine; unplanned ones reclassified afterwards are what break challenges.",
      },
    ],
    related: ["how-to-stop-impulse-buying", "cooling-off-period-rule", "should-i-buy-it"],
  },
  {
    slug: "cooling-off-period-rule",
    kanji: "待",
    title: "The Cooling-Off Period Rule: 24 Hours, 72 Hours, or 30 Days?",
    description:
      "How long should you wait before buying? The cooling-off period rule explained — 24h, 72h, and 30-day versions, by price, with a simple system to follow.",
    updated: "2026-12-25",
    takeaways: [
      "A cooling-off period is a mandatory wait between wanting and buying; it is the single most effective anti-impulse rule.",
      "24 hours suits small purchases, 72 hours is the best default, 30 days is for expensive items.",
      "Scale the wait to the price: roughly one day per $100 is a workable formula.",
      "Sales that expire before your wait ends are a reason to walk away, not to hurry.",
      "Spend Court's 6-hour verdict is a short cooling-off period with an audience attached.",
    ],
    sections: [
      {
        h: "Why waiting works when willpower doesn't",
        paras: [
          "Desire is not stable. The intensity you feel in front of a product page is a peak, manufactured by imagery, scarcity claims, and your own imagination of ownership. Peaks decay. A cooling-off period simply refuses to make a permanent financial decision at a temporary emotional maximum. You are not saying no; you are saying 'ask me again when I am calm' — and calm-you is a much better financial advisor than excited-you, because calm-you remembers your budget, your existing possessions, and your other goals.",
          "Waiting also creates information. During the delay you may find the item cheaper elsewhere, discover you already own something similar, read the one-star reviews, or notice the urge was really about stress or boredom. Each of those discoveries is free money. Retailers understand this perfectly, which is why every design choice in e-commerce — one-click checkout, expiring carts, flash sales — exists to deny you the wait. Insisting on it is the counter-move, as we detail in [how to stop impulse buying](/guides/how-to-stop-impulse-buying).",
        ],
      },
      {
        h: "The 24-hour rule: small purchases",
        paras: [
          "For everyday temptations — a gadget, a book, a kitchen tool, takeaway upgrades — 24 hours is enough. Sleep is the active ingredient: a desire that survives a night and a normal morning routine is meaningfully different from one that existed only during an evening scroll. Put the item on a wish list with tomorrow's date, close the tab, and revisit it at a set time, not whenever the urge resurfaces. Most 24-hour items are never bought, and almost none are missed.",
          "The 24-hour rule fails when it is applied to big purchases, because a day is not enough for a large desire to decay or for research to happen. It also fails when 'waiting' means staring at the product page and reading reviews for an hour — that is feeding the anticipation, not cooling it. Write it down, leave, and let the item compete for your attention against your actual life. If it cannot, it was never important.",
        ],
      },
      {
        h: "The 72-hour rule: the best default",
        paras: [
          "Three days is the sweet spot for most non-essential purchases. It spans different moods, a workday and possibly a weekend, and enough time to check prices, measure the space it would occupy, and ask whether you own something that already does the job. People who adopt a blanket 72-hour rule for anything over a threshold like $50 typically find their discretionary spending drops sharply without any feeling of deprivation, because genuinely wanted items still get bought — just three days later and with full consent from their calmer self.",
          "Make the rule mechanical: item, price, and date go on the wish list; purchase is allowed only after the date passes and only if you still actively want it at review time. Do not set a reminder to buy; set a reminder to reconsider. That small framing difference matters, because a buy-reminder rekindles the urge on schedule, while a review-reminder invites judgement. Pair the review with the four tests in [should I buy it?](/guides/should-i-buy-it) and the decision makes itself.",
        ],
        list: [
          "Under your threshold: buy freely, no guilt.",
          "Over threshold: 72 hours on the wish list first.",
          "Still want it at review? Apply cost-per-use and total-cost tests.",
          "Bought it? Enjoy it — the process already did its job.",
        ],
      },
      {
        h: "The 30-day rule: expensive items",
        paras: [
          "For purchases that would hurt if wrong — electronics, furniture, a bike, a course, anything over a few hundred — 30 days is appropriate. A month exposes the desire to a full pay cycle and to the reality of your other commitments. It also gives time to save the money in advance, so the purchase never touches credit. If the item is still wanted after 30 days and the cash is set aside, buying it is a planned decision, and planned decisions are rarely regretted.",
          "A useful formula is one day of waiting per $100 of price, capped at 30 days: a $300 item waits three days, a $1,500 item waits two weeks, anything larger waits a month. Scale it to your income — the point is proportionality, so that the scrutiny matches the stakes. For the extreme version of this discipline, see the [30-day no-buy challenge](/guides/no-buy-challenge-30-days), which applies the wait to everything at once.",
        ],
      },
      {
        h: "'But the sale ends tonight'",
        paras: [
          "This is the objection every cooling-off rule must survive, so decide your answer now: a discount that requires abandoning your rule is not a discount, it is a trap with a percentage sign. Ask what the item costs at its normal price and whether you would buy it then. If not, the sale price is irrelevant — you are being paid in imaginary savings to spend real money. Genuine bargains on things you already planned to buy do exist; the test is whether the item was on your list before the sale appeared.",
          "Notice how often 'final' sales return. Retail pricing is cyclical, and the same discount typically reappears within weeks. The one time it does not, you have lost the opportunity to buy something you were unsure about — a trivial loss compared with the many bad purchases the rule prevented. Keeping a short log of 'sales I skipped and never regretted' builds the confidence to skip the next one.",
        ],
      },
      {
        h: "Exceptions that are actually exceptions",
        paras: [
          "Cooling-off rules need honest exceptions or they collapse at the first emergency. Replacements for broken essentials — the dead fridge, the burst pipe, the phone that will not charge — should be bought promptly and well, not delayed into greater cost. Time-sensitive travel can qualify when prices genuinely rise and the trip itself is already decided; our [travel spending guide](/guides/travel-spending-decisions) separates decided trips from impulse bookings. Gifts with fixed dates can be planned around the rule by shopping earlier.",
          "The test for an exception is whether delay itself causes real harm or real cost, not whether delay feels uncomfortable. Discomfort is the rule working. Write your exceptions down alongside the rule, in advance, so that mid-temptation you are consulting a document rather than negotiating with a salesperson in your own head.",
        ],
      },
      {
        h: "A six-hour cooling-off period, with witnesses",
        paras: [
          "Spend Court compresses the cooling-off idea into six hours and adds an audience. You [file the case](/) — item, price, your plea, the cheaper alternative — and strangers vote ○ APPROVE or × REJECT, each vote requiring a written reason. Six hours is long enough for an evening impulse to fade and short enough for a same-day decision. The reasons are the real product: they say the things your calm self would say, in blunter language, before the money is gone.",
          "Use the full system together: 72 hours for ordinary temptations, 30 days for big ones, and a Spend Court case whenever you want a verdict with witnesses. Waiting is not the opposite of enjoying money. It is how you make sure the enjoyment is real, chosen, and still there after the package arrives.",
        ],
      },
    ],
    faq: [
      {
        q: "How long should a cooling-off period be before buying?",
        a: "24 hours for small items, 72 hours as the default for anything over your threshold (for example $50), and 30 days for expensive purchases. A simple formula is one day per $100, capped at 30 days.",
      },
      {
        q: "What if the sale ends before my cooling-off period?",
        a: "Let it end. If you would not buy the item at full price, the discount is not a saving. Sales usually return within weeks, and skipping one unsure purchase is a small loss compared with the bad buys the rule prevents.",
      },
      {
        q: "Does a cooling-off period really reduce spending?",
        a: "Yes, because desire peaks at the product page and decays with time and sleep. Most wish-list items are never bought after the wait, and the ones that are bought are chosen calmly, so regret drops too.",
      },
      {
        q: "Are there purchases I shouldn't delay?",
        a: "Replacements for broken essentials and genuinely time-sensitive, already-decided travel. Decide your exceptions in advance; delay causing real harm is an exception, delay causing discomfort is the rule working.",
      },
    ],
    related: ["should-i-buy-it", "no-buy-challenge-30-days", "how-to-stop-impulse-buying"],
  },
  {
    slug: "travel-spending-decisions",
    kanji: "旅",
    title: "Travel Spending Decisions: Flights, Hotels, and Upgrades Worth It",
    description:
      "How to decide travel spending: cheap flights vs convenient ones, hotel upgrades, lounge passes, and experiences — with cost-per-memory thinking.",
    updated: "2026-12-25",
    takeaways: [
      "Judge travel spending by cost per memory and cost per hour of trip saved, not by sticker price alone.",
      "The cheapest flight is often expensive once transfers, baggage, and lost days are counted.",
      "Spend on location and sleep quality before room size and star ratings.",
      "Experiences usually beat objects; upgrades usually beat souvenirs.",
      "Decide the trip first, then the spending — never let a fare deal invent a trip you didn't want.",
    ],
    sections: [
      {
        h: "Decide the trip before the deal",
        paras: [
          "Travel marketing runs in reverse: a cheap fare appears, and suddenly you are planning a trip to a city you had never considered, on dates you did not choose, to save money you were not going to spend. Sometimes that is genuinely delightful — flexible travellers find real bargains this way. But be honest about which mode you are in. If the destination was already on your list, a deal is a saving. If the deal invented the trip, the entire cost is new spending wearing a discount costume, the same trap described in [the cooling-off period rule](/guides/cooling-off-period-rule).",
          "A cleaner order of operations: choose where and roughly when, set a total trip budget, then hunt for value inside that frame. The budget should be total — transport, bed, food, activities, insurance, and the spending at home you will not do while away. Trips feel expensive in retrospect when only the flight was budgeted and everything else arrived as a surprise. Naming the total in advance turns each later decision into a trade-off inside a fixed sum, which is much easier to judge.",
        ],
      },
      {
        h: "Flights: the true price of cheap",
        paras: [
          "Compare door to door, not airport to airport. A fare that is $60 cheaper but lands at a distant airport at midnight, requiring a $45 taxi and costing you the first evening, is not cheaper. Add baggage fees, seat selection if you care, transfers at both ends, and the value of your time: an extra four hours of travel each way is eight hours of a short trip spent in transit. For a weekend break, convenience is often the best-value purchase available; for a three-week trip, the calculus flips and cheap-and-slow wins.",
          "Departure time matters as much as duration. A 6 a.m. flight may require a 3 a.m. alarm and an expensive pre-dawn taxi, and it writes off the arrival day to exhaustion. Sometimes the midday flight at $40 more buys you a full extra day of holiday. Think in cost per usable day of trip: total cost divided by days you are actually awake and present. That single metric resolves most flight dilemmas, and it is the travel version of cost per use from [our buying framework](/guides/should-i-buy-it).",
        ],
        list: [
          "Add baggage, transfers, and airport food to every fare before comparing.",
          "Price your time: hours saved × what an hour of holiday is worth to you.",
          "Check arrival time against check-in, last trains, and your energy.",
          "Flexible dates beat flexible destinations for most people's savings.",
        ],
      },
      {
        h: "Hotels: location and sleep beat stars",
        paras: [
          "The two things a hotel actually sells are position and rest. A modest room in the neighbourhood you came to explore beats a luxurious room forty minutes away, because you will pay the difference back in transport fares, travel time, and missed evenings. Similarly, a quiet room with a good bed and blackout curtains outperforms a larger room on a noisy road. Star ratings measure facilities — pools, spas, conference rooms — that short-stay guests rarely use. Read recent reviews for the words 'quiet', 'clean', and 'walkable' instead.",
          "Upgrades deserve a case-by-case verdict. A sea-view or high-floor upgrade you will enjoy every morning may be worth more than the fancy dinner it costs the same as. A suite upgrade for a trip where you only sleep in the room is money converted into square metres nobody experiences. Ask the cost-per-use question: how many waking hours will I spend enjoying this specific upgrade? If the answer is small, downgrade the room and upgrade an experience instead.",
        ],
      },
      {
        h: "Lounges, fast tracks, and small luxuries",
        paras: [
          "Airport lounge passes, priority boarding, extra legroom, and fast-track security are all purchases of comfort and time in small units. Judge them by duration: a lounge pass on a one-hour layover is poor value; on a five-hour layover with food, drink, wifi, and a shower included, it can be cheaper than the terminal alternatives and far more pleasant. Extra legroom on a two-hour flight is a treat; on a twelve-hour overnight flight it is sleep, and sleep is the first day of your trip.",
          "These micro-decisions are perfect Spend Court cases, because they are concrete, priced, and genuinely debatable. 'Lounge pass, $45, four-hour layover' will attract reasons on both sides that surface considerations you had not thought of. [File the case](/) before the trip, when you are calm, rather than at the airport, when you are tired and the marketing is loudest. That timing difference is the whole game, as [impulse buying psychology](/guides/how-to-stop-impulse-buying) explains.",
        ],
      },
      {
        h: "Experiences vs objects, on the road",
        paras: [
          "Travel spending has one great advantage over everyday spending: experiences age well in memory. The cooking class, the sunrise hike, the small boat to an island — these compound into stories, while souvenirs mostly compound into storage. That does not mean buying nothing; it means applying a higher bar to objects and a lower bar to participatory experiences, especially ones involving local people, skills you keep, or places you cannot easily return to. A $75 cooking class in Bangkok teaches a dish you will cook for years; a $75 ornament teaches you where your shelf ends.",
          "Beware the opposite trap: cramming every hour with paid activities until the trip becomes an expensive checklist. Free wandering, markets, parks, and sitting in a cafe watching a city happen are often the memories that survive. Budget for a few anchor experiences, leave space around them, and let some days be cheap. A trip with rhythm — splurge, wander, splurge, rest — feels richer than uniform medium spending, and usually costs less.",
        ],
      },
      {
        h: "The upgrade question, answered honestly",
        paras: [
          "Business class, the ryokan night, the beachfront room, the private tour: every trip contains one or two big-ticket temptations. The honest test has three parts. First, proportion: what share of the total trip budget is this one item, and what does it displace? Second, duration of enjoyment: minutes, hours, or days? Third, memory: will you still be glad in a year? An upgrade that is a modest share, enjoyed for days, and remembered for years is often worth it. One that eats a third of the budget for a four-hour feeling usually is not.",
          "This is exactly the kind of decision strangers judge well, because they have no romance about your trip and no fear of disappointing you. Post the upgrade as a case with the price and your plea, and read the reasons. If the court approves, enjoy it without guilt; if it rejects, you have saved real money and lost only a fantasy. Either way the decision was made deliberately, which is what [strangers vs friends advice](/guides/strangers-vs-friends-advice) is about.",
        ],
      },
      {
        h: "A simple travel spending system",
        paras: [
          "Put it together: decide destination and total budget first. Compare flights door-to-door with cost per usable day. Book location and sleep quality before stars. Reserve anchor experiences, leave free space, and treat souvenirs with suspicion. For any single item over your threshold — an upgrade, a tour, a special hotel — apply a short cooling-off period or [file a Spend Court case](/) and let the verdict decide within six hours.",
          "Travel is one of the best uses of money there is, which is precisely why it deserves deliberate decisions rather than either reckless splurging or joyless penny-pinching. Spend where it becomes memory, save where it only becomes stuff, and let strangers help you tell the difference before you pay.",
        ],
      },
    ],
    faq: [
      {
        q: "Is the cheapest flight usually the best value?",
        a: "Often not. Add baggage, airport transfers, arrival time, and lost holiday hours. Compare door-to-door cost and cost per usable day of the trip; a slightly dearer flight can buy you a full extra day.",
      },
      {
        q: "What should I spend more on when travelling?",
        a: "Location and sleep quality first, then participatory experiences you will remember. Room size, star ratings, and souvenirs usually deliver the least per dollar.",
      },
      {
        q: "Are airport lounge passes worth it?",
        a: "It depends on layover length. Under an hour, rarely. Over three or four hours, a pass that includes food, drink, wifi, and a shower can beat terminal prices and is far more comfortable.",
      },
      {
        q: "How do I decide if a travel upgrade is worth it?",
        a: "Check proportion of total trip budget, duration of enjoyment, and whether you will still be glad in a year. If unsure, file it as a Spend Court case and let strangers vote with reasons before you book.",
      },
    ],
    related: ["should-i-buy-it", "cooling-off-period-rule", "strangers-vs-friends-advice"],
  },
  {
    slug: "strangers-vs-friends-advice",
    kanji: "人",
    title: "Strangers vs Friends: Who Gives Honester Advice About Money?",
    description:
      "Friends say 'treat yourself'; strangers ask hard questions. Why anonymous advice is blunter, when to trust each, and how stranger voting works.",
    updated: "2026-12-25",
    takeaways: [
      "Friends protect the relationship; strangers protect the argument. For spending decisions, you want the argument tested.",
      "Politeness, envy, and shared habits all bias friendly financial advice.",
      "Anonymity removes social cost, so strangers state the obvious thing friends avoid.",
      "Strangers lack context about your life, so their verdict works best on concrete, priced decisions.",
      "The ideal system: write your case, get stranger reasons, then decide yourself.",
    ],
    sections: [
      {
        h: "The friend who always says yes",
        paras: [
          "Ask a friend whether you should buy something and you will usually hear some version of 'treat yourself, you deserve it.' This is not dishonesty; it is friendship doing its job. Your friend is optimising for your happiness in this conversation, not your bank balance next month. Saying 'no, that's a waste of money' risks an awkward moment, implies judgement of your taste and income, and gains your friend nothing. Saying yes costs them nothing and makes you smile. The incentives point one way, and advice follows incentives.",
          "There are subtler biases too. Friends who spend freely validate their own habits by endorsing yours. Friends who are struggling may encourage spending they cannot join, or discourage spending they envy. And friends share your blind spots: the same social circle, the same norms about what is 'normal' to spend on weddings, cars, or holidays. Asking inside the bubble rarely challenges the bubble. None of this makes friends bad advisors in general — it makes them structurally unreliable for one specific job: talking you out of a purchase.",
        ],
      },
      {
        h: "Why strangers are blunt",
        paras: [
          "A stranger has no relationship to protect, no future dinner to keep pleasant, and no stake in your decision. That absence of social cost is precisely what produces honesty. On Spend Court every vote must carry a written reason, and the reasons are strikingly practical: 'you already own two of these', 'that price is for the logo', 'rent one first and see if you use it'. These are the sentences friends think and swallow. The original Chinese mini-program behind this idea, where strangers vote on purchases, grew to hundreds of thousands of users largely on this discovery: people were hungry for advice without politeness.",
          "Anonymity also removes performance. You do not need to look successful, generous, or effortlessly wealthy in front of strangers, so you can state the real price and the real reason. And voters do not need to look kind. The result is a small, honest market of opinions about one concrete decision — which is exactly what a spending decision needs, and exactly what a group chat cannot provide.",
        ],
      },
      {
        h: "Where stranger advice fails",
        paras: [
          "Strangers know the case you wrote and nothing else. They do not know your income, your debts, your health, or that the 'frivolous' trip is to see a parent you have not visited in years. Their verdict is only as good as your filing: omit the context and you will get a confident answer to the wrong question. This is why the case format asks for the item, the price, your plea, and the cheaper alternative — structure forces the relevant facts into the open, where voters can actually use them.",
          "Crowds also have failure modes: pile-ons, jokes at the filer's expense, and voters projecting their own budgets onto yours. A verdict is advisory, not binding, and the reasons matter more than the tally. Read for the argument you had not considered, discount the ones that assume facts you did not state, and keep final authority. Used that way, stranger advice is a stress test for your reasoning, not a replacement for it. The same applies to the framework in [should I buy it?](/guides/should-i-buy-it): outside input works best on a decision you have already written down.",
        ],
      },
      {
        h: "When friends are the right advisors",
        paras: [
          "Friends win where context is everything: career moves, relationships, whether a purchase fits the person you are trying to become. A friend who knows you hate crowds can tell you the festival ticket is a mistake in a way no stranger can. Friends also provide accountability over time — they notice patterns, remember your goals, and can check in next month. And for genuinely large, life-shaping financial decisions, neither friends nor strangers suffice; that is what qualified, regulated financial advice is for.",
          "The division of labour is simple. Use friends for who you are, strangers for what it costs. A concrete, priced, one-off purchase — headphones, a hotel upgrade, a cooking class, a jacket — is stranger territory. A pattern, a value, or a life direction is friend territory. Mixing them up is how people end up with a group chat approving every purchase and nobody ever asking what it adds up to.",
        ],
      },
      {
        h: "The hidden benefit: writing for an audience",
        paras: [
          "Much of the value arrives before any vote is cast. Drafting your case for strangers forces honesty in a way private deliberation does not. You cannot write 'because it was on sale and I was bored' in a public plea without hearing how it sounds — so either the reason improves or the purchase dies in draft. This is the same mechanism as the written case in our buying framework, amplified by a real audience. Many impulse purchases never survive being described accurately.",
          "The six-hour window adds the second mechanism: delay. As [the cooling-off period rule](/guides/cooling-off-period-rule) explains, desire decays with time, and a verdict deadline gives the delay a shape — you are not just waiting, you are awaiting judgement, which is far easier to respect than an arbitrary timer. By the time the verdict arrives, the impulse has usually cooled enough that either answer feels acceptable.",
        ],
      },
      {
        h: "How to get good stranger advice",
        paras: [
          "File honestly and specifically. State the exact price, what you already own that is similar, how often you will use it, and the cheaper alternative you are considering. Mention the context that changes the answer — 'first trip in three years' or 'third pair this year' — because voters cannot weigh what they cannot see. Then read the reasons, especially the ones that annoy you; irritation often marks the argument you were avoiding. Demo cases on Spend Court are labelled DEMO, so you can study the format before filing your own.",
          "Finally, close the loop. If the court approves, buy it and enjoy it without second-guessing. If it rejects, let the item go and notice, a week later, whether you miss it. You almost never will — which teaches the deeper lesson behind [stopping impulse buying](/guides/how-to-stop-impulse-buying): most wanting is temporary, and a system that waits it out, with witnesses, quietly saves a fortune.",
        ],
      },
      {
        h: "Try the court",
        paras: [
          "Next time you are about to buy something and find yourself composing a justification, that is the signal. [File it as a case on Spend Court](/) instead: item, price, plea, alternative. Strangers vote ○ APPROVE or × REJECT with reasons, verdict in six hours, ties go to your wallet. No account is needed to vote, and filing takes under a minute.",
          "Your friends will still be there for the decisions that need context and care. For the purchase in front of you right now, you do not need kindness. You need one honest stranger to ask the obvious question — and a court full of them is waiting.",
          "There is a final, quieter benefit worth naming. Every case you file and every verdict you accept trains a habit of pausing before spending, and habits compound. After a few months of written cases and stranger reasons, you start hearing the court's questions in your own head at the checkout — what is the cost per use, what is the cheaper alternative, would I still want this in three days? At that point the external system has become internal, which is the real goal. The court is scaffolding; the judgement it builds is yours to keep, and it will save you money long after any single verdict is forgotten.",
        ],
      },
    ],
    faq: [
      {
        q: "Why do friends give bad spending advice?",
        a: "Because friendship optimises for harmony, not your bank balance. Saying 'treat yourself' costs a friend nothing and risks no awkwardness, while talking you out of a purchase can feel like judgement. Shared habits and blind spots add further bias.",
      },
      {
        q: "Why are strangers more honest about purchases?",
        a: "Strangers have no relationship to protect and no stake in your decision, so the social cost of bluntness is zero. With a written reason required for every vote, you get practical objections friends would swallow.",
      },
      {
        q: "When should I ask friends instead of strangers?",
        a: "When context is everything: life direction, values, patterns over time. Strangers are best for concrete, priced, one-off purchases. Large financial decisions need qualified professional advice, not either group.",
      },
      {
        q: "Is a stranger verdict binding?",
        a: "No. On Spend Court the verdict is advisory — nobody controls your wallet. The value is the written case, the six-hour cooling-off period, and the reasons, which together stress-test your decision before you pay.",
      },
    ],
    related: ["should-i-buy-it", "how-to-stop-impulse-buying", "travel-spending-decisions"],
  },
];

export const GUIDE_SLUGS = GUIDES.map((g) => g.slug);
export function getGuide(slug: string) {
  return GUIDES.find((g) => g.slug === slug);
}
