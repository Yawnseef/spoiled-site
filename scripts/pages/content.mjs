// Content for the help center, use-case pages, storage lists and "What's new" (built by scripts/build-pages.mjs).
//
// Rules (owner's SEO/GEO research, 2026-12-12):
//  - Answer first: every section starts with a 1-2 sentence answer under its heading.
//  - Only facts the site already states about the app (home page, Support, Privacy Policy) and catalog numbers.
//  - Statistics only with a named, checked source (`SOURCES`). Never invent a number or a quote.
//  - `expert` is an empty slot: fill it only with a real, named person, their credential and a source link.
//  - Bump `modified` when a page's text changes; it feeds the schema, the visible date and the sitemap.

export const SOURCES = {
  fdaWaste: { name: 'FDA: Food Loss and Waste', url: 'https://www.fda.gov/food/consumers/food-loss-and-waste' },
  foodkeeper: { name: 'USDA FoodKeeper (FoodSafety.gov)', url: 'https://www.foodsafety.gov/keep-food-safe/foodkeeper-app' },
  fdaStoring: { name: 'FDA: Are You Storing Food Safely?', url: 'https://www.fda.gov/consumers/consumer-updates/are-you-storing-food-safely' },
};

// CHECKED 2026-12-12 on the FDA page above (content current as of 2025-01-13).
export const STAT_WASTE = 'In the United States, food waste is estimated at between 30 and 40 percent of the food supply, about 133 billion pounds and $161 billion worth of food in 2010, according to the FDA.';

const FOOD_SAFETY = 'Storage times are estimates based on USDA FoodKeeper and FDA guidance. Always check the date on the package. When in doubt, throw it out.';

export const HELP = {
  slug: 'help', title: 'Spoiled Help Center: Scanning, Timers, Recipes and Subscriptions',
  h1: 'Spoiled help center',
  description: 'Answers to common questions about Spoiled: scanning receipts, freshness timers, reminders, rescue recipes, allergies, subscriptions and privacy.',
  lead: 'Quick answers about using Spoiled, the iPhone app that scans your grocery receipt and shows what to eat before it spoils. Still stuck? Email support@tryspoiled.com.',
  published: '2026-12-12', modified: '2026-12-15',
  groups: [
    { h2: 'Getting started', intro: 'How to add food to Spoiled and fix anything it reads wrong.', items: [
      ['What is Spoiled?', 'Spoiled is an iPhone app. Scan your grocery receipt and it fills in your fridge, freezer and pantry, shows what goes bad first, and picks a dinner that uses it up.'],
      ['How do I add food?', 'Take one photo of your grocery receipt when you get home, and every food goes in with its own timer. You can also add food by hand.'],
      ['A receipt was read wrong. How do I fix it?', 'Tap the food to fix its name, place or date. Freshness timers are estimates, so always check the date on the package.'],
      ['Scanning does not work. What can I try?', 'Lay the receipt flat in good light and fit the whole receipt in view. If scanning says it is paused or busy, wait a few minutes and try again, or add the food by hand.'],
      ['Which phones does Spoiled work on?', 'Spoiled is made for iPhone.'],
    ] },
    { h2: 'Freshness timers and reminders', intro: 'How the timers work, and how far you can trust them.', items: [
      ['How does Spoiled know when food goes bad?', 'Each food gets a timer based on USDA FoodKeeper and FDA storage guidance for where you keep it: fridge, freezer or pantry. A small tag shows the days it has left, and the foods to use first sit at the top.'],
      ['Are the dates guaranteed?', 'No. They are estimates. Food can spoil sooner if it was left out or kept too warm, so check the package date and your senses, and when in doubt, throw it out.'],
      ['Will Spoiled remind me?', 'Yes. Once a day, around dinner time, Spoiled tells you which food to use first and what to cook with it.'],
      ['Can I check a food without the app?', 'Yes. The free food storage guide on this site has an "Is it still good?" calculator on every food page, with no sign-up.'],
    ] },
    { h2: 'Recipes and shopping', intro: 'Rescue recipes, allergy filters and the restock list.', items: [
      ['What are rescue recipes?', 'Rescue recipes are dinners that use the foods closest to going bad, so you cook what you already bought before it turns.'],
      ['Can I keep allergens off my menu?', 'Yes. In setup you can choose eating plans and any of the 9 major allergens to keep off your menu. Spoiled uses these choices only to filter recipes, never for ads or analytics. Always read labels.'],
      ['How does the restock list work?', 'When you finish a food, like the milk, it lands in your restock list for your next shop.'],
    ] },
    { h2: 'Subscriptions', intro: 'Apple manages every Spoiled subscription, refund and restore.', items: [
      ['How do I cancel?', 'Apple manages subscriptions. On your iPhone open Settings, tap your name, tap Subscriptions, then pick Spoiled. Cancel at least 24 hours before the renewal date. Deleting the app does not cancel it.'],
      ['How do I get a refund?', 'Apple handles refunds. Go to reportaproblem.apple.com, sign in, and choose the purchase.'],
      ['How do I restore my subscription on a new phone?', 'Open the app, go to Settings and tap Restore purchases, using the same Apple Account you bought with.'],
    ] },
    { h2: 'Privacy', intro: 'What happens to your receipt photos and data.', items: [
      ['Do you keep my receipt photo?', 'No. Your receipt photo is read, then deleted. The Privacy Policy has the details.'],
      ['Does AI read my photos?', 'Only when you scan or import. Spoiled sends a photo, link or recipe to AI only then; tap Not now on the permission card or add food by hand instead, and email us to turn it off for your account.'],
      ['Do you sell my data?', 'No. Spoiled does not sell your data and does not track you across other companies’ apps or websites. The Privacy Policy has the details.'],
    ] },
  ],
};

// Use-case pages. `foods` are catalog keys shown with their catalog storage time (verified rows only).
export const USE_CASES = [
  {
    slug: 'busy-parents', label: 'Busy parents',
    title: 'Spoiled for Busy Parents: Stop Throwing Out Food the Kids Didn’t Eat',
    h1: 'Spoiled for busy parents',
    description: 'How busy parents use Spoiled to see what in the fridge goes bad first, get one dinner nudge a day, and stop throwing out milk, berries and chicken.',
    answer: 'Spoiled helps busy parents keep track of what is in the fridge without thinking about it: scan the grocery receipt once, and Spoiled shows what goes bad first and suggests a dinner that uses it.',
    sections: [
      ['Why does food get wasted in busy homes?', 'Most food goes to waste because nobody remembers it is there until it is too late. Milk, berries and fresh chicken have short windows, and a busy week hides them at the back of the fridge.'],
      ['How does Spoiled help?', 'One photo of your receipt fills in your fridge, freezer and pantry with a timer for each food. Once a day, around dinner time, Spoiled says what to use first and what to cook with it.'],
      ['How long do family staples keep?', 'Raw chicken and ground beef last about 2 days in the fridge, and berries and spinach less than a week. Here is each staple, shortest first, so you know which to plan dinners around.'],
      ['What does Spoiled not do?', 'Spoiled is made for iPhone. It gives estimates, not guarantees, so check the package date and when in doubt, throw it out.'],
    ],
    foods: ['chicken', 'ground_beef', 'strawberries', 'spinach', 'milk', 'yogurt', 'eggs', 'bread'],
    foodsAfter: 2,
  },
  {
    slug: 'students', label: 'Students',
    title: 'Spoiled for Students: Make a Small Grocery Budget Last',
    h1: 'Spoiled for students',
    description: 'How students use Spoiled to use up food before it spoils, cook rescue recipes from what they already bought, and pick long-lasting staples.',
    answer: 'Spoiled helps students make a small grocery budget last: it tracks what you bought, tells you what to eat first, and suggests recipes from food you already have.',
    sections: [
      ['Why does a student fridge waste so much?', 'Shopping for one means half-used packs and forgotten leftovers. Short-lived food, like a carton of milk, is easy to miss when classes and shifts change every day.'],
      ['How does Spoiled help on a budget?', 'Scan your receipt and every food gets a timer. Rescue recipes use what is about to turn, so you cook what you paid for instead of buying more.'],
      ['Which cheap staples last the longest?', 'Sealed rice, dry pasta, oats, canned beans, peanut butter and canned tuna keep for many months in the pantry, so they are safe to buy in bulk. Here is each one, shortest first.'],
      ['What does Spoiled not do?', 'Spoiled is made for iPhone, and its timers are estimates. Check the package date, and when in doubt, throw it out.'],
    ],
    foods: ['rice', 'pasta', 'oats', 'black_beans', 'peanut_butter', 'tuna'],
    foodsAfter: 2,
  },
  {
    slug: 'meal-planning-families', label: 'Families who meal plan',
    title: 'Spoiled for Families Who Meal Plan: Cook in the Right Order',
    h1: 'Spoiled for families who meal plan',
    description: 'How families who shop once a week use Spoiled to cook in the right order: short-lived foods first, long-keeping foods later, and a restock list that writes itself.',
    answer: 'Spoiled helps families who shop once a week cook in the right order: it puts the foods that go bad first at the top, so the week’s plan starts with them.',
    sections: [
      ['What is the right order to cook a week of groceries?', 'Cook fresh fish, raw meat and soft berries first, then sturdier vegetables, and save frozen and pantry foods for the end of the week.'],
      ['How does Spoiled help a weekly plan?', 'After one receipt scan, every food has a timer and the ones to use first sit at the top. Finish a food and it lands in your restock list for the next shop.'],
      ['Which foods should start the week?', 'Raw fish, chicken and ground beef keep about 2 days, and soft berries 3 to 4, so plan them for the first dinners. Carrots keep for weeks and can wait. Here is each food, shortest first.'],
      ['What does Spoiled not do?', 'Spoiled is made for iPhone. Its timers are estimates based on USDA and FDA guidance, so check package dates.'],
    ],
    foods: ['salmon', 'chicken', 'ground_beef', 'raspberries', 'strawberries', 'spinach', 'mushrooms', 'carrot'],
    foodsAfter: 2,
  },
  {
    slug: 'allergies-and-health', label: 'Allergy and health-focused cooks',
    title: 'Spoiled for Allergies and Healthy Eating: Fresh Food, Filtered Recipes',
    h1: 'Spoiled for allergy and health-focused cooks',
    description: 'How health-focused and allergy-aware households use Spoiled: eat fresh produce before it turns, and keep the 9 major allergens and chosen eating plans off the recipe list.',
    answer: 'Spoiled helps health-focused and allergy-aware cooks eat fresh produce before it turns, with rescue recipes filtered to keep chosen allergens and eating plans off the menu.',
    sections: [
      ['Why is fresh food the hardest to keep?', 'The foods people buy to eat well, like leafy greens, berries and fish, have the shortest windows in the fridge.'],
      ['How does Spoiled handle allergies?', 'In setup you can choose eating plans and any of the 9 major allergens to keep off your menu. Spoiled uses these choices only to filter recipes, never for ads or analytics.'],
      ['How long do healthy staples keep?', 'Raw fish keeps about 2 days and berries and greens about a week, while yogurt and tofu keep for weeks. Here is each food, shortest first.'],
      ['What does Spoiled not do?', 'Spoiled is not a medical app. Always read ingredient labels yourself, check package dates, and when in doubt, throw it out.'],
    ],
    foods: ['salmon', 'spinach', 'kale', 'strawberries', 'blueberries', 'avocado', 'yogurt', 'tofu'],
    foodsAfter: 2,
  },
];

// Objective storage lists (no app ranking). Built from catalog rows whose times are verified.
export const LISTS = [
  {
    slug: 'foods-that-go-bad-fastest', kind: 'fastest',
    title: 'Foods That Go Bad Fastest in the Fridge (2026 List)',
    h1: 'Foods that go bad fastest in the fridge (2026)',
    description: 'The everyday foods with the shortest fridge life, from raw chicken and fish to berries and greens, with storage times from USDA FoodKeeper and FDA guidance.',
    answer: 'Raw chicken, ground beef, raw fish and fresh sausage go bad fastest in the fridge, in about 2 days. Soft berries, salad greens and cooked chicken follow within 3 to 5 days.',
    intro: 'This list ranks the 15 shortest-lived fridge foods among the 93 in our food storage guide, shortest first. Each time is an estimate based on USDA FoodKeeper and FDA guidance.',
    count: 15,
    published: '2026-12-12', modified: '2026-12-12',
  },
  {
    slug: 'fridge-or-pantry', kind: 'place',
    title: 'Fridge or Pantry? Where 20 Common Foods Belong (2026)',
    h1: 'Fridge or pantry? Where 20 common foods belong (2026)',
    description: 'Where to keep 20 foods people often store wrong, like bread, tomatoes, onions, potatoes, ketchup and peanut butter, with storage times from USDA and FDA guidance.',
    answer: 'Keep bread, onions, potatoes and garlic in the pantry and bananas on the counter, and keep eggs, butter, apples and lemons in the fridge. Mayonnaise and maple syrup keep in the pantry sealed but move to the fridge once opened.',
    intro: 'These are foods people often keep in the wrong place. Each row gives where the food keeps best, how long it lasts there, and the reason.',
    keys: ['bread', 'tomato', 'onion', 'potato', 'banana', 'avocado', 'apple', 'garlic', 'eggs', 'butter', 'lemon', 'cucumber',
      'ketchup', 'mustard', 'mayonnaise', 'peanut_butter', 'honey', 'maple_syrup', 'olive_oil', 'flour'],
    // Foods the catalog files under the fridge that ripen on the counter first (their notes say so).
    placeNote: { tomato: 'Counter until ripe, then fridge', avocado: 'Counter until ripe, then fridge', banana: 'Counter' },
    placeWord: { banana: 'on the counter' },
    published: '2026-12-12', modified: '2026-12-12',
  },
];

// Public changelog of the website and food guide (the app's own release notes come once it ships).
export const CHANGELOG = {
  slug: 'whats-new', title: 'What’s New at Spoiled (December 2026)',
  h1: 'What’s new (December 2026)',
  description: 'Updates to the Spoiled website and free food storage guide in December 2026: new food pages, the storage calculator, help center and storage lists.',
  answer: 'In December 2026 the free food storage guide grew to 93 foods with an "Is it still good?" calculator on each page, and the site added a help center, use-case pages and storage lists.',
  published: '2026-12-12', modified: '2026-12-12',
  entries: [
    ['2026-12-12', 'Help center, use-case pages and storage lists', 'A public help center, pages for busy parents, students, families who meal plan and allergy-aware cooks, and two storage lists: foods that go bad fastest, and fridge or pantry.'],
    ['2026-12-12', '26 pantry staples added to the food guide', 'Rice, pasta, olive oil, canned tuna, salsa, peanut butter, honey, spices and more, with clear advice for after a can or jar is opened. The guide now covers 93 foods.'],
    ['2026-12-12', 'New look for the website', 'A darker, calmer design with a storage ring for every food, matching the app.'],
    ['2026-12-12', 'Free food storage guide launched', '67 everyday foods that are wasted most, each with storage times, signs a food has gone bad, a storage mistake to avoid, rescue recipes and an "Is it still good?" calculator.'],
  ],
};

// Pricing page template. NOT published (prices are not set). Fill every value, then set `published: true`.
export const PRICING = {
  published: false,
  slug: 'pricing', title: 'Spoiled Pricing (2026): Plans and What Each Includes',
  h1: 'Spoiled pricing',
  answer: null, // e.g. "Spoiled is free to download. Premium costs $X a month or $Y a year and adds ..."
  tiers: [
    // { name: 'Free', price: '$0', period: '', features: ['...'] },
    // { name: 'Premium', price: '$X.XX', period: 'month', features: ['...'] },
  ],
  published_on: null, modified: null,
};

export { FOOD_SAFETY };
