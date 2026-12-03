<script lang="ts">
  let { checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string } = $props()
</script>

<button class="toggle" class:on={checked} role="switch" aria-checked={checked} aria-label={label} onclick={() => onChange(!checked)}>
  <span></span>
</button>

<style>
  .toggle {
    width: 56px;
    min-width: 56px;
    height: 34px;
    min-height: 34px;
    border-radius: 999px;
    background: var(--card-2);
    position: relative;
    transition: background 0.2s;
  }
  .toggle span {
    position: absolute;
    top: 4px;
    left: 4px;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: #9a9aa0;
    transition: transform 0.2s, background 0.2s;
  }
  .toggle.on { background: var(--accent); }
  .toggle.on span { transform: translateX(22px); background: #000; }
</style>
