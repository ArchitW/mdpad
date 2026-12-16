// src/stores/searchStore.ts
function createSearchStore() {
  let query = $state('');
  let replaceQuery = $state('');
  let caseSensitive = $state(false);
  let isOpen = $state(false);
  let viewerMatchCount = $state(0);
  let currentMatchIndex = $state(-1);

  return {
    get query() {
      return query;
    },
    get replaceQuery() {
      return replaceQuery;
    },
    get caseSensitive() {
      return caseSensitive;
    },
    get isOpen() {
      return isOpen;
    },
    get viewerMatchCount() {
      return viewerMatchCount;
    },
    get currentMatchIndex() {
      return currentMatchIndex;
    },

    open(initialQuery = '') {
      isOpen = true;
      if (initialQuery && !query) query = initialQuery;
    },

    close() {
      isOpen = false;
      query = '';
      replaceQuery = '';
      viewerMatchCount = 0;
      currentMatchIndex = -1;
    },

    setQuery(q: string) {
      query = q;
    },

    setReplaceQuery(q: string) {
      replaceQuery = q;
    },

    setCaseSensitive(cs: boolean) {
      caseSensitive = cs;
    },

    setViewerMatchCount(n: number) {
      viewerMatchCount = n;
      currentMatchIndex = n > 0 ? 0 : -1;
    },

    nextViewerMatch() {
      if (viewerMatchCount > 0) {
        currentMatchIndex = (currentMatchIndex + 1) % viewerMatchCount;
      }
    },

    prevViewerMatch() {
      if (viewerMatchCount > 0) {
        currentMatchIndex = (currentMatchIndex - 1 + viewerMatchCount) % viewerMatchCount;
      }
    },
  };
}

export const searchStore = createSearchStore();