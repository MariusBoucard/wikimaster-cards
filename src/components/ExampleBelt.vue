<script setup>
import CardPreview from "./CardPreview.vue";
import { getRarity } from "../rarities";

defineProps({
  examples: { type: Array, required: true },
  activeId: { type: String, default: "" },
  disabled: { type: Boolean, default: false },
});

const emit = defineEmits(["select"]);

function select(example) {
  emit("select", example);
}
</script>

<template>
  <section class="belt-section" aria-labelledby="examples-title">
    <div class="belt-head">
      <h2 id="examples-title" class="belt-head__title">Examples</h2>
      <span class="belt-head__hint">Click a card to load it into the editor</span>
    </div>

    <ul class="belt">
      <li v-for="example in examples" :key="example.id" class="belt__cell">
        <button
          type="button"
          class="belt__item"
          :class="{ 'is-active': example.id === activeId }"
          :style="{ '--item-color': getRarity(example.rarity).color }"
          :disabled="disabled"
          data-testid="belt-item"
          :aria-label="`Load ${example.name}`"
          @click="select(example)"
          @keydown.enter.prevent="select(example)"
          @keydown.space.prevent="select(example)"
        >
          <CardPreview :card="example" :rarity="getRarity(example.rarity)" loading="lazy" />
        </button>
      </li>
    </ul>
  </section>
</template>
