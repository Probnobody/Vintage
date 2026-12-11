# Vintage (Holliewood and Vine)

Read `CLAUDE.md` in this folder for the project. For item photos, measurements, and posting, follow [Listing photo and posting rules](docs/listing-photo-rules.md).

## Push when a task lands

Ricky authorizes ChatGPT and Codex to push finished public project changes to `Probnobody/Vintage` on `master` as part of each task, without waiting for a reminder. Honor explicit local-only, draft-only, or hold requests. Keep original photos, private SKU notes, seller records, unpublished drafts, and credentials local. Tasks with no public changes need no commit.

Unpushed work is not done. When a task finishes, before a long wait, and before the session ends:

1. `git pull --rebase`
2. Grep the diff for secrets. `.env.local` is gitignored; never add it.
3. Commit only the files this task touched, with a message that says what changed.
4. Confirm the destination is `Probnobody/Vintage`, then `git push origin master`. The GitHub connector can also commit the reviewed files directly to the fork.
5. Verify that the remote branch contains the commit and include the commit link in the task summary.

If the push fails (sandbox blocks network, auth, conflict), say so in your final message with the exact error. Do not leave work uncommitted and stay quiet about it.

Pushing does not deploy. The live site is ChatGPT Sites and goes live only when it is published.

## Sell coordinated outfits

- For a look assembled from unique pieces in different sizes, create one fixed-price listing per physical SKU per marketplace, with quantity one on eBay. Use the piece’s actual size, category, condition, price and original photos. A garment styled lower on the hips keeps its manufacturer’s rise and fit description.
- Lead each gallery with the individual item. Follow with its genuine angles, label, measurements in the description, and condition details under the existing gallery rules. A real group photo may go last when the offered piece is easy to identify. State near the top of the description exactly what the price buys and which pictured pieces are sold separately. Use generated outfit portraits as disclosed lookbook artwork on suitable social channels. Use actual merchandise photos for the marketplace galleries. [eBay picture policy](https://www.ebay.com/help/policies/listing-policies/picture-policy?id=4370)
- Give the look a short name in each description. Once companion listings are verified live, name each available companion with its size and individual asking price. On eBay, link directly to each verified companion eBay listing in the description and tell buyers to use Add to cart. For an active collection, a custom eBay Store category can put all available pieces behind one Store link. Link a featured outfit banner to that category when useful. [eBay links policy](https://www.ebay.com/help/Policy/-/Links_policy?id=4248) · [Managing an eBay Store](https://www.ebay.com/help/selling/ebay-stores/manage-ebay-store?id=4090) Quote combined postage only after checking eligibility, the protected combined parcel and the buyer’s destination. A shopping cart does not reserve stock. [eBay shopping cart](https://www.ebay.com/help/buying/paying-items/shopping-cart?id=4360) · [eBay combined shipping](https://www.ebay.com/help/ship-track/ship-track-selling/ebay-combined-postage?id=4169)
- For Facebook local pickup, keep the price field equal to the amount for the item in the title. Invite buyers to message which pieces they want. Confirm availability, the individual prices, the merchandise total, and one Fort Myers pickup in the conversation. Quote an outfit total only for pieces currently available. State any authorized discount separately.
- If Ricky chooses to sell the whole look exclusively as a set, first withdraw its standalone offers on both sites and verify removal. List one quantity-one lot per marketplace, with all included pieces, sizes, condition details, a genuine group photo, separate views of each piece, one total and the measured packed parcel for eBay. Check current status immediately before accepting a sale, including any pending local sale. After a sale, reconcile every included SKU on both platforms. Remove unavailable companions and stale totals from remaining descriptions. Track individual IDs, the look name and the included SKUs privately.
- For Reddit, verify the chosen community’s rules before posting, disclose the shop affiliation and AI styling, and include real photos of the featured inventory. Put shopping links only where the community permits them. In r/GTALooksIRL use the AI-styled lookbook flair and its designated shopping thread for sale offers. [Community rules](https://www.reddit.com/r/GTALooksIRL/about/rules/)
