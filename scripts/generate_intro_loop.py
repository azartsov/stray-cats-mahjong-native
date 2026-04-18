import math
import random
import struct
import wave
from pathlib import Path


RATE = 44_100
BPM = 150.0
BEAT = 60.0 / BPM
BEATS_TOTAL = 16
TOTAL_SAMPLES = round(BEATS_TOTAL * BEAT * RATE)

CHORDS = [
    (164.81, 207.65, 246.94),
    (220.0, 261.63, 329.63),
    (164.81, 207.65, 246.94),
    (246.94, 311.13, 369.99),
]

BASS_LINE = [
    82.41,
    98.0,
    110.0,
    123.47,
    110.0,
    123.47,
    146.83,
    164.81,
    82.41,
    98.0,
    110.0,
    123.47,
    146.83,
    164.81,
    123.47,
    110.0,
]


def env_decay(value: float, attack: float, decay: float) -> float:
    if value < 0:
        return 0.0
    if value < attack:
        return value / attack
    remaining = 1.0 - (value - attack) / decay
    return remaining if remaining > 0 else 0.0


def twang(freq: float, t: float) -> float:
    base = math.sin(2 * math.pi * freq * t)
    bright = 0.55 * math.sin(2 * math.pi * freq * 2.0 * t)
    bite = 0.25 * math.sin(2 * math.pi * freq * 3.0 * t)
    sparkle = 0.12 * math.sin(2 * math.pi * freq * 4.8 * t)
    return (base + bright + bite + sparkle) * 0.52


def bass_pluck(freq: float, t: float) -> float:
    fundamental = math.sin(2 * math.pi * freq * t)
    octave = 0.24 * math.sin(2 * math.pi * freq * 2.0 * t)
    click = 0.08 * math.sin(2 * math.pi * freq * 6.0 * t)
    return (fundamental + octave + click) * 0.72


def generate_samples() -> list[float]:
    noise = random.Random(42)
    samples: list[float] = []

    for i in range(TOTAL_SAMPLES):
        t = i / RATE
        beat_index = int(t / BEAT)
        beat_start = beat_index * BEAT
        beat_t = t - beat_start
        bar_index = min(beat_index // 4, len(CHORDS) - 1)
        chord = CHORDS[bar_index]

        signal = 0.0

        bass_freq = BASS_LINE[min(beat_index, len(BASS_LINE) - 1)]
        bass_env = env_decay(beat_t, 0.003, 0.24)
        slap_env = env_decay(beat_t, 0.001, 0.035)
        signal += bass_pluck(bass_freq, beat_t) * bass_env * 0.34
        signal += math.sin(2 * math.pi * bass_freq * beat_t) * slap_env * 0.08

        if beat_t < 0.18:
            for idx, freq in enumerate(chord):
                detune = 1.0 + idx * 0.003
                signal += twang(freq * detune, beat_t) * env_decay(beat_t, 0.002, 0.13) * 0.16

        offbeat = beat_t - BEAT / 2.0
        if 0 <= offbeat < 0.14:
            for idx, freq in enumerate((chord[1], chord[2] * 2.0)):
                signal += twang(freq * (1.0 + idx * 0.002), offbeat) * env_decay(offbeat, 0.002, 0.09) * 0.11

        for slot in (0.0, BEAT * 2.0):
            local = beat_t - slot
            if 0 <= local <= 0.12:
                pitch = 86 - local * 280
                thump = math.sin(2 * math.pi * pitch * local)
                signal += thump * env_decay(local, 0.001, 0.11) * 0.34

        for slot in (BEAT, BEAT * 3.0):
            local = beat_t - slot
            if 0 <= local <= 0.12:
                hiss = noise.uniform(-1.0, 1.0)
                body = math.sin(2 * math.pi * 180 * local) * 0.25
                signal += (hiss * 0.24 + body) * env_decay(local, 0.001, 0.085)

        hat_phase = (t * 8.0) % 1.0
        hat_env = 1.0 - hat_phase / 0.08 if hat_phase < 0.08 else 0.0
        signal += noise.uniform(-1.0, 1.0) * hat_env * 0.045

        room = math.sin(2 * math.pi * 2.1 * t) * 0.015 + math.sin(2 * math.pi * 3.7 * t) * 0.01
        swing = 1.0 + 0.04 * math.sin(2 * math.pi * t / (BEAT * 2.0))
        samples.append(signal * swing + room)

    fade = int(RATE * 0.018)
    for idx in range(fade):
        gain = idx / fade
        samples[idx] *= gain
        samples[-idx - 1] *= gain

    peak = max(abs(sample) for sample in samples) if samples else 1.0
    scale = 0.92 / peak if peak else 1.0
    return [sample * scale for sample in samples]


def write_wav(path: Path, samples: list[float]) -> None:
    with wave.open(str(path), "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(RATE)
        frames = bytearray()
        for sample in samples:
            clamped = max(-1.0, min(1.0, sample))
            frames.extend(struct.pack("<h", round(clamped * 32767)))
        wav.writeframes(bytes(frames))


if __name__ == "__main__":
    output = Path("assets/audio/intro-loop.wav")
    output.parent.mkdir(parents=True, exist_ok=True)
    write_wav(output, generate_samples())
    print(f"generated {output}")