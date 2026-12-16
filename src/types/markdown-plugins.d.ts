declare module 'markdown-it-footnote' {
  import type { Plugin } from 'markdown-it';
  const footnotePlugin: Plugin;
  export default footnotePlugin;
}

declare module 'markdown-it-task-lists' {
  import type { Plugin } from 'markdown-it';
  interface TaskListsOptions {
    enabled?: boolean;
    label?: boolean;
    labelAfter?: boolean;
  }
  const taskListsPlugin: Plugin<TaskListsOptions>;
  export default taskListsPlugin;
}