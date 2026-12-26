const urls = import.meta.glob<string>("./album/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
export const photoUrl = (slug: string) => urls["./album/" + slug + ".webp"];
