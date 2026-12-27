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

// A wide crop needs to keep both faces and the key object in view.
// Keep these anchors with the cover art, independent of the room or seat.
const highSubjects = [
  "m-snake",
  "m-blockduo",
  "m-whack",
  "m-schulte",
  "m-pat7",
  "m-simon",
  "m-rps",
  "m-shutbox",
  "m-wordchain",
  "m-madlibs",
  "m-story",
  "m-dateveto",
  "m-compliment",
  "talk-cards",
  "m-never",
  "survival",
  "couple-ludo",
  "m-campus",
  "m-wavelength",
  "m-packing",
  "coop-kitchen",
  "m-connect4",
  "gomoku",
  "m-boxes",
  "m-connect6",
  "m-capturego",
  "m-morris",
  "m-jungle",
  "m-darkchess",
  "m-breakthrough",
  "m-checkers",
  "m-isolation",
  "m-kalah",
  "m-reversi",
  "m-quarto",
  "m-memory",
  "m-cattrap",
  "m-sweeper",
  "m-crazy8",
  "m-spot",
  "m-hanzi",
  "couple-jump",
  "red-thread",
];
const lowSubjects = [
  "m-stack",
  "m-arrows",
  "m-lights",
  "m-onestroke",
  "m-predict",
  "m-meld",
  "m-samewave",
  "love-slots",
  "m-fadettt",
  "m-ultimate",
  "tide-chess",
  "hide-seek",
  "m-nonogram",
  "m-pipes",
  "heart-bounce",
  "my-eyes",
];
export function gamePoster(id: string) {
  const focus = highSubjects.includes(id)
    ? 14
    : lowSubjects.includes(id)
      ? 60
      : id === "m-sevens" || id === "spot-difference"
        ? 82
        : 36;
  return { src: featureCover(id), focus };
}
