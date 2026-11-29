#!/usr/bin/env python3
"""
Generate Poppy's voice clips (public/voice/*.mp3) from scripts/out/voice-lines.json.

Uses the Kokoro-82M text-to-speech model (Apache-2.0) through the `kokoro-onnx`
package, then trims, normalises and encodes each clip to small mono MP3s with ffmpeg.

Setup (one time):
    python3 -m venv .venv-voice && .venv-voice/bin/pip install kokoro-onnx soundfile numpy
    # model files (~350 MB) from https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
    #   kokoro-v1.0.onnx  and  voices-v1.0.bin
Run:
    npm run voice:lines
    .venv-voice/bin/python scripts/generate-voice.py --model kokoro-v1.0.onnx --voices voices-v1.0.bin

Clips whose text did not change are skipped (hashes live in public/voice/manifest.json).
"""
import argparse
import hashlib
import json
import os
import subprocess
import sys
from multiprocessing import Pool

import numpy as np

VOICE = "af_bella"
SPEED = 1.0
SAMPLE_RATE = 24000

_kokoro = None


def _init(model, voices, threads):
    global _kokoro
    os.environ["OMP_NUM_THREADS"] = str(threads)
    from kokoro_onnx import Kokoro  # imported here so each worker loads its own model

    _kokoro = Kokoro(model, voices)


def line_hash(text, voice, speed):
    return hashlib.sha1(f"{voice}|{speed}|{text}".encode("utf-8")).hexdigest()[:16]


def trim_and_normalise(samples):
    a = np.asarray(samples, dtype=np.float32)
    if a.size == 0:
        return a
    env = np.abs(a)
    thresh = max(0.006, env.max() * 0.02)
    idx = np.where(env > thresh)[0]
    if idx.size:
        pad = int(0.03 * SAMPLE_RATE)
        a = a[max(0, idx[0] - pad) : min(a.size, idx[-1] + pad * 3)]
    rms = float(np.sqrt(np.mean(a**2))) or 1e-6
    gain = min(0.1 / rms, 0.95 / (np.abs(a).max() or 1e-6))
    a = a * gain
    # 10 ms fades to avoid clicks
    f = min(int(0.01 * SAMPLE_RATE), a.size // 2)
    if f > 0:
        ramp = np.linspace(0, 1, f, dtype=np.float32)
        a[:f] *= ramp
        a[-f:] *= ramp[::-1]
    return a


def synth(job):
    line_id, text, out_path = job
    samples, sr = _kokoro.create(text, voice=VOICE, speed=SPEED, lang="en-us")
    assert sr == SAMPLE_RATE, sr
    audio = trim_and_normalise(samples)
    proc = subprocess.run(
        [
            "ffmpeg", "-loglevel", "error", "-y",
            "-f", "f32le", "-ar", str(SAMPLE_RATE), "-ac", "1", "-i", "pipe:0",
            "-codec:a", "libmp3lame", "-b:a", "32k", "-ar", str(SAMPLE_RATE), out_path,
        ],
        input=audio.astype(np.float32).tobytes(),
        capture_output=True,
    )
    if proc.returncode != 0:
        return line_id, None, proc.stderr.decode()[:300]
    return line_id, round(audio.size / SAMPLE_RATE, 2), None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lines", default="scripts/out/voice-lines.json")
    ap.add_argument("--out", default="public/voice")
    ap.add_argument("--model", required=True)
    ap.add_argument("--voices", required=True)
    ap.add_argument("--workers", type=int, default=2)
    ap.add_argument("--threads", type=int, default=2)
    ap.add_argument("--only", default="", help="comma separated clip ids to (re)generate")
    args = ap.parse_args()

    lines = json.load(open(args.lines, encoding="utf-8"))
    os.makedirs(args.out, exist_ok=True)
    manifest_path = os.path.join(args.out, "manifest.json")
    old = {}
    if os.path.exists(manifest_path):
        old = json.load(open(manifest_path, encoding="utf-8")).get("hashes", {})
    only = set(filter(None, args.only.split(",")))

    hashes, jobs = {}, []
    for l in lines:
        h = line_hash(l["text"], VOICE, SPEED)
        hashes[l["id"]] = h
        path = os.path.join(args.out, l["id"] + ".mp3")
        if (only and l["id"] in only) or (not only and (old.get(l["id"]) != h or not os.path.exists(path))):
            jobs.append((l["id"], l["text"], path))

    print(f"{len(lines)} lines, {len(jobs)} to generate with {VOICE}", flush=True)
    failed, total_sec = [], 0.0
    if jobs:
        with Pool(args.workers, initializer=_init, initargs=(args.model, args.voices, args.threads)) as pool:
            for i, (line_id, secs, err) in enumerate(pool.imap_unordered(synth, jobs, chunksize=4), 1):
                if err:
                    failed.append(line_id)
                    print("FAILED", line_id, err, file=sys.stderr, flush=True)
                else:
                    total_sec += secs
                if i % 50 == 0 or i == len(jobs):
                    print(f"  {i}/{len(jobs)} done ({total_sec/60:.1f} min of audio)", flush=True)

    # Remove clips that are no longer used.
    wanted = {l["id"] for l in lines}
    for name in os.listdir(args.out):
        if name.endswith(".mp3") and name[:-4] not in wanted:
            os.remove(os.path.join(args.out, name))

    ok = [l["id"] for l in lines if l["id"] not in failed and os.path.exists(os.path.join(args.out, l["id"] + ".mp3"))]
    json.dump(
        {"voice": VOICE, "clips": ok, "hashes": {k: v for k, v in hashes.items() if k in ok}},
        open(manifest_path, "w", encoding="utf-8"),
        separators=(",", ":"),
    )
    print(f"manifest: {len(ok)} clips, {len(failed)} failed", flush=True)


if __name__ == "__main__":
    main()
