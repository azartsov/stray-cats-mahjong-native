from __future__ import annotations

import argparse
import math
import random
import struct
import wave
from dataclasses import dataclass
from pathlib import Path


SAMPLE_RATE = 44_100
ASSETS_DIR = Path(__file__).resolve().parents[1] / "assets" / "audio"


@dataclass(frozen=True)
class SwishVariant:
    output_name: str
    duration_seconds: float
    attack_seconds: float
    decay_rate: float
    tail_power: float
    grain_base: float
    grain_amount: float
    grain_freq_base: float
    grain_freq_sweep: float
    phase_base: float
    phase_sweep: float
    shimmer_amount: float
    shimmer_base: float
    shimmer_sweep: float
    low_mix: float
    high_mix: float
    gain: float


VARIANTS = {
    "standard": SwishVariant(
        output_name="sand-swish.wav",
        duration_seconds=0.58,
        attack_seconds=0.048,
        decay_rate=4.1,
        tail_power=1.2,
        grain_base=0.84,
        grain_amount=0.16,
        grain_freq_base=12,
        grain_freq_sweep=5,
        phase_base=0.001,
        phase_sweep=0.0016,
        shimmer_amount=0.06,
        shimmer_base=640,
        shimmer_sweep=220,
        low_mix=0.78,
        high_mix=0.18,
        gain=0.52,
    ),
    "dry": SwishVariant(
        output_name="sand-swish-dry.wav",
        duration_seconds=0.74,
        attack_seconds=0.062,
        decay_rate=3.1,
        tail_power=0.92,
        grain_base=0.9,
        grain_amount=0.1,
        grain_freq_base=9,
        grain_freq_sweep=3,
        phase_base=0.00045,
        phase_sweep=0.0007,
        shimmer_amount=0.016,
        shimmer_base=300,
        shimmer_sweep=80,
        low_mix=0.86,
        high_mix=0.09,
        gain=0.38,
    ),
    "whisper": SwishVariant(
        output_name="sand-swish-whisper.wav",
        duration_seconds=0.66,
        attack_seconds=0.22,
        decay_rate=2.2,
        tail_power=1.44,
        grain_base=0.97,
        grain_amount=0.025,
        grain_freq_base=4.8,
        grain_freq_sweep=1.1,
        phase_base=0.00012,
        phase_sweep=0.00018,
        shimmer_amount=0.0025,
        shimmer_base=140,
        shimmer_sweep=18,
        low_mix=0.935,
        high_mix=0.02,
        gain=0.31,
    ),
}


def build_sample(index: int, total_samples: int, low_state: float, mid_state: float, phase: float, variant: SwishVariant) -> tuple[int, float, float, float]:
    time = index / SAMPLE_RATE
    noise = random.uniform(-1.0, 1.0)

    low_state = low_state * 0.985 + noise * 0.015
    high_band = noise - low_state
    mid_state = mid_state * 0.92 + high_band * 0.08

    attack = min(1.0, time / variant.attack_seconds)
    decay = math.exp(-variant.decay_rate * time)
    tail = max(0.0, 1.0 - time / variant.duration_seconds) ** variant.tail_power
    envelope = attack * decay * tail

    grain = variant.grain_base + variant.grain_amount * math.sin(2 * math.pi * (variant.grain_freq_base + variant.grain_freq_sweep * time) * time)
    phase += variant.phase_base + variant.phase_sweep * (1.0 - index / total_samples)
    shimmer = variant.shimmer_amount * math.sin(2 * math.pi * (variant.shimmer_base + variant.shimmer_sweep * phase) * time)

    sample = (mid_state * variant.low_mix + high_band * variant.high_mix + shimmer) * envelope * grain
    sample = max(-1.0, min(1.0, sample * variant.gain))
    pcm_value = int(sample * 32767)

    return pcm_value, low_state, mid_state, phase


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--variant", choices=sorted(VARIANTS.keys()), default="standard")
    args = parser.parse_args()

    variant = VARIANTS[args.variant]
    output_path = ASSETS_DIR / variant.output_name
    output_path.parent.mkdir(parents=True, exist_ok=True)
    sample_count = int(SAMPLE_RATE * variant.duration_seconds)
    low_state = 0.0
    mid_state = 0.0
    phase = 0.0
    frames = bytearray()

    for index in range(sample_count):
        pcm_value, low_state, mid_state, phase = build_sample(index, sample_count, low_state, mid_state, phase, variant)
        frames += struct.pack("<h", pcm_value)

    with wave.open(str(output_path), "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(SAMPLE_RATE)
        wav_file.writeframes(frames)

    print(output_path)


if __name__ == "__main__":
    main()