<script setup lang="ts">
import { RouterView } from "vue-router";
</script>

<template>
  <RouterView />
</template>

<style>
/* 全局：中和脚手架 main.css 对 #app / body 的限制（媒体查询里还有 flex+居中，必须用 !important 压过） */
html,
body {
  margin: 0;
  /* 恒定预留滚动条槽，切换短/长页面时不再左右跳 */
  scrollbar-gutter: stable;
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
}
body {
  display: block !important;
  place-items: initial !important;
  min-width: 320px;
  overflow-x: hidden;
}
#app {
  max-width: none !important;
  margin: 0 !important;
  padding: 0 !important;
  display: block !important;
  grid-template-columns: none !important;
}
/* 全局：修复 base.css 的 *::before{font-weight:normal} 导致 FA 实心图标变空框 */
.fas::before {
  font-weight: 900;
}

button,
input,
select,
textarea {
  font: inherit;
}

button,
a {
  -webkit-tap-highlight-color: transparent;
}

img,
svg,
canvas {
  max-width: 100%;
}

@media (max-width: 768px) {
  html {
    scrollbar-gutter: auto;
  }

  body {
    background: #f5f6fb;
  }

  /* iOS 在输入框字号小于 16px 时会自动放大页面 */
  input,
  select,
  textarea {
    font-size: 16px !important;
  }

  button,
  [role="button"],
  .dropdown-item {
    touch-action: manipulation;
  }
}
</style>
