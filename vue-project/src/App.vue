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
}
body {
  display: block !important;
  place-items: initial !important;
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
</style>