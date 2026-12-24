import { apiRequest } from "./api";
import type {
  BookmarkToggleResponse,
  InstitutionAdmin,
  InstitutionInput,
  InstitutionOption,
} from "./types";

export async function fetchAdminInstitutions(): Promise<InstitutionAdmin[]> {
  const data = await apiRequest<{ institutions: InstitutionAdmin[] }>(
    "/admin/institutions",
  );
  return data.institutions;
}

export async function fetchAdminInstitution(
  id: string,
): Promise<InstitutionAdmin> {
  const data = await apiRequest<{ institution: InstitutionAdmin }>(
    `/admin/institutions/${encodeURIComponent(id)}`,
  );
  return data.institution;
}

export async function createInstitution(
  input: InstitutionInput,
): Promise<InstitutionAdmin> {
  const data = await apiRequest<{ institution: InstitutionAdmin }>(
    "/admin/institutions",
    { method: "POST", body: input },
  );
  return data.institution;
}

export async function updateInstitution(
  id: string,
  input: Partial<InstitutionInput>,
): Promise<InstitutionAdmin> {
  const data = await apiRequest<{ institution: InstitutionAdmin }>(
    `/admin/institutions/${encodeURIComponent(id)}`,
    { method: "PATCH", body: input },
  );
  return data.institution;
}

export async function fetchActiveInstitutionOptions(): Promise<
  InstitutionOption[]
> {
  const data = await apiRequest<{ institutions: InstitutionOption[] }>(
    "/institutions/active-options",
  );
  return data.institutions;
}

export async function toggleInstitutionBookmark(
  id: string,
): Promise<BookmarkToggleResponse> {
  return apiRequest<BookmarkToggleResponse>(
    `/institutions/${encodeURIComponent(id)}/bookmark`,
    { method: "POST" },
  );
}
