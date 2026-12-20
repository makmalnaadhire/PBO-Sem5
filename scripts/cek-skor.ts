import { cariAudit, KATEGORI } from "../lib/data/checklist-contoh";
import {
  adaKritisGagal,
  skorKategori,
  skorTotal,
  statusDariSkor,
} from "../lib/skor";

const audit = cariAudit("pelabuhan-semayang");
if (!audit) {
  console.error("Audit pelabuhan-semayang tidak ditemukan.");
  process.exit(1);
}

for (const k of KATEGORI) {
  const skor = skorKategori(audit.butir, k.id);
  console.log(`${k.id}: ${skor ?? "tidak berlaku"}`);
}

const total = skorTotal(audit.butir);
console.log(`total: ${total ?? "tidak berlaku"}`);
console.log(
  `status: ${total === null ? "belum" : statusDariSkor(total, adaKritisGagal(audit.butir))}`,
);
