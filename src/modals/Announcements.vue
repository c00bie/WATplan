<script setup lang="ts">
import { useThemeVars } from 'naive-ui';
import { format } from 'date-fns';
import { ArrowBackRound } from '@vicons/material';
import useStore, { Announcement } from '../store';

const store = useStore();
const theme = useThemeVars();
const selected = ref<Announcement | null>(null);

function preview(content: string) {
  const body = new DOMParser().parseFromString(content, 'text/html').body;
  body.querySelectorAll('p, li, br, div, h1, h2, h3, h4, h5, h6, tr, td').forEach(el => el.after(' '));
  return (body.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function formatDate(date: string) {
  const d = new Date(`${date}T00:00:00`);
  return isNaN(d.getTime()) ? '' : format(d, 'dd.MM.yyyy');
}

function isUnread(a: Announcement) {
  return !store.readAnnouncements.includes(a.id);
}

function open(a: Announcement) {
  selected.value = a;
  store.markAnnouncementRead(a.id);
}
</script>

<template>
  <n-card class="max-w-4xl w-[90vw]" :title="selected ? undefined : 'Ogłoszenia'">
    <template v-if="selected">
      <n-button text class="mb-3" @click="selected = null">
        <template #icon>
          <n-icon>
            <ArrowBackRound />
          </n-icon>
        </template>
        Wróć
      </n-button>
      <n-h3 class="my-0 break-words">{{ selected.title }}</n-h3>
      <n-text depth="3" class="text-xs">{{ formatDate(selected.date) }}</n-text>
      <div class="announcement-content mt-3 break-words" v-html="selected.content"></div>
    </template>
    <template v-else>
      <n-scrollbar class="max-h-[60vh]">
        <div v-for="a of store.sortedAnnouncements" :key="a.id" class="announcement-item py-2 px-2 rounded cursor-pointer"
          @click="open(a)">
          <div class="flex items-center gap-2">
            <n-badge v-if="isUnread(a)" dot type="error"></n-badge>
            <n-text :strong="isUnread(a)" class="break-words min-w-0">{{ a.title }}</n-text>
          </div>
          <n-text depth="3" class="text-xs">{{ formatDate(a.date) }}</n-text>
          <n-p class="my-0 text-sm clamp-2 break-words" depth="2">{{ preview(a.content) }}</n-p>
        </div>
      </n-scrollbar>
      <n-button class="mt-4 w-full" :disabled="store.unreadAnnouncements === 0"
        @click="store.markAllAnnouncementsRead()">Oznacz wszystkie jako przeczytane</n-button>
    </template>
  </n-card>
</template>

<style scoped lang="scss">
.announcement-item:hover {
  background-color: v-bind('theme.hoverColor');
}

.clamp-2 {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}

.announcement-content {
  color: v-bind('theme.textColor2');
  line-height: 1.6;

  :deep(p) {
    margin: 0 0 0.75em;
  }

  :deep(ul),
  :deep(ol) {
    margin: 0 0 0.75em;
    padding-left: 1.5em;
  }

  :deep(ul) {
    list-style: disc;
  }

  :deep(ol) {
    list-style: decimal;
  }

  :deep(a) {
    color: v-bind('theme.primaryColor');
    text-decoration: underline;
  }

  :deep(> :last-child) {
    margin-bottom: 0;
  }
}
</style>
