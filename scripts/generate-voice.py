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

Pronunciation fixes live in scripts/pronunciations.json:
    "words":  { "live": "lˈɪv", ... }            word or phrase -> IPA, used in every line
    "lines":  { "f_at_14": { "words": { "live": "lˈaɪv" }, "speed": 1.05, "pitch": 1.04,
                              "text": "alternative spoken text" } }   per-clip exceptions
espeak (which turns text into phonemes) picks the wrong reading for words like "live" or "use"
and guesses at foreign names, so the listed words are swapped for hand-written phonemes.
"""
import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
from multiprocessing import Pool

import numpy as np

VOICE = "af_bella"
SPEED = 1.0
SAMPLE_RATE = 24000

_kokoro = None


def _init(model, voices, threads, voice=None, speed=None):
    global _kokoro, VOICE, SPEED
    if voice:
        VOICE = voice
    if speed:
        SPEED = speed
    os.environ["OMP_NUM_THREADS"] = str(threads)
    from kokoro_onnx import Kokoro  # imported here so each worker loads its own model

    _kokoro = Kokoro(model, voices)


def line_hash(text, voice, speed, extra=""):
    return hashlib.sha1(f"{voice}|{speed}|{text}{extra}".encode("utf-8")).hexdigest()[:16]


# espeak reads "1957" as "nineteen hundred fifty seven" and "1880s" as "one thousand
# eight hundred eighty z", so years and decades are written out the way people say them.
_ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
_TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def _two(n):
    if n < 20:
        return _ONES[n]
    return _TENS[n // 10] + ("" if n % 10 == 0 else "-" + _ONES[n % 10])


def _plural(word):
    return word[:-1] + "ies" if word.endswith("y") else word + "s"


def _year(y, plural=False):
    hi, lo = divmod(y, 100)
    if lo == 0:
        return _two(hi) + (" hundreds" if plural else " hundred")
    if plural:
        return _two(hi) + " " + _plural(_two(lo))
    return _two(hi) + " " + ("oh " + _ONES[lo] if lo < 10 else _two(lo))


def say_years(text):
    text = re.sub(r"\b(1[1-9]\d0)s\b", lambda m: _year(int(m.group(1)), True), text)
    return re.sub(r"(?<![\d,.])(1[1-9]\d\d)(?![\d,.]\d|\d|s\b)", lambda m: _year(int(m.group(1))), text)


# any letter in any alphabet (so names like Gdańsk stay whole)
LETTER = r"[^\W\d_]"


class Pronouncer:
    """Swaps listed words for hand-written phonemes; everything else goes through espeak."""

    def __init__(self, path):
        data = json.load(open(path, encoding="utf-8")) if path and os.path.exists(path) else {}
        self.words = {k.lower(): v for k, v in data.get("words", {}).items()}
        self.lines = data.get("lines", {})
        self._global_re = self._compile(self.words)

    @staticmethod
    def _compile(words):
        if not words:
            return None
        keys = sorted(words, key=len, reverse=True)
        return re.compile(f"(?<!{LETTER})(" + "|".join(re.escape(k) for k in keys) + f")(?!{LETTER})", re.I)

    def plan(self, line_id, text):
        """-> (spoken text, {word: ipa} that apply, speed, pitch, excite)."""
        opts = self.lines.get(line_id, {})
        text = say_years(opts.get("text", text))
        words = dict(self.words)
        words.update({k.lower(): v for k, v in opts.get("words", {}).items()})
        rx = self._compile(words) if opts.get("words") else self._global_re
        used = {}
        if rx:
            for m in rx.finditer(text):
                used[m.group(1).lower()] = words[m.group(1).lower()]
        return text, used, float(opts.get("speed", 1.0)), float(opts.get("pitch", 1.0)), opts.get("excite")

    def extra_hash(self, line_id, text):
        spoken, used, speed, pitch, excite = self.plan(line_id, text)
        if not used and speed == 1.0 and pitch == 1.0 and spoken == text and not excite:
            return ""  # untouched lines keep their old hash, so old clips are reused
        return "|" + json.dumps([spoken, sorted(used.items()), speed, pitch, excite], ensure_ascii=False)

    @staticmethod
    def phonemes(tokenizer, text, used):
        """Phonemize `text`, replacing each word in `used` with its IPA."""
        if not used:
            return None
        rx = Pronouncer._compile(used)
        out, pos = [], 0

        def plain(chunk):
            if not chunk.strip():
                return
            if re.search(r"[^\W_]", chunk):
                out.append(tokenizer.phonemize(chunk, "en-us"))
            else:  # punctuation only
                out.append("".join(c for c in chunk.strip() if c in tokenizer.vocab))

        for m in rx.finditer(text):
            plain(text[pos : m.start()])
            ipa = used[m.group(1).lower()]
            end = m.end()
            poss = re.match(rf"['’]s(?!{LETTER})", text[end:])
            if poss:  # possessive: Benin's -> ...z
                last = ipa[-1]
                ipa += "ᵻz" if last in "szʃʒ" else ("s" if last in "ptkfθ" else "z")
                end += poss.end()
            out.append(ipa)
            pos = end
        plain(text[pos:])
        # no space before punctuation
        return re.sub(r"\s+([,.!?;:])", r"\1", " ".join(out))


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


def excite_voice(samples, swing, lift):
    """Make a line sound more excited: widen the pitch swing and lift it `lift` semitones.

    Needs the optional `pyworld` package (pip install pyworld).
    """
    import pyworld as pw

    x = samples.astype(np.float64)
    f0, t = pw.harvest(x, SAMPLE_RATE, f0_floor=120, f0_ceil=600)
    sp = pw.cheaptrick(x, f0, t, SAMPLE_RATE)
    ap = pw.d4c(x, f0, t, SAMPLE_RATE)
    voiced = f0 > 0
    if not voiced.any():
        return samples
    mid = np.median(f0[voiced])
    f0[voiced] = np.clip(mid * (f0[voiced] / mid) ** swing * 2 ** (lift / 12), 130, 560)
    return pw.synthesize(f0, sp, ap, SAMPLE_RATE).astype(np.float32)


def synth(job):
    line_id, text, out_path, used, speed, pitch, excite = job
    ph = Pronouncer.phonemes(_kokoro.tokenizer, text, used)
    # Raising the pitch: speak a little slower, then play it back faster.
    kw = dict(voice=VOICE, speed=SPEED * speed / pitch, lang="en-us")
    if ph is None:
        samples, sr = _kokoro.create(text, **kw)
    else:
        samples, sr = _kokoro.create(ph, is_phonemes=True, **kw)
    assert sr == SAMPLE_RATE, sr
    samples = np.asarray(samples, dtype=np.float32)
    if pitch != 1.0 and samples.size:
        n = int(samples.size / pitch)
        samples = np.interp(np.arange(n) * pitch, np.arange(samples.size), samples).astype(np.float32)
    if excite and samples.size:
        samples = excite_voice(samples, float(excite[0]), float(excite[1]))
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
    global VOICE, SPEED
    ap = argparse.ArgumentParser()
    ap.add_argument("--lines", default="scripts/out/voice-lines.json")
    ap.add_argument("--out", default="public/voice")
    ap.add_argument("--model", required=True)
    ap.add_argument("--voices", required=True)
    ap.add_argument("--workers", type=int, default=2)
    ap.add_argument("--threads", type=int, default=2)
    ap.add_argument("--only", default="", help="comma separated clip ids to (re)generate")
    ap.add_argument("--pron", default="scripts/pronunciations.json")
    ap.add_argument("--dry", action="store_true", help="list what would be generated, then stop")
    ap.add_argument("--voice", default=VOICE, help="Kokoro voice (the kids' edition: af_bella; the grown-up edition: am_onyx)")
    ap.add_argument("--speed", type=float, default=SPEED, help="speaking speed (1.0 is the voice's own)")
    args = ap.parse_args()
    VOICE, SPEED = args.voice, args.speed
    pron = Pronouncer(args.pron)

    lines = json.load(open(args.lines, encoding="utf-8"))
    os.makedirs(args.out, exist_ok=True)
    manifest_path = os.path.join(args.out, "manifest.json")
    old = {}
    if os.path.exists(manifest_path):
        old = json.load(open(manifest_path, encoding="utf-8")).get("hashes", {})
    only = set(filter(None, args.only.split(",")))

    hashes, jobs = {}, []
    for l in lines:
        h = line_hash(l["text"], VOICE, SPEED, pron.extra_hash(l["id"], l["text"]))
        hashes[l["id"]] = h
        path = os.path.join(args.out, l["id"] + ".mp3")
        if (only and l["id"] in only) or (not only and (old.get(l["id"]) != h or not os.path.exists(path))):
            spoken, used, speed, pitch, excite = pron.plan(l["id"], l["text"])
            jobs.append((l["id"], spoken, path, used, speed, pitch, excite))

    print(f"{len(lines)} lines, {len(jobs)} to generate with {VOICE}", flush=True)
    if args.dry:
        for j in jobs:
            print(" ", j[0], j[1][:70], j[3] or "", flush=True)
        return

    def write_manifest(done_ids, failed):
        keep = {}
        for l in lines:
            k = l["id"]
            if k in failed or not os.path.exists(os.path.join(args.out, k + ".mp3")):
                continue
            if k in done_ids or old.get(k) == hashes[k]:
                keep[k] = hashes[k]
            elif k in old:
                # Still waiting to be re-recorded: keep the old hash so a stopped run can resume.
                keep[k] = old[k]
        tmp = manifest_path + ".tmp"
        json.dump({"voice": VOICE, "clips": list(keep), "hashes": keep}, open(tmp, "w", encoding="utf-8"), separators=(",", ":"))
        os.replace(tmp, manifest_path)
        return len(keep)

    done_ids = set()
    failed, total_sec = [], 0.0
    if jobs:
        with Pool(args.workers, initializer=_init, initargs=(args.model, args.voices, args.threads, VOICE, SPEED)) as pool:
            for i, (line_id, secs, err) in enumerate(pool.imap_unordered(synth, jobs, chunksize=4), 1):
                if err:
                    failed.append(line_id)
                    print("FAILED", line_id, err, file=sys.stderr, flush=True)
                else:
                    total_sec += secs
                    done_ids.add(line_id)
                if i % 50 == 0 or i == len(jobs):
                    print(f"  {i}/{len(jobs)} done ({total_sec/60:.1f} min of audio)", flush=True)
                if i % 200 == 0:
                    write_manifest(done_ids, failed)  # so a stopped run keeps its progress

    # Remove clips that are no longer used.
    wanted = {l["id"] for l in lines}
    for name in os.listdir(args.out):
        if name.endswith(".mp3") and name[:-4] not in wanted:
            os.remove(os.path.join(args.out, name))

    n = write_manifest(done_ids, failed)
    print(f"manifest: {n} clips, {len(failed)} failed", flush=True)


if __name__ == "__main__":
    main()
