"""Synthesises the film soundtrack from scratch (no samples, nothing to license).

usage: python pitch/src/audio.py out.wav
Cue times mirror pitch/src/film/film.js. The montage runs at 96 BPM, so one
2.5 s shot is exactly one bar.
"""
import sys
import wave

import numpy as np

SR = 48000
LENGTH = 33.0
N = int(SR * LENGTH)
rng = np.random.default_rng(4)

dry = np.zeros((N, 2))
wet = np.zeros((N, 2))


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def add(signal, at, gain=1.0, pan=0.0, send=0.25):
    i = int(at * SR)
    if i >= N:
        return
    signal = signal[: N - i]
    stereo = np.stack([signal * np.sqrt((1 - pan) / 2), signal * np.sqrt((1 + pan) / 2)], axis=1) * gain
    dry[i : i + len(signal)] += stereo
    wet[i : i + len(signal)] += stereo * send


def envelope(n, attack, release):
    env = np.ones(n)
    a, r = min(int(attack * SR), n), min(int(release * SR), n)
    env[:a] *= np.linspace(0, 1, a) ** 1.5
    env[n - r :] *= np.linspace(1, 0, r) ** 1.5
    return env


def pad(notes, at, dur, gain, attack=1.0, release=1.2, bright=0.25):
    n = int(dur * SR)
    t = np.arange(n) / SR
    for k, note in enumerate(notes):
        for detune, pan in ((-0.07, -0.55), (0.07, 0.55)):
            f = hz(note + detune)
            tone = np.sin(2 * np.pi * f * t)
            tone += bright * np.sin(2 * np.pi * 2 * f * t) + bright * 0.4 * np.sin(2 * np.pi * 3 * f * t)
            tone *= 1 + 0.12 * np.sin(2 * np.pi * (0.17 + 0.05 * k) * t)
            add(tone * envelope(n, attack, release), at, gain / len(notes), pan, 0.5)


def pluck(note, at, gain, pan=0.0, dur=1.4, damping=0.496):
    """Karplus-Strong string: close to a softly played dombra."""
    period = int(SR / hz(note))
    n = int(dur * SR)
    out = np.zeros(n)
    burst = rng.uniform(-1, 1, period)
    burst = np.convolve(burst, np.ones(5) / 5, mode="same")
    out[:period] = burst
    for i in range(period, n):
        out[i] = damping * (out[i - period] + out[i - period - 1 if i > period else 0])
    add(out * envelope(n, 0.002, 0.25), at, gain, pan, 0.3)


def bell(note, at, gain, pan=0.0, dur=1.8):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = hz(note)
    tone = np.sin(2 * np.pi * f * t) * np.exp(-t * 3.2)
    tone += 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)
    add(tone * envelope(n, 0.004, 0.2), at, gain, pan, 0.55)


def pop(note, at, gain, pan):
    n = int(0.16 * SR)
    t = np.arange(n) / SR
    f = hz(note) * (1 - 0.18 * t / 0.16)  # the pitch drops: the message sinks
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 26)
    add(tone * envelope(n, 0.003, 0.03), at, gain, pan, 0.35)


def noise(at, dur, gain, low, high, attack, release, pan=0.0, send=0.2):
    """Band-limited noise: wind, whooshes, shaker."""
    n = int(dur * SR)
    spectrum = np.fft.rfft(rng.normal(0, 1, n))
    freqs = np.fft.rfftfreq(n, 1 / SR)
    spectrum *= 1 / (1 + (low / np.maximum(freqs, 1)) ** 4) / (1 + (freqs / high) ** 4)
    signal = np.fft.irfft(spectrum, n)
    signal /= np.abs(signal).max() + 1e-9
    add(signal * envelope(n, attack, release), at, gain, pan, send)


def kick(at, gain):
    n = int(0.34 * SR)
    t = np.arange(n) / SR
    f = 48 + 70 * np.exp(-t * 34)
    add(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11), at, gain, 0, 0.06)


# 0-5 s: cold courtyard, wind, messages piling up
noise(0.0, 5.3, 0.075, 180, 900, 1.2, 0.8)
noise(0.6, 4.0, 0.03, 900, 3200, 1.8, 1.5, pan=-0.4)
pad([45, 52, 57, 60], 0.0, 5.4, 0.11, attack=1.6, release=0.9, bright=0.1)
for i, at in enumerate([0.3, 1.0, 1.45, 1.85, 2.2, 2.52, 2.82, 3.1]):
    pop(84 if i == 0 else 76 - i, at, 0.26 if i == 0 else 0.14, -0.5)
bell(64, 3.55, 0.16, -0.2, 2.2)
bell(59, 4.15, 0.12, 0.2, 2.0)

# 5-12 s: the thread arrives, the sentence is typed, four slots land
noise(4.65, 1.1, 0.14, 500, 5000, 0.8, 0.25, send=0.45)
pad([48, 55, 60, 64], 5.0, 3.8, 0.13, attack=1.2, release=1.2)
pad([53, 57, 60, 65], 7.9, 4.3, 0.14, attack=1.0, release=0.8)
for k in range(30):
    at = 5.9 + k * 0.06 + rng.uniform(-0.008, 0.008)
    noise(at, 0.025, rng.uniform(0.025, 0.045), 1800, 7000, 0.001, 0.018, pan=rng.uniform(-0.2, 0.2), send=0.1)
for i, note in enumerate([72, 76, 79, 84]):
    bell(note, 8.2 + i * 0.6, 0.17, -0.45 + i * 0.3)
for i, note in enumerate([60, 64, 67, 72, 76, 79]):
    pluck(note, 10.5 + i * 0.17, 0.2, -0.3 + i * 0.12)

# 12-22 s: montage, one bar per shot (C, G, Am, F)
noise(11.55, 0.8, 0.12, 700, 6500, 0.45, 0.3, send=0.45)
beat = 60 / 96
bars = [[48, 55, 60, 64, 67], [43, 55, 59, 62, 67], [45, 57, 60, 64, 69], [41, 57, 60, 65, 69]]
figure = [2, 3, 4, 3, 2, 4, 3, 1]
for b, chord in enumerate(bars):
    start = 12 + b * 2.5
    pad(chord[1:4], start, 2.7, 0.09, attack=0.25, release=0.5)
    pluck(chord[0], start, 0.34, 0, 2.2, 0.4985)
    for step, index in enumerate(figure):
        pluck(chord[index] + 12, start + step * beat / 2, 0.2 if step % 2 == 0 else 0.14, -0.35 if step % 2 == 0 else 0.35)
    for q in range(4):
        if q % 2 == 0:
            kick(start + q * beat, 0.22)
        noise(start + q * beat + beat / 2, 0.07, 0.05, 5000, 11000, 0.002, 0.055, pan=0.3)

# 22-28 s: the doorstep: quiet, scan, confirmation
pad([41, 53, 57, 60, 64], 22.0, 3.6, 0.13, attack=0.9, release=0.9)
for i, note in enumerate([69, 72, 76]):
    pluck(note, 22.3 + i * 0.45, 0.16, -0.2 + i * 0.2)
for k in range(8):
    bell(88 + k % 2 * 3, 23.55 + k * 0.2, 0.035, 0.15, 0.25)
bell(79, 25.35, 0.22, -0.15)
bell(84, 25.52, 0.24, 0.15, 2.4)
pad([43, 55, 59, 62, 67], 25.4, 3.0, 0.15, attack=0.5, release=0.9)
for i, note in enumerate([67, 71, 74, 79]):
    pluck(note, 26.1 + i * 0.4, 0.18, -0.3 + i * 0.2)

# 28-33 s: titles
noise(27.5, 1.2, 0.1, 400, 5000, 0.85, 0.3, send=0.5)
pad([36, 48, 55, 60, 64, 67, 74], 28.0, 5.0, 0.22, attack=0.8, release=2.0)
kick(29.0, 0.3)
for note, at in [(72, 29.0), (76, 29.45), (79, 29.9), (84, 30.55), (83, 31.2), (84, 31.55)]:
    pluck(note, at, 0.24, 0, 1.45)
    bell(note + 12, at, 0.04, 0.25)

# one shared room: exponential-noise impulse response, convolved by FFT
tail = int(2.1 * SR)
t = np.arange(tail) / SR
mix = dry.copy()
size = 1 << int(np.ceil(np.log2(N + tail)))
for ch in range(2):
    impulse = rng.normal(0, 1, tail) * np.exp(-t * 3.1)
    impulse = np.convolve(impulse, np.ones(12) / 12, mode="same")
    impulse /= np.sqrt((impulse**2).sum())
    mix[:, ch] += 0.55 * np.fft.irfft(np.fft.rfft(wet[:, ch], size) * np.fft.rfft(impulse, size), size)[:N]

mix *= envelope(N, 0.25, 1.3)[:, None]
mix -= mix.mean(axis=0)
mix = np.tanh(mix / np.abs(mix).max() * 1.5)
mix *= 0.84 / np.abs(mix).max()

with wave.open(sys.argv[1], "wb") as f:
    f.setnchannels(2)
    f.setsampwidth(2)
    f.setframerate(SR)
    f.writeframes((mix * 32767).astype("<i2").tobytes())
rms = 20 * np.log10(np.sqrt((mix**2).mean()))
print(f"{LENGTH:.0f}s, peak {20 * np.log10(np.abs(mix).max()):.1f} dBFS, rms {rms:.1f} dBFS")
for a, b in [(0, 5), (5, 12), (12, 22), (22, 28), (28, 33)]:
    part = mix[int(a * SR) : int(b * SR)]
    print(f"  {a:>2}-{b:<2}s rms {20 * np.log10(np.sqrt((part**2).mean())):.1f}")
