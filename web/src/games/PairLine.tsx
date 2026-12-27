import { nickname, type GameProps } from "./common";
import "./companion.css";

/** Both windows use the same left-to-right seating as the reveal.
 * Statuses come from public booleans only; hidden choices stay sealed. */
export function PairLine({
  game,
  role,
}: {
  game: GameProps;
  role: (seat: number) => string;
}) {
  return (
    <div class="pair-line">
      {[0, 1].map((seat) => (
        <div class="pair-side">
          <b title={nickname(game, seat)}>
            <i />
            {nickname(game, seat)}
          </b>
          <small>
            {seat === game.seat && !game.local ? "我 · " : ""}
            {role(seat)}
          </small>
        </div>
      ))}
    </div>
  );
}
