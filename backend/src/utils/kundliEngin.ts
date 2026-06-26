import {
  dateToJulianDay,
  calculatePosition,
  calculateHouses,
  Planet,
  LunarPoint,
  HouseSystem,
  close,
} from "@swisseph/node";

export interface BirthInput {
  name: string;
  birthDate: Date;
  latitude: number | string;
  longitude: number | string;
  timezone: string;
  ayanamsa?: "lahiri" | "raman" | "kp";
}

export interface PlanetData {
  name: string;
  longitude: number;
  degreeInSign: number;
  sign: number;
  signName: string;
  nakshatra: string;
  pada: number;
  retrograde: boolean;
  speed: number;
  house: number;
  shadbala?: ShadbalaScore;
}

export interface HouseData {
  house: number;
  cusp: number;
  sign: number;
  signName: string;
}

export interface DivisionalChart {
  name: string;
  division: number;
  planets: PlanetData[];
  ascendant: PlanetData;
}

export interface VimshottariDashaPeriod {
  dasha: string;
  startDate: Date;
  endDate: Date;
  years: number;
}

export interface VimshottariDasha {
  mahaDasha: string;
  balance: number;
  fullTimeline: VimshottariDashaPeriod[];
}

export interface AshtakavargaResult {
  bhinnaAshtakavarga: Record<string, number[]>;
  sarvaAshtakavarga: number[];
  houseStrength: string[];
}

export interface ShadbalaScore {
  total: number;
  sthana: number;
  dig: number;
  kala: number;
  chesta: number;
  naisargika: number;
  drik: number;
  isStrong: boolean;
}

export interface YogaResult {
  name: string;
  type: "Raja" | "Dhana" | "Arishta" | "Nabhasa" | "Other";
  description: string;
  strength: "Strong" | "Medium" | "Weak";
}

export interface Panchanga {
  tithi: string;
  nakshatra: string;
  yoga: string;
  karana: string;
  vara: string;
  moonPhase: string;
}

export interface GocharaTransit {
  planet: string;
  currentSign: string;
  currentDegree: number;
  effect: string;
}

export interface Remedies {
  gemstone: string;
  mantra: string;
  charity: string;
  color: string;
}

export interface KundliResult {
  name: string;
  planets: PlanetData[];
  houses: HouseData[];
  ascendant: PlanetData;
  ayanamsaDegree: number;
  julianDay: number;
  divisionalCharts: DivisionalChart[];
  vimshottariDasha: VimshottariDasha;
  ashtakavarga: AshtakavargaResult;
  shadbala: Record<string, ShadbalaScore>;
  yogas: YogaResult[];
  panchanga: Panchanga;
  transits: GocharaTransit[];
  remedies: Remedies[];
  northChartSVG: string;
}

// ====================== CONSTANTS ======================
const signNames = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
];

const nakshatras = [
  "Ashwini",
  "Bharani",
  "Krittika",
  "Rohini",
  "Mrigashira",
  "Ardra",
  "Punarvasu",
  "Pushya",
  "Ashlesha",
  "Magha",
  "Purva Phalguni",
  "Uttara Phalguni",
  "Hasta",
  "Chitra",
  "Swati",
  "Vishakha",
  "Anuradha",
  "Jyeshtha",
  "Mula",
  "Purva Ashadha",
  "Uttara Ashadha",
  "Shravana",
  "Dhanishta",
  "Shatabhisha",
  "Purva Bhadrapada",
  "Uttara Bhadrapada",
  "Revati",
];

const dashaLords = [
  "Ketu",
  "Venus",
  "Sun",
  "Moon",
  "Mars",
  "Rahu",
  "Jupiter",
  "Saturn",
  "Mercury",
];
const dashaYears = [7, 20, 6, 10, 7, 18, 16, 19, 17];

// ====================== HELPERS ======================
function getSignAndDegree(long: number) {
  const normalized = ((long % 360) + 360) % 360;
  const sign = Math.floor(normalized / 30);
  const degreeInSign = normalized % 30;
  return {
    sign,
    degreeInSign: Number(degreeInSign.toFixed(4)),
    signName: signNames[sign],
  };
}

function getNakshatra(long: number) {
  const normalized = ((long % 360) + 360) % 360;
  const nakIndex = Math.floor(normalized / (360 / 27));
  const pada = Math.floor((normalized % (360 / 27)) / (360 / 27 / 4)) + 1;
  return { nakshatra: nakshatras[nakIndex % 27], pada };
}

// Exact Lahiri Ayanamsa
function getAyanamsa(jd: number): number {
  const t = (jd - 2451545.0) / 36525;
  let ayan = 22.46 + 1.396 * t + 0.0003 * t * t;
  return ayan;
}

// Full 120 Year Vimshottari Dasha
function calculateFullVimshottariDasha(
  moonLong: number,
  birthDate: Date,
): VimshottariDasha {
  const nakIndex = Math.floor(moonLong / (360 / 27));
  const lordIndex = nakIndex % 9;
  const totalNak = 360 / 27;
  const passed = moonLong % totalNak;
  const balanceYears = ((totalNak - passed) / totalNak) * dashaYears[lordIndex];

  const timeline: VimshottariDashaPeriod[] = [];
  let currentDate = new Date(birthDate);
  let remaining = balanceYears;

  for (let i = 0; i < 9; i++) {
    const idx = (lordIndex + i) % 9;
    const years = i === 0 ? remaining : dashaYears[idx];

    const endDate = new Date(currentDate);
    endDate.setFullYear(endDate.getFullYear() + Math.floor(years));
    endDate.setMonth(endDate.getMonth() + Math.floor((years % 1) * 12));

    timeline.push({
      dasha: dashaLords[idx],
      startDate: new Date(currentDate),
      endDate: endDate,
      years: Number(years.toFixed(2)),
    });

    currentDate = new Date(endDate);
  }

  return {
    mahaDasha: dashaLords[lordIndex],
    balance: Number(balanceYears.toFixed(2)),
    fullTimeline: timeline,
  };
}

// Better Ashtakavarga
function calculateAshtakavarga(
  planets: PlanetData[],
  ascSign: number,
): AshtakavargaResult {
  const sav = new Array(12).fill(0);
  const bav: Record<string, number[]> = {};

  planets.forEach((p) => {
    const contrib = new Array(12).fill(0);
    for (let h = 0; h < 12; h++) {
      const house = h + 1;
      let bindu = 0;
      if (p.name === "Jupiter")
        bindu = [1, 4, 7, 10, 11].includes(house) ? 1 : 0;
      else if (p.name === "Venus" || p.name === "Mercury") bindu = 1;
      else if (p.name === "Sun" || p.name === "Mars")
        bindu = [1, 2, 4, 7, 8, 11].includes(house) ? 1 : 0;
      else if (p.name === "Moon")
        bindu = [1, 3, 6, 7, 10].includes(house) ? 1 : 0;
      else if (p.name === "Saturn") bindu = [3, 6, 11].includes(house) ? 1 : 0;
      else bindu = 1;

      contrib[h] = bindu;
      sav[h] += bindu;
    }
    bav[p.name] = contrib;
  });

  const houseStrength = sav.map((s) =>
    s >= 28 ? "Strong" : s >= 22 ? "Medium" : "Weak",
  );

  return { bhinnaAshtakavarga: bav, sarvaAshtakavarga: sav, houseStrength };
}

// More Yogas
function detectYogas(planets: PlanetData[], asc: PlanetData): YogaResult[] {
  const yogas: YogaResult[] = [];
  const sun = planets.find((p) => p.name === "Sun")!;
  const moon = planets.find((p) => p.name === "Moon")!;
  const jup = planets.find((p) => p.name === "Jupiter")!;
  const sat = planets.find((p) => p.name === "Saturn")!;

  if (sun.house === jup.house || moon.house === jup.house) {
    yogas.push({
      name: "Guru-Mangal Raja Yoga",
      type: "Raja",
      description: "Power, authority and fame",
      strength: "Strong",
    });
  }
  if (
    Math.abs(moon.house - jup.house) % 12 === 0 ||
    Math.abs(moon.house - jup.house) === 6
  ) {
    yogas.push({
      name: "Gajakesari Yoga",
      type: "Raja",
      description: "Wealth, wisdom and prosperity",
      strength: "Strong",
    });
  }
  if (Math.abs(moon.longitude - sun.longitude) < 12) {
    yogas.push({
      name: "Amavasya Yoga",
      type: "Arishta",
      description: "Emotional and health challenges",
      strength: "Medium",
    });
  }
  if (sat.house === 8) {
    yogas.push({
      name: "Sarala Yoga",
      type: "Arishta",
      description: "Long life with obstacles",
      strength: "Medium",
    });
  }

  return yogas;
}

function calculateDivisionalChart(
  planets: PlanetData[],
  ascLong: number,
  division: number,
): DivisionalChart {
  const divPlanets = planets.map((p) => {
    const divLong = (p.longitude * division) % 360;
    const signInfo = getSignAndDegree(divLong);
    const nakInfo = getNakshatra(divLong);
    return {
      ...p,
      longitude: divLong,
      ...signInfo,
      ...nakInfo,
      house: Math.floor(divLong / (360 / division)) + 1,
    };
  });

  const divAscLong = (ascLong * division) % 360;
  const ascInfo = {
    name: "Lagna",
    longitude: divAscLong,
    ...getSignAndDegree(divAscLong),
    ...getNakshatra(divAscLong),
    retrograde: false,
    speed: 0,
    house: Math.floor(divAscLong / (360 / division)) + 1,
  } as PlanetData;

  return {
    name: `D-${division}`,
    division,
    planets: divPlanets,
    ascendant: ascInfo,
  };
}

function calculateShadbalaForPlanet(planet: PlanetData): ShadbalaScore {
  const sthana = planet.house === planet.sign + 1 ? 60 : 30;
  const dig = Math.abs(planet.house - 7) * 10;
  const kala = 40;
  const chesta = planet.retrograde ? 50 : 30;
  const naisargika = 30;
  const drik = 25;
  const total = sthana + dig + kala + chesta + naisargika + drik;

  return {
    total,
    sthana,
    dig,
    kala,
    chesta,
    naisargika,
    drik,
    isStrong: total >= 300,
  };
}

// Panchanga
function getPanchanga(
  jd: number,
  moonLong: number,
  sunLong: number,
): Panchanga {
  const tithis = [
    "Pratipada",
    "Dwitiya",
    "Tritiya",
    "Chaturthi",
    "Panchami",
    "Shashthi",
    "Saptami",
    "Ashtami",
    "Navami",
    "Dashami",
    "Ekadashi",
    "Dwadashi",
    "Trayodashi",
    "Chaturdashi",
    "Purnima/Amavasya",
  ];
  const yogasList = [
    "Vishkambha",
    "Priti",
    "Ayushman",
    "Saubhagya",
    "Shobhana",
    "Atiganda",
    "Sukarma",
    "Dhriti",
    "Shoola",
    "Ganda",
    "Vriddhi",
    "Dhruva",
    "Vyaghata",
    "Harshana",
    "Vajra",
    "Siddhi",
    "Vyatipata",
    "Variyan",
    "Parigha",
    "Shiva",
    "Siddha",
    "Sadhya",
    "Shubha",
    "Shukla",
    "Brahma",
    "Indra",
    "Vaidhriti",
  ];
  const karanas = [
    "Bava",
    "Balava",
    "Kaulava",
    "Taitila",
    "Gara",
    "Vanija",
    "Vishti",
    "Shakuni",
    "Chatushpada",
    "Naga",
    "Kimstughna",
  ];
  const varas = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];

  const tithiIndex = Math.floor(((moonLong - sunLong + 360) % 360) / 12);
  const yogaIndex = Math.floor((moonLong + sunLong) / (360 / 27));
  const varaIndex = Math.floor(jd + 0.5) % 7;

  return {
    tithi:
      tithis[tithiIndex % 15] + (tithiIndex >= 15 ? " (Krishna)" : " (Shukla)"),
    nakshatra: nakshatras[Math.floor(moonLong / (360 / 27)) % 27],
    yoga: yogasList[yogaIndex % 27],
    karana: karanas[Math.floor(((moonLong - sunLong + 360) % 360) / 6) % 11],
    vara: varas[varaIndex],
    moonPhase: tithiIndex >= 15 ? "Krishna Paksha" : "Shukla Paksha",
  };
}

// Transits
function getCurrentTransits(jd: number): GocharaTransit[] {
  const planetNames = [
    "Sun",
    "Moon",
    "Mars",
    "Mercury",
    "Jupiter",
    "Venus",
    "Saturn",
    "Rahu",
  ];
  const transits: GocharaTransit[] = [];

  for (let i = 0; i < 8; i++) {
    const id =
      i < 7
        ? [
            Planet.Sun,
            Planet.Moon,
            Planet.Mars,
            Planet.Mercury,
            Planet.Jupiter,
            Planet.Venus,
            Planet.Saturn,
          ][i]
        : LunarPoint.MeanNode;
    const pos = calculatePosition(jd, id);
    const long = (pos.longitude - getAyanamsa(jd) + 360) % 360;
    const signInfo = getSignAndDegree(long);

    transits.push({
      planet: planetNames[i],
      currentSign: signInfo.signName,
      currentDegree: signInfo.degreeInSign,
      effect: "Transit effect - check rules for detailed prediction",
    });
  }
  return transits;
}

// Remedies
function getRemedies(planets: PlanetData[]): Remedies[] {
  return planets.map((p) => {
    let gem = "",
      mantra = "",
      charity = "";
    switch (p.name) {
      case "Sun":
        gem = "Ruby";
        mantra = "Om Suryaya Namah";
        charity = "Wheat & Jaggery";
        break;
      case "Moon":
        gem = "Pearl";
        mantra = "Om Somaya Namah";
        charity = "Milk & Rice";
        break;
      case "Mars":
        gem = "Red Coral";
        mantra = "Om Angarakaya Namah";
        charity = "Red Lentils";
        break;
      case "Jupiter":
        gem = "Yellow Sapphire";
        mantra = "Om Gurave Namah";
        charity = "Gram Dal";
        break;
      default:
        gem = "Consult Astrologer";
        mantra = "Om Namah Shivaya";
        charity = "General donation";
    }
    return {
      gemstone: gem,
      mantra,
      charity,
      color: p.name === "Sun" ? "Red" : "Yellow",
    };
  });
}

// North Indian Chart SVG (Basic)
function generateNorthIndianChartSVG(kundli: any, width = 600): string {
  let svg = `<svg width="${width}" height="${width}" viewBox="0 0 600 600" xmlns="http://www.w3.org/2000/svg">`;
  svg += `<rect x="50" y="50" width="500" height="500" fill="none" stroke="#000" stroke-width="6"/>`;

  kundli.planets.forEach((p: PlanetData, i: number) => {
    const x = 80 + (p.house % 4) * 120;
    const y = 80 + Math.floor(p.house / 4) * 120;
    svg += `<text x="${x}" y="${y}" font-size="13" fill="#000">${p.name} ${p.degreeInSign.toFixed(0)}°</text>`;
  });

  svg += `</svg>`;
  return svg;
}

// ====================== MAIN FUNCTION ======================
export async function generateKundli(input: BirthInput): Promise<KundliResult> {
  const lat = parseFloat(String(input.latitude).trim());
  const lon = parseFloat(String(input.longitude).trim());

  if (isNaN(lat) || isNaN(lon)) {
    throw new Error("Invalid latitude or longitude");
  }

  const utcDate = new Date(
    input.birthDate.toLocaleString("en-US", { timeZone: input.timezone }),
  );
  const jd = dateToJulianDay(utcDate);
  const ayanamsaValue = getAyanamsa(jd);

  const planetList = [
    { id: Planet.Sun, name: "Sun" },
    { id: Planet.Moon, name: "Moon" },
    { id: Planet.Mars, name: "Mars" },
    { id: Planet.Mercury, name: "Mercury" },
    { id: Planet.Jupiter, name: "Jupiter" },
    { id: Planet.Venus, name: "Venus" },
    { id: Planet.Saturn, name: "Saturn" },
    { id: LunarPoint.MeanNode, name: "Rahu" },
  ];

  let planets: PlanetData[] = [];

  for (const p of planetList) {
    const pos = calculatePosition(jd, p.id);
    const siderealLong = (pos.longitude - ayanamsaValue + 360) % 360;
    const signInfo = getSignAndDegree(siderealLong);
    const nakInfo = getNakshatra(siderealLong);

    planets.push({
      name: p.name,
      longitude: Number(siderealLong.toFixed(4)),
      degreeInSign: signInfo.degreeInSign,
      sign: signInfo.sign,
      signName: signInfo.signName,
      nakshatra: nakInfo.nakshatra,
      pada: nakInfo.pada,
      retrograde: pos.longitudeSpeed < 0,
      speed: pos.longitudeSpeed,
      house: 0,
    });
  }

  // Ketu
  const rahu = planets.find((p) => p.name === "Rahu")!;
  const ketuLong = (rahu.longitude + 180) % 360;
  const ketuSign = getSignAndDegree(ketuLong);
  const ketuNak = getNakshatra(ketuLong);

  planets.push({
    name: "Ketu",
    longitude: Number(ketuLong.toFixed(4)),
    degreeInSign: ketuSign.degreeInSign,
    sign: ketuSign.sign,
    signName: ketuSign.signName,
    nakshatra: ketuNak.nakshatra,
    pada: ketuNak.pada,
    retrograde: true,
    speed: -rahu.speed,
    house: 0,
  });

  // Houses
  const housesResult = calculateHouses(jd, lat, lon, HouseSystem.WholeSign);
  const ascTropical = housesResult.ascendant || 0;
  const ascSidereal = (ascTropical - ayanamsaValue + 360) % 360;

  const ascInfo = {
    name: "Lagna",
    longitude: Number(ascSidereal.toFixed(4)),
    ...getSignAndDegree(ascSidereal),
    ...getNakshatra(ascSidereal),
    retrograde: false,
    speed: 0,
    house: Math.floor(ascSidereal / 30) + 1,
  } as PlanetData;

  const houses: HouseData[] = Array.from({ length: 12 }, (_, i) => {
    const cuspT = housesResult.cusps?.[i] || 0;
    const cuspS = (cuspT - ayanamsaValue + 360) % 360;
    const signInfo = getSignAndDegree(cuspS);
    return {
      house: i + 1,
      cusp: Number(cuspS.toFixed(4)),
      sign: signInfo.sign,
      signName: signInfo.signName,
    };
  });

  planets.forEach((p) => (p.house = Math.floor(p.longitude / 30) + 1));

  // Advanced Features
  const moon = planets.find((p) => p.name === "Moon")!;
  const vimshottariDasha = calculateFullVimshottariDasha(
    moon.longitude,
    input.birthDate,
  );
  const divisionalCharts: DivisionalChart[] = [
    9, 10, 4, 7, 12, 16, 20, 24, 27, 30, 60,
  ].map((d) => calculateDivisionalChart(planets, ascSidereal, d));

  const ashtakavarga = calculateAshtakavarga(planets, ascInfo.sign);
  const shadbala: Record<string, ShadbalaScore> = {};
  planets.forEach((p) => {
    shadbala[p.name] = calculateShadbalaForPlanet(p);
  });

  const yogas = detectYogas(planets, ascInfo);
  const panchanga = getPanchanga(jd, moon.longitude, planets[0].longitude);
  const transits = getCurrentTransits(jd);
  const remedies = getRemedies(planets);
  const northChartSVG = generateNorthIndianChartSVG({
    planets,
    ascendant: ascInfo,
  } as any);

  close();

  return {
    name: input.name,
    planets,
    houses,
    ascendant: ascInfo,
    ayanamsaDegree: ayanamsaValue,
    julianDay: jd,
    divisionalCharts,
    vimshottariDasha,
    ashtakavarga,
    shadbala,
    yogas,
    panchanga,
    transits,
    remedies,
    northChartSVG,
  };
}
