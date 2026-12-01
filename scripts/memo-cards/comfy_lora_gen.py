# Генерация с обученной LoRA memo_style.
import json, sys, time, urllib.request, os
from PIL import Image

HOST = "http://127.0.0.1:8188"
COMFY_OUT = r"D:\AI\ComfyUI\ComfyUI_windows_portable\ComfyUI\output"
OUT_DIR = r"C:\Users\79112\Projects\Sait\media\out\memo"

name = sys.argv[1] if len(sys.argv) > 1 else "lora_rad"
seed = int(sys.argv[2]) if len(sys.argv) > 2 else 1
lora_strength = float(sys.argv[3]) if len(sys.argv) > 3 else 0.85
positive = sys.argv[4] if len(sys.argv) > 4 else (
    "memo_style, vintage sepia pencil technical illustration on aged parchment, hand-drawn engineering sketch, "
    "cross-hatching, a Geiger counter with round dial and metal tube, radiation trefoil sign, uranium ore, "
    "blueprint dimension lines, no text")
negative = "text, letters, words, watermark, photo, colorful, 3d render, blurry, low quality"

wf = {
    "1": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": "sd_xl_base_1.0.safetensors"}},
    "2": {"class_type": "LoraLoader", "inputs": {
        "model": ["1", 0], "clip": ["1", 1], "lora_name": "memo_style.safetensors",
        "strength_model": lora_strength, "strength_clip": lora_strength}},
    "3": {"class_type": "CLIPTextEncode", "inputs": {"text": positive, "clip": ["2", 1]}},
    "4": {"class_type": "CLIPTextEncode", "inputs": {"text": negative, "clip": ["2", 1]}},
    "5": {"class_type": "EmptyLatentImage", "inputs": {"width": 832, "height": 1216, "batch_size": 1}},
    "6": {"class_type": "KSampler", "inputs": {
        "model": ["2", 0], "seed": seed, "steps": 30, "cfg": 6.0, "sampler_name": "euler",
        "scheduler": "normal", "positive": ["3", 0], "negative": ["4", 0],
        "latent_image": ["5", 0], "denoise": 1.0}},
    "7": {"class_type": "VAEDecode", "inputs": {"samples": ["6", 0], "vae": ["1", 2]}},
    "8": {"class_type": "SaveImage", "inputs": {"images": ["7", 0], "filename_prefix": name}},
}


def req(path, data=None):
    body = json.dumps(data).encode() if data is not None else None
    r = urllib.request.Request(HOST + path, data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(r, timeout=90) as resp:
        return json.loads(resp.read().decode())


pid = req("/prompt", {"prompt": wf, "client_id": "dsh"})["prompt_id"]
print("queued", pid)
for _ in range(180):
    time.sleep(2)
    hist = req(f"/history/{pid}")
    if pid in hist:
        entry = hist[pid]
        if entry.get("status", {}).get("status_str") == "error":
            print("ERROR", str(entry.get("status"))[:1500])
            sys.exit(1)
        for node in entry.get("outputs", {}).values():
            for img in node.get("images", []):
                src = os.path.join(COMFY_OUT, img.get("subfolder", ""), img["filename"])
                dst = os.path.join(OUT_DIR, name + ".png")
                Image.open(src).convert("RGB").save(dst)
                print("saved", dst)
                sys.exit(0)
print("TIMEOUT")
sys.exit(2)
