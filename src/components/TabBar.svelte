<script lang="ts">
  import { navigate } from '../lib/router.svelte'
  import Icon from './Icon.svelte'
  let { current }: { current: 'library' | 'skins' | 'settings' } = $props()
</script>

<nav class="tabbar">
  <button class:active={current === 'library'} onclick={() => navigate({ name: 'library' })}>
    <Icon name="list" size={26} /><span>Library</span>
  </button>
  <button class:active={current === 'skins'} onclick={() => navigate({ name: 'skins' })}>
    <Icon name="layers" size={26} /><span>Skins</span>
  </button>
  <button class:active={current === 'settings'} onclick={() => navigate({ name: 'settings', songId: null })}>
    <Icon name="sliders" size={26} /><span>Settings</span>
  </button>
</nav>

<style>
  .tabbar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    display: flex;
    justify-content: space-around;
    padding: 6px var(--safe-right) max(6px, calc(var(--safe-bottom) - 14px)) var(--safe-left);
    background: var(--bg);
    border-top: 1px solid var(--line);
    z-index: 20;
  }
  button {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 4px 16px;
    color: var(--text-2);
    font-size: 12px;
    font-weight: 500;
  }
  button.active { color: var(--accent); }
</style>
