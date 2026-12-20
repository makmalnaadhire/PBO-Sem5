import "dotenv/config";
import { db } from "../lib/db";
import { muatDetailFasilitas } from "../lib/queries";
import { skorKategori } from "../lib/skor";
import { KATEGORI } from "../lib/types";

async function main() {
  const detail = await muatDetailFasilitas("pelabuhan-semayang");
  if (!detail?.audit) {
    console.error("Audit selesai untuk pelabuhan-semayang tidak ada di database.");
    process.exitCode = 1;
    return;
  }

  for (const k of KATEGORI) {
    const skor = skorKategori(detail.audit.butir, k.id);
    console.log(`${k.id}: ${skor ?? "tidak berlaku"}`);
  }
  console.log(`total: ${detail.fasilitas.skor ?? "tidak berlaku"}`);
  console.log(`status: ${detail.fasilitas.status}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
