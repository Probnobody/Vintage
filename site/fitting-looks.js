// Ordered by piece. A second photograph is optional. The first is always
// the default, including when switching pieces from the original-photo view.
import { photos } from "./fitting-rack.js";

const portrait = (file, label, description) => ({ src: photos + "looks/" + file + ".webp", label, description });
const street = (file, description) => portrait(file, "Street", description);
const studio = (file, description) => portrait(file, "Studio", description);
const redZip = { src: photos + "red-zip.webp", label: "Street", description: "Red faux-leather zip jacket with wide jeans outside a vintage shop" };
const blush = street("blush", "Pink rectangular sunglasses with a navy floral dress in the sunshine");
const lemon = street("lemon", "Butter yellow oval sunglasses and teal polka-dot shorts with a black tank");
const fleaMarket = street("flea-market", "Turquoise print shirt worn over light denim shorts at the market");
const deepPockets = portrait("deep-pockets", "Satin", "Striped satin shirt tucked into a black cargo skirt");

export const portraits = {
  "zara-halter": [
    portrait("black-cherry", "Black Cherry", "Black wide-leg halter jumpsuit with a pleated burgundy bag beside a gold mirror"),
    portrait("black-cherry-clutch", "Bold print", "The same jumpsuit with a printed clutch and a faux-fur coat carried in hand")
  ],
  "paul-harris": [
    portrait("red-zip-mirror", "Mirror", "The jacket worn open over a leopard tee with jeans"),
    redZip
  ],
  "zara-floral": [blush, studio("floral-dress", "Front view of the ivory dress with a navy floral print")],
  "wide-leg": [studio("wide-denim", "Light blue jeans with wide legs and buttoned front pockets"), redZip],
  "pink-frames": [blush],
  bailey: [deepPockets],
  "rachel-roy": [
    { src: photos + "flowers-after-hours.webp", label: "Street", description: "Mustard floral skirt with a dark tee and heels" }
  ],
  "zara-knit": [street("record-shop", "Blue high-neck knit with a flowing brown skirt"), studio("blue-knit", "The blue sleeveless knit from the front")],
  denim: [studio("levi-shorts", "Front view of the relaxed light denim shorts"), fleaMarket],
  "karin-stevens": [portrait("plaid", "Mirror", "Buttoned plaid jacket with relaxed blue jeans and red heels"), studio("plaid-studio", "The short plaid jacket over dark trousers")],
  wilsons: [
    { src: photos + "check-please.webp", label: "Blouse", description: "Dark leather skirt styled with a teal blouse and boots" },
    portrait("checkerboard", "Sweater", "The leather skirt with a pink and red check sweater and heels")
  ],
  "pierre-cardin": [fleaMarket, studio("pierre-studio", "The tropical shirt worn loose over light shorts")],
  "oval-frames": [lemon],
  "zara-midi": [studio("ruched-midi", "Full-length view of a green and blue ruched dress")],
  pendleton: [street("silk", "Navy patterned silk skirt paired with a cream tee and loafers"), studio("silk-studio", "Front view of the silk midi skirt")],
  jantzen: [portrait("record-day", "Record shop", "Geometric print Jantzen shirt worn over blue denim"), studio("jantzen-print", "Long-sleeved geometric print shirt with dark denim")],
  polka: [lemon, studio("polka-studio", "Front view of the pleated teal shorts with black dots")],
  ugg: [portrait("deep-pockets-linen", "Linen", "Cargo skirt styled with a pale blue jacket"), deepPockets],
  "zara-stripe": [street("linen-walk", "Navy and cream striped shorts with a coral tee"), studio("stripe-shorts", "Front view of relaxed navy shorts with vertical cream stripes")]
};
