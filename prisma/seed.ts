// Mengisi database dari data contoh. Idempoten: semua penulisan memakai upsert
// dengan kunci tetap, jadi aman dijalankan berulang tanpa duplikat.
import "dotenv/config";
import { auditContoh } from "../lib/data/checklist-contoh";
import { fasilitasContoh } from "../lib/data/fasilitas-contoh";
import { db } from "../lib/db";
import { KATEGORI } from "../lib/types";

/** Pembanding untuk butir berukuran. Data contoh hanya menyimpan teks syarat. */
const PEMBANDING: Record<string, { operator: "gte" | "lte"; batas: number }> = {
  // Rasio 1:n, makin besar n makin landai; syarat ≤ 1:12 berarti n ≥ 12.
  "akses-3": { operator: "gte", batas: 12 },
  // Lebar pintu ≥ 90 cm.
  "horizontal-1": { operator: "gte", batas: 90 },
};

async function main() {
  const fasilitasBeraudit = new Set(auditContoh.map((a) => a.fasilitasId));

  for (const [urutan, f] of fasilitasContoh.entries()) {
    const pakaiContoh = !fasilitasBeraudit.has(f.id);
    const data = {
      urutan,
      nama: f.nama,
      jenis: f.jenis,
      kecamatan: f.kecamatan,
      lat: f.lokasi.lat,
      lng: f.lokasi.lng,
      ringkasan: f.ringkasan,
      statusContoh: pakaiContoh ? f.status : null,
      skorContoh: pakaiContoh ? f.skor : null,
      tanggalAuditContoh:
        pakaiContoh && f.tanggalAudit ? new Date(f.tanggalAudit) : null,
    };
    await db.fasilitas.upsert({
      where: { id: f.id },
      create: { id: f.id, ...data },
      update: data,
    });
  }

  for (const audit of auditContoh) {
    const fasilitas = fasilitasContoh.find((f) => f.id === audit.fasilitasId);
    if (!fasilitas?.tanggalAudit) {
      throw new Error(`Tanggal audit ${audit.fasilitasId} tidak ada di data contoh.`);
    }

    const auditId = `contoh-${audit.fasilitasId}`;
    const dataAudit = {
      fasilitasId: audit.fasilitasId,
      auditor: audit.auditor,
      tanggal: new Date(fasilitas.tanggalAudit),
      status: "selesai",
    };
    await db.audit.upsert({
      where: { id: auditId },
      create: { id: auditId, ...dataAudit },
      update: dataAudit,
    });

    for (const k of KATEGORI) {
      const butirKategori = audit.butir.filter((b) => b.kategori === k.id);
      for (const [i, b] of butirKategori.entries()) {
        const kode = `${KATEGORI.indexOf(k) + 1}.${i + 1}`;
        const pembanding = PEMBANDING[b.id];
        const dataTemplate = {
          kategori: b.kategori,
          urutan: i + 1,
          teks: b.teks,
          kritis: b.kritis ?? false,
          satuan: b.ukuran?.satuan ?? null,
          operator: pembanding?.operator ?? null,
          batas: pembanding?.batas ?? null,
          syaratTeks: b.ukuran?.syarat ?? null,
        };
        const template = await db.butirTemplate.upsert({
          where: { kode },
          create: { kode, ...dataTemplate },
          update: dataTemplate,
        });

        const dataHasil = {
          hasil: b.hasil,
          nilai: b.ukuran?.nilai ?? null,
          catatan: b.catatan ?? null,
        };
        await db.hasilButir.upsert({
          where: { auditId_templateId: { auditId, templateId: template.id } },
          create: { auditId, templateId: template.id, ...dataHasil },
          update: dataHasil,
        });
      }
    }
  }

  const [fasilitas, template, auditTotal, hasil] = await Promise.all([
    db.fasilitas.count(),
    db.butirTemplate.count(),
    db.audit.count(),
    db.hasilButir.count(),
  ]);
  console.log(
    `Seed selesai: ${fasilitas} fasilitas, ${template} butir template, ${auditTotal} audit, ${hasil} hasil butir.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
