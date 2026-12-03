<script lang="ts">
  import Sheet from './Sheet.svelte'
  let { open, onKeep, onDiscard }: { open: boolean; onKeep: () => void; onDiscard: () => void } = $props()
</script>

<Sheet {open} onClose={onKeep}>
  <div class="discard">
    <p><strong>Discard changes?</strong><br /><span class="subtle">Your edits have not been saved.</span></p>
    <button class="btn-primary" onclick={onKeep}>Keep editing</button>
    <button class="btn-secondary btn-danger wide" onclick={onDiscard}>Discard</button>
  </div>
</Sheet>

<style>
  .discard { display: flex; flex-direction: column; gap: 10px; padding: 4px; }
  p { margin: 4px 4px 8px; line-height: 1.5; }
  .wide { width: 100%; min-height: 52px; }
</style>
