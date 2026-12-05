import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import CardForm from "./CardForm.vue";
import { getRarity } from "../rarities";
import { createFraming } from "../portrait";

const card = {
  image: "/assets/cards/albert-einstein.jpg",
  name: "Albert Einstein",
  description: "physicien helvético-américain d'origine allemande",
  attack: 7470,
  defense: 8000,
};

const mountForm = (props = {}) =>
  mount(CardForm, {
    props: {
      card,
      rarityId: "ur",
      rarity: getRarity("ur"),
      uploadError: "",
      exporting: false,
      fileName: "",
      ...props,
    },
  });

describe("CardForm", () => {
  it("lists every rarity and emits the selected id", async () => {
    const wrapper = mountForm();
    const select = wrapper.get('[data-testid="rarity-select"]');
    expect(select.findAll("option")).toHaveLength(6);
    await select.setValue("sr");
    expect(wrapper.emitted("rarity")[0]).toEqual(["sr"]);
  });

  it("emits partial card updates", async () => {
    const wrapper = mountForm();
    await wrapper.get('[data-testid="name-input"]').setValue("New name");
    await wrapper.get('[data-testid="description-input"]').setValue("New description");
    await wrapper.get('[data-testid="attack-input"]').setValue("1234");
    await wrapper.get('[data-testid="defense-input"]').setValue("4321");

    const updates = wrapper.emitted("update").map(([value]) => value);
    expect(updates).toContainEqual({ name: "New name" });
    expect(updates).toContainEqual({ description: "New description" });
    expect(updates).toContainEqual({ attack: 1234 });
    expect(updates).toContainEqual({ defense: 4321 });
  });

  it("emits the chosen file", async () => {
    const wrapper = mountForm();
    const file = new File(["pixels"], "portrait.png", { type: "image/png" });
    const input = wrapper.get('[data-testid="file-input"]');
    Object.defineProperty(input.element, "files", { value: [file], configurable: true });
    await input.trigger("change");
    expect(wrapper.emitted("upload")[0]).toEqual([file]);
  });

  it("shows the upload error and the current file name", () => {
    const wrapper = mountForm({ uploadError: "Image must be 20 MB or smaller.", fileName: "big.png" });
    expect(wrapper.text()).toContain("Image must be 20 MB or smaller.");
    expect(wrapper.text()).toContain("big.png");
  });

  it("announces upload errors and ties them to the file input", () => {
    const wrapper = mountForm({ uploadError: "Image must be 20 MB or smaller." });
    expect(wrapper.get('[data-testid="upload-error"]').attributes("role")).toBe("alert");
    const input = wrapper.get('[data-testid="file-input"]');
    expect(input.attributes("aria-invalid")).toBe("true");
    expect(input.attributes("aria-describedby")).toBe("upload-error");
  });

  it("can clear a stat and normalizes it on blur", async () => {
    const wrapper = mountForm();
    const attack = wrapper.get('[data-testid="attack-input"]');
    await attack.setValue("");
    expect(wrapper.emitted("update").at(-1)).toEqual([{ attack: "" }]);
    await attack.trigger("blur");
    expect(wrapper.emitted("update").at(-1)).toEqual([{ attack: 0 }]);
  });

  it("locks the editor while exporting and the export while uploading", async () => {
    const exporting = mountForm({ exporting: true });
    expect(exporting.get('[data-testid="export-button"]').attributes("disabled")).toBeDefined();
    expect(exporting.get('[data-testid="reset-button"]').attributes("disabled")).toBeDefined();
    expect(exporting.get('[data-testid="rarity-select"]').attributes("disabled")).toBeDefined();
    expect(exporting.get('[data-testid="file-input"]').attributes("disabled")).toBeDefined();
    expect(exporting.get('[data-testid="name-input"]').attributes("disabled")).toBeDefined();

    const uploading = mountForm({ uploading: true });
    expect(uploading.get('[data-testid="export-button"]').attributes("disabled")).toBeDefined();
    expect(uploading.get('[data-testid="name-input"]').attributes("disabled")).toBeUndefined();
  });

  it("emits export and reset from the action buttons", async () => {
    const wrapper = mountForm();
    await wrapper.get('[data-testid="export-button"]').trigger("click");
    await wrapper.get('[data-testid="reset-button"]').trigger("click");
    expect(wrapper.emitted("export")).toHaveLength(1);
    expect(wrapper.emitted("reset")).toHaveLength(1);
  });

  it("rotates the portrait framing by 90 degrees", async () => {
    const wrapper = mountForm({ framing: createFraming() });

    await wrapper.get('[data-testid="rotate-right"]').trigger("click");
    expect(wrapper.emitted("framing")[0]).toEqual([
      { rotation: 90, zoom: 1, positionX: 50, positionY: 50 },
    ]);
  });

  it("updates the zoom and resets the framing", async () => {
    const wrapper = mountForm({ framing: createFraming() });

    await wrapper.get('[data-testid="zoom-input"]').setValue("2.5");
    expect(wrapper.emitted("framing").at(-1)).toEqual([{ zoom: 2.5 }]);

    await wrapper.get('[data-testid="framing-reset"]').trigger("click");
    expect(wrapper.emitted("framing").at(-1)).toEqual([createFraming()]);
  });

  it("shows the current zoom percentage", () => {
    const wrapper = mountForm({ framing: { ...createFraming(), zoom: 1.75 } });
    expect(wrapper.text()).toContain("175%");
  });

  it("locks the framing controls while exporting", () => {
    const wrapper = mountForm({ exporting: true, framing: createFraming() });

    expect(wrapper.get('[data-testid="rotate-left"]').attributes("disabled")).toBeDefined();
    expect(wrapper.get('[data-testid="rotate-right"]').attributes("disabled")).toBeDefined();
    expect(wrapper.get('[data-testid="zoom-input"]').attributes("disabled")).toBeDefined();
    expect(wrapper.get('[data-testid="framing-reset"]').attributes("disabled")).toBeDefined();
  });
});
