import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import ExampleBelt from "./ExampleBelt.vue";
import { EXAMPLES } from "../examples";

describe("ExampleBelt", () => {
  it("renders every example and marks the active one", () => {
    const wrapper = mount(ExampleBelt, {
      props: { examples: EXAMPLES, activeId: "albert-einstein" },
    });
    const items = wrapper.findAll('[data-testid="belt-item"]');
    expect(items).toHaveLength(EXAMPLES.length);
    const active = items.find((item) => item.classes().includes("is-active"));
    expect(active.text()).toContain("Albert Einstein");
  });

  it("emits the clicked example", async () => {
    const wrapper = mount(ExampleBelt, {
      props: { examples: EXAMPLES, activeId: "albert-einstein" },
    });
    const stonehenge = wrapper
      .findAll('[data-testid="belt-item"]')
      .find((item) => item.text().includes("Stonehenge"));
    await stonehenge.trigger("click");
    expect(wrapper.emitted("select")[0][0].id).toBe("stonehenge");
  });

  it("renders real buttons that can be disabled", () => {
    const wrapper = mount(ExampleBelt, {
      props: { examples: EXAMPLES, activeId: "", disabled: true },
    });
    const items = wrapper.findAll('[data-testid="belt-item"]');
    expect(items[0].element.tagName).toBe("BUTTON");
    expect(items[0].attributes("disabled")).toBeDefined();
  });

  it("selects with the keyboard", async () => {
    const wrapper = mount(ExampleBelt, {
      props: { examples: EXAMPLES, activeId: "" },
    });
    const ada = wrapper
      .findAll('[data-testid="belt-item"]')
      .find((item) => item.text().includes("Ada Lovelace"));
    await ada.trigger("keydown.enter");
    expect(wrapper.emitted("select")[0][0].id).toBe("ada-lovelace");
  });
});
