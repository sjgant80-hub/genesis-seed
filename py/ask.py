"""ask.py — ask a published grown cousin the sums, and compare its answers with the record.

    python py/ask.py --cell cell-0.pt --cousin 0 [--dot 20261202] [--record data/runs/20261202/record.json]

The five cells in the release "sealed-run-20261202" are the cousins of the run that counts as they were grown, before
any teaching themselves (their fingerprints are in the record: tools/fingerprint.py works them out with no PyTorch).
This builds the same body from the genome, loads a cell (weights only: no code in the file is run), asks it the 1,000
unseen sums the same greedy way the trainer did, and counts how many replies are the record's replies, character for
character, and how many are right. A different graphics card or CPU can round differently; the count says how often.
"""
import argparse, json, os
import torch, torch.nn as nn, torch.nn.functional as F

ap = argparse.ArgumentParser()
ap.add_argument('--cell', required=True); ap.add_argument('--cousin', type=int, required=True)
ap.add_argument('--dot', type=int, default=20261202)
ap.add_argument('--root', default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap.add_argument('--record', default=None)
args = ap.parse_args()
G = json.load(open(os.path.join(args.root, 'genome.json'), encoding='utf-8'))
TK = json.load(open(os.path.join(args.root, 'tasks', f'{args.dot}.json'), encoding='utf-8'))
REC = json.load(open(args.record or os.path.join(args.root, 'data', 'runs', str(args.dot), 'record.json'), encoding='utf-8'))
VOCAB = REC['vocab']; IDX = {c: i for i, c in enumerate(VOCAB)}
enc = lambda s: [IDX[c] for c in s if c in IDX]
DEV = 'cuda' if torch.cuda.is_available() else 'cpu'
B = G['body']; CTX, D, H, L = B['context'], B['width'], B['heads'], B['layers']

# the body, exactly as py/genesis_seed.py builds it
class Line(nn.Module):
    def __init__(s):
        super().__init__(); s.qkv = nn.Linear(D, 3 * D); s.o = nn.Linear(D, D)
    def forward(s, x):
        b, t, c = x.shape
        q, k, v = s.qkv(x).split(c, 2)
        q, k, v = [z.view(b, t, H, c // H).transpose(1, 2) for z in (q, k, v)]
        y = F.scaled_dot_product_attention(q, k, v, is_causal=True)
        return s.o(y.transpose(1, 2).reshape(b, t, c))
class Cube(nn.Module):
    def __init__(s):
        super().__init__(); s.n1 = nn.LayerNorm(D); s.line = Line(); s.n2 = nn.LayerNorm(D)
        s.net = nn.Sequential(nn.Linear(D, 4 * D), nn.GELU(), nn.Linear(4 * D, D))
    def forward(s, x):
        x = x + s.line(s.n1(x)); return x + s.net(s.n2(x))
class Cell(nn.Module):
    def __init__(s):
        super().__init__()
        s.point = nn.Embedding(len(VOCAB), D); s.where = nn.Embedding(CTX, D)
        s.cubes = nn.ModuleList([Cube() for _ in range(L)]); s.n = nn.LayerNorm(D)
    def forward(s, ids):
        t = ids.shape[1]
        x = s.point(ids) + s.where(torch.arange(t, device=ids.device))
        for c in s.cubes: x = c(x)
        return s.n(x) @ s.point.weight.T

@torch.no_grad()
def answer(m, prompts):              # the trainer's own greedy answer(): a fresh line, up to 5 characters, stop at a newline
    m.eval(); out = [None] * len(prompts); by_len = {}
    for i, p in enumerate(prompts): by_len.setdefault(len(p), []).append(i)
    for _, idx in by_len.items():
        for j in range(0, len(idx), 512):
            chunk = idx[j:j + 512]
            x = torch.tensor([enc('\n' + prompts[i]) for i in chunk], dtype=torch.long, device=DEV)
            got = [[] for _ in chunk]; done = [False] * len(chunk)
            for _ in range(5):
                nxt = m(x[:, -CTX:])[:, -1].argmax(-1)
                for k, t in enumerate(nxt.tolist()):
                    if not done[k]:
                        ch = VOCAB[t]; got[k].append(ch)
                        if ch == '\n': done[k] = True
                x = torch.cat([x, nxt.unsqueeze(1)], 1)
                if all(done): break
            for k, i in enumerate(chunk): out[i] = ''.join(got[k])
    return out

BACKWARDS = G['skill'].get('write') == 'backwards'; WIDE = len(str(2 * G['skill']['max']))
def truth(p):
    a, b = p.rstrip('=').split('+'); s = str(int(a) + int(b))
    return s.zfill(WIDE)[::-1] if BACKWARDS else s

m = Cell().to(DEV)
m.load_state_dict(torch.load(args.cell, map_location=DEV, weights_only=True))
mine = answer(m, TK['heldOut'])
theirs = REC['grown'][args.cousin]['heldOut']
same = sum(a == b for a, b in zip(mine, theirs))
right = sum((a or '').split('\n')[0] == truth(p) for p, a in zip(TK['heldOut'], mine))
print(json.dumps({'cousin': args.cousin, 'device': torch.cuda.get_device_name(0) if DEV == 'cuda' else 'cpu', 'asked': len(mine),
                  'sameAsRecord': same, 'right': right, 'recordRight': sum((a or '').split('\n')[0] == truth(p) for p, a in zip(TK['heldOut'], theirs))}))
