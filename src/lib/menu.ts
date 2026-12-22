// src/lib/menu.ts
// Listens for native menu clicks. Rust emits "menu-action" with the menu item id.
export type MenuActionHandler = (id: string) => void | Promise<void>;

export async function listenMenuActions(handler: MenuActionHandler): Promise<() => void> {
  const { listen } = await import('@tauri-apps/api/event');
  return listen<string>('menu-action', (event) => {
    Promise.resolve()
      .then(() => handler(event.payload))
      .catch((err) => {
        console.error(`Menu action failed (${event.payload}):`, err);
      });
  });
}
