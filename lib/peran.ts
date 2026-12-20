// Peran pengguna. Dipakai server dan klien (tidak mengimpor db).

export const PERAN = ["publik", "auditor", "admin"] as const;
export type Peran = (typeof PERAN)[number];

export const LABEL_PERAN: Record<Peran, string> = {
  publik: "Publik",
  auditor: "Auditor",
  admin: "Admin",
};

/** Peran yang boleh membuka dan mengisi form audit. */
export const PERAN_AUDIT: readonly Peran[] = ["auditor", "admin"];

export function adalahPeran(nilai: unknown): nilai is Peran {
  return typeof nilai === "string" && (PERAN as readonly string[]).includes(nilai);
}
