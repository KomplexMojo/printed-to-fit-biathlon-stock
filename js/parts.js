// Bought parts for one stock (Option C backbone build). Source: print-design designs/biathlon-stock/PARTS.md
// (items 1, 8, 9, 10, 18 to 30) and the Amazon.ca / Bambu Lab CA shopping list of 2026-12-13.
// Quantities are per stock; the packs listed cover several builds. Amazon.ca prices were not checked.

export const PARTS_CHECKED = "2026-12-13";

export const PARTS_GROUPS = [
  {
    id: "fasteners",
    title: "Screws, nuts and hardware",
    where: "Amazon.ca",
    note: "Every screw is a low-head DIN 7984 in A2 stainless, 4 mm key. A normal socket head (ISO 4762, 5 mm tall) will not fit the 3.5 mm counterbores, so check the head height before you buy. Prices and pack sizes are not checked: pick the variant on the page.",
    items: [
      { id: "m6x25", part: "Low-head socket cap screw", size: "DIN 7984 M6 × 25, A2", need: "2", use: "Action bedding bolts",
        buy: "Pack of 50, M6 × 25 variant", url: "https://www.amazon.ca/DIN7984-Stainless-Hexagon-Socket-Screws/dp/B0BFRNWV4M" },
      { id: "m5x10", part: "Low-head socket cap screw", size: "DIN 7984 M5 × 10, A2", need: "3", use: "Forestock and rear stock",
        buy: "Pack of 50, M5 × 10 variant", url: "https://www.amazon.ca/DIN7984-Stainless-Hexagon-Socket-Screws/dp/B0BFRNWV4M" },
      { id: "m5x12", part: "Low-head socket cap screw", size: "DIN 7984 M5 × 12, A2", need: "6", use: "Beams in the main body, rear stock, grip guard",
        buy: "Pack of 50, M5 × 12 variant", url: "https://www.amazon.ca/DIN7984-Stainless-Hexagon-Socket-Screws/dp/B0BFRNWV4M" },
      { id: "m5x16", part: "Low-head socket cap screw", size: "DIN 7984 M5 × 16, A2", need: "1", use: "Harness track",
        buy: "Pack of 50, M5 × 16 variant", url: "https://www.amazon.ca/DIN7984-Stainless-Hexagon-Socket-Screws/dp/B0BFRNWV4M" },
      { id: "m5x20", part: "Low-head socket cap screw", size: "DIN 7984 M5 × 20, A2", need: "6", use: "Forestock, rear stock, bungee clamp, standing block",
        buy: "Pack of 50, M5 × 20 variant", url: "https://www.amazon.ca/DIN7984-Stainless-Hexagon-Socket-Screws/dp/B0BFRNWV4M" },
      { id: "m5x35", part: "Low-head socket cap screw", size: "DIN 7984 M5 × 35, A2", need: "1", use: "Sling bolt through the hand stop",
        buy: "Pack of 50, M5 × 35 variant", url: "https://www.amazon.ca/DIN7984-Stainless-Hexagon-Socket-Screws/dp/B0BFRNWV4M" },
      { id: "nuts-washers", part: "Hex nuts and flat washers", size: "M5 nut ISO 4032; M8 washer DIN 125 (16 OD × 1.6)", need: "2 nuts, 2 washers",
        use: "Bungee clamp nuts; washers under the bedding bolt heads",
        buy: "448-piece M5/M6/M8 stainless kit", url: "https://www.amazon.ca/Mywish-Machine-Assortment-Stainless-Washers/dp/B0CTJV3ZVM",
        warn: "Check the M8 washer is 16 mm across and 1.6 mm thick." },
      { id: "square-nut", part: "Square nut, thin", size: "DIN 562 M5, 8 mm square × 2.5 mm, A2", need: "1", use: "Standing block lock",
        buy: "Pack of 100, M5", url: "https://www.amazon.ca/Yentll-100pcs-Square-Stainless-Steel/dp/B08N657ZFQ",
        warn: "Many square nuts are 4 mm thick or larger. It must be 8 × 2.5 mm." },
      { id: "tnuts", part: "Slide-in T-nut, 2020 V-slot", size: "M5, 15 × 10 × 4.2 mm", need: "14", use: "Every screw into the aluminium backbone",
        buy: "Pack of 100 (7 stocks)", url: "https://www.amazon.ca/JCSPBYL-Sliding-Standard-Aluminum-Extrusion/dp/B0BK75LJNF",
        alt: { label: "or KOOTANS 100 pcs", url: "https://www.amazon.ca/KOOTANS-Assembly-Fastener-Aluminum-Extrusion/dp/B07PQ13LCQ" } },
      { id: "tube", part: "Aluminium round tube", size: "10 mm OD × 8 mm ID (1 mm wall)", need: "2 × 16 mm", use: "Bedding pillars for the action bolts",
        buy: "One 300 mm length", url: "https://www.amazon.ca/6100%E2%80%910810%E2%80%910300-Aluminum-10mm%E2%80%91ODx8mm%E2%80%91ID-Industrial-Replacement/dp/B098KBM2BC" },
      { id: "loctite", part: "Threadlocker", size: "Loctite 243, 6 ml", need: "A drop per screw", use: "All backbone screws",
        buy: "1 bottle", url: "https://www.amazon.ca/Loctite-1330799-Blue-Resistant-Threadlocker/dp/B004L439FE" },
      { id: "extrusion", part: "Aluminium V-slot profile", size: "20 × 20 (2020) V-slot", need: "One 500 mm bar", use: "The backbone: one cut at 330 mm gives the front and rear beams",
        buy: "Skip if you already have one", url: "" },
    ],
  },
  {
    id: "filament",
    title: "Filament for the final stock",
    where: "Bambu Lab Canada store",
    note: "Prices checked on the store on 2026-12-13, sale prices, before tax. The printed parts use about 2 kg of PAHT-CF with supports and purge, so 3 kg leaves room for one reprint. Dry PAHT-CF at 80 °C for 12 h before printing.",
    items: [
      { id: "paht-cf", part: "PAHT-CF, Black", size: "1 kg with spool", need: "3", use: "Every stock part",
        buy: "3 × $72.59 = $217.77", url: "https://ca.store.bambulab.com/products/paht-cf" },
      { id: "asa", part: "ASA", size: "1 kg with spool", need: "1", use: "The 15 snap-in bolt caps",
        buy: "1 × $23.39", url: "https://ca.store.bambulab.com/products/asa-filament" },
    ],
    total: "Subtotal $241.16 CAD. GST 5 % and BC PST 7 % add about $28.94, so about $270 CAD in all. Free shipping over $60.",
  },
];

export const PARTS_TOOLS = ["4 mm hex key (every screw takes it)"];
export const PARTS_REUSED = ["Steel cross key (recoil lug)", "Sling", "Harness", "Two 8 mm harness bungee cords"];
