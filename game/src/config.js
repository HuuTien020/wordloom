// The numbers that tune Wordloom: grid, round, scoring and the Loom's threads.
// One file, so a balance change is one edit, never a hunt through the game.
export const GRID = 6; // the board is GRID by GRID
export const ROUND_SECONDS = 120; // a round lasts two minutes
export const MIN_WORD = 3; // words shorter than this never score
export const MAX_WORD = 8; // the book holds nothing longer
export const COMBO_WINDOW_MS = 8000; // a word inside this window after the last keeps the combo alive
export const COMBO_MAX = 5; // the combo multiplier never passes x5
export const THREAD_LIFE_WORDS = 3; // a thread fades after this many later words
export const THREAD_MAX_COUNTED = 2; // crossings counted per word (each doubles the score)
export const GOLD_CHANCE = 0.08; // a fresh letter rains in gold this often: its value doubles
export const LEVEL_EVERY_WORDS = 5; // every this many words the level rises
export const LEVEL_BONUS_SECONDS = 10; // ...and the round grows by this long
export const PLANTED_WORDS = 3; // words the board is seeded with, so it always holds a play
export const PLANT_MIN = 4; // planted words are this long at least
export const PLANT_MAX = 6; // ...and this long at most

// What a word of each length is worth, on top of its letters.
export const LENGTH_MULTIPLIER = { 3: 1, 4: 1, 5: 2, 6: 2, 7: 3, 8: 3 };

// How often each letter rains in, roughly English text frequency.
export const LETTER_FREQUENCY =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';
