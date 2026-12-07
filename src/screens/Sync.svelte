<script lang="ts">
  import SyncPanel from '../components/SyncPanel.svelte'
  import TabBar from '../components/TabBar.svelte'
</script>

<div class="screen">
  <div class="screen-header">
    <h1>Sync</h1>
  </div>
  <p class="subtle">Back up your songs, setlists and skins to iCloud, and bring them to another iPhone or iPad.</p>
  <div class="panel"><SyncPanel /></div>
</div>

<TabBar current="sync" />

<style>
  .panel { margin-top: 16px; }
</style>
