<script setup>
import CardPreview from "./CardPreview.vue";
import { getRarity } from "../rarities";

defineProps({
  examples: { type: Array, required: true },
  activeId: { type: String, default: "" },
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

    <div class="belt" role="list">
      <div
        v-for="example in examples"
        :key="example.id"
        class="belt__item"
        :class="{ 'is-active': example.id === activeId }"
        :style="{ '--item-color': getRarity(example.rarity).color }"
        role="listitem"
        tabindex="0"
        data-testid="belt-item"
        :aria-label="`Load ${example.name}`"
        @click="select(example)"
        @keydown.enter.prevent="select(example)"
        @keydown.space.prevent="select(example)"
      >
        <CardPreview :card="example" :rarity="getRarity(example.rarity)" />
      </div>
    </div>
  </section>
</template>
