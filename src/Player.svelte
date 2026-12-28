<script module>
  // YouTube's official player script, loaded once
  let ready;
  const youtube = () => ready ??= new Promise((done, fail) => {
    if (window.YT?.Player) return done(window.YT);
    window.onYouTubeIframeAPIReady = () => done(window.YT);
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { ready = undefined; fail(new Error('YouTube player did not load')); };
    document.head.append(s);
  });
</script>

<script>
  import { onMount } from 'svelte';
  let { video, still, name, sound, onend, onblocked } = $props();

  let box, player, loaded;
  let up = $state(false); // the player's ready methods exist
  let shown = $state(false); // the picture is moving, so the still can go
  let tap = $state(false); // the browser refused to start it, so let a tap do it

  // YouTube turns captions on by itself when the sound is off
  const noCaptions = () => { try { player.unloadModule('captions'); player.setOption('captions', 'track', {}); } catch {} };

  const hide = () => { shown = false; tap = false; };

  onMount(() => {
    let gone = false;
    youtube().then(YT => {
      if (gone) return;
      const host = document.createElement('div');
      box.append(host);
      loaded = video;
      player = new YT.Player(host, {
        width: '100%', height: '100%', videoId: video,
        playerVars: { autoplay: 1, mute: 1, playsinline: 1, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3, rel: 0 },
        events: {
          onReady: () => { up = true; },
          // Fires when the captions load, for each new stream
          onApiChange: noCaptions,
          onStateChange: ({ data }) => {
            // Show the video the moment it plays. YouTube's title and pause button fade about 4 s later;
            // no player setting prevents them, and hiding them means holding the video back.
            if (data === 1) { shown = true; tap = false; noCaptions(); }
            // Nothing on the page pauses it, so a pause came from the browser
            if (data === 2 && !tap) player.playVideo();
            if (data === 0) { hide(); onend(); }
          },
          onAutoplayBlocked: () => { tap = true; },
          onError: ({ data }) => { hide(); if (data === 101 || data === 150 || data === 153) onblocked(loaded); else onend(); }
        }
      });
      player.getIframe().title = 'Live channel';
      player.getIframe().tabIndex = -1;
    }).catch(e => console.warn(e.message));
    return () => { gone = true; player?.destroy(); };
  });

  // Switching inside the loaded player takes about 0.3 s; a new player takes about 1 s
  $effect(() => {
    if (!up || video === loaded) return;
    loaded = video;
    hide();
    player.loadVideoById(video);
  });
  $effect(() => {
    if (!up) return;
    if (sound) { player.unMute(); player.setVolume(100); } else player.mute();
  });
</script>

<div class="screen" role="group" aria-label="{name}, live">
  {#if still && !tap}<img src={still} alt="">{/if}
  <div bind:this={box} class={["player", { shown: shown || tap, tap }]}></div>
</div>

<style>
  .screen { position: relative; width: 100%; aspect-ratio: 16/9; overflow: hidden; background: #000000; }
  img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .player { position: absolute; inset: 0; opacity: 0; }
  .player.shown { opacity: 1; }
  /* Hovering or clicking would bring up YouTube's own buttons */
  .player:not(.tap) { pointer-events: none; }
  .player :global(iframe) { display: block; width: 100%; height: 100%; border: 0; }
</style>
