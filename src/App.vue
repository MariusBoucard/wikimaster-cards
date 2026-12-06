<script setup>
import { computed, onBeforeUnmount, reactive, ref } from "vue";
import CardPreview from "./components/CardPreview.vue";
import CardForm from "./components/CardForm.vue";
import ExampleBelt from "./components/ExampleBelt.vue";
import { EXAMPLES } from "./examples";
import { getRarity } from "./rarities";
import { validateImageFile, exportFilename, verifyImageFile } from "./card-utils";
import { createFraming, normalizeFraming } from "./portrait";
import { exportCard } from "./export";

const DEFAULT_ID = "albert-einstein";
const defaultExample = EXAMPLES.find((example) => example.id === DEFAULT_ID) ?? EXAMPLES[0];
const logoUrl = "/assets/logo.webp";

const card = reactive({
  image: defaultExample.image,
  name: defaultExample.name,
  description: defaultExample.description,
  attack: defaultExample.attack,
  defense: defaultExample.defense,
});

const rarityId = ref(defaultExample.rarity);
const rarity = computed(() => getRarity(rarityId.value));
const framing = reactive(createFraming());
const activeId = ref(defaultExample.id);
const uploadError = ref("");
const fileName = ref("");
const exporting = ref(false);
const uploading = ref(false);
const preview = ref(null);

const toast = reactive({ visible: false, message: "", kind: "success" });
let toastTimer = null;
let objectUrl = null;
let uploadSeq = 0;

function showToast(message, kind = "success") {
  toast.message = message;
  toast.kind = kind;
  toast.visible = true;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.visible = false;
  }, 4000);
}

function revokeObjectUrl() {
  if (objectUrl) {
    URL.revokeObjectURL(objectUrl);
    objectUrl = null;
  }
}

function applyExample(example) {
  uploadSeq += 1;
  uploading.value = false;
  const previousUrl = objectUrl;
  objectUrl = null;

  card.image = example.image;
  card.name = example.name;
  card.description = example.description;
  card.attack = example.attack;
  card.defense = example.defense;
  rarityId.value = example.rarity;
  activeId.value = example.id;
  fileName.value = "";
  uploadError.value = "";
  Object.assign(framing, createFraming());

  if (previousUrl) URL.revokeObjectURL(previousUrl);
}

function updateFraming(patch) {
  Object.assign(framing, normalizeFraming({ ...framing, ...patch }));
}

function updateCard(patch) {
  Object.assign(card, patch);
  activeId.value = "";
}

function changeRarity(id) {
  rarityId.value = id;
  activeId.value = "";
}

async function handleUpload(file) {
  if (exporting.value) return;
  const seq = ++uploadSeq;
  const error = validateImageFile(file);
  if (error) {
    uploading.value = false;
    uploadError.value = error;
    return;
  }

  uploading.value = true;
  try {
    const readable = await verifyImageFile(file);
    if (seq !== uploadSeq) return;
    if (!readable) {
      uploadError.value = "That image could not be read. Try another file.";
      return;
    }

    const url = URL.createObjectURL(file);
    revokeObjectUrl();
    objectUrl = url;
    card.image = url;
    fileName.value = file.name;
    uploadError.value = "";
    activeId.value = "";
    Object.assign(framing, createFraming());
  } finally {
    if (seq === uploadSeq) uploading.value = false;
  }
}

function reset() {
  applyExample(defaultExample);
}

async function handleExport() {
  if (exporting.value || uploading.value) return;
  exporting.value = true;

  try {
    const filename = exportFilename({ rarity: rarityId.value, name: card.name });
    const dataUrl = await exportCard({ element: preview.value?.frame });
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast("PNG exported.");
  } catch (error) {
    console.error(error);
    showToast("Could not export the PNG. Please try again.", "error");
  } finally {
    exporting.value = false;
  }
}

onBeforeUnmount(() => {
  revokeObjectUrl();
  clearTimeout(toastTimer);
});
</script>

<template>
  <div class="shell">
    <div class="container">
      <header class="topbar">
        <div class="brand">
          <img class="brand__logo" :src="logoUrl" alt="" />
          <span class="brand__name">WikiMasters</span>
          <span class="brand__divider" aria-hidden="true"></span>
          <span class="brand__product">Card Studio</span>
        </div>
        <span class="topbar__tag">
          <span class="topbar__dot" aria-hidden="true"></span>
          Local · no upload
        </span>
      </header>

      <section class="intro">
        <div>
          <h1 class="intro__title">Build your <span>WikiMasters card</span>.</h1>
          <p class="intro__copy">
            Pick a rarity, drop in a portrait, tune the stats, and export a print-ready
            PNG. Everything runs in your browser.
          </p>
        </div>
        <span class="intro__hint">6 rarities · live preview · 5× PNG</span>
      </section>

      <ExampleBelt
        :examples="EXAMPLES"
        :active-id="activeId"
        :disabled="exporting"
        @select="applyExample"
      />

      <main class="workspace">
        <section class="stage" :style="{ '--stage-color': rarity.color }" aria-label="Card preview">
          <div class="stage__frame">
            <div class="stage__card">
              <CardPreview
                ref="preview"
                :card="card"
                :rarity="rarity"
                :framing="framing"
                interactive
                @framing="updateFraming"
              />
            </div>
          </div>
          <p class="stage__caption">
            <span class="stage__caption-dot" aria-hidden="true"></span>
            {{ rarity.label }} · {{ rarity.name }}
          </p>
        </section>

        <CardForm
          :card="card"
          :rarity-id="rarityId"
          :rarity="rarity"
          :framing="framing"
          :upload-error="uploadError"
          :exporting="exporting"
          :uploading="uploading"
          :file-name="fileName"
          @update="updateCard"
          @rarity="changeRarity"
          @framing="updateFraming"
          @upload="handleUpload"
          @export="handleExport"
          @reset="reset"
        />
      </main>

      <footer class="footer">
        Unofficial fan tool · card styles from wiki-masters.com
      </footer>
    </div>

    <div
      v-if="toast.visible"
      class="toast"
      :class="{ 'toast--error': toast.kind === 'error' }"
      :role="toast.kind === 'error' ? 'alert' : 'status'"
    >
      <span class="toast__dot" aria-hidden="true"></span>
      {{ toast.message }}
    </div>
  </div>
</template>
