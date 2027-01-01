import { createApp, h, ref } from "vue";
import { counterLabel } from "./inline-view.js";

createApp({
  setup() {
    const initialCount: number = 0;
    const count = ref<number>(initialCount);
    return () => h("button", {
      id: "vue-count",
      onClick: () => count.value++
    }, `${counterLabel}: ${count.value}`);
  }
}).mount("#vue-app");
