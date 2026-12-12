export type Product = {
  slug: string;
  name: string;
  category: string;
  tagline: string;
  features: string[];
  applications: string[];
  weatherResistance: string;
  inStock: boolean;
  specs: { label: string; value: string }[];
  gsm?: string;
  image?: string;
  accentFrom: string;
  accentTo: string;
};

export const PRODUCTS: Product[] = [
  {
    slug: "frontlit-flex",
    name: "Frontlit Flex",
    category: "Flex Rolls",
    tagline: "High-tensile front-lit media for outdoor hoardings",
    features: [
      "200–280 GSM cold-laminated coating",
      "High ink absorption, sharp dot gain",
      "Anti-curl, crack-resistant base",
    ],
    applications: ["Highway Hoardings", "Building Wraps", "Banners"],
    weatherResistance: "3–5 years outdoor",
    inStock: true,
    gsm: "200–280 GSM",
    accentFrom: "#3B82F6",
    accentTo: "#1D4ED8",
    specs: [
      { label: "Width", value: "Up to 10 ft" },
      { label: "GSM", value: "200 / 240 / 260 / 280" },
      { label: "Finish", value: "Matte / Glossy" },
      { label: "Tensile", value: "High (warp & weft)" },
    ],
  },
  {
    slug: "backlit-flex",
    name: "Backlit Flex",
    category: "Flex Rolls",
    tagline: "Light-diffusing media engineered for illuminated displays",
    features: [
      "Uniform light transmission",
      "No hotspot, even glow",
      "Premium translucent base film",
    ],
    applications: ["Lightboxes", "Mall Signage", "Airport Displays"],
    weatherResistance: "4–6 years outdoor",
    inStock: true,
    gsm: "440–570 GSM",
    accentFrom: "#60A5FA",
    accentTo: "#2563EB",
    specs: [
      { label: "Width", value: "Up to 10 ft" },
      { label: "GSM", value: "440 / 570" },
      { label: "Light", value: "Diffused / Even" },
      { label: "Coating", value: "Double-sided" },
    ],
  },
  {
    slug: "star-flex",
    name: "Star Flex",
    category: "Flex Rolls",
    tagline: "Economy-grade flex with consistent print whiteness",
    features: [
      "Cost-efficient bulk media",
      "Bright white base, high opacity",
      "Reliable run-length consistency",
    ],
    applications: ["Promotional Banners", "Events", "Retail Branding"],
    weatherResistance: "2–3 years outdoor",
    inStock: true,
    gsm: "300–340 GSM",
    image: "/images/products/star-flex.webp",
    accentFrom: "#38BDF8",
    accentTo: "#0EA5E9",
    specs: [
      { label: "Width", value: "Up to 10 ft" },
      { label: "GSM", value: "300 / 340" },
      { label: "Finish", value: "Glossy" },
      { label: "Whiteness", value: "High" },
    ],
  },
  {
    slug: "vinyl-sheets",
    name: "Vinyl Sheets",
    category: "Vinyl",
    tagline: "Self-adhesive vinyl for precision graphics & wraps",
    features: [
      "Air-release adhesive channels",
      "Conformable cast & calendared grades",
      "Solvent, eco-solvent & UV compatible",
    ],
    applications: ["Vehicle Graphics", "Glass Branding", "Floor Decals"],
    weatherResistance: "5–7 years outdoor",
    inStock: true,
    accentFrom: "#818CF8",
    accentTo: "#4F46E5",
    specs: [
      { label: "Type", value: "Cast / Calendared" },
      { label: "Adhesive", value: "Permanent / Removable" },
      { label: "Finish", value: "Gloss / Matte" },
      { label: "Width", value: "Up to 5 ft" },
    ],
  },
  {
    slug: "one-way-vision",
    name: "One Way Vision",
    category: "Vinyl",
    tagline: "Perforated film for see-through window graphics",
    features: [
      "Optimized perforation ratio",
      "Print outside, see-through inside",
      "Black-back for color pop",
    ],
    applications: ["Vehicle Windows", "Storefronts", "Glass Facades"],
    weatherResistance: "3–4 years outdoor",
    inStock: true,
    accentFrom: "#A78BFA",
    accentTo: "#7C3AED",
    specs: [
      { label: "Perforation", value: "50/50 / 60/40" },
      { label: "Adhesive", value: "Grey / Black" },
      { label: "Print", value: "Eco / Solvent / UV" },
      { label: "Width", value: "Up to 5 ft" },
    ],
  },
  {
    slug: "eco-solvent-ink",
    name: "Eco Solvent Ink",
    category: "Inks",
    tagline: "Low-odor, vivid color inks for indoor & outdoor",
    features: [
      "Wide color gamut, deep blacks",
      "Scratch & smudge resistant",
      "Compatible with Epson DX & i3200 heads",
    ],
    applications: ["Indoor Posters", "Vehicle Wraps", "Backlit Prints"],
    weatherResistance: "3 years outdoor (un-laminated)",
    inStock: true,
    accentFrom: "#22D3EE",
    accentTo: "#0891B2",
    specs: [
      { label: "Colors", value: "CMYK + Lc Lm" },
      { label: "Heads", value: "DX5 / DX7 / i3200" },
      { label: "Volume", value: "1L / 5L" },
      { label: "Odor", value: "Low" },
    ],
  },
  {
    slug: "uv-ink",
    name: "UV Ink",
    category: "Inks",
    tagline: "Instant-cure rigid & flexible UV printing inks",
    features: [
      "Instant UV curing, high throughput",
      "Adheres to rigid & flexible media",
      "Bright, durable, fade-resistant",
    ],
    applications: ["Rigid Boards", "ACP Panels", "Signage"],
    weatherResistance: "5+ years outdoor",
    inStock: false,
    accentFrom: "#34D399",
    accentTo: "#059669",
    specs: [
      { label: "Cure", value: "LED-UV instant" },
      { label: "Substrate", value: "Rigid / Flex" },
      { label: "Volume", value: "1L / 5L" },
      { label: "Gloss", value: "High / Matte" },
    ],
  },
  {
    slug: "lamination-films",
    name: "Lamination Films",
    category: "Lamination",
    tagline: "Protective films for durability and premium finish",
    features: [
      "Cold & thermal lamination grades",
      "UV-block & anti-scratch surface",
      "Gloss, matte & textured finishes",
    ],
    applications: ["Print Protection", "Floor Graphics", "Premium Finish"],
    weatherResistance: "Extends print life 2–3×",
    inStock: true,
    accentFrom: "#FBBF24",
    accentTo: "#D97706",
    specs: [
      { label: "Type", value: "Cold / Thermal" },
      { label: "Finish", value: "Gloss / Matte / Lustre" },
      { label: "Micron", value: "80 / 100 / 150" },
      { label: "UV Block", value: "Yes" },
    ],
  },
  {
    slug: "acp-signage",
    name: "ACP Signage Materials",
    category: "ACP",
    tagline: "Aluminium composite panels for rigid signage & facades",
    features: [
      "Lightweight, rigid & weatherproof core",
      "Flat, true surface for clean signage",
      "Routable for 3D letters & box signs",
    ],
    applications: ["Shop Fascias", "3D Letters", "Building Facades"],
    weatherResistance: "10+ years outdoor",
    inStock: true,
    accentFrom: "#9CA3AF",
    accentTo: "#4B5563",
    specs: [
      { label: "Thickness", value: "3mm / 4mm" },
      { label: "Skin", value: "0.21 / 0.30 mm" },
      { label: "Finish", value: "Gloss / Matte / Mirror" },
      { label: "Size", value: "4×8 ft sheets" },
    ],
  },
  {
    slug: "printing-consumables",
    name: "Printing Consumables",
    category: "Consumables",
    tagline: "The accessories that keep your print floor running",
    features: [
      "Eyelets, tapes, blades & squeegees",
      "Head cleaners & maintenance kits",
      "Banner finishing hardware in bulk",
    ],
    applications: ["Banner Finishing", "Machine Upkeep", "Installation"],
    weatherResistance: "Job-dependent",
    inStock: true,
    accentFrom: "#F59E0B",
    accentTo: "#B45309",
    specs: [
      { label: "Eyelets", value: "Brass / Steel" },
      { label: "Tapes", value: "Banner / Double-side" },
      { label: "Blades", value: "Cutting / Squeegee" },
      { label: "Care", value: "Cleaners / Flush" },
    ],
  },
  {
    slug: "acrylic-sheet",
    name: "Decorative Acrylic Sheet",
    category: "Boards & Sheets",
    tagline: "Vibrant cast & extruded acrylic for premium signage",
    features: [
      "High-gloss, clear & coloured grades",
      "Laser & router friendly",
      "Weather-stable, impact-resistant",
    ],
    applications: ["3D Letters", "Backlit Signage", "Displays"],
    weatherResistance: "Long-term indoor / outdoor",
    inStock: true,
    accentFrom: "#F472B6",
    accentTo: "#7C3AED",
    specs: [
      { label: "Thickness", value: "2–10 mm" },
      { label: "Finish", value: "Gloss / Frosted" },
      { label: "Type", value: "Cast / Extruded" },
      { label: "Colours", value: "Clear + tints" },
    ],
  },
  {
    slug: "roll-up-stand",
    name: "Roll Up Banner Stand",
    category: "Display",
    tagline: "Retractable roll-up stands for instant brand display",
    features: [
      "Premium aluminium retractable base",
      "Tool-free setup in seconds",
      "Carry bag included",
    ],
    applications: ["Exhibitions", "Retail", "Events"],
    weatherResistance: "Indoor display",
    inStock: true,
    accentFrom: "#FBBF24",
    accentTo: "#F97316",
    specs: [
      { label: "Size", value: "2×5 / 3×6 ft" },
      { label: "Base", value: "Standard / Premium" },
      { label: "Setup", value: "Retractable" },
      { label: "Includes", value: "Print + bag" },
    ],
  },
];

// NOTE: Projects / Cities / Brands figures are editable placeholders —
// replace with your verified numbers in lib/data.ts before launch.
export const STATS = [
  { value: 7, suffix: "+", label: "Years Experience", sub: "Serving since 2019" },
  { value: 2000, suffix: "+", label: "Projects Delivered", sub: "Across 7 verticals" },
  { value: 25, suffix: "+", label: "Cities Served", sub: "Maharashtra & beyond" },
  { value: 250, suffix: "+", label: "Brands Served", sub: "Retail to corporate" },
  { value: 50, suffix: "T+", label: "Stock Capacity", sub: "Bulk material, 3 branches" },
];

export const WHY_US = [
  {
    title: "Everything Under One Roof",
    desc: "Material, printing, branding, signage, installation and upkeep — one accountable partner.",
    icon: "layers",
  },
  {
    title: "Bulk Material Inventory",
    desc: "Deep stock across 3 branches so large projects never wait on supply.",
    icon: "boxes",
  },
  {
    title: "Advanced Printing Technology",
    desc: "Flex, eco-solvent and UV output with sharp, weatherproof, colour-true results.",
    icon: "printer",
  },
  {
    title: "Experienced Installation Teams",
    desc: "Trained crews for hoarding mounting, vinyl application and branding execution.",
    icon: "tools",
  },
  {
    title: "Fast Project Turnaround",
    desc: "Coordinated supply-to-install pipeline keeps campaigns on schedule.",
    icon: "truck",
  },
  {
    title: "Multi-City Execution",
    desc: "Branches at PCMC, Pune and Satara executing across Maharashtra and beyond.",
    icon: "pin",
  },
  {
    title: "Dedicated Project Managers",
    desc: "A single point of contact owning your project end to end.",
    icon: "headset",
  },
  {
    title: "Quality Assurance",
    desc: "Material checks, print QC and post-install inspection on every job.",
    icon: "shield",
  },
];

export const INDUSTRIES = [
  { name: "Retail Chains", desc: "Multi-store rollout branding", icon: "store", slug: "retail-branding" },
  { name: "Malls", desc: "Backlit & atrium displays", icon: "mall", slug: "mall-advertising" },
  { name: "Real Estate", desc: "Site hoardings & signage", icon: "building", slug: "real-estate" },
  { name: "Political Campaigns", desc: "Vehicle wraps & bulk flex", icon: "flag", slug: "political-campaigns" },
  { name: "Events", desc: "Stalls, stages & standees", icon: "event", slug: "event-branding" },
  { name: "Corporate Offices", desc: "Reception & facade branding", icon: "sign", slug: "corporate-signage" },
  { name: "Hospitals", desc: "Wayfinding & signage systems", icon: "hospital", slug: "hospitals" },
  { name: "Education", desc: "Campus branding & signage", icon: "education", slug: "education" },
  { name: "Automobile", desc: "Showroom & fleet graphics", icon: "vehicle", slug: "vehicle-graphics" },
  { name: "Government", desc: "Public works & campaigns", icon: "govt", slug: "government" },
];

export type Service = {
  slug: string;
  name: string;
  tagline: string;
  icon: string;
  image: string;
  items: string[];
};

export const SERVICES: Service[] = [
  {
    slug: "advertising-materials",
    name: "Advertising Materials",
    tagline: "Bulk supply of every print & signage substrate.",
    icon: "boxes",
    image: "/images/services/materials.webp",
    items: ["Flex Rolls", "Vinyl", "One Way Vision", "ACP Sheets", "Sunboard", "Foam Board", "Eco-Solvent & UV Ink", "Lamination Film", "Printing Media"],
  },
  {
    slug: "large-format-printing",
    name: "Large Format Printing",
    tagline: "Flex, vinyl, eco-solvent and UV — at scale.",
    icon: "printer",
    image: "/images/work/big-bold-printing.jpg",
    items: ["Flex Printing", "Vinyl Printing", "UV Printing", "Eco-Solvent Printing", "Retail Graphics", "Event Graphics", "Hoarding Printing"],
  },
  {
    slug: "branding-solutions",
    name: "Branding Solutions",
    tagline: "Turn spaces into brand experiences.",
    icon: "store",
    image: "/images/work/glass-branding.jpg",
    items: ["Shop Branding", "Retail Branding", "Franchise Branding", "Corporate Branding", "Mall Branding"],
  },
  {
    slug: "signage-solutions",
    name: "Signage Solutions",
    tagline: "Illuminated, dimensional and corporate signage.",
    icon: "sign",
    image: "/images/work/vehicle-branding.jpg",
    items: ["ACP Signage", "LED Sign Boards", "Glow Sign Boards", "Acrylic Signage", "Corporate Signage"],
  },
  {
    slug: "outdoor-advertising",
    name: "Outdoor Advertising",
    tagline: "Command attention across the city.",
    icon: "billboard",
    image: "/images/work/banner1.jpg",
    items: ["Highway Hoardings", "Billboards", "Pole Kiosks", "Gantries", "Transit Media"],
  },
  {
    slug: "installation-services",
    name: "Installation Services",
    tagline: "Trained crews that execute on site.",
    icon: "tools",
    image: "/images/services/installation.jpg",
    items: ["Flex Installation", "Vinyl Application", "Hoarding Mounting", "Branding Execution", "Event Installation"],
  },
  {
    slug: "maintenance-services",
    name: "Maintenance Services",
    tagline: "Keep every brand asset looking new.",
    icon: "wrench",
    image: "/images/services/maintenance.jpg",
    items: ["Branding Maintenance", "Hoarding Maintenance", "Signage Maintenance"],
  },
];

export const ECOSYSTEM = [
  { name: "Material Supply", desc: "Bulk flex, vinyl, ACP, inks & media from stock", icon: "boxes" },
  { name: "Printing", desc: "Flex, eco-solvent & UV large-format output", icon: "printer" },
  { name: "Branding", desc: "Shop, retail, franchise & corporate branding", icon: "store" },
  { name: "Fabrication", desc: "ACP, LED, glow & acrylic signage build", icon: "sign" },
  { name: "Installation", desc: "On-site mounting, application & execution", icon: "tools" },
  { name: "Maintenance", desc: "Ongoing upkeep of branding & hoardings", icon: "wrench" },
];

export const PROCESS = [
  { step: "01", name: "Requirement Analysis", desc: "We map your goals, scope and brand guidelines.", icon: "compass" },
  { step: "02", name: "Site Survey", desc: "On-ground measurement and feasibility check.", icon: "pin" },
  { step: "03", name: "Design Planning", desc: "Layouts, mock-ups and material selection.", icon: "spark" },
  { step: "04", name: "Material Production", desc: "Substrates and consumables pulled from stock.", icon: "boxes" },
  { step: "05", name: "Printing", desc: "High-resolution, weatherproof large-format print.", icon: "printer" },
  { step: "06", name: "Installation", desc: "Trained crews mount and execute on site.", icon: "tools" },
  { step: "07", name: "Quality Check", desc: "Finish, alignment and durability inspection.", icon: "check" },
  { step: "08", name: "Maintenance", desc: "Scheduled upkeep keeps assets campaign-ready.", icon: "wrench" },
];

export type WorkItem = {
  /** Stable id — also the sort/dedupe key shared with the print catalogue. */
  id: string;
  /** Short label shown as the card eyebrow. */
  category: string;
  /** Headline shown on the card. */
  title: string;
  src: string;
  /** Written for screen readers — describes the photo, never the filename. */
  alt: string;
  /** Which filter tab this project appears under. */
  group: WorkGroup;
  /** Lets a card claim extra grid area in the showcase mosaic. */
  feature?: boolean;
  /** Portrait photos get a tall tile so the sign is not cropped away. */
  shape?: "tall";
};

// ===== Work portfolio — SINGLE SOURCE OF TRUTH =====
// The original 16 entries mirror the printed Corporate Profile
// (public/booklet.html). The entries marked "Dec 2026" are new completed jobs
// from the owner's own photos (WhatsApp folder, 11 Dec 2026). Their titles use
// only the business name visible on the sign itself — no invented clients,
// locations or specifications. The print profile does not include them yet.
//
// Photos left OUT of the Dec 2026 set on purpose: two blurry/low-resolution
// shots, a WhatsApp status screenshot (app buttons over the photo), a
// near-duplicate, a weak tilted menu-panel shot, and residential name plates
// that show private people's names and flat numbers.
//
// EXCLUDED ON PURPOSE (left untracked in /public, not published as our work
// and deliberately NOT committed — both are third-party imagery we hold no
// confirmed rights to):
//   vehicle-sprite.jpg          — London Routemaster (reg. LT413, Trafalgar
//                                 Square). Foreign stock photo, not our work.
//   vehicle-mumbai-indians.jpg  — carries a MumbaiIndians.com press watermark;
//                                 provenance unconfirmed.
// Re-include either one ONLY after the owner confirms we executed the job.

/** Filter tabs in the Work section. Every WorkItem belongs to exactly one. */
export const WORK_GROUPS = [
  { id: "signage", label: "Signage & LED" },
  { id: "shopfronts", label: "Shop Fronts" },
  { id: "vehicles", label: "Vehicle Branding" },
  { id: "wayfinding", label: "Wayfinding" },
  { id: "interiors", label: "Interiors & Exhibitions" },
  { id: "graphics", label: "Graphics & Displays" },
] as const;

export type WorkGroup = (typeof WORK_GROUPS)[number]["id"];

export const WORK: WorkItem[] = [
  // ---- Dec 2026 + existing, ordered so the first screen shows variety ----
  {
    id: "hospital-facade",
    group: "shopfronts",
    category: "Facade Signage",
    title: "Hospital frontage & service panels",
    src: "/images/work/hospital-facade.jpg",
    alt: "Hospital frontage at night with an illuminated Marathi name board, a lit green cross and a row of printed service panels above.",
    feature: true,
  },
  {
    id: "together-co-window",
    group: "signage",
    category: "Halo-lit Sign",
    title: "Hanging halo-lit sign · Together & Co.",
    src: "/images/work/together-co-window.jpg",
    alt: "Together & Co. sign with warm halo-lit letters on a dark panel, hung inside a restaurant window.",
  },
  {
    id: "yogeshwari-pylon",
    group: "signage",
    category: "Pylon & Monolith",
    title: "Menu pylon · Yogeshwari Misal",
    src: "/images/work/yogeshwari-pylon.jpg",
    alt: "Tall red roadside pylon for Yogeshwari Misal listing the menu in Marathi, photographed at night.",
    shape: "tall",
  },
  {
    id: "crust-and-co",
    group: "signage",
    category: "LED Signage",
    title: "Illuminated logo sign · Crust & Co.",
    src: "/images/work/crust-and-co.jpg",
    alt: "Crust & Co. pizza restaurant logo sign glowing above the shop shutter at night.",
  },
  {
    id: "skf-bus",
    group: "vehicles",
    category: "Bus & Coach",
    title: "Full bus wraps · SKF",
    src: "/images/work/skf-bus.jpg",
    alt: "Staff coach fully wrapped in SKF corporate livery, printed and applied on site.",
    feature: true,
  },
  {
    id: "socrates-cafe",
    group: "signage",
    category: "LED Signage",
    title: "Lit letter signage · Socrates Café",
    src: "/images/work/socrates-cafe.jpg",
    alt: "Socrates Café lit letters and round logo glowing on a dark facade at night.",
  },
  {
    id: "knots-needles",
    group: "shopfronts",
    category: "Shop Front",
    title: "Boutique frontage · Knots & Needles",
    src: "/images/work/knots-needles.jpg",
    alt: "Knots & Needles boutique front with a floral printed fascia board and matching side posters at the entrance.",
    shape: "tall",
  },
  {
    id: "aayus-nail-studio",
    group: "signage",
    category: "LED Signage",
    title: "Lit fascia sign · Aayus Nail Studio",
    src: "/images/work/aayus-nail-studio.jpg",
    alt: "Aayus Nail Studio fascia with glowing blue and pink script letters and a round logo, lit at night.",
  },
  {
    id: "shivaji-farm-mural",
    group: "graphics",
    category: "Wall Graphics",
    title: "Café wall graphic · Shivaji Strawberry Farm",
    src: "/images/work/shivaji-farm-mural.jpg",
    alt: "Large printed wall graphic for Shivaji Strawberry Farm showing a couple enjoying strawberry juice, with a list of product highlights.",
    feature: true,
  },
  {
    id: "table-stories",
    group: "signage",
    category: "LED Signage",
    title: "Lit letter signage · Table Stories Courtyard",
    src: "/images/work/table-stories.jpg",
    alt: "Table Stories Courtyard logo and lit letters glowing at night above the restaurant entrance.",
    shape: "tall",
  },
  {
    id: "teknionix-board",
    group: "signage",
    category: "Industrial Signage",
    title: "Company board · Teknionix Engineering",
    src: "/images/work/teknionix-board.jpg",
    alt: "Blue Teknionix Engineering company board with address and contact details, being fixed at an industrial unit.",
  },
  {
    id: "yogeshwari-facade",
    group: "shopfronts",
    category: "Shop Front",
    title: "Restaurant frontage · Yogeshwari Misal & Bhel",
    src: "/images/work/yogeshwari-facade.jpg",
    alt: "Yogeshwari Misal & Bhel restaurant front with a lit Marathi name board and a strip of printed food panels.",
  },
  {
    id: "wayfinding-tri",
    group: "signage",
    category: "Pylon & Monolith",
    title: "Brand pylon signage",
    src: "/images/work/wayfinding-tri.jpg",
    alt: "Free-standing brand pylon signage installed at a facility entrance.",
    feature: true,
  },
  {
    id: "shivaji-farm-cutout",
    group: "graphics",
    category: "Cut-out Display",
    title: "Selfie cut-out · Shivaji Strawberry Farm",
    src: "/images/work/shivaji-farm-cutout.jpg",
    alt: "Strawberry-shaped 'I'm a Farmer' selfie cut-out with a heart-shaped opening, made for Shivaji Strawberry Farm.",
    shape: "tall",
  },
  {
    id: "together-co-letters",
    group: "signage",
    category: "Fabrication",
    title: "Halo-lit letters, close up · Together & Co.",
    src: "/images/work/together-co-letters.jpg",
    alt: "Close-up of the Together & Co. letters glowing with a warm halo on a dark panel before installation.",
  },
  {
    id: "metro-mobile",
    group: "shopfronts",
    category: "Shop Front",
    title: "Store frontage · Metro Mobile & Electronics",
    src: "/images/work/metro-mobile.jpg",
    alt: "Metro Mobile & Electronics store front with a large red lit name board, brand strip and a Marathi name board below.",
    shape: "tall",
  },
  {
    id: "shivaji-farm-board",
    group: "graphics",
    category: "Outdoor Board",
    title: "Farm attractions board · Shivaji Strawberry Farm",
    src: "/images/work/shivaji-farm-board.jpg",
    alt: "Printed Shivaji Strawberry Farm board listing farm attractions, set among flowering plants.",
  },
  {
    id: "evacare-dental",
    group: "shopfronts",
    category: "Clinic Signage",
    title: "Clinic fascia · Evacare Dental Clinic",
    src: "/images/work/evacare-dental.jpg",
    alt: "Evacare Dental Clinic lit fascia with a tooth logo above the clinic entrance at night.",
  },
  {
    id: "vnora-board",
    group: "signage",
    category: "Signboard",
    title: "Name board · Vnora",
    src: "/images/work/vnora-board.jpg",
    alt: "Grey Vnora 'Dine | Drink | Unwind' name board with white lettering and a green leaf, ready for installation.",
  },
  {
    id: "hyundai-parts-dealer",
    group: "signage",
    category: "Lit Board",
    title: "Dealer board · Shiv Shakti Auto Parts",
    src: "/images/work/hyundai-parts-dealer.jpg",
    alt: "Lit Hyundai Genuine Parts board for Shiv Shakti Auto Parts, glowing at night.",
  },
  {
    id: "direction-boards",
    group: "wayfinding",
    category: "Directional",
    title: "Roadside direction boards",
    src: "/images/work/direction-boards.jpg",
    alt: "Three stacked lit direction boards on a steel post pointing to a wrestling academy, a shooting club and a school.",
    shape: "tall",
  },
  {
    id: "vehicle-bjp",
    group: "vehicles",
    category: "Campaign",
    title: "Political campaign vehicle",
    src: "/images/work/vehicle-bjp.jpg",
    alt: "Campaign vehicle wrapped in party branding for a political outreach drive.",
  },
  {
    id: "vehicle-ladkibahin",
    group: "vehicles",
    category: "Govt. Outreach",
    title: "Scheme awareness fleet",
    src: "/images/work/vehicle-ladkibahin.jpg",
    alt: "Government scheme awareness vehicle branded for a public outreach fleet.",
  },
  {
    id: "vehicle-casino",
    group: "vehicles",
    category: "Transit",
    title: "Full transit bus wrap",
    src: "/images/work/vehicle-casino.jpg",
    alt: "City transit bus carrying a full-body printed vinyl wrap.",
  },
  {
    id: "vehicle-force",
    group: "vehicles",
    category: "Sports Fleet",
    title: "Puneri Paltan team van",
    src: "/images/work/vehicle-force.jpg",
    alt: "Puneri Paltan team van finished in full sports-fleet graphics.",
  },
  {
    id: "vehicle-tsi",
    group: "vehicles",
    category: "Motorsport",
    title: "Race car livery · TSI",
    src: "/images/work/vehicle-tsi.jpg",
    alt: "Race car finished in a TSI motorsport livery applied in cast vinyl.",
  },
  {
    id: "wayfinding-piller",
    group: "wayfinding",
    category: "Directional",
    title: "Plant wayfinding",
    src: "/images/work/wayfinding-piller.jpg",
    alt: "Directional wayfinding markers guiding movement across an industrial plant.",
  },
  {
    id: "wayfinding-resort",
    group: "wayfinding",
    category: "Campus & Resort",
    title: "Facility signage",
    src: "/images/work/wayfinding-resort.jpg",
    alt: "Campus and resort facility signage set installed across a landscaped property.",
  },
  {
    id: "exhibition-southco-stall",
    group: "interiors",
    category: "Exhibitions",
    title: "Stall fabrication & branding",
    src: "/images/work/exhibition-southco-stall.jpg",
    alt: "Exhibition stall fabricated and branded for a trade show floor.",
  },
  {
    id: "exhibition-industrial",
    group: "interiors",
    category: "Exhibitions",
    title: "Industrial expo stalls",
    src: "/images/work/exhibition-industrial.jpg",
    alt: "Industrial expo stall built out with printed panels and display graphics.",
  },
  {
    id: "corporate-reception",
    group: "interiors",
    category: "Reception",
    title: "Reception & lobby branding",
    src: "/images/work/corporate-reception.jpg",
    alt: "Corporate reception wall carrying dimensional logo and lobby branding.",
  },
  {
    id: "corporate-interior",
    group: "interiors",
    category: "Corporate",
    title: "Corporate interior displays",
    src: "/images/work/corporate-interior.jpg",
    alt: "Corporate interior fitted with printed display panels and wall graphics.",
  },
  {
    id: "wall-skoda",
    group: "graphics",
    category: "Wall Graphics",
    title: "Heritage & campus walls",
    src: "/images/work/wall-skoda.jpg",
    alt: "Large-format wall graphics applied across a heritage campus elevation.",
  },
  {
    id: "floor-decals",
    group: "interiors",
    category: "Floor & Ceiling",
    title: "Covering decals",
    src: "/images/work/floor-decals.jpg",
    alt: "Floor and ceiling covering decals laid across a retail circulation area.",
  },
  {
    id: "glass-branding",
    group: "interiors",
    category: "Corporate Branding",
    title: "Glass & office branding",
    src: "/images/work/glass-branding.jpg",
    alt: "Frosted and printed glass branding applied to an office partition.",
  },
];

/**
 * @deprecated Use {@link WORK}. Retained so any older import keeps compiling;
 * it is now derived from WORK rather than being a second hand-maintained list.
 */
export const SHOWCASE = WORK.map((w) => ({
  title: w.title,
  category: w.category,
  src: w.src,
}));

export const FAQS = [
  {
    q: "What is the minimum order quantity (MOQ)?",
    a: "Flex and vinyl start at a single full roll, with distributor and bulk pricing on carton/pallet volumes. Inks are available in 1L and 5L units. Share your monthly consumption and we'll structure a slab that fits.",
  },
  {
    q: "What are your delivery timelines?",
    a: "In-stock items dispatch the same day from our PCMC, Pune and Satara branches, with delivery in 1–3 business days across Maharashtra and onward by transport pan-India. Bulk and project orders get committed dispatch dates.",
  },
  {
    q: "Do you handle custom or non-standard requirements?",
    a: "We supply custom widths (up to 10 ft rolls), GSM grades, finishes and private-label options for qualifying volumes. Tell us your application and substrate and our team recommends the right material.",
  },
  {
    q: "How does bulk and contract supply work?",
    a: "We hold safety stock against forecasted volumes, lock pricing for the contract term and offer priority dispatch. Recurring buyers also get a dedicated point of contact across our branches.",
  },
];

// ===== Trusted By Industry Leaders =====
// NOTE: numbers are editable placeholders; list ONLY brands genuinely served.
// Honest, provable facts only.
export const COMPANY_FACTS = [
  { value: "2019", label: "Established", sub: "Onkarap Signages Pvt. Ltd." },
  { value: "3", label: "Branches", sub: "PCMC · Pune · Satara" },
  { value: "7", label: "Service Verticals", sub: "Supply to maintenance" },
  { value: "MH", label: "Coverage", sub: "Maharashtra-wide" },
];

// Real clients from actual work — edit/replace with confirmed names only.
export const CLIENTS = [
  "Skoda",
  "Bajaj Auto",
  "HDFC Bank",
  "Powertron",
  "TRI Gases",
  "Piller",
  "Jackaura",
  "VeggoVilla",
];

// Sectors we work for (capabilities, not specific client claims).
export const SECTORS = [
  { name: "Retail & Shops", icon: "store" },
  { name: "Corporate Offices", icon: "sign" },
  { name: "Real Estate", icon: "building" },
  { name: "Political Campaigns", icon: "flag" },
  { name: "Events & Exhibitions", icon: "event" },
  { name: "Automobile", icon: "vehicle" },
  { name: "Hospitality", icon: "mall" },
  { name: "Education", icon: "education" },
];
