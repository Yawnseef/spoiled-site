// Comparison pages (/compare/ and /compare/spoiled-vs-<app>/). Objective by rule (owner's SEO/GEO research):
// say plainly where the other app is better. Every competitor fact has a primary source (its own website or App Store
// page) and the date it was read. "Not stated" means the app's own pages do not say; never guess.
// Spoiled's column uses only what this site already says, plus "Not offered today" for features the app does not
// have (checked in the app's code, Yawnseef/spoil main, 2026-12-12).

export const CHECKED = '2026-12-12';

export const ROWS = [
  ['developer', 'Made by'],
  ['platforms', 'Platforms'],
  ['price', 'Price'],
  ['adding', 'How food gets added'],
  ['receipt', 'Receipt scanning'],
  ['barcode', 'Barcode scanning'],
  ['reminders', 'Expiry reminders'],
  ['recipes', 'Recipes from what you have'],
  ['sharing', 'Household sharing'],
  ['planning', 'Meal planning'],
  ['list', 'Shopping or restock list'],
  ['rating', 'App Store rating'],
];

export const SPOILED = {
  name: 'Spoiled',
  developer: 'Spoiled (independent developer)',
  platforms: 'iPhone',
  price: null, // set by the builder from the App Store setting
  adding: 'One photo of a grocery receipt, or by hand',
  receipt: 'Yes',
  barcode: 'Not offered today',
  reminders: 'Yes: a timer per food and one reminder a day around dinner time',
  recipes: 'Yes: rescue recipes that use the food closest to going bad, filtered for chosen allergens and eating plans',
  sharing: 'Not offered today',
  planning: 'Not offered today',
  list: 'Yes: finished foods go to a restock list',
  rating: null, // set by the builder from the App Store setting
};

/** The second half of every verdict: when Spoiled is the better pick. */
export const SPOILED_PICK = 'Pick Spoiled if you want one receipt photo to fill your fridge, freezer and pantry with storage timers and a dinner idea each day.';

export const APPS = [
  {
    slug: 'nowaste', pick: 'Pick NoWaste if you need Android or a web app, household sharing, barcode scanning or a low-cost plan.', name: 'NoWaste', full: 'NoWaste: Food Inventory List', developer: 'KH Creations ApS',
    store: 'https://apps.apple.com/us/app/nowaste-food-inventory-list/id926211004', site: 'https://www.nowasteapp.com/',
    platforms: 'iPhone, iPad, Mac, Android, and a web app (Pro)',
    price: 'Free tier (1 location, 500 items); Pro $6.99 a year or $29.99 one time on its website (App Store prices can be higher)',
    adding: 'Barcode, receipt and photo scanning, manual entry, file import (Pro)',
    receipt: 'Yes, in the free tier', barcode: 'Yes', reminders: 'Yes, with a calendar (up to two per item on Pro)',
    recipes: 'Yes, including recipes from what you have', sharing: 'Yes (shared list free; household sharing on Pro)',
    planning: 'Yes (Pro)', list: 'Yes', rating: '4.2 out of 5 from 763 ratings (US, read 2026-12-12)',
    wins: ['It runs on Android and the web as well as iPhone.', 'Its free tier already includes barcode and receipt scanning.',
      'On Pro it adds household sharing, meal plans and more storage locations (for example a cabin).', 'Pro is $6.99 a year on its website.'],
    spoiledWins: ['Each food gets a storage timer based on USDA FoodKeeper and FDA guidance, with the foods to use first at the top.',
      'One reminder a day, around dinner time, says what to use first and what to cook with it.',
      'Recipes are filtered for chosen allergens and eating plans.'],
    sources: [['NoWaste website', 'https://www.nowasteapp.com/'], ['NoWaste on the App Store (US)', 'https://apps.apple.com/us/app/nowaste-food-inventory-list/id926211004']],
  },
  {
    slug: 'fridgebuddy', pick: 'Pick FridgeBuddy if you want barcode scanning, Siri and iCloud sharing alongside receipt import.', name: 'FridgeBuddy', full: 'Pantry Inventory: FridgeBuddy', developer: 'Charles-Adrien Fournier',
    store: 'https://apps.apple.com/app/id1500190823', site: 'https://cafournier.com/fridgebuddy/',
    platforms: 'iPhone and iPad (iOS and iPadOS 26 or later)',
    price: 'Free, with "Fridge Buddy Pro" in-app purchases listed from $1.99 to $69.99 (App Store, US)',
    adding: 'Barcode, receipt import from a photo or PDF, a photo of a shelf (needs Apple Intelligence), manual entry, Siri',
    receipt: 'Yes, from a photo or PDF', barcode: 'Yes', reminders: 'Yes, set per storage place',
    recipes: 'Meal ideas from what you have (on Apple Intelligence devices)', sharing: 'Yes, through an iCloud invitation',
    planning: 'Not stated', list: 'Yes', rating: '4.6 out of 5 from 217 ratings (read 2026-12-12)',
    wins: ['It also scans receipts, and adds barcode scanning and Siri.', 'Households can share one inventory through iCloud.',
      'It tracks what you used and wasted, with a CSV export.'],
    spoiledWins: ['Storage timers come from USDA FoodKeeper and FDA guidance for the fridge, freezer or pantry.',
      'One daily reminder pairs the food to use first with a rescue recipe.',
      'Recipes can be filtered for chosen allergens and eating plans.'],
    sources: [['FridgeBuddy page', 'https://cafournier.com/fridgebuddy/'], ['FridgeBuddy on the App Store', 'https://apps.apple.com/app/id1500190823']],
  },
  {
    slug: 'kitchenpal', pick: 'Pick KitchenPal if you need Android or a web app, real-time family sharing or a meal planner.', name: 'KitchenPal', full: 'KitchenPal Shared Grocery List', developer: 'iCuisto Pte. Ltd.',
    store: 'https://apps.apple.com/us/app/-/id1084982489', site: 'https://kitchenpalapp.com',
    platforms: 'iPhone, Android and web',
    price: 'Free; Premium $3.99 a month, $14.99 a year or $29.99 lifetime, family lifetime $39.99 (its website)',
    adding: 'Barcode scanner, voice and typing', receipt: 'Not stated', barcode: 'Yes, including Bluetooth scanners',
    reminders: 'Yes, alerts before food expires', recipes: 'Yes, by ingredient and from what is in your pantry',
    sharing: 'Yes, real-time sharing of lists and pantry', planning: 'Yes (full planner on Premium)', list: 'Yes, with quantities',
    rating: '4.5 out of 5 from 786 ratings (US, read 2026-12-12)',
    wins: ['It runs on Android and the web as well as iPhone.', 'Families can share lists and the pantry in real time, with a family lifetime plan.',
      'It has a meal planner, voice entry and barcode scanning.'],
    spoiledWins: ['One photo of a receipt adds a whole shop.',
      'Each food gets a storage timer based on USDA FoodKeeper and FDA guidance.',
      'One daily reminder pairs the food to use first with a rescue recipe.'],
    sources: [['KitchenPal website', 'http://kitchenpalapp.com/en/'], ['KitchenPal on the App Store (US)', 'https://apps.apple.com/us/app/-/id1084982489']],
  },
  {
    slug: 'pantry-check', pick: 'Pick Pantry Check if you need Android, family sharing or batch barcode scanning for a big pantry.', name: 'Pantry Check', full: 'Pantry Check - Grocery List', developer: 'Sunroom Labs, LLC',
    store: 'https://apps.apple.com/us/app/id966702368', site: 'https://pantrycheck.com/',
    platforms: 'iPhone and Android',
    price: 'Free, with Premium and Pro in-app purchases listed from $1.99 to $29.99 (App Store, US)',
    adding: 'Barcode scanner with batch scanning', receipt: 'Not stated', barcode: 'Yes, with batch scanning',
    reminders: 'Yes, automatic expiration reminders', recipes: 'Not stated', sharing: 'Yes, real-time syncing and family sharing',
    planning: 'Not stated', list: 'Yes, smart lists and restock suggestions', rating: '4.5 out of 5 from 1.6K ratings (US, read 2026-12-12)',
    wins: ['It runs on Android as well as iPhone.', 'Families can sync and share in real time.',
      'It offers batch barcode scanning and price tracking.', 'It has the most ratings of the apps here.'],
    spoiledWins: ['One photo of a receipt adds a whole shop.',
      'Each food gets a storage timer based on USDA FoodKeeper and FDA guidance.',
      'Rescue recipes use what is about to go bad, filtered for allergens and eating plans.'],
    sources: [['Pantry Check (Sunroom Labs) website', 'https://pantrycheck.com/'], ['Pantry Check by Sunroom Labs on the App Store (US)', 'https://apps.apple.com/us/app/id966702368']],
  },
];
