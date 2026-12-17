<script lang="ts">
  let {
    filename,
    onReload,
    onKeepMine,
    onCancel,
  }: {
    filename: string;
    onReload: () => void;
    onKeepMine: () => void;
    onCancel: () => void;
  } = $props();
</script>

<div class="conflict-overlay" role="presentation">
  <div class="conflict-dialog" role="alertdialog" aria-modal="true" aria-label="File changed on disk" tabindex="-1">
    <div class="conflict-header">
      <h2>File changed on disk</h2>
    </div>
    <div class="conflict-body">
      <p>
        "{filename}" has been modified by another application since you opened it.
        Your unsaved changes may be overwritten if you reload.
      </p>
    </div>
    <div class="conflict-footer">
      <button class="btn-secondary" onclick={onCancel}>Cancel</button>
      <button class="btn-secondary" onclick={onKeepMine}>Keep my changes</button>
      <button class="btn-primary" onclick={onReload}>Reload from disk</button>
    </div>
  </div>
</div>

<style>
  .conflict-overlay {
    position: fixed;
    inset: 0;
    z-index: 200;
    background: rgba(0, 0, 0, 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .conflict-dialog {
    background: var(--dropdown-bg);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 10px;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.3);
    width: 90%;
    max-width: 440px;
    padding: 20px;
  }

  .conflict-header h2 {
    margin: 0 0 12px 0;
    font-size: 18px;
  }

  .conflict-body p {
    margin: 0 0 20px 0;
    font-size: 14px;
    line-height: 1.5;
    color: var(--text-secondary);
  }

  .conflict-footer {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
    flex-wrap: wrap;
  }

  .conflict-footer button {
    padding: 8px 14px;
    border-radius: 6px;
    font-size: 13px;
    cursor: pointer;
    border: 1px solid var(--border);
    background: var(--button-bg);
    color: var(--text);
  }

  .conflict-footer button:hover {
    background: var(--button-hover);
  }

  .conflict-footer .btn-primary {
    background: var(--accent);
    color: var(--accent-text, #fff);
    border-color: var(--accent);
  }

  .conflict-footer .btn-primary:hover {
    background: var(--accent-hover, var(--accent));
  }
</style>