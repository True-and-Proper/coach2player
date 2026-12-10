# Wristband Play Card Builder

**Build quarterback wristband cards and a matching coaches card, then print them both from one PDF.**

[Open the builder](https://masonfootball.org/tools/wristband-builder.html). It runs in your browser on a phone or a laptop. There is nothing to install and no account to create.

## The problem it solves

On game day, a coach yells "Green 12" and the quarterback looks at slot 12 on the green card. If the coaches card says something different at Green 12, the wrong play gets run.

Most teams build these cards by hand in a spreadsheet or a word processor, and the two drift apart the first time someone moves a play. This builder keeps them locked together. **The number belongs to the slot, not the play**, and the coaches card always reads from the wristbands. You download both in a single file with one version stamp, so there is never a question about which copy is current.

## How it works

1. **Set up your cards.** Choose one to three cards, how many columns and rows each one has, and the card size. Standard, compact, and large wristband sizes are built in, or you can enter your own size in inches.
2. **Add your plays.** Type them in one at a time or upload a spreadsheet saved as a CSV file. New plays land in the Master Pool.
3. **Fill the cards.** Drag plays onto any card, or use Quick Add to fill the open slots from A to Z, at random, or in the order you loaded them.
4. **Shuffle when you need to.** Randomize All Cards mixes plays across every card while keeping each card's slot count the same. Handy when you think the other sideline has learned your numbers.
5. **Build the coaches card.** Add a title and your team logo, and pick letter, legal, or tabloid paper.
6. **Download the matched set.** One PDF holds the wristband pages first and the coaches card after them.

## What the coaches card can include

Beyond the play list, you can add calling scripts for the start of each half, with a search box that drops plays right where your cursor is. You can also include clock charts for the quarterback kneel and run, an onside kick chart, a notes box for halftime adjustments, and blank lines.

If you tag each play as run or pass and give it a situation, such as third and long, the builder can print a situational call sheet on the back page for double-sided printing.

## Made for the print shop

Every card prints with bleed and trim marks, since you will be cutting them out either way. You can set the bleed size and print every play in all caps for easier reading under the lights. Each card has its own preview so you can check it before you print.

## For developers

The whole app is one HTML file with the HTML, CSS, and JavaScript all inline. There is no build step and no framework. It uses two libraries from a public CDN, [jsPDF](https://github.com/parallax/jsPDF) for the PDFs and [SortableJS](https://github.com/SortableJS/Sortable) for drag and drop.

To run it yourself, download `wristband-builder.html` and open it in a browser.

Work lives in memory while the page is open. Save a copy of your PDF before you close the tab.

## License

MIT. Use it, change it, and share it. See [LICENSE](LICENSE).

## TL;DR

A free, browser-based builder for quarterback wristband cards and the matching coaches card. The two can never drift apart, and both print from one file. [Try it here](https://masonfootball.org/tools/wristband-builder.html).
