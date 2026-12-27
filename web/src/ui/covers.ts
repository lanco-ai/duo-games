import tarot from "../assets/folio/fate-tarot.webp";
import tavern from "../assets/folio/animal-tavern.webp";

// Only the URLs are part of the bundle. The shelf requests small thumbnails
// as they enter the viewport. The original result paintings stay on demand.
const covers = import.meta.glob<string>("../assets/covers/*.webp", {
  eager: true,
  import: "default",
});
export const cover = (id: string) => covers["../assets/covers/" + id + ".webp"];
export const featureCover = (id: string) =>
  id === "fate-tarot" ? tarot : id === "animal-tavern" ? tavern : cover(id);
export const featured = ["fate-tarot", "animal-tavern"];
