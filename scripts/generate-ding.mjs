#!/usr/bin/env node
/**
 * Generates the kitchen "new ticket" bell at public/sounds/ding.wav.
 *
 * A short two-tone sine bell (E6 with a soft harmonic decay) written as a
 * plain WAV file — no audio tooling needed to regenerate it. To use a real
 * recording instead, drop it at the same path and keep the .wav name, or
 * point DING_SRC in src/hooks/useDingSound.ts at your file.
 */
import fs from "node:fs";
import path from "node:path";

const sampleRate = 44_100;
const durationSeconds = 0.9;
const totalSamples = Math.floor(sampleRate * durationSeconds);

const samples = new Float32Array(totalSamples);

for (let i = 0; i < totalSamples; i += 1) {
  const t = i / sampleRate;

  // Two strikes: 1318 Hz, then a brighter partial strike at 1760 Hz.
  const strike = (freq, start, decay, gain) => {
    const local = t - start;
    if (local < 0) return 0;
    return Math.sin(2 * Math.PI * freq * local) * Math.exp(-decay * local) * gain;
  };

  const value =
    strike(1318, 0, 6, 0.5) +
    strike(2637, 0, 9, 0.12) +
    strike(1760, 0.18, 7, 0.35) +
    strike(3520, 0.18, 11, 0.08);

  samples[i] = Math.max(-1, Math.min(1, value));
}

const bytesPerSample = 2;
const dataSize = totalSamples * bytesPerSample;
const buffer = Buffer.alloc(44 + dataSize);

buffer.write("RIFF", 0, "ascii");
buffer.writeUInt32LE(36 + dataSize, 4);
buffer.write("WAVE", 8, "ascii");
buffer.write("fmt ", 12, "ascii");
buffer.writeUInt32LE(16, 16); // fmt chunk size
buffer.writeUInt16LE(1, 20); // PCM
buffer.writeUInt16LE(1, 22); // mono
buffer.writeUInt32LE(sampleRate, 24);
buffer.writeUInt32LE(sampleRate * bytesPerSample, 28); // byte rate
buffer.writeUInt16LE(bytesPerSample, 32); // block align
buffer.writeUInt16LE(16, 34); // bits per sample
buffer.write("data", 36, "ascii");
buffer.writeUInt32LE(dataSize, 40);

for (let i = 0; i < totalSamples; i += 1) {
  buffer.writeInt16LE(Math.round(samples[i] * 32_767), 44 + i * bytesPerSample);
}

const outPath = path.join(process.cwd(), "public", "sounds", "ding.wav");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, buffer);

console.log(`Wrote ${outPath} (${buffer.length} bytes)`);
