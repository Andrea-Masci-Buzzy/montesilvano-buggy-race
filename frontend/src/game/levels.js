const IMG = "https://static.prod-images.emergentagent.com/jobs/24128f87-a5b9-411a-8974-625b3d316154/images/";
export const TITLE_ART = IMG + "f07cef58bb43f89c4290cf81080caadd298d0e2d0b31ca3752eb3af0b2a61e8b.jpeg";

export const LEVELS = [
  {
    id: "vestina", num: 1, name: "Vestina & Mercato", nameEn: "Vestina & Market",
    char: "La Nonna", charEn: "Grandma", kind: "nonna",
    vehicle: "Carrozzina Vintage", vehicleEn: "Vintage big-wheel pram",
    start: "Poste Italiane", finish: "Parco Verde", finishEn: "Green Park",
    img: IMG + "015ef76bd8e77632824d33f69c10b6e8fc775d823654399e1ca3eddaffc2124a.jpeg",
    accent: "#FBBF24", length: 1200, time: { facile: 90, difficile: 76 }, dens: 0.7, traffic: 0,
    stats: { max: 17, accel: 6, steer: 8.5, grip: 7, heavy: true },
    bars: { speed: 2, handling: 3, armor: 5 },
    zones: [
      { type: "side", x0: -12, x1: -7 },
      { type: "road", x0: -7, x1: 7, lines: [0.25, 0.5, 0.75] },
      { type: "side", x0: 7, x1: 12 },
    ],
    bounds: [-11.4, 11.4], startX: 9.5, sideColor: "#e7e1d3", ground: 0xd6c7a1,
    lanes: [],
    sky: 0x7dd3fc, fog: 0xbfe7fb, song: "vestina",
  },
  {
    id: "corso", num: 2, name: "Corso Umberto", nameEn: "Umberto Avenue",
    char: "La Mamma", charEn: "Mom", kind: "mamma",
    vehicle: "Passeggino Sport", vehicleEn: "Agile sport stroller",
    start: "Cancello di Casa", finish: "Asilo", finishEn: "Kindergarten",
    img: IMG + "6dcf9045a42a769dc3305780975b64f217bae74e236ee12520ea19747a135064.jpeg",
    accent: "#F472B6", length: 1400, time: { facile: 80, difficile: 66 }, dens: 1, traffic: 1,
    stats: { max: 24, accel: 12, steer: 12.5, grip: 15, heavy: false },
    bars: { speed: 3, handling: 5, armor: 2 },
    zones: [
      { type: "side", x0: -13, x1: -7 },
      { type: "road", x0: -7, x1: 7, lines: [0.25, 0.5, 0.75] },
      { type: "side", x0: 7, x1: 13 },
    ],
    bounds: [-12.4, 12.4], startX: 10, sideColor: "#d9d4cc", ground: 0xcbbf9f,
    lanes: [
      { x: -5.25, dir: 1, alt: -1.75 }, { x: -1.75, dir: 1, alt: -5.25 },
      { x: 1.75, dir: -1, alt: 5.25 }, { x: 5.25, dir: -1, alt: 1.75 },
    ],
    sky: 0x60c5f7, fog: 0xb5e2f8, song: "corso",
  },
  {
    id: "lungomare", num: 3, name: "Lungomare & Grandi Alberghi", nameEn: "Seafront & Grand Hotels",
    char: "Il Papà", charEn: "Dad", kind: "papa",
    vehicle: "Jogger 3 Ruote", vehicleEn: "3-wheel jogging stroller",
    start: "Bar del Lungomare", finish: "Porto Allegro", finishEn: "Porto Allegro Mall",
    img: IMG + "7b0966875751dfa91c7f4aaa4623c51415b1a84d964fc9ba9e2b074b2606f94b.jpeg",
    accent: "#38BDF8", length: 1600, time: { facile: 74, difficile: 60 }, dens: 1.35, traffic: 1.5,
    stats: { max: 30, accel: 9, steer: 10.5, grip: 3.2, heavy: false },
    bars: { speed: 5, handling: 2, armor: 3 },
    zones: [
      { type: "side", x0: -11, x1: -8 },
      { type: "road", x0: -8, x1: -1, lines: [0.5] },
      { type: "median", x0: -1, x1: 1 },
      { type: "road", x0: 1, x1: 8, lines: [0.5] },
      { type: "promenade", x0: 8, x1: 15 },
      { type: "beach", x0: 15, x1: 34 },
    ],
    bounds: [-10.5, 14.5], startX: 11, sideColor: "#e5e7eb", ground: 0xf3d9a4,
    lanes: [
      { x: -6, dir: 1, alt: -3 }, { x: -3, dir: 1, alt: -6 },
      { x: 3, dir: -1, alt: 6 }, { x: 6, dir: -1, alt: 3 },
    ],
    sky: 0x38bdf8, fog: 0xbae6fd, song: "lungomare",
  },
];

export const DIFF = {
  facile: { label: "FACILE", en: "Easy", dens: 0.75, traffic: 5, carSpeed: 0.85, mult: 1 },
  difficile: { label: "DIFFICILE", en: "Hard", dens: 1.2, traffic: 9, carSpeed: 1.15, mult: 1.5 },
};
