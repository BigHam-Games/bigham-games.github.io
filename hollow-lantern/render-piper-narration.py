"""Render all cutscene tracks with Piper and update the caption cues."""

import argparse
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import wave


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", type=Path, help="Piper .onnx file with its .onnx.json beside it")
    args = parser.parse_args()
    model = args.model.resolve()
    if not model.is_file() or not model.with_suffix(".onnx.json").is_file():
        parser.error("Pass the Piper voice model and keep its .onnx.json beside it.")

    root = Path(__file__).resolve().parent
    story = root / "story.js"
    source = story.read_text()
    chapters = re.compile(
        r'^(    \["([^"]+)", "([^"]+)", )([\d.]+), ([\d.]+)(, "#[a-f0-9]+"\])',
        re.MULTILINE,
    )
    matches = list(chapters.finditer(source))
    old_audio = re.compile(r'"story/(?:chapter|piper-chapter)-"')
    if len(matches) != 10 or not old_audio.search(source):
        parser.error("Could not find the ten narration chapters and their audio path.")

    with tempfile.TemporaryDirectory(dir=root) as directory:
        work = Path(directory)
        timings = []
        for number, match in enumerate(matches, 1):
            parts = []
            for beat, text in enumerate(match.group(2, 3)):
                part = work / f"part-{beat}.wav"
                subprocess.run([
                    sys.executable, "-m", "piper_tts", "-m", str(model),
                    "--sentence-silence", "0.28", "-f", str(part), "--", text,
                ], check=True)
                parts.append(part)
            with wave.open(str(parts[0])) as first:
                cue = first.getnframes() / first.getframerate() + .5
            output = work / f"piper-chapter-{number:02}.mp3"
            subprocess.run([
                "ffmpeg", "-nostdin", "-v", "error", "-i", str(parts[0]), "-i", str(parts[1]),
                "-filter_complex", "[0:a]apad=pad_dur=0.5[first];[1:a]apad=pad_dur=0.4[second];"
                "[first][second]concat=n=2:v=0:a=1,loudnorm=I=-16:TP=-1.5:LRA=8",
                "-ar", "24000", "-ac", "1", "-b:a", "96k", str(output),
            ], check=True)
            duration = float(subprocess.check_output([
                "ffprobe", "-v", "error", "-show_entries", "format=duration",
                "-of", "csv=p=0", str(output),
            ], text=True))
            if not 0 < cue < duration:
                raise ValueError(f"Invalid caption cue for stage {number}")
            timings.append((cue, duration))
            print(f"Rendered stage {number}", flush=True)

        cues = iter(timings)

        def update_chapter(match):
            cue, duration = next(cues)
            return f"{match[1]}{cue:.2f}, {duration:.2f}{match[6]}"

        updated = chapters.sub(update_chapter, source)
        updated = old_audio.sub('"story/piper-chapter-"', updated, count=1)
        pending_story = work / "story.js"
        pending_story.write_text(updated)
        for audio in work.glob("piper-chapter-*.mp3"):
            audio.replace(root / "story" / audio.name)
        pending_story.replace(story)


if __name__ == "__main__":
    main()
