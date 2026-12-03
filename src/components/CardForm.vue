<script setup>
import { computed, ref } from "vue";
import { RARITIES } from "../rarities";

const props = defineProps({
  card: { type: Object, required: true },
  rarityId: { type: String, required: true },
  rarity: { type: Object, required: true },
  uploadError: { type: String, default: "" },
  exporting: { type: Boolean, default: false },
  uploading: { type: Boolean, default: false },
  fileName: { type: String, default: "" },
});

const emit = defineEmits(["update", "rarity", "upload", "export", "reset"]);

const dragging = ref(false);
const uploadLabel = computed(() => props.fileName || "Drop a portrait or browse");

function updateField(field, value) {
  emit("update", { [field]: value });
}

function updateStat(field, raw) {
  emit("update", { [field]: raw === "" ? "" : Number(raw) });
}

function normalizeStat(field, raw) {
  emit("update", { [field]: Number(raw) || 0 });
}

function onFileChange(event) {
  const file = event.target.files?.[0];
  if (file) emit("upload", file);
  event.target.value = "";
}

function onDrop(event) {
  dragging.value = false;
  const file = event.dataTransfer?.files?.[0];
  if (file) emit("upload", file);
}
</script>

<template>
  <section class="panel" aria-labelledby="editor-title">
    <div class="panel__head">
      <h2 id="editor-title" class="panel__title">Card editor</h2>
      <span class="panel__badge" :style="{ '--rarity-color': rarity.color }">
        {{ rarity.label }}
      </span>
    </div>

    <div class="form">
      <label class="field">
        <span class="field__label">Rarity</span>
        <span class="rarity-control">
          <span class="rarity-swatch" :style="{ '--rarity-color': rarity.color }"></span>
          <select
            data-testid="rarity-select"
            class="select"
            :value="rarityId"
            :disabled="exporting"
            @change="emit('rarity', $event.target.value)"
          >
            <option v-for="option in RARITIES" :key="option.id" :value="option.id">
              {{ option.label }} — {{ option.name }}
            </option>
          </select>
        </span>
      </label>

      <div class="field">
        <span class="field__label">
          Portrait
          <span class="field__hint">image stays on your device</span>
        </span>
        <label
          class="dropzone"
          :class="{ 'is-error': uploadError, 'is-dragging': dragging }"
          @dragover.prevent="dragging = true"
          @dragleave.prevent="dragging = false"
          @drop.prevent="onDrop"
        >
          <input
            id="portrait-input"
            data-testid="file-input"
            type="file"
            accept="image/*"
            :disabled="exporting"
            :aria-invalid="uploadError ? 'true' : 'false'"
            :aria-describedby="uploadError ? 'upload-error' : undefined"
            @change="onFileChange"
          />
          <img class="dropzone__thumb" :src="card.image" alt="" />
          <span class="dropzone__text">
            <span class="dropzone__title">{{ uploadLabel }}</span>
            <span class="dropzone__hint">PNG, JPG or WebP · max 20 MB</span>
          </span>
        </label>
        <p v-if="uploadError" id="upload-error" data-testid="upload-error" class="form__error" role="alert">
          {{ uploadError }}
        </p>
      </div>

      <label class="field">
        <span class="field__label">Name</span>
        <input
          data-testid="name-input"
          class="input"
          type="text"
          maxlength="80"
          :value="card.name"
          :disabled="exporting"
          placeholder="Card name"
          @input="updateField('name', $event.target.value)"
        />
      </label>

      <label class="field">
        <span class="field__label">Description</span>
        <textarea
          data-testid="description-input"
          class="textarea"
          maxlength="200"
          :value="card.description"
          :disabled="exporting"
          placeholder="A short description"
          @input="updateField('description', $event.target.value)"
        ></textarea>
      </label>

      <div class="field__row">
        <label class="field">
          <span class="field__label">Attack</span>
          <input
            data-testid="attack-input"
            class="input"
            type="number"
            min="0"
            max="999999"
            :value="card.attack"
            :disabled="exporting"
            @input="updateStat('attack', $event.target.value)"
            @blur="normalizeStat('attack', $event.target.value)"
          />
        </label>
        <label class="field">
          <span class="field__label">Defense</span>
          <input
            data-testid="defense-input"
            class="input"
            type="number"
            min="0"
            max="999999"
            :value="card.defense"
            :disabled="exporting"
            @input="updateStat('defense', $event.target.value)"
            @blur="normalizeStat('defense', $event.target.value)"
          />
        </label>
      </div>

      <div class="actions">
        <button
          data-testid="export-button"
          class="btn btn--primary"
          type="button"
          :disabled="exporting || uploading"
          @click="emit('export')"
        >
          <span v-if="exporting" class="spinner" aria-hidden="true"></span>
          <svg
            v-else
            class="btn__icon"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" x2="12" y1="15" y2="3"></line>
          </svg>
          {{ exporting ? "Exporting…" : "Export PNG" }}
        </button>
        <button
          data-testid="reset-button"
          class="btn btn--ghost"
          type="button"
          :disabled="exporting"
          @click="emit('reset')"
        >
          Reset
        </button>
      </div>

      <p class="form__note">
        The PNG is rendered from the live card at 5× resolution, with transparent
        rounded corners.
      </p>
    </div>
  </section>
</template>
