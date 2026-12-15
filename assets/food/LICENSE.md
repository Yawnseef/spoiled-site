# Food pictures: source and licence

The 292 pictures in this folder are Spoiled's own food pictures, the same ones the app shows (app repo
`assets/foodreal`, listed in `src/components/food/realArt.ts`): one food per picture, product-style, soft light from
the upper left, no text, transparent background.

- **Who made them:** made for Spoiled with ChatGPT image generation (two with Google Flow) on the owner's account, as
  the app repo records in `src/components/food/realArt.ts`. No third-party licence or attribution is attached to them.
- **File names** are the site's own and did not change when the pictures did, so every image address is the same as
  before. Six differ from the app's names: `ground_beef` (app: `meat`), `orange_juice` (`juice`), `parsley` (`herbs`),
  `soy_sauce` (`sauce`), `spices` (`spice`), `tortillas` (`tortilla`). The rule is in `scripts/sync-food-data.mjs`.
- **Saved for the web:** 256 x 256 px WebP with transparency, as in the app, in smaller files. The see-through channel
  is cleaned (the food made fully solid, faint specks in the empty background removed; alpha quality 80), and the
  picture is saved at WebP quality 72, or at 62 or 52 where that is what it takes to be no larger than the icon it
  replaced. 257 of the 292 are no larger than the old icon. The set is 1.74 MB; the old set was 2.23 MB and the app's
  own files are 4.71 MB.
- **Feet:** `food-data/picture-feet.json` holds the clear space under the food in each picture (in px of its 256). The
  pages use it to stand a food on its shelf. A new picture needs its number added there.

Until 2026-12-15 this folder held an earlier icon set (Microsoft Fluent Emoji 3D, MIT licence, and generated 3D
icons). None of those files are left.
