// Shared slug helper so Support.tsx and the guide route agree on URLs.
export function guideSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[&'"']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
