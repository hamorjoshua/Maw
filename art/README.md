# The royal kitchens

The [masters](masters) contain twelve new technique paintings, nine banquet and food details, and the illustrated invitation. Each painting has a transparent background except the wide invitation. The master WebPs retain the original dimensions at quality 96. Only the packed exports below ship to the phone.

## Techniques

![The twelve technique illustrations](../src/art/techniques.webp)

| Row | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| 1 | [Thin Slice](masters/thin-slice.webp) | [Whole Roast](masters/whole-roast.webp) | [Extra Helping](masters/extra-helping.webp) | [Stockpot](masters/stockpot.webp) |
| 2 | [Marrow](masters/marrow.webp) | [Skim](masters/skim.webp) | [Pepper Mill](masters/pepper-mill.webp) | [Hot Sauce](masters/hot-sauce.webp) |
| 3 | [Saffron](masters/saffron.webp) | [Long Fork](masters/long-fork.webp) | [Hush](masters/hush.webp) | [Sleight](masters/sleight.webp) |

The 1,024 × 768 sheet uses 256-pixel cells. Each image fits inside 236 × 236, leaving at least ten transparent pixels per side. Preparation, the hand, the kitchen guide, the guest forecast and the feast log all point at the same cells. The game renders names, costs, roles and effects as text. A disabled card still explains its restriction.

## Tournament

![The royal invitation](../src/art/invitation.webp)

The invitation is 1,200 × 400. The 768 × 768 [banquet sheet](../src/art/banquets.webp) uses the same gutters as the technique sheet.

| Row | 1 | 2 | 3 |
|---|---|---|---|
| 1 | [Resting](masters/resting.webp) | [Recovered](masters/recovered.webp) | [Completed setting](masters/complete.webp) |
| 2 | [Victory](masters/victory.webp) | [Defeat](masters/defeat.webp) | [Crown](masters/crown.webp) |
| 3 | [Slice](masters/slice.webp) | [Seasoning](masters/seasoning.webp) | [Spoiled food](masters/scraps.webp) |

The king’s table uses the same food paintings throughout a course. Thin Slice shows a cut on the donor and the transferred slice on the recipient. Whole Roast doubles the image inside a single target. Spice additions show seasoning. Broth loses its warm colour when no bowl is available. Scraps appear beside the actual spoiled amount in the feast log. Changes follow the cut through swaps and disappear on undo. Numeric values stay above the artwork.

The [guest sheet](../src/art/guests.webp) packs the six existing resting expressions into 320-pixel cells. The hall and invitation can display the entire household with one decode. The table and detailed comparisons still use the full reaction paintings.

## Export

Run `npm run art` from the project root with Node 22.18 or newer and ImageMagick 7 with WebP support. The [export script](../tools/pack-art.mjs) shares its cell order with [the renderer](../src/atlas.ts). It writes four files to `src/art`. Run `npm test` to check the card inventory, master resolution, sheet size and transparency. The normal build uses the checked-in exports and needs no imaging tools.
