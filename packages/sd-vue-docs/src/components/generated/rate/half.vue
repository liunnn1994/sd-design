<template>
  <sd-rate :default-value="2.5" allow-half />
  <sd-rate :default-value="3.25" :precision="0.25" show-score score-template="{value}/5" />
</template>
