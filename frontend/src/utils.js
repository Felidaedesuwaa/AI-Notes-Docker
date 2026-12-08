// The API returns UTC timestamps without a "Z", so add it before parsing.
export function formatDate(iso) {
  const date = new Date(iso.endsWith("Z") ? iso : `${iso}Z`);
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export const splitTags = (tags) => (tags ? tags.split(",").map((t) => t.trim()).filter(Boolean) : []);
