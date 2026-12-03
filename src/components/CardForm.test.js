import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import CardForm from "./CardForm.vue";
import { getRarity } from "../rarities";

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

  it("emits export and reset from the action buttons", async () => {
    const wrapper = mountForm();
    await wrapper.get('[data-testid="export-button"]').trigger("click");
    await wrapper.get('[data-testid="reset-button"]').trigger("click");
    expect(wrapper.emitted("export")).toHaveLength(1);
    expect(wrapper.emitted("reset")).toHaveLength(1);
  });
});
