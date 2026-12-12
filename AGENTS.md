# Vintage (Holliewood and Vine)

Read `CLAUDE.md` in this folder for the project. For item photos, measurements, and posting, follow [Listing photo and posting rules](docs/listing-photo-rules.md).

## Standard listing workflow for every agent

Use this sequence for single items, batches and resumed runs. The lister owns the SKU records, gallery, uploads and live verification. Every agent reads this file at the start of a listing run and uses the same private SKU notes for handoffs.

1. Export the indicated originals. Match each physical item to its SKU, prior photos, seller records and current listings on both sites. New photos of an existing item belong to its existing SKU. Resume its saved listing or draft ID. Exclude sold, withdrawn and held items from new-listing uploads.
2. Attempt a cutout on every candidate for every gallery position, including backs, labels, interiors, sides and condition details. Record the source filename, cutout outcome and final position or reason for exclusion. Compare each result at full size. Keep complete edges, openings, true color, texture and wear. Reject blurry exposures and distracting fingers. Choose a clean alternate or crop the surrounding distraction when the whole intended view is preserved. If a cutout damages the item, use a reviewed genuine photo with its background and record why. Obtain a replacement when an essential detail remains hidden. Keep tape and handwritten prices out of the gallery.
3. Give Terra the original label photos, condition and identifiers for pricing and missing materials while the lister prepares photos. Record the checked sales, prices and evidence. When campaign artwork is requested, give Sol the verified garment photos and SKUs. Save the AI-styled lookbook separately from the actual merchandise gallery.
4. For batches, use the current eBay Seller Hub Reports **Create drafts** template. Test one eligible new SKU, match the resulting draft and check which fields transferred before importing the rest. Use one row per new physical SKU, fixed price and quantity one. Review row-level results and existing draft IDs before retrying. For a single item, use the saved Seller Hub listing template. On Facebook, resume the matching record or create one for an eligible new item. Attach the same reviewed gallery in order on both sites.
5. Check verified size, relevant item specifics, price, condition, Fort Myers settings and the protected parcel weight and outside dimensions before eBay publication. Apply the two-platform size hold and the full publication and verification rules in `docs/listing-photo-rules.md`. Open each buyer page, check every gallery position and record both platform outcomes independently. Preserve IDs, holds and exact next actions so another agent can resume.

Use measured gross weight and outside dimensions when available. When Ricky authorizes a parcel calculation and no measured parcel is available, estimate the weight and packed size of the specific garment or other item. Include the mailer or box, cushioning and other protection in the gross weight and outside length, width and height. Use those figures for eBay calculated shipping. In the private SKU record, label them as estimates and record the units, packaging and calculation basis. Weigh and measure the sealed parcel and use its actual figures when buying the label.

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
- If Ricky chooses to sell the whole look exclusively as a set, first withdraw its standalone offers on both sites and verify removal. List one quantity-one lot per marketplace, with all included pieces, sizes, condition details, a genuine group photo, separate views of each piece, one total and the packed lot’s shipping weight and outside dimensions under the parcel rule above. Check current status immediately before accepting a sale, including any pending local sale. After a sale, reconcile every included SKU on both platforms. Remove unavailable companions and stale totals from remaining descriptions. Track individual IDs, the look name and the included SKUs privately.
- For Reddit, verify the chosen community’s rules before posting, disclose the shop affiliation and AI styling, and include real photos of the featured inventory. Put shopping links only where the community permits them. In r/GTALooksIRL use the AI-styled lookbook flair and its designated shopping thread for sale offers. [Community rules](https://www.reddit.com/r/GTALooksIRL/about/rules/)
