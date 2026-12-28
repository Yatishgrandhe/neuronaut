"""blender -b -P render.py -- <scene> <outdir> <w> <h> <samples> <frames> [only,frames,...]
Renders frames 0..n-1 of a looping scene. Frames already on disk are skipped, so a stopped run resumes."""
import os, re, subprocess, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import paper, scenes


def wait_for_memory(low=25, ok=35):
    """Other work shares this Mac: hold still while under `low` percent is free, until `ok` percent is."""
    def free():
        m = re.search(r"free percentage: (\d+)", subprocess.run(["memory_pressure"], capture_output=True, text=True).stdout)
        return int(m[1]) if m else 100
    if free() < low:
        print("low memory: waiting", flush=True)
        while free() < ok:
            time.sleep(15)


a = sys.argv[sys.argv.index("--") + 1:]
name, out, w, h, spp, n = a[0], a[1], int(a[2]), int(a[3]), int(a[4]), int(a[5])
only = [int(x) for x in a[6].split(",")] if len(a) > 6 else range(n)
os.makedirs(out, exist_ok=True)
paper.reset()
update = scenes.SCENES[name]()
paper.setup(w, h, spp)
getattr(update, "tune", lambda sc: None)(bpy.context.scene)
for i in only:
    p = os.path.join(out, f"{i:04d}.png")
    if os.path.exists(p):
        continue
    if time.time() > float(os.environ.get("DEADLINE", "inf")):
        print("turn over", flush=True)
        break
    if i % 10 == 0:
        wait_for_memory()
    update(i / n)
    bpy.context.view_layer.update()
    bpy.context.scene.render.filepath = p
    bpy.ops.render.render(write_still=True)
