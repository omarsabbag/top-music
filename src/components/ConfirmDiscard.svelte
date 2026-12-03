<script lang="ts">
  import Sheet from './Sheet.svelte'
  let { open, onKeep, onDiscard, onSave }: { open: boolean; onKeep: () => void; onDiscard: () => void; onSave: () => void } = $props()
</script>

<Sheet {open} onClose={onKeep}>
  <div class="discard">
    <p><strong>Unsaved changes</strong><br /><span class="subtle">Save them before leaving?</span></p>
    <button class="btn-primary" onclick={onSave}>Save</button>
    <button class="btn-secondary wide" onclick={onKeep}>Keep editing</button>
    <button class="btn-secondary btn-danger wide" onclick={onDiscard}>Discard</button>
  </div>
</Sheet>

<style>
  .discard { display: flex; flex-direction: column; gap: 10px; padding: 4px; }
  p { margin: 4px 4px 8px; line-height: 1.5; }
  .wide { width: 100%; min-height: 52px; }
</style>
