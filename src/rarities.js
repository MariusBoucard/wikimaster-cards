export const RARITIES = [
  { id: "c", label: "C", name: "Commun", file: "commun.webp", color: "#b8f2d5" },
  { id: "pc", label: "PC", name: "Peu commun", file: "peu_commun.webp", color: "#b1cff2" },
  { id: "r", label: "R", name: "Rare", file: "rare.webp", color: "#c6a7f2" },
  { id: "sr", label: "SR", name: "Super rare", file: "super_rare.webp", color: "#ed6fa3" },
  { id: "ur", label: "UR", name: "Ultra rare", file: "ultra_rare.webp", color: "#fa9931" },
  { id: "l", label: "L", name: "Légendaire", file: "legendaire.webp", color: "#ffe144" },
];

const BY_ID = Object.fromEntries(RARITIES.map((rarity) => [rarity.id, rarity]));

export function getRarity(id) {
  return BY_ID[id] ?? BY_ID.ur;
}
