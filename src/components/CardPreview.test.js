import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import CardPreview from "./CardPreview.vue";
import { getRarity } from "../rarities";

const card = {
  image: "/assets/cards/albert-einstein.jpg",
  name: "Albert Einstein",
  description: "physicien helvético-américain d'origine allemande",
  attack: 7470,
  defense: 8000,
};

const mountPreview = (overrides = {}) =>
  mount(CardPreview, {
    props: { card: { ...card, ...overrides }, rarity: getRarity("ur") },
  });

describe("CardPreview", () => {
  it("renders the rarity badge with the rarity color", () => {
    const wrapper = mountPreview();
    const badge = wrapper.get('[data-testid="rarity-badge"]');
    expect(badge.text()).toBe("UR");
    expect(badge.element.style.backgroundColor).toBe("rgb(250, 153, 49)");
  });

  it("renders the name, description and formatted stats", () => {
    const wrapper = mountPreview();
    expect(wrapper.get('[data-testid="card-name"]').text()).toBe("Albert Einstein");
    expect(wrapper.get('[data-testid="card-description"]').text()).toContain("physicien");
    expect(wrapper.get('[data-testid="attack"]').text()).toMatch(/^7[\s\u00a0\u202f]470$/);
    expect(wrapper.get('[data-testid="defense"]').text()).toMatch(/^8[\s\u00a0\u202f]000$/);
  });

  it("uses the 5:7 frame and the portrait source", () => {
    const wrapper = mountPreview();
    expect(wrapper.get('[data-testid="frame"]').classes()).toContain("aspect-[5/7]");
    expect(wrapper.get('[data-testid="portrait"]').attributes("src")).toBe(card.image);
  });

  it("keeps rendering when name and description are empty", () => {
    const wrapper = mountPreview({ name: "", description: "" });
    expect(wrapper.get('[data-testid="card-name"]').text()).toBe("Untitled card");
    expect(wrapper.find('[data-testid="card-description"]').exists()).toBe(false);
  });

  it("lets a long description fill the space above the stats", () => {
    const wrapper = mountPreview();
    const description = wrapper.get('[data-testid="card-description"]');
    expect(description.classes()).not.toContain("line-clamp-2");
    expect(description.classes()).toContain("wm-card-description");
  });

  it("exposes the frame element for export", () => {
    const wrapper = mountPreview();
    expect(wrapper.vm.frame).toBe(wrapper.get('[data-testid="frame"]').element);
  });
});
