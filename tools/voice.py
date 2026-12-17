"""Render missing lines in Milo's voice. Run from the project folder, with the Kokoro model files:
  node tools/lines.mjs | python tools/voice.py kokoro.onnx voices.bin
"""
import json, subprocess, sys
import numpy as np
from kokoro_onnx import Kokoro

model = Kokoro(sys.argv[1], sys.argv[2])
for name, line in json.loads(sys.stdin.buffer.read().decode("utf-8")).items():
    clips = []
    for segment in line.split(" ... "):  # a comic beat before the punchline
        if clips:
            clips.append(np.zeros(8500))
        text = segment.replace("‘", "").replace("’", "'")
        samples, rate = model.create(text, voice="bm_george", speed=1.02, lang="en-gb")
        clips.append(samples)
    wav = np.concatenate(clips).astype("float32")
    assert np.isfinite(wav).all() and np.max(abs(wav)) > 0.01
    subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "pipe:0",
         "-af", "loudnorm=I=-18:TP=-2:LRA=9", "-ar", "24000", "-c:a", "libopus", "-b:a", "44k", f"voice/{name}.ogg"],
        input=wav.tobytes(), check=True)
    print(name, round(len(wav) / rate, 1), flush=True)
