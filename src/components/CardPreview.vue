<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import { formatStat } from "../card-utils";
import {
  computePortraitLayout,
  normalizeFraming,
  nudgeFraming,
  panFraming,
  portraitImageStyle,
} from "../portrait";

const props = defineProps({
  card: { type: Object, required: true },
  rarity: { type: Object, required: true },
  framing: { type: Object, default: null },
  interactive: { type: Boolean, default: false },
  loading: { type: String, default: "eager" },
});

const emit = defineEmits(["framing"]);

const frame = ref(null);
const portraitArea = ref(null);

const natural = reactive({ width: 0, height: 0 });
const box = reactive({ width: 0, height: 0, scale: 1 });
const drag = reactive({ active: false, pointerId: null, startX: 0, startY: 0, startFraming: null });

let resizeObserver = null;

const rarityImage = computed(() => `/assets/rarity/${props.rarity.file}`);
const displayName = computed(() => props.card.name?.trim() || "Untitled card");
const badgeStyle = computed(() => ({
  backgroundColor: props.rarity.color,
  color: "#0d1117",
  boxShadow: `0 0 10px color-mix(in srgb, ${props.rarity.color} 60%, transparent)`,
}));

const normalizedFraming = computed(() =>
  props.framing ? normalizeFraming(props.framing) : null,
);

const layout = computed(() => {
  if (!normalizedFraming.value) return null;

  return computePortraitLayout({
    naturalWidth: natural.width,
    naturalHeight: natural.height,
    containerWidth: box.width,
    containerHeight: box.height,
    framing: normalizedFraming.value,
  });
});

const imageStyle = computed(() => portraitImageStyle(layout.value));

function measure() {
  const element = portraitArea.value;
  if (!element) return;

  const rect = element.getBoundingClientRect();
  const width = element.clientWidth || rect.width;
  const height = element.clientHeight || rect.height;

  box.width = width;
  box.height = height;
  box.scale = element.clientWidth > 0 && rect.width > 0 ? rect.width / element.clientWidth : 1;
}

function onImageLoad(event) {
  natural.width = event.target.naturalWidth || 0;
  natural.height = event.target.naturalHeight || 0;
  measure();
}

function onPointerDown(event) {
  if (!props.interactive || !layout.value || event.button > 0) return;

  event.preventDefault();
  drag.active = true;
  drag.pointerId = event.pointerId ?? null;
  drag.startX = event.clientX;
  drag.startY = event.clientY;
  drag.startFraming = { ...normalizedFraming.value };

  event.currentTarget.setPointerCapture?.(event.pointerId);
}

function onPointerMove(event) {
  if (!drag.active || !layout.value) return;
  if (drag.pointerId !== null && event.pointerId !== drag.pointerId) return;

  const scale = box.scale || 1;
  const next = panFraming(
    drag.startFraming,
    layout.value,
    (event.clientX - drag.startX) / scale,
    (event.clientY - drag.startY) / scale,
  );

  emit("framing", { positionX: next.positionX, positionY: next.positionY });
}

function endDrag() {
  drag.active = false;
  drag.pointerId = null;
  drag.startFraming = null;
}

function onKeyDown(event) {
  if (!props.interactive || !normalizedFraming.value) return;

  const step = event.shiftKey ? 20 : 5;
  const moves = {
    ArrowLeft: [step, 0],
    ArrowRight: [-step, 0],
    ArrowUp: [0, step],
    ArrowDown: [0, -step],
  };
  const move = moves[event.key];
  if (!move) return;

  event.preventDefault();
  emit("framing", nudgeFraming(normalizedFraming.value, move[0], move[1]));
}

watch(
  () => props.card.image,
  () => {
    natural.width = 0;
    natural.height = 0;
    endDrag();
  },
);

onMounted(() => {
  measure();

  if (typeof ResizeObserver === "function") {
    resizeObserver = new ResizeObserver(() => measure());
    if (portraitArea.value) resizeObserver.observe(portraitArea.value);
  }
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  resizeObserver = null;
});

defineExpose({ frame });
</script>

<template>
  <div class="wm-belt-card w-[11rem] shrink-0 px-1.5 sm:w-[13rem] sm:px-2 lg:w-[14rem]">
    <div
      ref="frame"
      data-testid="frame"
      class="relative aspect-[5/7] w-full overflow-hidden rounded-2xl shadow-[0_16px_38px_-12px_rgba(0,0,0,0.78)]"
    >
      <img
        alt=""
        :loading="loading"
        decoding="async"
        data-nimg="fill"
        class="scale-[1.8] object-cover"
        style="position: absolute; height: 100%; width: 100%; left: 0; top: 0; right: 0; bottom: 0; color: transparent"
        :src="rarityImage"
      />
      <div
        ref="portraitArea"
        data-testid="portrait-area"
        class="wm-portrait absolute inset-x-0 top-0 z-20 h-[45%] bg-black/20"
        :class="{ 'wm-portrait--interactive': interactive, 'is-dragging': drag.active }"
        :tabindex="interactive ? 0 : undefined"
        :aria-label="
          interactive ? 'Portrait framing. Drag to reposition, arrow keys to nudge.' : undefined
        "
        :data-rotation="normalizedFraming?.rotation"
        :data-zoom="normalizedFraming?.zoom"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="endDrag"
        @pointercancel="endDrag"
        @keydown="onKeyDown"
      >
        <img
          alt=""
          :loading="loading"
          decoding="async"
          draggable="false"
          data-nimg="fill"
          data-testid="portrait"
          class="wm-portrait__img"
          :class="{ 'wm-portrait__img--fallback': !layout }"
          :style="imageStyle"
          sizes="240px"
          :src="card.image"
          @load="onImageLoad"
        />
        <div class="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/50 to-transparent"></div>
      </div>
      <div
        data-testid="rarity-badge"
        class="absolute left-2 top-2 z-30 rounded-md px-2 py-0.5 text-[11px] font-bold leading-none"
        :style="badgeStyle"
      >
        {{ rarity.label }}
      </div>
      <div class="absolute inset-x-0 bottom-0 top-[45%] z-20 flex flex-col p-3">
        <h3
          data-testid="card-name"
          class="line-clamp-2 shrink-0 text-[13.5px] font-bold leading-tight text-black"
          style="font-family: var(--font-heading)"
        >
          {{ displayName }}
        </h3>
        <p
          v-if="card.description"
          data-testid="card-description"
          class="wm-card-description mt-1 text-[10.5px] leading-snug text-neutral-900/85"
        >
          {{ card.description }}
        </p>
        <div
          class="mt-auto flex items-center justify-between border-t border-black/20 pt-1.5 text-[10.5px] font-bold text-black/90"
        >
          <span data-testid="attack" class="flex items-center gap-1">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="lucide lucide-swords size-[1em] shrink-0 text-red-800"
              aria-hidden="true"
            >
              <polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"></polyline>
              <line x1="13" x2="19" y1="19" y2="13"></line>
              <line x1="16" x2="20" y1="16" y2="20"></line>
              <line x1="19" x2="21" y1="21" y2="19"></line>
              <polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"></polyline>
              <line x1="5" x2="9" y1="14" y2="18"></line>
              <line x1="7" x2="4" y1="17" y2="20"></line>
              <line x1="3" x2="5" y1="19" y2="21"></line>
            </svg>
            {{ formatStat(card.attack) }}
          </span>
          <span data-testid="defense" class="flex items-center gap-1">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="lucide lucide-shield size-[1em] shrink-0 text-blue-800"
              aria-hidden="true"
            >
              <path
                d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"
              ></path>
            </svg>
            {{ formatStat(card.defense) }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
