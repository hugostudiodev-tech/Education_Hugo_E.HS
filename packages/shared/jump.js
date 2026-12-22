/** Chọn câu cho lượt bay vượt: mỗi step ít nhất một câu, chia đều, 8 câu trở lên. `steps` = [[id, số câu]]. */
export function pickJump(steps, random = Math.random) {
  const decks = steps.map(([id, n]) => {
    const deck = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i -= 1) { const j = Math.floor(random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    return [id, deck];
  });
  const want = Math.max(8, steps.length, Math.min(24, steps.length * 2));
  const picks = [];
  for (let round = 0; picks.length < want && decks.some(([, d]) => d.length > round); round += 1) {
    for (const [id, deck] of decks) if (deck.length > round && (round === 0 || picks.length < want)) picks.push([id, deck[round]]);
  }
  return picks;
}
