# food-alt: sources and licences

Free-to-use icon sets for Design Lab round 1 (view-only samples). These are not AI-generated images; nothing here was paid for.

## flat/*.svg and emoji3d/*.png: Microsoft Fluent Emoji
- Source: https://github.com/microsoft/fluentui-emoji, pinned commit 1ffb34c752ecf5d402f04cfb4b392c77f57c54bc, fetched through jsDelivr.
- Files used: assets/<Emoji name>/Flat/*_flat.svg and assets/<Emoji name>/3D/*_3d.png, renamed to the spoil food key (see core/foodalt.js).
- SVGs were sanitized (no script, foreignObject, event attributes or external references). PNGs are unmodified.
- Licence: MIT.

    MIT License

    Copyright (c) Microsoft Corporation.

    Permission is hereby granted, free of charge, to any person obtaining a copy
    of this software and associated documentation files (the "Software"), to deal
    in the Software without restriction, including without limitation the rights
    to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
    copies of the Software, and to permit persons to whom the Software is
    furnished to do so, subject to the following conditions:

    The above copyright notice and this permission notice shall be included in all
    copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
    SOFTWARE.

## line icons (core/foodalt.js lineNodes): lucide
- Source: lucide icon data (https://lucide.dev), ISC licence. Inline SVG path data only; keys without an honest food icon use "shopping-basket".

## Generated icons (no third-party licence)
- 14 icons generated with Higgsfield (GPT Image 2.6) on the owner's approval, 2026-12-04: see
  spoil-brain `Design/Lab/round-1/assets/food-gen/README.md`.
- 236 icons generated from the 3x3 sheet prompts in spoil-brain `Design/Icon prompts 3x3.md` (one per catalog food that
  had no art of its own), sliced to 256 x 256 WebP with alpha. Added 2026-12-10.
- 7 icons (yogurt, feta, oats, olive_oil, salsa, raspberries, tofu) were replaced 2026-12-10 with the upgraded files
  from commit 5fac4c9 (`yawnseef/food3d-all-icons`), whose licence notes list only the Fluent (MIT) and lucide sources above.
