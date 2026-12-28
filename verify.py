"""Verify the delivered file directly with FFmpeg, ffprobe and Python 3.

No renderer, source score, keyframe stills or external Python modules are read.
All frame numbers are zero-based. Coordinates refer to the 1280 x 720 master.
"""
from array import array
import json
from pathlib import Path
import subprocess
import sys

VIDEO = str(Path(__file__).with_name("Beacons.mp4"))
W, H, FPS, COUNT, RATE = 1280, 720, 24, 384, 48000
PER_FRAME = RATE // FPS


def check(condition, message):
    if not condition:
        raise AssertionError(message)


def probe(*options):
    raw = subprocess.check_output(["ffprobe", "-v", "error", *options, "-of", "json", VIDEO])
    return json.loads(raw)


def check_streams():
    streams = probe("-show_streams")["streams"]
    check(len(streams) == 2, "Expected one video and one audio track")
    video, audio = streams
    check(video["codec_name"] == "h264" and video["pix_fmt"] == "yuv420p", "Expected H.264 4:2:0")
    check((video["width"], video["height"]) == (W, H), "Wrong image size")
    check(video["r_frame_rate"] == video["avg_frame_rate"] == "24/1", "Wrong frame rate")
    check(int(video["nb_frames"]) == COUNT, "Wrong frame count")
    check(audio["codec_name"] == "aac", "Expected AAC")
    check(audio["channels"] == 2 and audio["channel_layout"] == "stereo", "Expected stereo")
    check(int(audio["sample_rate"]) == RATE, "Wrong sample rate")
    for track in streams:
        check(float(track["start_time"]) == 0, "Track offset detected")
        check(float(track["duration"]) == 16, "Wrong track duration")
    frames = probe("-select_streams", "v:0", "-show_entries", "frame=best_effort_timestamp_time")["frames"]
    check(len(frames) == COUNT, "Wrong number of decoded presentation timestamps")
    for f, frame in enumerate(frames):
        time = float(frame["best_effort_timestamp_time"])
        check(abs(time - f / FPS) < 0.000001, f"Wrong presentation time at frame {f}")
    print("H.264 1280x720 | 24 fps | 384 frames | 16.000 s | AAC stereo 48000 Hz")


def audio_onsets():
    raw = subprocess.check_output(["ffmpeg", "-nostdin", "-v", "error", "-xerror",
                                   "-i", VIDEO, "-map", "0:a:0", "-f", "s16le", "-"])
    pcm = array("h", raw)
    if sys.byteorder == "big":
        pcm.byteswap()
    # Ignore AAC end padding. Each loop has exactly 768000 usable samples per side.
    size = COUNT * PER_FRAME
    check(len(pcm) >= 2 * size, "Truncated audio")
    result = []
    for side, step in enumerate((16, 12)):
        ch = pcm[side:2 * size:2]
        starts = []
        for f in range(COUNT):
            pos = f * PER_FRAME
            # Compare adjacent 20 ms windows. Frame zero follows the loop tail.
            before = ch[pos - 960:pos] if pos else ch[-960:]
            after = ch[pos:pos + 960]
            if max(map(abs, before)) < 1800 and max(map(abs, after)) > 4500:
                starts.append(f)
        label = "LR"[side]
        check(starts == list(range(0, COUNT, step)), f"{label} audio onsets: {starts}")
        print(label, "decoded onsets", len(starts), "at frames", *starts)
        result.append(starts)
    return result


def mean_y(plane, x, y, half_w=3, half_h=3):
    # Average a box centered on x,y in the unscaled, 8-bit luma plane.
    return sum(sum(plane[row * W + x - half_w:row * W + x + half_w])
               for row in range(y - half_h, y + half_h)) / (4 * half_w * half_h)


def visual_checks(onsets):
    patches = [(277, 195, 19, 14), (1003, 212, 19, 14), (640, 488, 44, 12)]
    levels = [[], [], []]
    cmd = ["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", VIDEO, "-map", "0:v:0",
           "-vf", "extractplanes=y", "-fps_mode", "passthrough", "-pix_fmt", "gray", "-f", "rawvideo", "-"]
    with subprocess.Popen(cmd, stdout=subprocess.PIPE) as process:
        try:
            for f in range(COUNT):
                plane = process.stdout.read(W * H)
                check(len(plane) == W * H, f"Truncated image at frame {f}")
                for values, patch in zip(levels, patches):
                    values.append(mean_y(plane, *patch))
                # The middle row fills cumulatively. Each outer row has one active dot.
                for x, n, step in ((233, 3, 16), (937, 4, 12)):
                    lit = [i for i in range(n) if mean_y(plane, x + 44 * i, 607) > 140]
                    check(lit == [f % 48 // step], f"{n}-beat row at frame {f}: {lit}")
                rounds = [i for i in range(8) if mean_y(plane, 528 + 32 * i, 607) > 160]
                check(rounds == list(range(1 + f // 48)), f"Round dots at frame {f}: {rounds}")
            check(not process.stdout.read(1), "Unexpected frames after frame 383")
        finally:
            process.stdout.close()
        check(process.wait() == 0, "Video decoding failed")

    common = sorted(set(onsets[0]) & set(onsets[1]))
    check(common == list(range(0, COUNT, 48)), f"Unexpected audio intersections: {common}")
    # Detect abrupt increases, not absolute brightness. This rejects lingering glow.
    # Use the last frame as the reference for frame zero at the loop seam.
    for label, values, threshold, expected in zip(
        ("L lantern", "R lantern", "Water meeting"), levels, (25, 25, 50), [*onsets, common]
    ):
        peaks = [f for f, y in enumerate(values) if y - values[f - 1] > threshold]
        check(peaks == expected, f"{label} flashes: {peaks}, expected {expected}")
        print(label, "luma rises", len(peaks), "at frames", *peaks)
    print("PASS | all 384 frames: presentation times, 3/4 beat dots, 8 round dots")
    print("PASS | decoded audio and light onsets match, including all 8 meetings")


if __name__ == "__main__":
    check_streams()
    visual_checks(audio_onsets())
