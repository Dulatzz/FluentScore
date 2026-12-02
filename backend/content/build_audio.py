"""Records the Listening scripts from listening.json with Piper (offline text to speech).

    py -3.12 -m backend.content.build_audio <folder with piper/ and voice/> <ffmpeg.exe> [id ...]

Writes frontend/public/audio/<id>.mp3. The voices come from the VCTK corpus, CC BY 4.0 (see audio/CREDITS.txt).
"""
import json
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

HERE = Path(__file__).parent
OUT = HERE.parent.parent / "frontend" / "public" / "audio"
NARRATOR = "p258"
RATE = 22050


def silence(seconds):
    return b"\0\0" * int(RATE * seconds)


def piper(tts, jobs, folder, scale):
    subprocess.run(
        [str(tts / "piper" / "piper" / "piper.exe"), "--model", str(tts / "voice" / "en_GB-vctk-medium.onnx"), "--json-input",
         "--length_scale", f"{scale:.3f}", "--sentence_silence", "0.4"],
        input="\n".join(json.dumps(j) for j in jobs).encode(), check=True, capture_output=True, cwd=folder)
    parts = []
    for j in jobs:
        with wave.open(j["output_file"], "rb") as w:
            assert (w.getframerate(), w.getnchannels(), w.getsampwidth()) == (RATE, 1, 2), j["output_file"]
            parts.append(w.readframes(w.getnframes()))
    return parts


def speak(tts, lines, folder, pace):
    """lines: (speaker id, text). Every speaker is slowed down or sped up to the same pace in words per minute."""
    result = [b""] * len(lines)
    for speaker in {s for s, _ in lines}:
        own = [i for i, (s, _) in enumerate(lines) if s == speaker]
        jobs = [{"text": lines[i][1], "speaker_id": speaker, "output_file": str(folder / f"{i}.wav")} for i in own]
        words = sum(len(lines[i][1].split()) for i in own)
        natural = sum(len(p) for p in piper(tts, jobs, folder, 1.0)) / 2 / RATE
        scale = min(1.6, max(0.95, (words / pace * 60) / natural))
        for i, part in zip(own, piper(tts, jobs, folder, scale)):
            result[i] = part
    return result


def main(tts, ffmpeg, wanted):
    speakers = json.loads((tts / "voice" / "en_GB-vctk-medium.onnx.json").read_text(encoding="utf-8"))["speaker_id_map"]
    OUT.mkdir(parents=True, exist_ok=True)
    for item in json.loads((HERE / "listening.json").read_text(encoding="utf-8")):
        if wanted and item["id"] not in wanted:
            continue
        lines = [(speakers[NARRATOR], item["intro"])] + [(speakers[item["voices"][who]], text) for who, text in item["lines"]]
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            parts = speak(tts, lines, folder, 165 if len(item["voices"]) > 1 else 155)
            pause = 0.45 if len(item["voices"]) > 1 else 0.9
            pcm = silence(0.8) + parts[0] + silence(1.6) + silence(pause).join(parts[1:]) + silence(1.5)
            raw = folder / "all.wav"
            with wave.open(str(raw), "wb") as w:
                w.setnchannels(1)
                w.setsampwidth(2)
                w.setframerate(RATE)
                w.writeframes(pcm)
            target = OUT / f"{item['id']}.mp3"
            subprocess.run([ffmpeg, "-v", "error", "-y", "-i", str(raw), "-af", "loudnorm=I=-18:TP=-2", "-ar", str(RATE), "-ac", "1",
                            "-b:a", "56k", "-metadata", f"title={item['title']}", "-metadata", "artist=FluentScore (synthetic voices, VCTK, CC BY 4.0)", str(target)], check=True)
        print(f"{item['id']}: {len(pcm) / 2 / RATE:.0f} s, {target.stat().st_size // 1024} KB, {len(lines) - 1} lines")
    (OUT / "CREDITS.txt").write_text(
        "The recordings were made with Piper text to speech (MIT licence), voice en_GB-vctk-medium.\n"
        "The voice was trained on the VCTK Corpus, version 0.92, by Junichi Yamagishi, Christophe Veaux and Kirsten MacDonald,\n"
        "University of Edinburgh, The Centre for Speech Technology Research, licensed under CC BY 4.0.\n"
        "https://datashare.ed.ac.uk/handle/10283/3443  https://creativecommons.org/licenses/by/4.0/\n", encoding="utf-8")


if __name__ == "__main__":
    main(Path(sys.argv[1]), sys.argv[2], sys.argv[3:])
