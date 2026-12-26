import { expect, it } from "vitest";
import { connect4 } from "../../shared/mini/games/board1";
import { darkchess, capturego } from "../../shared/mini/games/board3";
import { liar, auction } from "../../shared/mini/games/minds";
import { taboo } from "../../shared/mini/games/chat";
import { yacht, blackjack, shutbox } from "../../shared/mini/games/cards";
it("one private reroll per cup leaves the other hand untouched",()=>{
  const s=liar.init(0), hand=[...s.dice[1]];
  liar.act(s,0,"shake",{i:0},0);
  expect(s.dice[1]).toEqual(hand);
  expect(()=>liar.act(s,0,"shake",{i:1},1)).toThrow();
});
it("only the guesser can spend a letter, and the reduced score is shared",()=>{
  const s=taboo.init(13);
  const word=taboo.view(s,0).taboo!.word;
  expect(()=>taboo.act(s,1,"reveal",{i:1},0)).toThrow();
  taboo.act(s,0,"clue",{text:"试试联想"},1);
  taboo.act(s,1,"reveal",{i:0},2);
  expect(taboo.view(s,1).taboo?.word).toBeUndefined();
  expect(()=>taboo.act(s,1,"reveal",{i:1},3)).toThrow();
  taboo.act(s,1,"guess",{text:word},4);
  expect(s.score).toEqual([2,2]);
});
it("a lift can concede a line to the opponent",()=>{
  const s=connect4.init(0);
  s.moves=9;s.board[30]=1;
  s.board.splice(35,7,1,1,0,1,-1,-1,-1);
  expect(()=>connect4.act(s,0,"lift",{i:1},0)).toThrow();
  connect4.act(s,0,"lift",{i:2},0);
  expect(connect4.end(s)?.stats.winner).toBe(1);
});
it("a shell removes the pearl bonus for that stone alone",()=>{
 const s=capturego.init(0);
 for(const i of [9,16,15,48,17,47,23])capturego.act(s,s.turn,"place",{i,shell:i===16},0);
 expect(s.caps).toEqual([1,0]);expect(s.shell[1]).toBe(-2);
});
it("a mirror cannot light an already visible piece or fire twice",()=>{
 const s=darkchess.init(0);
 darkchess.act(s,0,"tap",{i:1,mirror:true},0);
 expect(s.lit).toEqual([1,6]);
 expect(()=>darkchess.act(s,1,"tap",{i:1,mirror:true},0)).toThrow();
 darkchess.act(s,1,"tap",{i:4},0);
 expect(()=>darkchess.act(s,0,"tap",{i:0,mirror:true},0)).toThrow();
});
it("a wish cannot stack with a voucher or leak to the other bidder",()=>{
 const s=auction.init(0);
 expect(()=>auction.act(s,0,"bid",{v:10,star:true,bonus:true},0)).toThrow();
 auction.act(s,0,"bid",{v:10,star:true},0);
 expect(Reflect.get(auction.view(s,1),"social").starred).toBe(false);
 auction.act(s,1,"bid",{v:2},0);expect(s.score[0]).toBe(s.lots[0].value+3);
});
it("trading a card returns the private card to the market once",()=>{
 const s=blackjack.init(11176);
 const old=s.hands[0][1], card=s.market[0];
 blackjack.act(s,0,"take",{card,swap:true},0);
 expect(s.market[0]).toBe(old);expect(s.hands[0][1]).toBe(card);
 expect(()=>blackjack.act(s,0,"take",{card:old,swap:true},0)).toThrow();
});
it("a flipped die is carried and held but cannot be flipped again",()=>{
 const s=yacht.init(0);const n=s.dice[2];
 yacht.act(s,0,"flip",{i:2},0);
 expect(s.held[2]).toBe(true);
 expect(()=>yacht.act(s,0,"flip",{i:1},0)).toThrow();
 yacht.act(s,0,"score",{v:0,pass:2},0);expect(s.dice[0]).toBe(7-n);
});
it("a combo cannot bypass an opponent's lock",()=>{
 const s=shutbox.init(0);s.roll=[3,4];s.locks=[7];
 expect(()=>shutbox.act(s,s.turn,"pattern",{mask:64},0)).toThrow();
 shutbox.act(s,s.turn,"pattern",{mask:12},0);expect(s.sel).toEqual([3,4]);
});
