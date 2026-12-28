"""blender -b -P look.py -- <outdir> <w> <h> <samples> <t> <scene> [scene ...]
One frame of several scenes in one Blender, for look tests and for the stills."""
import os, sys, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import paper, scenes

a = sys.argv[sys.argv.index("--") + 1:]
out, w, h, spp, t = a[0], int(a[1]), int(a[2]), int(a[3]), float(a[4])
os.makedirs(out, exist_ok=True)
for name in a[5:]:
    start = time.time()
    if os.environ.get("KEEP") and os.path.exists(os.path.join(out, f"{name}.png")):
        continue
    try:
        paper.reset()
        update = scenes.SCENES[name]()
        paper.setup(w, h, spp)
        update.tune(bpy.context.scene)
        update(t)
        bpy.context.view_layer.update()
        bpy.context.scene.render.filepath = os.path.join(out, f"{name}.png")
        bpy.ops.render.render(write_still=True)
        print("DONE", name, f"{time.time() - start:.0f}s", flush=True)
    except Exception:
        traceback.print_exc()
        print("FAIL", name, flush=True)
