// Front-view calibration. Width and length are visual proportions relative to
// detected shoulder span and torso length, independent of the listed size.
const rack = [
  // Asset, name, displayed size, public listing, layer, width, length, top offset, photo mask.
  // The first two positions set the opening look and the first swipe.
  ["zara-halter", "Zara halter jumpsuit", "S", "198813101274", "jumpsuit", 1.55, 2.95, -.12, "white"],
  ["pierre-cardin", "Pierre Cardin tropical", "M", "198811916548", "top", 2.12, 1.39, -.21, "white"],
  ["zara-floral", "Zara floral dress", "S", "198811903715", "dress", 1.38, 1.74, -.16, "white"],
  ["wide-leg", "We The Free wide-leg jeans", "29", "198790845888", "bottom", 1.68, 2.17, -.39, "white"],
  ["pink-frames", "Blush rectangle frames", "Sunglasses", "198795864010", "eyes", 1, 0, 0, "white"],
  ["bailey", "Bailey/44 satin blouse", "XS", "198866318140", "top", 1.94, 1.36, -.21, "white"],
  ["rachel-roy", "Rachel Roy floral skirt", "10", "198862760914", "bottom", 1.42, .97, -.38],
  ["zara-knit", "Zara high-neck knit", "L", "198813108872", "top", 1.09, 1.21, -.25, "white"],
  ["denim", "Levi’s 454 shorts", "W30", "198795732173", "bottom", 1.49, 1.02, -.34],
  ["karin-stevens", "Karin Stevens plaid", "6", "198813107594", "jacket", 2.6, 1.35, -.23, "white"],
  ["wilsons", "Wilsons leather skirt", "10", "198862749321", "bottom", 1.29, 1.2, -.39],
  ["paul-harris", "Paul Harris red zip", "L", "198862759299", "jacket", 1.61, 1.32, -.213],
  ["oval-frames", "Butter yellow ovals", "Sunglasses", "198795865868", "eyes", 1, 0, 0, "white"],
  ["zara-midi", "Zara ruched midi", "XS", "198795744714", "dress", 2.03, 2.5, -.2, "white"],
  ["pendleton", "Pendleton silk skirt", "S", "198811847650", "bottom", 1.4, 1.44, -.35, "white"],
  ["jantzen", "Jantzen print shirt", "L", "198795744875", "top", 2.41, 1.33, -.23, "white"],
  ["polka", "Teal polka-dot shorts", "10", "198795741001", "bottom", 1.5, .94, -.38, "white"],
  ["ugg", "UGG cargo skirt", "XS", "198862762968", "bottom", 1.35, 1.82, -.4],
  ["zara-stripe", "Zara stripe shorts", "L", "198795734578", "bottom", 1.45, .92, -.32]
];

export const photos = "assets/fitting-room/";
export const pieces = rack.map(([id, name, size, ebay, slot, width, length, offset, mask]) => ({
  id, name, size: slot === "eyes" ? size : "Size " + size, ebay, slot, width, length, offset, mask,
  img: photos + id + ".webp",
  category: ({ jacket: "Tops", top: "Tops", bottom: "Bottoms", dress: "One-pieces", jumpsuit: "One-pieces", eyes: "Extras" })[slot]
}));

// Keep the existing storefront's illustrative finds separate from merchandise.
const samples = {
  B1: ["jacket", 1.78, 1.29, -.21], S432B3EF5: ["dress", 1.49, 1.98, -.13],
  B10: ["dress", 1.49, 1.69, -.12], B6: ["hat", 1.16],
  SC573BA4B: ["bag", .82], S52495D6C: ["earrings", .25],
  SEF23B100: ["necklace", .61], SEB9EC9E5: ["eyes", 1],
  B18: ["shoe", .62], SBFED9B79: ["shoe", .63],
  S5C8D0CE0: ["pair", 1.04], SAADD0092: ["pair", 1.02]
};
export function sampleRack(items) {
  return items.filter(item => item.cat === "fashion" && samples[item.id]).map(({id, title, img}) => {
    const [slot, width, length, offset] = samples[id];
    return { id, name: title, img, slot, width, length, offset, category: "Samples", size: "Sample" };
  });
}

export const looks = [
  { name: "Red Zip", id: "paul-harris", photo: "red-zip", tip: "Balance the fitted jacket with wide denim and a pointed heel." },
  { name: "Flowers After Hours", id: "rachel-roy", photo: "flowers-after-hours", tip: "Tuck a faded tee into the floral skirt and add gold hoops." },
  { name: "Check Please", id: "wilsons", photo: "check-please", tip: "Pair the leather skirt with a loose jewel-tone blouse." }
];
export function combine(current, piece) {
  const conflicts = {
    dress: ["top", "bottom", "jumpsuit"], jumpsuit: ["top", "bottom", "dress"],
    bottom: ["dress", "jumpsuit"], top: ["dress", "jumpsuit"], shoe: ["pair"], pair: ["shoe"]
  };
  return [...current.filter(p => p.slot !== piece.slot && !conflicts[piece.slot]?.includes(p.slot)), piece];
}

// Styling suggestions by product ID, independent of tagged size and availability.
const companions = {
  "zara-halter":["pink-frames"],
  "paul-harris":["wide-leg"], "wide-leg":["paul-harris"],
  "zara-floral":["oval-frames"], "pink-frames":["bailey","denim"],
  bailey:["denim"], denim:["bailey"], "rachel-roy":["zara-knit"],
  "zara-knit":["pendleton"], "karin-stevens":["wilsons"], wilsons:["karin-stevens"],
  "pierre-cardin":["zara-stripe"], "zara-stripe":["pierre-cardin"],
  "oval-frames":["zara-floral"], "zara-midi":["pink-frames"],
  pendleton:["zara-knit"], jantzen:["ugg"], ugg:["jantzen"], polka:["zara-knit"]
};

export function styleWith(item) {
  return (companions[item.id] || []).map(id=>pieces.find(p=>p.id===id)).filter(Boolean);
}

export function sizeGuide(item) {
  if(item.slot==="eyes") return "Compare frame width, bridge and temple length with glasses you wear.";
  const checks={
    bottom:["wide-leg","denim","polka","zara-stripe"].includes(item.id)
      ? "waistband, rise, hip width and inseam" : "waistband, hip width and waist-to-hem length",
    top:"chest width, shoulder width and length",
    jacket:"chest width, shoulders and sleeve length over the layers you usually wear",
    dress:"chest width, waist, hips and shoulder-to-hem length",
    jumpsuit:"chest width, waist, hip width, shoulder-to-crotch length and inseam"
  };
  return "Lay a similar piece you love flat. Compare its "+checks[item.slot]+
    " with the listing, using the same units and measuring points."+
    (item.id==="denim" ? " The Levi’s shorts are listed with a 10-inch inseam." : "");
}

// Compare like-for-like dimensions of two garments. No body measurements or
// fits/doesn't-fit predictions are inferred from photos or tag conversions.
export function dimensions(item) {
  const options={
    eyes:["Frame width","Temple length","Bridge width"],
    jacket:["Chest width","Shoulder width","Sleeve length","Length"],
    top:["Chest width","Shoulder width","Length"],
    dress:["Chest width","Waist laid flat","Hip width","Length"],
    jumpsuit:["Chest width","Waist laid flat","Hip width","Shoulder to crotch","Inseam"],
    bottom:["Waist laid flat","Hip width","Length"]
  };
  if(["wide-leg","denim","polka","zara-stripe"].includes(item.id)) {
    return ["Inseam","Waist laid flat","Rise","Hip width"];
  }
  return options[item.slot] || [];
}

export function compareDimension(label,stock,favorite,unit) {
  if(!Number.isFinite(stock) || !Number.isFinite(favorite) || stock<=0 || favorite<=0) return "";
  const delta=Math.round((stock-favorite)*100)/100;
  if(!delta) return "Both pieces have the same measurement here.";
  const width=/width|flat/i.test(label);
  const word=width ? (delta>0?"wider":"narrower") : (delta>0?"longer":"shorter");
  return "The shop piece is "+Math.abs(delta)+" "+unit+" "+word+" here.";
}
