# Holliewood and Vine

A sample storefront showing all 52 selected transparent product photographs on white panels, with illustrative prices, saved finds, a browser-local shopping bag and room decorating. The original neon-lit room remains the inspiration photograph. No package installation is required.

## Preview

From this directory run `node dev.mjs`, then open http://127.0.0.1:4173. Set `PORT` if that port is busy. Room photos and layers stay in the browser; Decorate downloads its model and runs locally.

## Build

Run `node build.mjs`. Static assets go to `dist/client/`, with the storefront at both `/` and `/storefront.html`. The room API is built as a dependency-free Worker in `dist/server/`. The build cleans only this site's generated `dist/` directory.

## Content and behavior

- `catalog-data.js` preserves the 35 original inventory records and researched guide prices. `demo-products.js` replaces the active public collection with the 52 selected samples, seven useful categories and explicitly illustrative prices. Original inventory research is not applied to samples.
- `catalog.js` displays the complete collection without pagination and handles category filters, search, price sorting, saved finds, item details and the sample bag. Saved finds and the bag stay in the current browser. Checkout is visibly unavailable; no orders or payments are taken.
- `storefront.js` handles entrance reveals, the color theme and the header shortcut to saved finds.
- `homepage.css` adds the sticky navigation, category shortcuts, responsive controls and the public showroom entry points. The collection precedes the longer room story. The header's Saved finds shortcut resets category/search filters so it always shows the whole saved collection.
- `showroom.html` is the public 3D showroom, with eleven licensed sample models, camera presets, colorways, backdrop selection and an on-demand five-angle gallery. It includes individual attribution. The build now also ships the 52 selected sample photographs from `assets/demo/`, along with the models and viewer; raw downloads, unselected images, private review pages and cutout experiments remain excluded.
- `assets/thumbnails/` contains 480px and 960px WebP derivatives for catalog and homepage delivery, including 104 transparent sample derivatives. Full sample images remain the detail and room-placement assets. When replacing a sample, prepare its matching derivative files before publishing.
- The real room's optimized photos, extracted frames, video and licensed fonts are self-hosted in `assets/`.
- `atmosphere.css` composes the entrance as a burgundy interior: raised lettering, a foreground lamp, a hanging chandelier, framed art and a disco ball. Category displays have varied proportions and frames. The original room is presented as the source of the designer's approach, not as an operating physical store.
- The entrance lamp, chandelier and painting open catalog details. The top disco ball starts off; clicking or tapping toggles spinning, projected mirror reflections and music together. Both balls and the reflected light share one rotation clock: one turn per 64 beats, using the composer's published tempos (118, 120, 115 and 120 BPM). A Web Audio analyser reads actual bass attacks for restrained brightness accents; small, crisp reflections follow mirror-ray geometry rather than preset paths. `disco-music.js` plays one of four Kevin MacLeod disco tracks (`assets/music/`, CC BY 4.0, credited in the footer and in a "now playing" pill): each start plays the next song, a finished song rolls into the next, and the cycle position is remembered in localStorage. Nothing loads before a tap; audio and animation stop when the page is hidden. To drop a song, delete its mp3 and its row in the `tracks` list. Reduced-motion settings keep music available while suppressing the moving lights and sphere animation. The buyer-gift section remains below. Copy reflects the owner's stated handout tradition without promising a gift with every order.
- Normal openings and reloads start at the top, including old `#disco` links. Product and collection deep links still work. Back and Forward return to the previous scroll position, closing a detail leaves no extra history entry, a detail opened from the bag returns to the bag, and category taps replace the URL instead of adding history.
- Original catalog photographs remain unchanged. AI-assisted editorial cutouts are separate in `assets/editorial/`, with smaller responsive variants for phones. Asset prompts, provenance and the design audit are recorded in `../docs/storefront-art-direction.md`.
- Homepage photography uses responsive original exports. Builds omit unused large exports and walkthrough frames. The earlier category research remains in `../research/design-2026-10-26.md`; the dimensional direction supersedes its equal-frame recommendation.
- `sample-shop.css` keeps burgundy page backgrounds and white product-photo framing, including details and room controls. The original entrance lamp, chandelier and cubist painting remain in place; `HNV_ENTRANCE_ITEMS` preserves their original identities and guide prices independently of the sample catalog. Sample item details link each source photograph. All 52 sample catalog prices are illustrative.
- `category-colors.css` is the shared category palette for every public page: Fashion rose `#edb6c8`, Lighting champagne `#e9cd91`, Furniture sage `#b9d2af`, Glass & objects sea-glass `#a9d8cf`, Rugs & hides apricot `#e8b68f`, Art & mirrors lilac `#c8bfec`, and Music & media powder blue `#b0cfe8`. Navigation, filter buttons (including selected/hover states), category headings, product copy/prices/actions, details, bags, editorial product links, room selectors/picks/layers/unplaced finds and 3D showroom models all use category keys from this palette. Filtering changes the collection heading to the category name; All finds restores its original heading. Pastel text always sits on a dark backing, including selected controls and captions beside white photo panels. Archived private photo/model review pages are excluded from publication.

The original Claude artifact is a separate preview; editing these files does not change it. Site identity and hosting configuration live in `.openai/hosting.json`.

## Try it in your room

`#your-room` accepts a room photo or the generated example in `assets/rooms/`. Build a tray of picks, drag them onto the photo (or choose Place), then drag, resize, flip, bring forward or remove each independent layer. Touch users can place with a button and drag with a finger; the size slider and arrow keys provide alternatives. Contact shadows are drawn locally. Remove find and Clear the room sit above the photo; Undo restores layouts, comparison shows the original, and PNG downloads omit selection handles and include a placement-sketch label. Photos and layouts are held only in tab memory and clear on reload. Only a file from the device replaces the room photo; an image dragged from the page itself is ignored, and "Use the sample room" returns to the example after a photo swap. Once a find is placed, a small disco ball hangs in the photo's top corner: tapping it starts the same music, spin and mirror lights as the entrance ball, with the light kept inside the room photo. Clearing the room or changing the photo ends it.

Decorate with my favorites reads the catalog's saved finds, including same-tab/session-only saves; Decorate with my picks reads only the tray. Each creates a fresh, undoable starting layout. `room-segmentation.js` lazily loads pinned Transformers.js 4.3.1 and the 44.5 MB q8 DETR panoptic model in a dedicated single-thread WASM worker. `room-layout.js` converts masks into conservative candidate slots and assigns numeric positions deterministically. Lamps require an inferred side table or broad cabinet; generic tables cannot receive lamps. Missing cutouts, unsupported finds, uncertain surfaces and items that cannot fit are explicitly listed. Model failure or cancellation preserves the prior layout and manual editing. Mask errors remain possible; proportions are visual estimates, not measured inches.

Four styling assets are available: the existing editorial urn lamp/chandelier and newly rectified original A3/A4 paintings. The proposed A5/A22/A8/A9/A10 cutouts failed visual source review and remain unavailable, along with seven video-still items. See `../docs/room-cutout-review.md` and `../research/room-editor/03-browser-benchmark.md`.

The old `room-worker.mjs` / private Klein service remains archived for possible future lighting/shadow polish. The editor makes no requests to it, and publication sets `ROOM_PREVIEW_ENABLED=false`. Replace is absent. No generative model chooses placement. Room-guide asset download failures get one fresh-worker retry; cancellation and inference failures do not restart the model. Any later polish needs its separate ten-run quality/quota test before re-enabling a service. Existing renderer secrets stay only in Sites runtime settings. Run `npm test` for layout safeguards and the retained legacy server tests. See `../docs/room-preview.md` for implementation and verification details.

## Fitting room

Open `fitting-room.html` from the storefront. Black Cherry leads with the burgundy
bag. **Bold print** shows the same jumpsuit with a printed clutch. The next
piece opens on Flea Market Morning. An optional link such as
`fitting-room.html?try=wide-leg` opens a specific shop piece. The sample catalog
links to this separate rack without representing an illustrative sample as stock.

Each selection opens the first prepared AI-styled portrait for that piece.
Alternate views show the same item in another outfit or in the studio. **Actual item**
shows the shop photograph. The arrows, keyboard and horizontal swipes move through
the current selection. If a portrait fails, the item photo appears with a notice.

The portrait is a styling illustration. It cannot predict physical fit. Listed sizes,
the size guide and eBay links are independent of how the illustration looks. Check
the individual listing for measurements, condition and availability.

The fitting room accepts no personal photos and uses no inference service.
The heart saves only item IDs in browser storage under `hnv-saved-pieces-v2`.
On first use it reads recognized IDs from older saved outfits without changing them.

### Updating the rack

1. Prepare a genuine shop photo and a reviewed model view. Compare the silhouette,
   seams, print and closures with the actual item. Keep full-resolution references
   and private inventory records outside the repository.
2. Add the public item record to `fitting-rack.js` and its ordered portrait list
   to `fitting-looks.js`. Store web exports under `assets/fitting-room/`, using
   `looks/` for new AI-styled portraits. A portrait may serve multiple pieces
   only if each is visible in the outfit. The first two rack positions control
   the opening and first swipe. Check the styling brief before changing them.
3. Remove sold items from both maps. Remove unused artwork and check any shared
   outfits. Saved IDs absent from the rack are ignored.
4. Run `node --test tests/*.test.mjs` and `node build.mjs`. Test the built page
   over HTTP, including the original, alternate views, saved pieces, direct links,
   rapid changes and mobile swipes.

### Image credits and earlier prototype

The model images are Holliewood & Vine AI-styled lookbook artwork. Product thumbnails
and the actual-item view use shop photography. The earlier personal photo prototype
and its model licenses remain in the source history. Production excludes its
inference engine, weights and base model photograph.
