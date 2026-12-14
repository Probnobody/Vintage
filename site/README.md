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

Open `fitting-room.html` from the homepage or follow a fashion sample’s Try on link.
The rack is a curated snapshot of 18 shop pieces, separate from the 12 illustrative
fashion samples. Each shop piece links to its individual eBay listing for price,
measurements and availability. The fitting room does not change the sample bag or checkout.

Start with the sample or select a solo, front-facing photo. Use the arrows or thumbnails
to replace the selection, **Add a layer** to build an outfit and **Style it** to preview a
curated pairing. Undo styling restores the prior combination. The same photo stays in
place while changing pieces. Saved looks store product IDs only.

A browser worker runs MoveNet on a letterboxed 192 × 192 view and MediaPipe on a
256 × 256 RGB view. The garment mesh follows shoulder, elbow, hip and ankle positions.
Where enough continuous clothing pixels are visible, it adapts the chest, waist and
hip widths independently. The clothing outline can include a loose shirt or skirt.
A foreground mask keeps visible hands, hair and raised forearms in front of clothing.
Visible ankle positions guide the denim hem and separation along the inseam.

This is a visual overlay. It cannot simulate fabric stretch, erase the original outfit,
infer real measurements or guarantee that a piece will fit. A standing, well-lit
portrait with hands clear of the torso and fitted clothing works best. For unclear
outlines the preview uses joint positions. Missing landmarks or seated poses may
prompt for a new photo or manual placement. Adjust includes local width controls
for the shop clothing. Drag to position a piece or use the arrow keys.

**Check size** compares the same dimension on two garments measured in the same
unit. The inputs clear on close, dimension changes and unit changes. Only the Levi’s
shorts have a prefilled listed inseam. Keep other fields empty until a listing or
a measurement of the actual item supports the value.

All image inference happens on the device. The example uses cached points and labels
for the public model in `fitting-model.js`. When replacing that asset, regenerate the
51 MoveNet coordinates and scores and the 256 × 256 row-major label map. The map uses
base64-encoded pairs of run length and label. Only a selected personal photo triggers
the model downloads. The worker terminates after inference. There is no photo upload
endpoint. Browser storage under `hnv-fitting-looks-v1` contains only item IDs.
Download exports a labeled JPEG locally. Remove photo returns to the shop model.

### Updating the rack

- Add only finished storefront WebP derivatives to `assets/fitting-room/`. Keep
  originals and seller notes private. Use transparent fronts or a clean white backdrop.
- Update `fitting-rack.js` with the public item ID, listed size, slot and photo proportions.
  Add an optional calibration in `fitting-mesh.js` for a new silhouette. Check sleeves,
  neckline, the hem, overlapping layers and manual placement on desktop and mobile.
- When a piece sells, remove its rack entry, replace any featured look that points
  to it, update the styling suggestions and remove unused artwork. Saved looks containing missing items are skipped.
- Run `node --test tests/*.test.mjs` and `node build.mjs`. Serve `dist/client` over HTTP
  with JavaScript and WebAssembly MIME types. Open the editor and check the Before toggle,
  download, saved combinations, replacement photo and blocked-worker fallback.

### Assets and attribution

- [MoveNet Lightning Web](https://huggingface.co/onnx-community/movenet-lightning-web/tree/b3bef58ab3f8c766f9b6b5310493e623160c2998/onnx)
  from ONNX Community on Hugging Face. The self-hosted model is the unchanged
  `model_fp16.onnx`, served as `movenet-lightning.onnx`. The Apache 2.0 license
  accompanies it in `assets/fitting-room/engine/`.
- [MediaPipe Selfie Multiclass](https://huggingface.co/senty-au/selfie_multiclass_256x256-ONNX/tree/6db8421a7150ac20558f2c24675078eb3a1a04d0/onnx)
  © Google LLC. The ONNX conversion by senty-au is served unchanged as
  `selfie-multiclass.onnx` with the Apache 2.0 license in the engine folder.
- [ONNX Runtime Web 1.22.0](https://www.npmjs.com/package/onnxruntime-web/v/1.22.0)
  uses the WASM-only ES module, single-threaded inference and its matching runtime.
  The MIT license and third-party notices are in the same directory. These assets
  load on first try-on and require no hosted inference account or API token.
- The editorial photos are Holliewood & Vine’s AI-styled Red Zip, Flowers After Hours
  and Check Please looks. The separate AI-styled fitting model wears plain black
  basics. The shop cards use product photography. The Samples tab uses the existing
  storefront catalog and links back to each sample’s details and attribution.
