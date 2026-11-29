// Single source of truth for the fit form: measurements, rifle questions, steps and the
// mapping onto the print-design CAD parameters (designs/biathlon-stock/fusion: stock_params.py REGISTRY
// and fusion_build_demo.py DEMO_PARAMS). `drives` marks the measurements that shape the stock today.
// Letters A to AJ (no I, no O) and their meanings match the printed Fit Measurement Form
// exactly; the stock brief relies on them, so never re-letter.
//
// Range semantics:
//   typical: [lo, hi]  outside -> warning ("check this one"), export still allowed
//   limits:  [lo, hi]  outside -> error (almost certainly a typo or wrong unit)

export const SCHEMA_ID = "biathlon-stock-fit";
export const SCHEMA_VERSION = "1.1.0";
export const APP_VERSION = "1.1.0";

export const MEASUREMENTS = [
  // ---- Body ----
  { id: "A", name: "Standing height", group: "body", unit: "mm", typical: [1450, 2050], limits: [1000, 2400],
    how: "Barefoot, back and heels against a wall; floor to top of head." },
  { id: "B", name: "Upper arm length", group: "body", unit: "mm", typical: [270, 400], limits: [180, 500],
    how: "Arm hanging; bony shoulder point to tip of the elbow." },
  { id: "C", name: "Forearm length", group: "body", unit: "mm", typical: [220, 320], limits: [150, 420],
    how: "Elbow bent 90°; elbow crease to wrist crease." },
  { id: "D", name: "Crook-of-elbow reach", group: "body", unit: "mm", typical: [280, 420], limits: [200, 520],
    how: "Elbow bent 90°, rod laid along the forearm: inside of the elbow crook to the pad of the index finger's first joint (trigger position)." },
  { id: "E", name: "Shoulder pocket depth", group: "body", unit: "mm", typical: [3, 35], limits: [0, 80],
    how: "Fig. 2b. Stand relaxed, shooting arm hanging. Hold a ruler upright across the front of the shooting shoulder so it touches the collarbone and the front of the upper arm. E is the deepest gap between the ruler and your body (the hollow where the butt plate sits)." },
  // ---- Hand ----
  { id: "F", name: "Hand length", group: "hand", unit: "mm", typical: [160, 215], limits: [120, 260],
    how: "Palm flat, fingers together: wrist crease to middle fingertip." },
  { id: "G", name: "Palm length", drives: "Sets the palm swell on the back of the grip.", group: "hand", unit: "mm", typical: [90, 125], limits: [60, 160],
    how: "Wrist crease to the crease at the base of the middle finger." },
  { id: "H", name: "Index finger reach", group: "hand", unit: "mm", typical: [40, 70], limits: [25, 95],
    how: "Index finger straight: base crease to the crease of the first joint from the tip." },
  { id: "J", name: "Hand breadth", drives: "Sets the length of the pistol grip.", group: "hand", unit: "mm", typical: [70, 100], limits: [50, 130],
    how: "Across the knuckles, index to little finger, fingers together (caliper or ruler)." },
  { id: "K", name: "Hand circumference", group: "hand", unit: "mm", typical: [170, 240], limits: [130, 300],
    how: "Tape around the knuckles, thumb excluded." },
  { id: "L", name: "Wrist circumference", group: "hand", unit: "mm", typical: [130, 195], limits: [100, 250],
    how: "Tape around the wrist just above the wrist bone." },
  { id: "M", name: "Grip diameter", drives: "Sets the girth of the pistol grip.", group: "hand", unit: "mm", typical: [30, 48], limits: [20, 65],
    how: "Largest tube or dowel you can wrap with fingertips just touching the palm." },
  { id: "N", name: "Thumb length", group: "hand", unit: "mm", typical: [50, 75], limits: [35, 100],
    how: "Base crease of the thumb to the thumb tip." },
  // ---- Head ----
  { id: "P", name: "Cheek-to-eye height", drives: "Sets your cheek (comb) height.", group: "head", unit: "mm", typical: [15, 45], limits: [5, 80],
    how: "Head in shooting posture: cheek contact point up to the centre of the aiming pupil (mirror or photo)." },
  { id: "Q", name: "Pupil distance", group: "head", unit: "mm", typical: [54, 74], limits: [45, 85],
    how: "Centre of one pupil to the other (optician's PD)." },
  { id: "R", name: "Eye-to-cheek offset", group: "head", unit: "mm", typical: [10, 45], limits: [0, 70],
    how: "Sideways distance, aiming pupil to cheek contact point." },
  { id: "S", name: "Aiming eye", group: "head", unit: "side", options: ["L", "R"],
    how: "Dominant eye test: left or right." },
  { id: "T", name: "Shooting hand", drives: "Sets which side the cheek, grip and spare mags go.", group: "head", unit: "side", options: ["L", "R"],
    how: "Hand on the trigger: left or right." },
  // ---- Prone ----
  { id: "U", name: "Shoulder pocket height, prone", group: "prone", unit: "mm", typical: [60, 150], limits: [30, 220],
    how: "In prone with rifle: top to bottom of where the butt plate touches the shoulder." },
  { id: "V", name: "Elbow to hand-stop", group: "prone", unit: "mm", typical: [250, 420], limits: [150, 550],
    how: "Support elbow on the mat to the front of the support hand at the hand-stop." },
  { id: "W", name: "Neck angle, prone", group: "prone", unit: "deg", typical: [20, 75], limits: [0, 120],
    how: "Angle between the line of the back and the line of the neck, head on the comb." },
  { id: "X", name: "Pocket to armpit, prone", group: "prone", unit: "mm", typical: [30, 120], limits: [10, 200],
    how: "Centre of the shoulder pocket straight down to the armpit crease (sets the hook)." },
  // ---- Standing ----
  { id: "Y", name: "Shoulder pocket height, standing", group: "standing", unit: "mm", typical: [60, 150], limits: [30, 220],
    how: "In standing with rifle: top to bottom of where the butt plate touches the shoulder." },
  { id: "Z", name: "Support hand height", group: "standing", unit: "mm", typical: [100, 320], limits: [30, 450],
    how: "Support elbow resting on the hip: top of the hip bone up to the top of the support hand (forend contact)." },
  // ---- Current rifle ----
  { id: "AA", name: "Current length of pull", drives: "Sets the length of your new stock.", group: "rifle", unit: "mm", typical: [290, 380], limits: [220, 450],
    how: "Trigger blade to the centre of the butt plate face." },
  { id: "AB", name: "Current comb height", group: "rifle", unit: "mm", typical: [-10, 70], limits: [-60, 120], signed: true,
    how: "Comb top relative to bore centre line (+ above, − below)." },
  { id: "AC", name: "Current butt plate drop", group: "rifle", unit: "mm", typical: [20, 110], limits: [0, 180],
    how: "Bore centre line down to the centre of the butt plate." },
  { id: "AD", name: "Current butt height", group: "rifle", unit: "mm", typical: [100, 160], limits: [60, 220],
    how: "Butt plate heel (top) to toe (bottom), hook excluded." },
  { id: "AE", name: "Current hook length", group: "rifle", unit: "mm", typical: [0, 110], limits: [0, 180],
    how: "Butt plate face back to the rear tip of the hook." },
  { id: "AF", name: "Current hook drop", group: "rifle", unit: "mm", typical: [90, 220], limits: [40, 300],
    how: "Bore centre line down to the hook's inside contact surface." },
  { id: "AG", name: "Trigger to hand-stop", drives: "Sets where the hand stop sits.", group: "rifle", unit: "mm", typical: [300, 480], limits: [200, 600],
    how: "Trigger blade forward to the front face of the hand-stop." },
  { id: "AH", name: "Trigger to front harness", drives: "Sets where the front harness anchor sits.", group: "rifle", unit: "mm", typical: [300, 560], limits: [150, 700],
    how: "Trigger blade forward to the front harness connector." },
  { id: "AI", name: "Trigger to rear harness", drives: "Sets where the rear harness anchor sits.", group: "rifle", unit: "mm", typical: [100, 380], limits: [30, 500],
    how: "Trigger blade back to the rear harness connector." },
  { id: "AJ", name: "Trigger to standing hand", group: "rifle", unit: "mm", typical: [80, 280], limits: [30, 450],
    how: "Trigger blade forward to the centre of the support hand in standing." },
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
  { key: "bolt_side", label: "Bolt handle side", type: "choice", options: [["L", "Left"], ["R", "Right"]],
    hint: "Seen from behind, with the rifle in your shoulder. Needed for the bolt notch in the stock." },
  { key: "mag_side", label: "Spare magazine side", type: "choice", options: [
      ["auto", "Away from my cheek (standard)"], ["L", "Left"], ["R", "Right"]],
    hint: "Seen from behind. The four spares always sit in the same place along the fore-end; the harness anchor goes on the other side." },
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
  { key: "face_front", label: "Face in position, from the front", hint: "Ruler at the cheek (helps P and R)." },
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
  { id: "sides", title: "Eye and hand", kind: "measure", ids: ["S", "T"], figs: [["fig4-head.svg", "Head, front"]],
    intro: "These two set which way round your stock is built. Everything on the cheek and palm side follows your shooting hand." },
  { id: "body", title: "Body", kind: "measure", ids: ["A", "B", "C", "D", "E"],
    figs: [["fig1-standing-front.svg", "Fig. 1 · Standing, front"], ["fig2a-side-arm-bent.svg", "Fig. 2a · Side view, arm bent"], ["fig2b-shoulder-pocket.svg", "Fig. 2b · Shoulder pocket depth (E)"]],
    intro: "Stand barefoot. Use your shooting arm for B to E." },
  { id: "hand", title: "Shooting hand", kind: "measure", ids: ["F", "G", "H", "J", "K", "L", "M", "N"],
    figs: [["fig3-hand.svg", "Fig. 3 · Shooting hand, palm facing you"]],
    intro: "Palm facing you, fingers together and relaxed." },
  { id: "head", title: "Head", kind: "measure", ids: ["P", "Q", "R"],
    figs: [["fig4-head.svg", "Fig. 4 · Head, front, in shooting posture"]],
    intro: "Pupil distance (Q) is on most glasses prescriptions. For P and R, settle into position on your rifle and have a helper photograph your face from the front with a ruler at your cheek." },
  { id: "prone", title: "Prone", kind: "measure", ids: ["U", "V", "W", "X"],
    figs: [["fig5-prone.svg", "Fig. 5 · Prone, side view"]],
    intro: "With your rifle, sling and harness, in race clothing. A helper measures from the side; a side photo with a tape in frame helps." },
  { id: "standing", title: "Standing", kind: "measure", ids: ["Y", "Z"],
    figs: [["fig6-standing.svg", "Fig. 6 · Standing, side view"]],
    intro: "Support elbow resting on the hip. The butt is fixed, so it must suit both prone and standing." },
  { id: "rifle", title: "Current rifle", kind: "measure", ids: ["AA", "AB", "AC", "AD", "AE", "AF", "AG", "AH", "AI", "AJ"],
    figs: [["fig7-rifle.svg", "Fig. 7 · Your current rifle, side view"]],
    intro: "Measure the stock you shoot now, with the butt set the way you use it today. This becomes the starting point for your fixed printed butt." },
  { id: "rifle-details", title: "Rifle details", kind: "rifle" },
  { id: "photos", title: "Photos and notes", kind: "photos" },
  { id: "review", title: "Review and send", kind: "review" },
];

// Cross-field checks: return a message when something looks inconsistent (warning only).
export const CROSS_CHECKS = [
  { ids: ["F", "G"], test: (v) => v.G >= v.F, msg: "Palm length (G) should be shorter than hand length (F)." },
  { ids: ["F", "H"], test: (v) => v.H >= v.F, msg: "Index finger reach (H) should be shorter than hand length (F)." },
  { ids: ["J", "K"], test: (v) => v.K < 2 * v.J, msg: "Hand circumference (K) is usually a little over twice the hand breadth (J)." },
  { ids: ["A", "B", "C"], test: (v) => v.B + v.C > 0.45 * v.A, msg: "Upper arm (B) plus forearm (C) look long for your height (A). Please re-check." },
  { ids: ["C", "D"], test: (v) => v.D <= v.C, msg: "Crook-of-elbow reach (D) runs past the wrist to the finger, so it is normally longer than the forearm (C)." },
  { ids: ["AJ", "AG"], test: (v) => v.AJ >= v.AG, msg: "Your standing hand (AJ) is normally behind the hand-stop (AG)." },
  { ids: ["AF", "AC"], test: (v) => v.AF <= v.AC, msg: "Hook drop (AF) is normally lower than the butt plate centre (AC)." },
];

// IBU limits that the CAD model checks (Material Catalogue references from the stock brief).
export const IBU_CONSTRAINTS = [
  { id: "forestock_depth", rule: "IBU MC 3.1.6.4 a", limit_mm: { max: 140 },
    text: "Forestock depth below the bore line, including magazine and trigger guard, at most 140 mm.",
    affected_parameters: ["grip_length", "block_height", "handstop_height", "forend_depth"] },
  { id: "cheek_piece", rule: "IBU MC 3.1.6.4 b", limit_mm: { max: 40 },
    text: "Cheek piece thickness at most 40 mm.", affected_parameters: ["comb_width"] },
  { id: "no_folding", rule: "IBU MC 3.1.6.4 c", text: "No folding stock; joints tool-only and rigid.", affected_parameters: [] },
  { id: "trigger_guard", rule: "IBU MC 3.1.6.4 g", text: "Trigger guard closed and rigid.", affected_parameters: ["guard_bottom"] },
  { id: "min_weight", rule: "IBU MC 3.1.6.4 i", limit_kg: { min: 3.5 },
    text: "Rifle at least 3.5 kg without magazines and ammunition (ballast pockets if short)." , affected_parameters: [] },
  { id: "marking_surface", rule: "IBU MC 3.1.6.4 l", limit_mm: { min_height: 40, start_from_trigger: 150 },
    text: "Flat marking surface at least 40 mm high on both sides, starting 150 mm in front of the trigger; no joint or bolt heads in it.",
    affected_parameters: ["handstop_position", "harness_front_position", "front_split"] },
  { id: "sling_width", rule: "IBU MC (sling)", limit_mm: { max: 40 }, text: "Sling at most 40 mm wide.", affected_parameters: ["sling_slot_width"] },
];

// CAD parameter mapping onto print-design designs/biathlon-stock/fusion (stock_params.py REGISTRY,
// fusion_build_demo.py DEMO_PARAMS). Only what the athlete changes is listed (HANDOFF "Decided"):
// stock length, cheek height, hand stop, harness positions, spare-mag side and the grip.
// Everything else (butt plate, hooks, block, action inlet) is a fixed dimension in CAD.
// method: "direct"  value = the measurement as given
//         "derived" value = formula of measurements (formula given as text and computed here)
//         "rifle"   value from the rifle details
// Coordinate frame (same as the Fusion model): X forward along the bore, 0 at the trigger blade;
// Y up, 0 on the bore line; Z lateral, +Z is the shooter's right.
const sideWord = (s) => (s === "L" ? "left" : s === "R" ? "right" : null);
export const CAD_PARAMETERS = [
  { param: "handedness", unit: null, sources: ["T"], method: "direct", fusion: "face_side",
    compute: (m) => sideWord(m.T),
    note: "Fusion face_side: +1 left-handed, -1 right-handed. Flips the cheek, grip and every face-side feature." },
  { param: "bolt_side", unit: null, sources: ["rifle.bolt_side"], method: "rifle", fusion: "bolt_dir",
    compute: (m, r) => sideWord(r.bolt_side),
    note: "Fusion bolt_dir: +1 right, -1 left. Hardware side, not tied to handedness." },
  { param: "mag_side", unit: null, sources: ["rifle.mag_side", "T"], method: "rifle", fusion: "mag_side",
    compute: (m, r) => (r.mag_side === "L" || r.mag_side === "R" ? sideWord(r.mag_side) : sideWord(m.T)),
    note: "Fusion mag_side: +1 right, -1 left; default -face_side (away from the cheek, which is the shooting-hand side). The harness boss goes on the other side." },
  { param: "lop", unit: "mm", sources: ["AA"], method: "direct", fusion: "lop = m_AA",
    compute: (m) => m.AA ?? null,
    note: "Trigger blade to butt-plate centre; one value for prone and standing. The rear stock length follows it." },
  { param: "cheek_to_eye", unit: "mm", sources: ["P"], method: "direct", fusion: "cheek_to_eye = m_P",
    compute: (m) => m.P ?? null, note: "Comb top = sight-line height above the bore minus this." },
  { param: "handstop_position", unit: "mm", sources: ["AG"], method: "direct", fusion: "handstop_position = m_AG",
    compute: (m) => m.AG ?? null, ibu: "marking_surface", note: "Trigger blade to the hand-stop face." },
  { param: "harness_front_position", unit: "mm", sources: ["AH"], method: "direct", fusion: "harness_front_position = m_AH",
    compute: (m) => m.AH ?? null, ibu: "marking_surface", note: "X of the harness T-slot boss (forward of the trigger is positive)." },
  { param: "harness_rear_position", unit: "mm", sources: ["AI"], method: "derived", formula: "-AI", fusion: "harness_rear_position = -m_AI",
    compute: (m) => (m.AI != null ? -m.AI : null), note: "X of the rear harness connector (behind the trigger, so negative)." },
  { param: "grip_circumference", unit: "mm", sources: ["M"], method: "derived", formula: "pi * M", fusion: "grip_circumference = PI * m_M",
    compute: (m) => (m.M ? round1(Math.PI * m.M) : null), note: "Grip girth; grip depth and width scale with it." },
  { param: "grip_length", unit: "mm", sources: ["J"], method: "direct", fusion: "grip_length = m_J",
    compute: (m) => m.J ?? null, ibu: "forestock_depth", note: "Grip top to bottom = hand breadth; the IBU 140 mm depth caps it." },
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
  description: "Shooting frame used by the CAD model (print-design designs/biathlon-stock/fusion).",
  x: "Forward along the bore, 0 at the trigger blade",
  y: "Up in the shooting position, 0 on the bore line",
  z: "Lateral, +Z is always the shooter's right",
};
