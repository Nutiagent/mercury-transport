/**
 * Mercury Transporti autopark, from the owner's photos (1 Dec 2026).
 * Models and counts are read from the photos (the line-up shot shows 6 trucks + 3 SUVs with trailers).
 * Capacities are deliberately not published until the owner confirms them (README → owner confirmation).
 */

export type Photo = { src: string; srcSm: string; alt: string };

const photo = (name: string, alt: string): Photo => ({
  src: `/media/photos/${name}.jpg`,
  srcSm: `/media/photos/${name}-sm.jpg`,
  alt,
});

export const photos = {
  lineup: photo("fleet-lineup", "Mercury Transporti autopark platsil rivis: kolm maasturit, punane Volvo puksiirauto, kollane MAN, valge DAF ja kolm valget MAN-i"),
  volvoCrane: photo("volvo-crane", "Punane Volvo FM kraanaga puksiirauto, kabiinil telefoninumber 5685 5138"),
  volvoSide: photo("volvo-side", "Punane Volvo puksiirauto küljelt: hüdrauliline kraana ja pikk platvorm"),
  manTgx: photo("man-tgx", "Valge MAN TGX rambiga platvormauto eestvaates"),
  manTgxLift: photo("man-tgx-lift", "Valge MAN TGX, mille platvormil on kinnitatud punane käärtõstuk"),
  manTgl: photo("man-tgl", "Kollane MAN TGL platvormauto sõiduautode veoks"),
  manRampSide: photo("man-ramp-side", "Valge MAN platvormauto küljelt, taga üles tõstetud rambid"),
  jeepTrailer: photo("jeep-trailer", "Hõbedane Jeep Grand Cherokee ja TIKI rambiga haagis"),
};

export type Vehicle = {
  id: string;
  name: string;
  type: string;
  count: number;
  text: string;
  fits: string[];
  service: { slug: string; label: string };
  photo: Photo;
  /** Hotspot positions on the line-up photo, in % of its width/height. */
  pins: { x: number; y: number }[];
};

export const fleet: Vehicle[] = [
  {
    id: "volvo",
    name: "Volvo FM",
    type: "Kraanaga puksiirauto",
    count: 1,
    text: "Meie punane Volvo sõidab välja, kui auto on avariis, kraavis või ei liigu enam ise. Hüdraulilise kraana ja pika platvormiga saab ta hakkama ka keerulisemates kohtades.",
    fits: ["Avariijärgne äravedu", "Liikumisvõimetu sõiduk", "Puksiirabi 24/7"],
    service: { slug: "puksiirabi", label: "Puksiirabi" },
    photo: photos.volvoCrane,
    pins: [{ x: 29, y: 64 }],
  },
  {
    id: "tgl",
    name: "MAN TGL 12.250",
    type: "Platvormauto",
    count: 1,
    text: "Väle platvormauto sõiduautode ja maasturite veoks. Sobib hästi linna ja ka pikemaks maanteeveoks.",
    fits: ["Ostetud auto koju", "Vedu remonditöökotta", "Sõiduk ilma ülevaatuseta"],
    service: { slug: "soidukite-vedu", label: "Sõidukite vedu" },
    photo: photos.manTgl,
    pins: [{ x: 37.5, y: 64 }],
  },
  {
    id: "ramp",
    name: "MAN TGX ja DAF XF",
    type: "Rambiga platvormautod",
    count: 4,
    text: "Pikad platvormid ja tõstetavad rambid, et tehnika saaks ise peale sõita. Need autod veavad ehitustehnikat, tõstukeid ja suuremaid masinaid objektile ja tagasi.",
    fits: ["Minikopad ja laadurid", "Käär- ja korvtõstukid", "Muu ratastel tehnika"],
    service: { slug: "ehitustehnika-vedu", label: "Ehitustehnika vedu" },
    photo: photos.manTgxLift,
    pins: [
      { x: 47.5, y: 58 },
      { x: 60.5, y: 56 },
      { x: 76, y: 56 },
      { x: 89.5, y: 54 },
    ],
  },
  {
    id: "jeep",
    name: "Jeep + TIKI haagis",
    type: "Maastur rambiga haagisega",
    count: 3,
    text: "Kompaktsema veose jaoks tuleme maasturi ja rambiga haagisega. Sobib minitehnikale, haagistele ja seadmetele, mille jaoks pole suurt veokit vaja.",
    fits: ["Minitehnika", "Seadmed ja materjalid", "Väiksemad veosed"],
    service: { slug: "haagisveod", label: "Haagisveod" },
    photo: photos.jeepTrailer,
    pins: [{ x: 13, y: 72 }],
  },
];

export const fleetTotal = fleet.reduce((n, v) => n + v.count, 0);

/** Real photo used for each service (page header and service list). */
export const servicePhoto: Record<string, Photo> = {
  puksiirabi: photos.volvoCrane,
  "soidukite-vedu": photos.manTgl,
  "ehitustehnika-vedu": photos.manTgxLift,
  haagisveod: photos.jeepTrailer,
};

/** Which vehicle comes for each service. */
export const serviceVehicle: Record<string, string> = {
  puksiirabi: "volvo",
  "soidukite-vedu": "tgl",
  "ehitustehnika-vedu": "ramp",
  haagisveod: "jeep",
};
