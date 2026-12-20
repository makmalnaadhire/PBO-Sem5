import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-3xl font-extrabold text-foreground">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-3 text-muted-foreground">
        Alamat yang Anda buka tidak ada atau fasilitasnya belum terdaftar.
      </p>
      <Link
        href="/peta"
        className="mt-6 inline-flex min-h-11 items-center rounded-md bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary-hover"
      >
        Kembali ke peta
      </Link>
    </div>
  );
}
