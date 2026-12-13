export type UiLanguage = "id" | "en";

/** Pasangan teks ID | EN untuk atribut (aria-label, alt, placeholder, confirm) di komponen client. */
export type Bilingual = { id: string; en: string };

export function pickLanguage(text: Bilingual, language: UiLanguage) {
  return language === "en" ? text.en : text.id;
}

const AUDIT_TERMS_EN: Record<string, string> = {
  "Akses Masuk & Parkir": "Entrance Access & Parking",
  "Sirkulasi Internal": "Internal Circulation",
  "Toilet & Ruang Layanan": "Restrooms & Service Areas",
  "Penanda & Evakuasi": "Signage & Evacuation",
  "Parkir khusus disabilitas": "Accessible parking",
  "Jalur pemandu (guiding block)": "Guidance path (tactile paving)",
  "Jalur landai (ramp)": "Accessible ramp",
  "Lebar & mekanisme pintu utama": "Main entrance door width & operation",
  "Lebar koridor": "Corridor width",
  "Lift / akses vertikal lantai atas": "Elevator / upper-floor access",
  "Akses ruang layanan/kelas": "Service/classroom access",
  "Tangga & pegangan rambat": "Stairs & handrails",
  "Toilet disabilitas tersedia": "Accessible restroom available",
  "Pegangan & perlengkapan toilet": "Restroom grab bars & fixtures",
  "Akses menuju toilet": "Access to restroom",
  "Papan penanda (signage)": "Signage",
  "Penanda braille": "Braille signage",
  "Jalur evakuasi darurat": "Emergency evacuation route",
  "Alarm visual & audio": "Visual & audio alarm",
  "Parkir disabilitas, guiding block, ramp, dan pintu utama.": "Accessible parking, tactile paving, ramps, and the main entrance.",
  "Koridor, lift/tangga, dan akses ruang layanan atau kelas.": "Corridors, elevators/stairs, and access to service or classroom areas.",
  "Toilet ramah disabilitas dan fasilitas sanitasi.": "Accessible restrooms and sanitation facilities.",
  "Signage, braille, dan jalur evakuasi darurat.": "Signage, braille, and emergency evacuation routes.",
  "Tersedia, ditandai, dan dekat pintu masuk.": "Available, clearly marked, and near the entrance.",
  "Jalur taktil menerus dari gerbang ke pintu.": "Continuous tactile paving from the gate to the entrance.",
  "Kemiringan maksimal 1:12 dengan pegangan rambat.": "Maximum 1:12 slope with handrails.",
  "Lebar bersih min. 90 cm dan mudah dibuka.": "At least 90 cm clear width and easy to open.",
  "Lebar bersih min. 150 cm tanpa hambatan.": "At least 150 cm clear width without obstructions.",
  "Lift aksesibel untuk mencapai lantai atas; bila tidak tersedia, sediakan layanan prioritas di lantai dasar.": "An accessible elevator to upper floors; if none is available, provide priority services on the ground floor.",
  "Ambang pintu rata dan ruang manuver kursi roda.": "Level thresholds and wheelchair turning space.",
  "Pegangan di kedua sisi dan permukaan anti-slip.": "Handrails on both sides and non-slip surfaces.",
  "Bilik khusus dengan ruang putar kursi roda.": "A dedicated stall with wheelchair turning space.",
  "Grab bar, kran tuas, dan tombol darurat.": "Grab bars, lever taps, and an emergency button.",
  "Jalur menuju toilet bebas hambatan.": "An obstacle-free route to the restroom.",
  "Kontras tinggi, mudah dibaca, dan konsisten.": "High contrast, easy to read, and consistent.",
  "Braille pada penanda ruang dan lift.": "Braille on room and elevator signage.",
  "Jalur aksesibel dengan rambu jelas.": "An accessible route with clear signs.",
  "Alarm dengan indikator suara dan cahaya.": "An alarm with both sound and visual indicators.",
  "Gedung Utama & Fakultas": "Main Building & Faculty",
  "Fakultas": "Faculty",
  "Gedung Serbaguna & Akademik": "Multipurpose & Academic Building",
  "Layanan Kampus": "Campus Services",
  "Seluruh area aktif": "All active areas of",
  "dua lantai utama aktif": "two main active floors",
  "FIKOM (Main Office) memiliki 4 lantai; akses vertikal hanya melalui tangga.": "FIKOM (Main Office) has 4 floors; upper-floor access is by stairs only.",
  "FEB memiliki 2 lantai; akses vertikal hanya melalui tangga.": "FEB has 2 floors; upper-floor access is by stairs only.",
  "Dua lantai utama aktif; lantai 3 berupa lantai kosong tanpa fasilitas.": "Two main floors are active; floor 3 is an empty floor without facilities.",
  "Teknik memiliki 3 lantai; akses vertikal hanya melalui tangga.": "Teknik has 3 floors; upper-floor access is by stairs only.",
  "Karena FIKOM memiliki empat lantai tanpa lift, prioritaskan layanan dan kelas yang aksesibel di lantai dasar. Pasang informasi layanan lantai dasar, perbaiki handrail pada seluruh tangga, dan tingkatkan akses ramp di pintu masuk.": "As FIKOM has four floors and no elevator, prioritize accessible services and classes on the ground floor. Add information about ground-floor services, improve handrails on all stairs, and improve the entrance ramp.",
  "Tempatkan layanan akademik FEB yang dapat diakses di lantai dasar, lengkapi handrail di kedua sisi tangga, dan benahi ramp masuk serta penanda arah menuju layanan prioritas.": "Provide accessible FEB academic services on the ground floor, install handrails on both sides of the stairs, and improve the entrance ramp and signs to priority services.",
  "Batasi cakupan audit pada dua lantai utama yang aktif. Lantai 3 kosong dan tidak dihitung sebagai area layanan. Sediakan layanan lantai dasar, perbaiki handrail, dan pastikan jalur evakuasi serta penandanya jelas.": "Limit the audit scope to the two active main floors. The empty third floor is not counted as a service area. Provide ground-floor services, improve handrails, and make evacuation routes and signs clear.",
  "pintu masuk dan lantai dasar": "entrance and ground floor",
  "Handrail perlu diperiksa dan dilengkapi pada sisi tangga yang belum memiliki pegangan menerus.": "Handrails need to be checked and completed on stair sides that lack a continuous rail.",
  "Temuan perlu ditindaklanjuti agar jalur dan fasilitas dapat digunakan secara mandiri.": "This finding needs follow-up so routes and facilities can be used independently.",
  "Toilet disabilitas": "Accessible restroom",
  "Parkir khusus": "Accessible parking",
  "lantai dasar": "ground floor",
  "pintu masuk": "entrance",
};

// Kalimat seed yang memuat nama gedung.
const SENTENCE_PATTERNS_EN: [RegExp, string][] = [
  [/^(.+) tidak memiliki lift; akses lantai atas hanya melalui tangga\.$/, "$1 has no elevator; upper floors are reachable by stairs only."],
];

/**
 * Terjemahkan hanya kalimat yang dikenal utuh (kamus/pola). Teks bebas, seperti catatan
 * yang diketik auditor, dikembalikan apa adanya agar tidak menjadi campuran bahasa.
 */
export function localizeKnownSentence(text: string, language: UiLanguage) {
  if (language === "id") return text;
  const exact = AUDIT_TERMS_EN[text];
  if (exact) return exact;
  for (const [pattern, replacement] of SENTENCE_PATTERNS_EN) {
    if (pattern.test(text)) return text.replace(pattern, replacement);
  }
  return text;
}

export function localizeCampusText(text: string, language: UiLanguage) {
  if (language === "id") return text;
  const known = localizeKnownSentence(text, language);
  if (known !== text) return known;

  let result = text;
  for (const [id, en] of Object.entries(AUDIT_TERMS_EN)) {
    if (result.includes(id)) result = result.replaceAll(id, en);
  }
  return result
    .replace(/\bGedung\s+(FIKOM|FEB|ChengHo|Teknik)\b/g, "$1")
    .replace(/(\d+)\s+Lantai\b/gi, "$1 Floors")
    .replace(/\bLantai\s+(\d+)(?:([–-])(\d+))?/gi, (_match, first: string, dash?: string, last?: string) => dash && last ? `Floors ${first}${dash}${last}` : `Floor ${first}`)
    .replace(/\bUtama\b/gi, "Main")
    .replace(/\bTanpa Lift\b/gi, "No Elevator")
    .replace(/\bLift\b/gi, "Elevator")
    .replace(/\bTangga\b/gi, "Stairs");
}
