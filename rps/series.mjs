// Example games and story-town curves for the animation. Real games from the same players as sim.mjs; the seed for each example is the
// first one whose score is closest to the long-run average in results.json (so the example is typical, not cherry-picked for drama).
import { rng, match, habit, trick, always, reader, careful, result } from './players.mjs';
import fs from 'fs';
const R = JSON.parse(fs.readFileSync('results.json', 'utf8')); const S = {};
const typical = (A, B, T, win, lose, extra = () => true) => { let best = null; for (let s = 1; s <= 400; s++) { const [wa, wb, , log] = match(rng(7000 + s), A, B, T, true); const d = Math.abs(wa - win * T / 100) + Math.abs(wb - lose * T / 100); if (extra(log) && (!best || d < best.d)) best = { d, seed: 7000 + s, wa, wb, log }; } return best; };
const m = R.matrix.rows;
S.paper = typical(always(1), habit(), 40, m.paper.habit.win, m.paper.habit.lose, log => result(log[0][0], log[0][1]) === 1);
S.trick = typical(trick, habit(), 60, m.trick.habit.win, m.trick.habit.lose);
S.juno = typical(reader, trick, 60, m.reader.trick.win, m.reader.trick.lose);
S.careful = typical(careful(), reader, 60, m.careful.reader.win, m.careful.reader.lose);
S.trickTown = R.townTrick.story.trickCount; S.readerTown = R.townReader.story.readerCount; S.allTown = R.townAll.story.every5; S.allNames = R.townAll.names;
fs.writeFileSync('series.json', JSON.stringify(S)); for (const k of ['paper', 'trick', 'juno', 'careful']) console.log(k, S[k].seed, S[k].wa, S[k].wb, S[k].log.slice(0, 8).join(' '));
