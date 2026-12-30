import Link from "next/link";

const FOOTER_LINKS = [
  { href: "/", label: "Direktori" },
  { href: "/cara-kerja", label: "Cara kerja" },
  { href: "/tentang", label: "Tentang" },
  { href: "/bantuan", label: "Bantuan" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-5 text-sm text-muted sm:px-6">
        <p>
          EduTrax, catatan aksesibilitas institusi dan fasilitas publik Kota
          Balikpapan.
        </p>
        <nav aria-label="Navigasi kaki halaman">
          <ul className="-mx-2 flex flex-wrap gap-x-2">
            {FOOTER_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="nav-link">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
