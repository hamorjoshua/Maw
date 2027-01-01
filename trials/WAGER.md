# The Long Fork wager

Gullet wants a second bowl of broth. A Long Fork can take a bony cut off his platter while you’re choosing. Can you risk going into his match without a guaranteed Fork so you have it against the Chamberlain?

In the hall open **How to play → Try the Long Fork wager**. You can inspect the three guests and go back without starting. Beginning the first match replaces the current Royal Kitchens run on this device. Your Classic tournament, single feast and lessons have separate saves.

## Set the trap

1. Keep **Butchers & Spicers** with Thin Slice and Hot Sauce. Against the Glutton, put Wing and Shank on A. Serve without playing a card. He takes A. Drink one broth for appetite and wake the king at 12–10. Your two unused cards rest.
2. For Gullet, switch to **Butchers & Jesters**. Choose Hush and Long Fork. Tap the Chamberlain below the cards, then tap Long Fork. The star is a reminder. Go back and change the chooser card to Sleight. Watch the forecast change. You can still change your mind.
3. If you win, try **Cooks & Jesters** with Skim and whichever of the two tricks you kept available. The Fork can be decisive on the second course.

Repeat the wager from the guide to try the other route on the same food deals. A retry repeats the current table and keeps the last winning pair at rest.

<details>
<summary>Reveal both tested lines</summary>

On odd courses put the listed pair on A. On even courses take the listed platter **after** your technique. A single cut is the card’s target, an arrow moves bones and a double arrow exchanges cuts. Save all broth except the indicated drinks. Scores give your glory first, including the final toast if you reach course six.

### Leave the Fork for the Chamberlain

**Gullet** · Butchers & Jesters · Hush + Sleight

| Course | Carve A or take | Technique | Drink | Score |
|---|---|---|---|---|
| 1 | Chop + Marrow | — | — | 12–10 |
| 2 | B | Sleight · Ribs → Pepper | — | 24–20 |
| 3 | Wing + Shank | — | 1 appetite | 38–33 |
| 4 | B | Hot Sauce · Ribs | — | 50–47 |
| 5 | Haunch + Wing | — | 1 glory | 63–60 |
| 6 | B | Long Fork · Wing ↔ Steak | 1 glory | 79–76 |

This deal gives you Long Fork in an ordinary draw. You use it and **still** get to prepare it next time. Hush and Sleight were your opening cards, so those two rest.

**The Chamberlain** · Cooks & Jesters · Skim + Long Fork

| Course | Carve A or take | Technique | Drink | Score |
|---|---|---|---|---|
| 1 | Shank + Ribs | Skim · Marrow | — | 10–12 |
| 2 | B | Long Fork · Haunch ↔ Pepper | 1 appetite | 28–17 |
| 3 | Haunch + Chop | — | — | 34–31 |
| 4 | B | Sleight · Marrow → Wing | — | 44–39 |
| 5 | Shank + Haunch | — | — | 52–51 |
| 6 | A | — | 1 glory | **66–65** |

Sleight is resting during this preparation and turns up in a normal draw. That makes it legal to use on course four.

### Guarantee the Fork against Gullet

**Gullet** · Butchers & Jesters · Hush + Long Fork

| Course | Carve A or take | Technique | Drink | Score |
|---|---|---|---|---|
| 1 | Chop + Marrow | — | — | 12–10 |
| 2 | B | Long Fork · Ribs ↔ Pepper | — | 22–16 |
| 3 | Wing + Shank | — | 1 appetite | 36–29 |
| 4 | B | Hot Sauce · Marrow | — | 50–43 |
| 5 | Haunch + Wing | — | — | 60–56 |
| 6 | A | Sleight · Marrow → Wing | 1 glory | 79–72 |

**The Chamberlain** · Cooks & Jesters · Skim + Sleight

| Course | Carve A or take | Technique | Drink | Score |
|---|---|---|---|---|
| 1 | Shank + Ribs | Skim · Marrow | — | 10–12 |
| 2 | B | Sleight · Marrow → Chop | 1 glory | 23–20 |
| 3 | Haunch + Chop | — | 1 glory | 32–34 |
| 4 | A | — | — | **40–42** |

The Chamberlain wakes the king. You can try a different line against him with the same incoming restriction.

</details>

The [paired study](KITCHENS.md) identified this example after comparing many routes. Across the 2,048 Gullet routes in that controlled comparison, the player won both remaining matches 8.7% of the time when preparing the Fork against Gullet and 4.1% when saving it. Neither line claims optimal play.

The standard tournament engine deals seed **622534**. The invitation fills the first preparation with editable defaults. All moves, draws, scores and guest reactions follow the usual rules. Run `node --test --test-name-pattern "Long Fork wager" trials/kitchens.test.ts` to replay both lines against the live game logic.
