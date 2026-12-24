import { apiRequest } from "./api";
import type { BookmarkItem, BookmarksResponse } from "./types";

export async function fetchBookmarks(): Promise<BookmarkItem[]> {
  const data = await apiRequest<BookmarksResponse>("/me/bookmarks");
  return data.bookmarks;
}
