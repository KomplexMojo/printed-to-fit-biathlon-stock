// Single source of truth for the fit form: measurements, rifle questions, steps and the
// mapping onto the print-design CAD parameters (designs/biathlon-stock/b123d: stock_params.py REGISTRY
// and design_params.py DEMO_PARAMS). `drives` marks the measurements that shape the stock today.
// Only the measurements that shape the stock are asked (Darren 2026-11-29). Clients see the letters A to J
// (no I); the JSON keeps the original form ids (T, G, J, M, P, AA, AG, AH) so the CAD loader is unchanged.
//
// Range semantics:
//   typical: [lo, hi]  outside -> warning ("check this one"), export still allowed
//   limits:  [lo, hi]  outside -> error (almost certainly a typo or wrong unit)
//   builds:  [lo, hi]  outside -> warning: the stock design can't be built to this value, export still allowed.
//                      Copied from print-design#102 (main at 9f350fa); update if the design's range changes.

export const SCHEMA_ID = "biathlon-stock-fit";
export const SCHEMA_VERSION = "1.5.0";
export const APP_VERSION = "1.9.0";

export const MEASUREMENTS = [
  // JSON keys stay the original form ids (the CAD loader reads m_<id>); `letter` is what the client sees (v1.2).
  // `how` is one line on the card; `more` opens in the "?" dialog. `stock` is the area of the stock it shapes
  // (img/stock/, made by tools/gen-stock-images.py from the print-design reference build, left-handed).
  // v1.9 (print-design main, PR 84): AI (trigger to rear harness) dropped: the rear harness is the fixed bungee
  // clamp in the butt and no geometry reads harness_rear_position. Letters of the others are unchanged.
  { id: "T", letter: "A", name: "Shooting side", drives: "Builds the stock left- or right-handed.", group: "head", unit: "side", options: ["L", "R"],
    how: "The hand on the trigger.",
    more: "Your aiming eye is taken to be on the same side. This flips the whole stock: the cheek piece and the harness anchor go on your face side; the bolt notch follows your action; the spare-mag slots and your name panel go on the other side.",
    stock: "stock-side.png", stockCap: "Cheek piece, harness anchor and spare-mag slots (left-handed stock shown)" },
  { id: "S", name: "Aiming eye", group: "head", unit: "side", options: ["L", "R"], derivedFrom: "T",
    how: "Same side as T: your aiming eye always matches your trigger hand." },
  { id: "G", letter: "B", name: "Palm length", drives: "Sets the palm swell on the back of the grip.", group: "hand", unit: "mm", typical: [90, 125], limits: [60, 160],
    how: "Wrist crease to the base of the middle finger.",
    more: "Palm facing you, fingers together and relaxed. Measure from the main crease at the wrist to the crease where the middle finger joins the palm. The swell on the back of the grip is one twentieth of this.",
    stock: "stock-palm.png", stockCap: "Palm swell on the back of the grip" },
  { id: "J", letter: "C", name: "Hand breadth", drives: "Sets where the fore-end rises behind the hand stop.", group: "hand", unit: "mm", typical: [70, 100], limits: [50, 130], builds: [55, 85],
    how: "Across the knuckles, fingers together.",
    more: "Index-finger knuckle to little-finger knuckle, fingers together, with a caliper or a ruler laid across the back of the hand. In prone your support hand sits this far behind the hand stop; the fore-end stays shallow over that length, then rises toward the action.",
    stock: "stock-handrise.png", stockCap: "Shallow fore-end behind the hand stop" },
  { id: "M", letter: "D", name: "Grip diameter", drives: "Sets the girth of the pistol grip.", group: "hand", unit: "mm", typical: [30, 48], limits: [20, 65],
    how: "Largest tube you can wrap, fingertips just touching the palm.",
    more: "Try tubes, bottles or dowels of different sizes. Pick the largest one where your fingertips still just touch the base of your palm. The grip's girth is π times this. Grip length is fixed at 100 mm.",
    stock: "stock-grip.png", stockCap: "Pistol grip" },
  { id: "P", letter: "E", name: "Cheek-to-eye height", drives: "Sets the height of the cheek piece.", group: "head", unit: "mm", typical: [15, 45], limits: [5, 80],
    how: "Cheek contact point up to the centre of the aiming pupil.",
    more: "Settle into your shooting position on your current rifle. A helper photographs your face from the front with a ruler held upright at your cheek. Measure from where your cheek touches the stock up to the centre of the pupil of your aiming eye. The cheek piece is set so your eye lines up with the sights.",
    stock: "stock-cheek.png", stockCap: "Cheek piece (comb)" },
  { id: "AA", letter: "F", name: "Current length of pull", drives: "Sets the length of the stock.", group: "rifle", unit: "mm", typical: [290, 380], limits: [220, 450], builds: [349, 369],
    how: "Trigger blade to the centre of the butt plate.",
    more: "Measure your current rifle, set up as you shoot it, straight along the bore line from the front of the trigger blade to the centre of the butt plate face. One value is used for prone and standing.",
    stock: "stock-lop.png", stockCap: "Butt position" },
  { id: "AG", letter: "G", name: "Trigger to hand-stop", drives: "Sets where the hand stop sits.", group: "rifle", unit: "mm", typical: [300, 480], limits: [200, 600], builds: [345, 363],
    how: "Trigger blade forward to the rear face of the hand stop (the face your hand rests against).",
    more: "Measure on your current rifle with the hand stop where you like it for prone. Stop at its rear face, the trigger side, not the muzzle side. The new hand stop has no rail: it sits at this distance.",
    stock: "stock-handstop.png", stockCap: "Hand stop" },
  { id: "AH", letter: "H", name: "Trigger to front harness", drives: "Sets where the harness anchor sits.", group: "rifle", unit: "mm", typical: [300, 560], limits: [150, 700], builds: [387, 411],
    how: "Trigger blade forward to the front harness connector.",
    more: "Measure on your current rifle to where your harness clips on. The new stock has a fixed T-slot anchor at this distance on your face side, with no rail.",
    stock: "stock-harness.png", stockCap: "Harness anchor" },
];

export const GROUPS = {
  body: "Body",
  hand: "Hand (shooting hand)",
  head: "Head",
  prone: "Prone position",
  standing: "Standing position",
  rifle: "Current rifle",
};

// Rifle details (form page 6). `key` is the JSON key under `rifle`.
export const RIFLE_FIELDS = [
  { key: "make_model", label: "Rifle make and model", type: "text", placeholder: "e.g. Anschütz 1827 F Fortner", required: true },
  { key: "action_type", label: "Action type", type: "choice", options: [
      ["straight_pull", "Straight-pull (Fortner)"], ["bolt", "Bolt action"], ["other", "Other"]] },
  { key: "action_type_other", label: "Other action type", type: "text", showIf: (r) => r.action_type === "other" },
  { key: "action_model_serial", label: "Action model / serial no.", type: "text", placeholder: "Optional" },
  { key: "barrel_make", label: "Barrel make", type: "text" },
  { key: "barrel_length_mm", label: "Barrel length", type: "number", unit: "mm", typical: [450, 700], limits: [300, 900] },
  { key: "barrel_diameter_action_mm", label: "Barrel diameter at the action", type: "number", unit: "mm", typical: [18, 30], limits: [12, 40] },
  { key: "barrel_diameter_muzzle_mm", label: "Barrel diameter at the muzzle", type: "number", unit: "mm", typical: [16, 26], limits: [10, 40] },
  { key: "barrel_profile", label: "Barrel profile", type: "choice", options: [
      ["standard", "Standard"], ["heavy", "Heavy"], ["fluted", "Fluted"], ["unknown", "Not sure"]] },
  { key: "trigger_make_model", label: "Trigger make and model", type: "text" },
  { key: "trigger_type", label: "Trigger type", type: "choice", options: [["single_stage", "Single-stage"], ["two_stage", "Two-stage"]] },
  { key: "rear_sight", label: "Rear sight (diopter)", type: "text", placeholder: "Make and model" },
  { key: "front_sight", label: "Front sight", type: "text", placeholder: "Make and model" },
  { key: "snow_cover", label: "Snow cover fitted?", type: "choice", options: [["yes", "Yes"], ["no", "No"]] },
  { key: "current_stock", label: "Current stock", type: "text", placeholder: "Make and model" },
  { key: "spare_mag_count", label: "Spare magazines carried", type: "number", unit: "count", typical: [4, 4], limits: [0, 8], step: 1,
    hint: "Your new stock holds four spares (IBU racing standard)." },
  { key: "spare_mag_location", label: "Where are the spares carried?", type: "choice", options: [["forend", "Fore-end"], ["butt", "Butt"], ["other", "Other"]] },
  { key: "harness", label: "Harness type", type: "text" },
  { key: "hand_stop_rail", label: "Hand-stop and rail model", type: "text" },
  { key: "sling_type", label: "Sling", type: "choice", options: [["larsen", "Larsen"], ["anschutz", "Anschütz"]],
    hint: "Your sling's end tab slides into a slot inside the hand stop. We shape the slot for this sling's tab and brass eyelet." },
  { key: "standing_block_type", label: "Standing block", type: "choice", options: [["palm_saddle", "Palm saddle"], ["slab", "Slab"]],
    hint: "The block under the action that rests on your palm when standing. Palm saddle: deeper, wider at the bottom with a shallow dish for the palm (our default). Slab: a narrow, flat block like the factory stock." },
  { key: "butt_type", label: "Butt", type: "choice", options: [["fork", "Swept fork"], ["skeleton", "Skeleton"]],
    hint: "The rear of the stock behind your cheek. Swept fork: a solid core that opens into a fork (our default). Skeleton: one thickness opened by two windows." },
  { key: "weight_kg", label: "Rifle weight today", type: "number", unit: "kg", typical: [2.8, 5.2], limits: [2, 7], step: 0.01,
    hint: "Ready to shoot, without magazines." },
];

export const PHOTO_SLOTS = [
  { key: "harness_clip", label: "Harness clip", hint: "Ruler in frame." },
  { key: "sling_clip", label: "Sling clip", hint: "Ruler in frame." },
  { key: "rifle_left", label: "Whole rifle, left side", hint: "Plain background." },
  { key: "rifle_right", label: "Whole rifle, right side", hint: "Plain background." },
  { key: "prone_side", label: "Prone, from the side", hint: "Tape in frame." },
  { key: "standing_side", label: "Standing, from the side", hint: "Tape in frame." },
  { key: "face_front", label: "Face in position, from the front", hint: "Ruler at the cheek (helps with E)." },
];

export const CLIENT_FIELDS = [
  { key: "name", label: "Full name", type: "text", required: true, autocomplete: "name",
    hint: "Debossed on the side of your stock, as written here." },
  { key: "email", label: "Email", type: "email", required: true, autocomplete: "email" },
  { key: "phone", label: "Phone", type: "tel", autocomplete: "tel" },
  { key: "club_nation", label: "Club / nation", type: "text", placeholder: "e.g. CNSC",
    hint: "Debossed on the stock under your name. Keep it short." },
  { key: "date_measured", label: "Date measured", type: "date", required: true },
  { key: "measured_by", label: "Measured by (helper)", type: "text" },
];

// Wizard steps. `figs` are the drawings from the printed form.
export const STEPS = [
  { id: "welcome", title: "Welcome", kind: "welcome" },
  { id: "client", title: "Your details", kind: "client" },
  { id: "sides", title: "Shooting side", kind: "measure", ids: ["T"],
    intro: "Which way round your stock is built." },
  { id: "hand", title: "Shooting hand", kind: "measure", ids: ["G", "J", "M"],
    figs: [["fig3-hand.svg", "Fig. 1 · Shooting hand, palm facing you"]],
    intro: "Palm facing you, fingers together and relaxed." },
  { id: "head", title: "Cheek height", kind: "measure", ids: ["P"],
    figs: [["fig4-head.svg", "Fig. 2 · Head, front, in shooting posture"]],
    intro: "In your shooting position, with a helper." },
  { id: "rifle", title: "Current rifle", kind: "measure", ids: ["AA", "AG", "AH"],
    figs: [["fig7-rifle.svg", "Fig. 3 · Your current rifle, side view"]],
    intro: "Measure the rifle you shoot now, set up as you shoot it." },
  { id: "rifle-details", title: "Rifle details", kind: "rifle" },
  { id: "photos", title: "Photos and notes", kind: "photos" },
  { id: "review", title: "Review and send", kind: "review" },
  { id: "parts", title: "Purchase parts", kind: "parts" },
];

// Cross-field checks: return a message when something looks inconsistent (warning only).
export const CROSS_CHECKS = [
];

// IBU limits that the CAD model checks (Material Catalogue references from the stock brief).
export const IBU_CONSTRAINTS = [
  { id: "forestock_depth", rule: "IBU MC 3.1.6.4 a", limit_mm: { max: 140 },
    text: "Forestock depth below the bore line, including magazine and trigger guard, at most 140 mm. The pistol grip is not counted.",
    affected_parameters: ["standing_block_type", "block_height", "handstop_height", "forend_depth"] },
  { id: "cheek_piece", rule: "IBU MC 3.1.6.4 b", limit_mm: { max: 40 },
    text: "Cheek piece thickness at most 40 mm.", affected_parameters: ["comb_width"] },
  { id: "no_folding", rule: "IBU MC 3.1.6.4 c", text: "No folding stock; joints tool-only and rigid.", affected_parameters: [] },
  { id: "trigger_guard", rule: "IBU MC 3.1.6.4 g", text: "Trigger guard closed and rigid.", affected_parameters: ["guard_bottom"] },
  { id: "min_weight", rule: "IBU MC 3.1.6.4 i", limit_kg: { min: 3.5 },
    text: "Rifle at least 3.5 kg without magazines and ammunition." , affected_parameters: [] },
  { id: "marking_surface", rule: "IBU MC 3.1.6.4 l", limit_mm: { min_height: 40, start_from_trigger: 150 },
    text: "Flat marking surface at least 40 mm high on both sides, starting 150 mm in front of the trigger; no joint or bolt heads in it.",
    affected_parameters: ["handstop_position", "harness_front_position", "front_split"] },
  { id: "sling_width", rule: "IBU MC (sling)", limit_mm: { max: 40 }, text: "Sling at most 40 mm wide.", affected_parameters: ["sling_type", "sling_tab_w"] },
];

// CAD parameter mapping onto print-design designs/biathlon-stock/b123d (stock_params.py REGISTRY,
// design_params.py DEMO_PARAMS). The `fusion` key is kept for the record format; it names the build123d row. Only what the athlete changes is listed (HANDOFF "Decided"):
// stock length, cheek height, hand stop, harness positions, spare-mag side, the grip girth and swell, the sling type
// and the standing block variant. Everything else (butt plate, hooks, block mount, grip length, action inlet) is fixed in CAD.
// method: "direct"  value = the measurement as given
//         "derived" value = formula of measurements (formula given as text and computed here)
//         "rifle"   value from the rifle details
// Coordinate frame (same as the CAD model): X forward along the bore, 0 at the trigger blade;
// Y up, 0 on the bore line; Z lateral, +Z is the shooter's right.
const sideWord = (s) => (s === "L" ? "left" : s === "R" ? "right" : null);
export const CAD_PARAMETERS = [
  { param: "handedness", unit: null, sources: ["T"], method: "direct", fusion: "face_side",
    compute: (m) => sideWord(m.T),
    note: "CAD face_side: +1 left-handed, -1 right-handed. Flips the cheek, grip and every face-side feature." },
  { param: "bolt_side", unit: null, sources: ["T"], method: "derived", formula: "same side as T", fusion: "bolt_dir",
    compute: (m) => sideWord(m.T),
    note: "CAD bolt_dir: +1 right, -1 left. Left and right-hand actions put the bolt on the shooting side, so it follows T." },
  { param: "mag_side", unit: null, sources: ["T"], method: "derived", formula: "same side as T", fusion: "mag_side",
    compute: (m) => sideWord(m.T),
    note: "CAD mag_side: +1 right, -1 left; the shooting-hand side, away from the cheek. The harness boss goes on the other side." },
  { param: "sling_type", unit: null, sources: ["rifle.sling_type"], method: "rifle", fusion: "sling_type",
    compute: (m, r) => r?.sling_type ?? null,
    note: "CAD sling_type: 1 Larsen, 2 Anschütz. Shapes the slot inside the hand stop for the sling's end tab and brass grommet." },
  { param: "standing_block_type", unit: null, sources: ["rifle.standing_block_type"], method: "rifle", fusion: "standing_block_type",
    compute: (m, r) => r?.standing_block_type ?? null,
    note: "CAD standing_block_type: 1 slab, 2 palm saddle (default when null). Picks the standing block below its fixed mount; the block prints as its own part and slides onto the grip guard's rail." },
  { param: "butt_type", unit: null, sources: ["rifle.butt_type"], method: "rifle", fusion: "butt_type",
    compute: (m, r) => r?.butt_type ?? null,
    note: "CAD butt_type: 1 skeleton, 2 swept fork (default when null). Picks the rear stock's shape; butt plate, hooks and comb are the same." },
  { param: "lop", unit: "mm", sources: ["AA"], method: "direct", fusion: "lop = m_AA",
    compute: (m) => m.AA ?? null,
    note: "Trigger blade to butt-plate centre; one value for prone and standing. The rear stock length follows it." },
  { param: "cheek_to_eye", unit: "mm", sources: ["P"], method: "direct", fusion: "cheek_to_eye = m_P",
    compute: (m) => m.P ?? null, note: "Comb top = sight-line height above the bore minus this." },
  { param: "handstop_position", unit: "mm", sources: ["AG"], method: "direct", fusion: "handstop_position = m_AG",
    compute: (m) => m.AG ?? null, ibu: "marking_surface", note: "Trigger blade to the hand stop's rear face." },
  { param: "prone_hand_length", unit: "mm", sources: ["J"], method: "direct", fusion: "prone_hand_length = m_J",
    compute: (m) => m.J ?? null, note: "Hand width: the fore-end underside rises to the shallow hand zone this far behind the hand stop (belly_x1 = handstop_position - prone_hand_length)." },
  { param: "harness_front_position", unit: "mm", sources: ["AH"], method: "direct", fusion: "harness_front_position = m_AH",
    compute: (m) => m.AH ?? null, ibu: "marking_surface", note: "X of the harness T-slot boss (forward of the trigger is positive)." },
  { param: "grip_circumference", unit: "mm", sources: ["M"], method: "derived", formula: "pi * M", fusion: "grip_circumference = PI * m_M",
    compute: (m) => (m.M ? round1(Math.PI * m.M) : null), note: "Grip girth on the grip guard part. Depth = 40 mm x girth / 125.7 mm, width = 36 mm x girth / 125.7 mm; the front stays put and the grip grows toward the palm. Grip length is fixed at 100 mm in CAD (not fitted, exempt from the IBU 140 mm depth)." },
  { param: "grip_swell", unit: "mm", sources: ["G"], method: "derived", formula: "G / 20", fusion: "grip_swell = m_G / 20",
    compute: (m) => (m.G ? round1(m.G / 20) : null), note: "Palm swell on the grip's back (starting rule)." },
];

// Name, club and serial debossed on the stock (print-design r49). The serial is a hash of the full
// CAD configuration, so the CAD build assigns it; the app leaves it null.
export const MARKING = {
  source: "client.name and client.club_nation",
  serial_note: "Assigned by the CAD build (stock_params.config_serial: hash of every parameter, name, club and design revision, e.g. R49-SFQ2TW).",
};

function round1(x) { return Math.round(x * 10) / 10; }

export const COORDINATE_FRAME = {
  description: "Shooting frame used by the CAD model (print-design designs/biathlon-stock/b123d).",
  x: "Forward along the bore, 0 at the trigger blade",
  y: "Up in the shooting position, 0 on the bore line",
  z: "Lateral, +Z is always the shooter's right",
};
