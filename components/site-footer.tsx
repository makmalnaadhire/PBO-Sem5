import Link from "next/link";
import { TAUTAN_AKSI, TAUTAN_UTAMA } from "@/lib/navigasi";

export function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-border bg-card">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex flex-col gap-2">
          <p className="text-xl font-extrabold text-primary">EduTrax</p>
          <p className="text-muted-foreground">
            Aksesibilitas fasilitas umum · Balikpapan
          </p>
          <p className="mt-2 text-muted-foreground">
            Data contoh — belum hasil audit lapangan
          </p>
          <p className="text-muted-foreground">
            Data peta © kontributor OpenStreetMap
          </p>
          <p className="text-muted-foreground">© [TAHUN] [NAMA PENGEMBANG]</p>
        </div>

        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-8 sm:grid-cols-3 md:grid-cols-2">
            {[...TAUTAN_UTAMA, ...TAUTAN_AKSI].map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="inline-flex min-h-11 items-center rounded-md font-semibold text-foreground underline underline-offset-4 hover:text-primary hover:decoration-2"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
