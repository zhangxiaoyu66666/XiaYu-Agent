const { assets, locale, reducedMotion } = globalThis.xiaTheme
const wallpaper = document.querySelector("#wallpaper")
if (wallpaper && !reducedMotion) {
  wallpaper.src = assets["assets/signal.webm"]
  wallpaper.play().catch(() => wallpaper.remove())
}

const playback = document.querySelector("#playback")
if (playback) {
  const audio = document.querySelector("#pulse")
  const chinese = locale.startsWith("zh")
  const labels = chinese
    ? { track: "信号脉冲", play: "播放信号脉冲", pause: "暂停信号脉冲" }
    : { track: "Signal pulse", play: "Play signal pulse", pause: "Pause signal pulse" }
  audio.src = assets["assets/pulse.wav"]
  document.querySelector("#track").textContent = labels.track
  const sync = () => {
    playback.setAttribute("aria-label", audio.paused ? labels.play : labels.pause)
    playback.setAttribute("aria-pressed", String(!audio.paused))
    playback.textContent = audio.paused ? "▶" : "Ⅱ"
  }
  playback.addEventListener("click", () => {
    if (audio.paused) audio.play().catch(sync)
    else audio.pause()
  })
  audio.addEventListener("play", sync)
  audio.addEventListener("pause", sync)
  sync()
}
