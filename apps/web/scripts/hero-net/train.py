"""Trains the hero's network on the pixels data.mjs wrote.   python train.py <folder> <weights.json>
One convolution (F filters of 6 x 6, step 2), max pooling, H hidden units, one score per shape: the same network as
packages/core/src/draw-net.ts, so its weights can be laid out for it. Then one number (temperature) is fitted on
drawings it never saw, so that "80%" is right about 80% of the time."""
import json, sys, time, numpy as np, torch, torch.nn as nn, torch.nn.functional as Fn
D, out = sys.argv[1], sys.argv[2]
F, H, K = int(sys.argv[3]) if len(sys.argv) > 3 else 16, int(sys.argv[4]) if len(sys.argv) > 4 else 32, 12
torch.manual_seed(7); torch.set_num_threads(4)
dev = "cpu"
def load(k):
    y = np.fromfile(f"{D}/{k}.labels", np.uint8); x = np.memmap(f"{D}/{k}.bin", np.uint8, "r", shape=(len(y), 1, 28, 28))
    return torch.from_numpy(np.array(x)), torch.from_numpy(y.astype(np.int64))
X, Y = load("train"); Xt, Yt = load("test"); Xt = Xt.float() / 255
class Net(nn.Module):
    def __init__(s):
        super().__init__(); s.c = nn.Conv2d(1, F, 6, 2); s.h = nn.Linear(F * 36, H); s.o = nn.Linear(H, K)
    def forward(s, x, drop=0.0):
        x = Fn.max_pool2d(Fn.relu(s.c(x)), 2).permute(0, 2, 3, 1).flatten(1)   # gy, gx, filter
        return s.o(Fn.dropout(Fn.relu(s.h(Fn.dropout(x, drop, s.training))), drop, s.training))
net = Net().to(dev); EP, B = 14, 256
opt = torch.optim.AdamW(net.parameters(), 3e-3, weight_decay=1e-4)
sch = torch.optim.lr_scheduler.OneCycleLR(opt, 6e-3, total_steps=EP * (len(Y) // B + 1))
t = time.time()
use = torch.arange(len(Y))
for e in range(EP):
    if e == 4:
        # Many people drew the moon as a plain circle. Those teach it to doubt real circles, so from here on it learns
        # from the other moons. The held-back drawings are left as they are.
        with torch.no_grad(): p = torch.cat([net(X[i].float() / 255).argmax(1) for i in torch.arange(len(Y)).split(4096)])
        use = use[~((Y == 4) & (p == 0))]; print("round moons left out:", len(Y) - len(use))
    net.train(); tot = 0
    for i in use[torch.randperm(len(use))].split(B):
        loss = Fn.cross_entropy(net(X[i].float() / 255, .1), Y[i], label_smoothing=.03)
        opt.zero_grad(); loss.backward(); opt.step(); sch.step(); tot += loss.item() * len(i)
    net.eval()
    with torch.no_grad(): p = net(Xt)
    print(e, f"loss {tot/len(Y):.3f} held-back right {(p.argmax(1)==Yt).float().mean():.4f} {time.time()-t:.0f}s", flush=True)
T = min(np.arange(.4, 2.5, .02), key=lambda T: Fn.cross_entropy(p / T, Yt).item())
P = (p / T).softmax(1); M = P.max(1); ok = M.indices == Yt
print("temperature", round(float(T), 2)); print("each", [round((M.indices[Yt == c] == c).float().mean().item(), 3) for c in range(K)])
for a, b in ((0, .5), (.5, .8), (.8, .95), (.95, 1.01)):
    q = (M.values >= a) & (M.values < b); print(f"says {a}-{b}: {q.sum().item()} drawings, right {ok[q].float().mean():.3f}")
C = torch.zeros(K, K, dtype=int); [C.__setitem__((a, b), C[a, b] + 1) for a, b in zip(Yt.tolist(), M.indices.tolist())]; print(C.numpy())
w = [net.c.weight, net.c.bias, net.h.weight, net.h.bias, net.o.weight / T, net.o.bias / T]
json.dump({"f": F, "h": H, "k": K, "right": round(ok.float().mean().item(), 4), "blocks": [v.detach().flatten().tolist() for v in w]}, open(out, "w"))
