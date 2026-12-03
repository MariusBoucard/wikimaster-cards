import { describe, expect, it } from "vitest";
import { RARITIES, getRarity } from "./rarities";
import { EXAMPLES } from "./examples";

describe("rarities", () => {
  it("defines the six site rarities in order", () => {
    expect(RARITIES.map((r) => r.id)).toEqual(["c", "pc", "r", "sr", "ur", "l"]);
    expect(RARITIES.map((r) => r.color)).toEqual([
      "#b8f2d5",
      "#b1cff2",
      "#c6a7f2",
      "#ed6fa3",
      "#fa9931",
      "#ffe144",
    ]);
  });

  it("resolves a rarity by id and falls back to UR", () => {
    expect(getRarity("sr").label).toBe("SR");
    expect(getRarity("nope").id).toBe("ur");
  });
});

describe("examples", () => {
  it("provides eight unique cards with valid rarities", () => {
    expect(EXAMPLES).toHaveLength(8);
    expect(new Set(EXAMPLES.map((card) => card.id)).size).toBe(8);
    for (const card of EXAMPLES) {
      expect(getRarity(card.rarity).id).toBe(card.rarity);
      expect(card.name.length).toBeGreaterThan(0);
      expect(card.image).toMatch(/^\/assets\/cards\//);
      expect(card.attack).toBeGreaterThan(0);
      expect(card.defense).toBeGreaterThan(0);
    }
  });

  it("includes the cards supplied by the user", () => {
    const names = EXAMPLES.map((card) => card.name);
    expect(names).toEqual(
      expect.arrayContaining(["Albert Einstein", "Ada Lovelace", "Stonehenge", "Machu Picchu"]),
    );
  });
});
