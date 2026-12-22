<template>
  <sd-space>
    <sd-tag color="gray">
      <template #icon>
        <icon-folder trigger="parent" />
      </template>
      文件夹
    </sd-tag>
    <sd-tag color="orangered">
      <template #icon>
        <icon-notification trigger="parent" />
      </template>
      通知
    </sd-tag>
    <sd-tag color="blue">
      <template #icon>
        <icon-email trigger="parent" />
      </template>
      邮件
    </sd-tag>
    <sd-tag color="sdblue">
      <template #icon>
        <icon-calendar trigger="parent" />
      </template>
      日历
    </sd-tag>
  </sd-space>
</template>
