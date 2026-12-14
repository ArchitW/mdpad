// src/stores/searchStore.ts
function createSearchStore() {
  let query = $state('');
  let caseSensitive = $state(false);
  let isOpen = $state(false);
  let replaceQuery = $state('');
  let viewerMatches: { index: number; length: number }[] = $state([]);
  let currentMatchIndex = $state(0);

  return {
    get query() {
      return query;
    },
    get caseSensitive() {
      return caseSensitive;
    },
    get isOpen() {
      return isOpen;
    },
    get replaceQuery() {
      return replaceQuery;
    },
    get viewerMatches() {
      return viewerMatches;
    },
    get currentMatchIndex() {
      return currentMatchIndex;
    },
    get hasViewerMatches() {
      return viewerMatches.length > 0;
    },

    open(initialQuery = '') {
      isOpen = true;
      query = initialQuery;
    },

    close() {
      isOpen = false;
      query = '';
      replaceQuery = '';
      viewerMatches = [];
      currentMatchIndex = 0;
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

    setViewerMatches(matches: { index: number; length: number }[]) {
      viewerMatches = matches;
      currentMatchIndex = matches.length > 0 ? 0 : -1;
    },

    nextViewerMatch() {
      if (viewerMatches.length === 0) return;
      currentMatchIndex = (currentMatchIndex + 1) % viewerMatches.length;
    },

    prevViewerMatch() {
      if (viewerMatches.length === 0) return;
      currentMatchIndex = (currentMatchIndex - 1 + viewerMatches.length) % viewerMatches.length;
    },

    clearViewerMatches() {
      viewerMatches = [];
      currentMatchIndex = -1;
    },
  };
}

export const searchStore = createSearchStore();