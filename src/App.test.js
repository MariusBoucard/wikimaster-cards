import { afterEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import App from "./App.vue";

const st = (wrapper, selector) => wrapper.get(`.stage ${selector}`);

const uploadFile = async (wrapper, file) => {
  const input = wrapper.get('[data-testid="file-input"]');
  Object.defineProperty(input.element, "files", { value: [file], configurable: true });
  await input.trigger("change");
};

describe("App", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("starts on the Einstein UR card", () => {
    const wrapper = mount(App);
    expect(st(wrapper, '[data-testid="card-name"]').text()).toBe("Albert Einstein");
    expect(st(wrapper, '[data-testid="rarity-badge"]').text()).toBe("UR");
    expect(wrapper.get('[data-testid="rarity-select"]').element.value).toBe("ur");
  });

  it("loads an example into the editor", async () => {
    const wrapper = mount(App);
    const ada = wrapper
      .findAll('[data-testid="belt-item"]')
      .find((item) => item.text().includes("Ada Lovelace"));
    await ada.trigger("click");

    expect(st(wrapper, '[data-testid="card-name"]').text()).toBe("Ada Lovelace");
    expect(st(wrapper, '[data-testid="rarity-badge"]').text()).toBe("R");
    expect(wrapper.get('[data-testid="rarity-select"]').element.value).toBe("r");
  });

  it("changes the frame and badge when the rarity changes", async () => {
    const wrapper = mount(App);
    await wrapper.get('[data-testid="rarity-select"]').setValue("l");
    expect(st(wrapper, '[data-testid="rarity-badge"]').text()).toBe("L");
  });

  it("edits text and stats live", async () => {
    const wrapper = mount(App);
    await wrapper.get('[data-testid="name-input"]').setValue("");
    await wrapper.get('[data-testid="description-input"]').setValue("New description");
    await wrapper.get('[data-testid="attack-input"]').setValue("1234");

    expect(st(wrapper, '[data-testid="card-name"]').text()).toBe("Untitled card");
    expect(st(wrapper, '[data-testid="card-description"]').text()).toBe("New description");
    expect(st(wrapper, '[data-testid="attack"]').text()).toMatch(/1[\s\u202f]234/);
  });

  it("rejects a non-image upload and clears the error when a card is loaded", async () => {
    const wrapper = mount(App);
    await uploadFile(wrapper, new File(["text"], "notes.txt", { type: "text/plain" }));
    expect(wrapper.text()).toContain("Please choose an image file.");

    const stonehenge = wrapper
      .findAll('[data-testid="belt-item"]')
      .find((item) => item.text().includes("Stonehenge"));
    await stonehenge.trigger("click");

    expect(wrapper.text()).not.toContain("Please choose an image file.");
    expect(st(wrapper, '[data-testid="card-name"]').text()).toBe("Stonehenge");
  });

  it("shows a valid uploaded portrait", async () => {
    URL.createObjectURL = vi.fn(() => "blob:portrait");
    URL.revokeObjectURL = vi.fn();
    const wrapper = mount(App);

    await uploadFile(wrapper, new File(["pixels"], "portrait.png", { type: "image/png" }));

    expect(st(wrapper, '[data-testid="portrait"]').attributes("src")).toBe("blob:portrait");
    expect(wrapper.text()).toContain("portrait.png");
  });

  it("revokes the previous object URL when a portrait is replaced", async () => {
    const urls = ["blob:first", "blob:second"];
    URL.createObjectURL = vi.fn(() => urls.shift());
    URL.revokeObjectURL = vi.fn();
    const wrapper = mount(App);

    await uploadFile(wrapper, new File(["one"], "one.png", { type: "image/png" }));
    await flushPromises();
    await uploadFile(wrapper, new File(["two"], "two.png", { type: "image/png" }));
    await flushPromises();

    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:first");
    expect(st(wrapper, '[data-testid="portrait"]').attributes("src")).toBe("blob:second");
  });

  it("disables export while an image is being verified", async () => {
    let finish;
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(() => new Promise((resolve) => { finish = resolve; })),
    );
    URL.createObjectURL = vi.fn(() => "blob:slow");
    const wrapper = mount(App);

    await uploadFile(wrapper, new File(["pixels"], "slow.png", { type: "image/png" }));
    expect(wrapper.get('[data-testid="export-button"]').attributes("disabled")).toBeDefined();

    finish({ close: vi.fn() });
    await flushPromises();

    expect(wrapper.get('[data-testid="export-button"]').attributes("disabled")).toBeUndefined();
  });

  it("recovers when a pending verification is replaced by an invalid file", async () => {
    let finish;
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(() => new Promise((resolve) => { finish = resolve; })),
    );
    const wrapper = mount(App);

    await uploadFile(wrapper, new File(["pixels"], "slow.png", { type: "image/png" }));
    expect(wrapper.get('[data-testid="export-button"]').attributes("disabled")).toBeDefined();

    await uploadFile(wrapper, new File(["text"], "notes.txt", { type: "text/plain" }));
    expect(wrapper.text()).toContain("Please choose an image file.");
    expect(wrapper.get('[data-testid="export-button"]').attributes("disabled")).toBeUndefined();

    finish({ close: vi.fn() });
    await flushPromises();
    expect(wrapper.text()).toContain("Please choose an image file.");
    expect(st(wrapper, '[data-testid="portrait"]').attributes("src")).toBe(
      "/assets/cards/albert-einstein.jpg",
    );
  });

  it("keeps the previous portrait when the image is corrupt", async () => {
    vi.stubGlobal("createImageBitmap", vi.fn(async () => Promise.reject(new Error("bad data"))));
    const wrapper = mount(App);

    await uploadFile(wrapper, new File(["nope"], "broken.png", { type: "image/png" }));
    await flushPromises();

    expect(wrapper.text()).toContain("That image could not be read.");
    expect(st(wrapper, '[data-testid="portrait"]').attributes("src")).toBe(
      "/assets/cards/albert-einstein.jpg",
    );
  });

  it("resets to the default card", async () => {
    const wrapper = mount(App);
    await wrapper.get('[data-testid="name-input"]').setValue("Temporary");
    await wrapper.get('[data-testid="reset-button"]').trigger("click");
    expect(st(wrapper, '[data-testid="card-name"]').text()).toBe("Albert Einstein");
  });

  it("applies rotation and zoom to the staged portrait", async () => {
    const wrapper = mount(App);
    const portraitArea = st(wrapper, '[data-testid="portrait-area"]');

    await wrapper.get('[data-testid="rotate-right"]').trigger("click");
    expect(portraitArea.attributes("data-rotation")).toBe("90");

    await wrapper.get('[data-testid="zoom-input"]').setValue("2");
    expect(portraitArea.attributes("data-zoom")).toBe("2");

    await wrapper.get('[data-testid="framing-reset"]').trigger("click");
    expect(portraitArea.attributes("data-rotation")).toBe("0");
    expect(portraitArea.attributes("data-zoom")).toBe("1");
  });

  it("resets the framing when another card is loaded", async () => {
    const wrapper = mount(App);
    await wrapper.get('[data-testid="rotate-left"]').trigger("click");
    expect(st(wrapper, '[data-testid="portrait-area"]').attributes("data-rotation")).toBe("270");

    const ada = wrapper
      .findAll('[data-testid="belt-item"]')
      .find((item) => item.text().includes("Ada Lovelace"));
    await ada.trigger("click");

    expect(st(wrapper, '[data-testid="portrait-area"]').attributes("data-rotation")).toBe("0");
  });

  it("resets the framing when a new portrait is uploaded", async () => {
    URL.createObjectURL = vi.fn(() => "blob:framed");
    URL.revokeObjectURL = vi.fn();
    const wrapper = mount(App);

    await wrapper.get('[data-testid="rotate-right"]').trigger("click");
    await wrapper.get('[data-testid="zoom-input"]').setValue("3");
    await uploadFile(wrapper, new File(["pixels"], "portrait.png", { type: "image/png" }));

    const portraitArea = st(wrapper, '[data-testid="portrait-area"]');
    expect(portraitArea.attributes("data-rotation")).toBe("0");
    expect(portraitArea.attributes("data-zoom")).toBe("1");
  });
});
