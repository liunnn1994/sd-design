<template>
  <sd-rate
    :default-value="2"
    highlight-selected-only
    :get-label-text="(value: number) => value + ' 分'"
  >
    <template #character="{ index }">
      <icon-check v-if="index < 3" />
      <icon-close v-else />
    </template>
  </sd-rate>
</template>
