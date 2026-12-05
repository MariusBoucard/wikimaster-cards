import { afterEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import CardPreview from "./CardPreview.vue";
import { getRarity } from "../rarities";
import { createFraming } from "../portrait";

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

const IMAGE_SIZE = { width: 400, height: 300 };
const FRAME_SIZE = { width: 200, height: 126 };

async function mountFramed(framing = {}) {
  const rect = {
    ...FRAME_SIZE,
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: FRAME_SIZE.width,
    bottom: FRAME_SIZE.height,
    toJSON: () => {},
  };
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(rect);

  const wrapper = mount(CardPreview, {
    props: {
      card,
      rarity: getRarity("ur"),
      framing: { ...createFraming(), ...framing },
      interactive: true,
    },
  });

  const portrait = wrapper.get('[data-testid="portrait"]');
  Object.defineProperty(portrait.element, "naturalWidth", { value: IMAGE_SIZE.width });
  Object.defineProperty(portrait.element, "naturalHeight", { value: IMAGE_SIZE.height });
  await portrait.trigger("load");

  return wrapper;
}

afterEach(() => {
  vi.restoreAllMocks();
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

  it("renders the portrait with the framing transform", async () => {
    const wrapper = await mountFramed({ rotation: 90, zoom: 1.5 });
    const portraitArea = wrapper.get('[data-testid="portrait-area"]');
    const portrait = wrapper.get('[data-testid="portrait"]');

    expect(portraitArea.attributes("data-rotation")).toBe("90");
    expect(portraitArea.attributes("data-zoom")).toBe("1.5");
    expect(portrait.attributes("style")).toContain("rotate(90deg)");
    expect(portrait.attributes("style")).toContain("width: 400px");
    expect(portrait.attributes("style")).toContain("height: 300px");
    expect(portrait.classes()).not.toContain("wm-portrait__img--fallback");
  });

  it("pans by dragging the portrait", async () => {
    const wrapper = await mountFramed({ zoom: 2 });
    const portraitArea = wrapper.get('[data-testid="portrait-area"]');

    await portraitArea.trigger("pointerdown", { clientX: 20, clientY: 20, button: 0 });
    await portraitArea.trigger("pointermove", { clientX: 70, clientY: 20 });
    await portraitArea.trigger("pointerup");

    const [update] = wrapper.emitted("framing").at(-1);
    expect(update.positionX).toBeCloseTo(25);
  });

  it("nudges the framing with the arrow keys", async () => {
    const wrapper = await mountFramed();
    const portraitArea = wrapper.get('[data-testid="portrait-area"]');

    await portraitArea.trigger("keydown", { key: "ArrowLeft" });

    const [update] = wrapper.emitted("framing").at(-1);
    expect(update.positionX).toBe(55);
  });

  it("exposes the portrait area for keyboard framing", async () => {
    const wrapper = await mountFramed();
    const portraitArea = wrapper.get('[data-testid="portrait-area"]');

    expect(portraitArea.attributes("tabindex")).toBe("0");
    expect(portraitArea.attributes("aria-label")).toContain("Portrait framing");
  });
});
