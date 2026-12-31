// Short percussive effects. Excite a few inharmonic resonances for pewter,
// and a much more heavily damped set for the carving board.
let context: AudioContext | undefined
export function effect(kind: 'tap' | 'cut' | 'plate' | 'knock') {
  try {
    const ac = (context ??= new AudioContext())
    if (ac.state === 'suspended') void ac.resume().catch(() => {})
    const hit = (time: number, frequency: number, duration: number, volume: number) => {
      const at = ac.currentTime + time
      const gain = ac.createGain(),
        wave = ac.createOscillator()
      wave.frequency.setValueAtTime(frequency, at)
      wave.frequency.exponentialRampToValueAtTime(frequency * (frequency < 350 ? 0.56 : 0.982), at + duration)
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(volume, at + 0.003)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
      wave.connect(gain).connect(ac.destination)
      wave.start(at)
      wave.stop(at + duration)
    }
    hit(0, 305, 0.074, 0.085)
    if (kind === 'tap') return
    hit(0.012, 154, 0.13, 0.18)
    if (kind === 'knock') hit(0.115, 191, 0.15, 0.17)
    else {
      const time = kind === 'plate' ? 0.02 : 0.13
      hit(time, 1057, 0.21, 0.033)
      hit(time, 2412, 0.15, 0.016)
      hit(time, 446, 0.07, 0.06)
    }
  } catch {
    /* Effects are optional on browsers without Web Audio. */
  }
}
