const facts = [
  "Water expands as it freezes, which is why ice floats.",
  "Plants release water vapor through tiny openings in their leaves.",
  "Fog is a cloud of tiny water droplets near the ground.",
  "A snowflake starts as an ice crystal inside a cloud.",
  "The ocean holds most of the water on Earth.",
  "Streams and rivers carry water from higher ground toward lower ground.",
  "The Sun supplies much of the energy that drives the water cycle.",
  "Clouds can contain liquid droplets, ice crystals, or both.",
  "Dew forms when water vapor condenses on a cool surface.",
  "Water collects underground in the spaces within soil and rock.",
  "Glaciers store freshwater as ice and move slowly under their own weight.",
  "A water droplet can act like a tiny lens and bend light.",
  "Plants can move water through narrow tubes from their roots to their leaves.",
  "Water can evaporate from a puddle without reaching its boiling point.",
  "Snow and ice can turn directly into water vapor without melting first.",
  "The Moon's gravity is a major driver of ocean tides.",
  "Salt lowers the freezing point of water.",
  "Water's surface tension helps small insects stand on its surface.",
  "Estuaries are places where freshwater mixes with seawater.",
  "Rainbows form when light bends and reflects inside water droplets.",
];

export function shuffledFacts() {
  const deck = [...facts];
  for (let index = deck.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [deck[index], deck[swap]] = [deck[swap], deck[index]];
  }
  return deck;
}

export function swipeDirection(horizontal, vertical) {
  if (Math.abs(horizontal) < 40 || Math.abs(horizontal) <= Math.abs(vertical))
    return 0;
  return horizontal < 0 ? 1 : -1;
}
