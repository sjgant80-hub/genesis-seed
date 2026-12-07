"""differentiate.py — genesis round 4: genesis_seed.py (sealed, untouched) with ONE arm changed. The cousins+anchor arm is
replaced by a DIFFERENTIATED arm: each cousin eats its own diet (a bootstrap resample of the same marked sums, seeded by
its own dot: no new labels) and its own slice of the shared memory (pool sum k is eaten by cousin i when (k - i) mod n
is under loop.differentiate.memorySlots). The other three arms are the controls, unchanged.

The rest of this text is genesis_seed.py's, as it was:
genesis_seed.py — grow a tiny transformer from the genome, then let its cousins teach themselves.

    python py/genesis_seed.py --dot <dot> --out <folder>      (the dot must have a tasks/<dot>.json from the kernel)

Read in the order the seed grows:
  the dot      the random seed every cousin's first weights come from (one per cousin, derived from the genome's dot)
  a point      each character is a point in space: the token embedding
  a line       attention: one character reaching back to another (query to key)
  a cube       the transformer block: attention, then a small two-layer network, each with a way round it
  the loop     forward, loss, backward, update, thousands of times: the training
  a cell       what is left when the loop stops: the weights, saved, with code that can write with them

Then the self-build, one arm at a time (the genome's four arms):
  cousins                      five minds grown from five different dots answer sums nobody marked; an answer at least
                               four of them wrote is kept and they train on it; four rounds
  clones                       one mind, five times: it always agrees with itself, so every answer it writes is kept
  cousins+anchor               cousins, and on a share of the sums picked by the dot, code checks a kept answer first
  more steps, no new answers   cousins train just as long on the 400 marked sums alone: the control for extra training
Every reply every model gives is written to the record. Nothing here marks the result: kernel/judge.mjs does, with no model.
"""
import argparse, hashlib, json, math, os, random, sys, time, urllib.request
import torch, torch.nn as nn, torch.nn.functional as F

ap = argparse.ArgumentParser()
ap.add_argument('--dot', type=int, required=True)
ap.add_argument('--out', required=True)
ap.add_argument('--root', default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ap.add_argument('--smoke', action='store_true', help='every size shrunk to seconds: proves the code runs, never counted')
ap.add_argument('--grow-only', action='store_true', help='grow the cousins and stop before the loop: a sizing run, never counted (the judge cannot read it)')
args = ap.parse_args()
T0 = time.time()
G = json.load(open(os.path.join(args.root, 'genome.json'), encoding='utf-8'))
TK = json.load(open(os.path.join(args.root, 'tasks', f'{args.dot}.json'), encoding='utf-8'))
assert TK['dot'] == args.dot, 'tasks file is for another dot'
FOOD_BYTES, HELD_BYTES = 24_000_000, 1_000_000
if args.smoke:
    G['grow']['steps'], G['loop']['steps'], G['loop']['rounds'] = 30, 10, 1
    FOOD_BYTES, HELD_BYTES = 400_000, 100_000
    TK['pool'], TK['heldOut'], TK['anchored'] = TK['pool'][:300], TK['heldOut'][:100], TK['anchored'][:300]
os.makedirs(args.out, exist_ok=True)
DEV = 'cuda' if torch.cuda.is_available() else 'cpu'
LOG = open(os.path.join(args.out, 'grow-log.txt'), 'a', buffering=1, encoding='utf-8')
def say(*a):
    s = f'[{time.time() - T0:7.0f}s] ' + ' '.join(str(x) for x in a)
    print(s, flush=True); LOG.write(s + '\n')

# ── the food: a slice of TinyStories, by byte range, hashed so anyone can fetch the same bytes ──
BASE = 'https://huggingface.co/datasets/roneneldan/TinyStories/resolve/main/'
def fetch(name, n):
    req = urllib.request.Request(BASE + name, headers={'Range': f'bytes=0-{n - 1}', 'User-Agent': 'genesis-seed'})
    with urllib.request.urlopen(req, timeout=300) as r: b = r.read()
    return b[:n]
raw = fetch('TinyStoriesV2-GPT4-train.txt', FOOD_BYTES)
rawHeld = fetch('TinyStoriesV2-GPT4-valid.txt', HELD_BYTES)
food = {'train': {'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest()}, 'heldOut': {'bytes': len(rawHeld), 'sha256': hashlib.sha256(rawHeld).hexdigest()}}
clean = lambda b: b.decode('utf-8', 'ignore').replace('<|endoftext|>', '\n')
stories, storiesHeld = clean(raw), clean(rawHeld)
say('food', food)

# ── points: one per character. Characters seen fewer than 50 times are dropped; the sums' characters are always in ──
count = {}
for ch in stories: count[ch] = count.get(ch, 0) + 1
VOCAB = sorted(set(c for c, n in count.items() if n >= 50) | set('0123456789+=\n'))
IDX = {c: i for i, c in enumerate(VOCAB)}
enc = lambda s: [IDX[c] for c in s if c in IDX]
dec = lambda ids: ''.join(VOCAB[i] for i in ids)
storyIds = torch.tensor(enc(stories), dtype=torch.long, device=DEV)
heldIds = torch.tensor(enc(storiesHeld), dtype=torch.long, device=DEV)
say('vocabulary', len(VOCAB), 'characters · stories', storyIds.numel(), 'characters · held out', heldIds.numel())

B = G['body']; CTX, D, H, L = B['context'], B['width'], B['heads'], B['layers']

class Line(nn.Module):            # attention: each position reaches back to the ones before it
    def __init__(s):
        super().__init__(); s.qkv = nn.Linear(D, 3 * D); s.o = nn.Linear(D, D)
    def forward(s, x):
        b, t, c = x.shape
        q, k, v = s.qkv(x).split(c, 2)
        q, k, v = [z.view(b, t, H, c // H).transpose(1, 2) for z in (q, k, v)]
        y = F.scaled_dot_product_attention(q, k, v, is_causal=True)
        return s.o(y.transpose(1, 2).reshape(b, t, c))

class Cube(nn.Module):            # the block: attention, then a small network, each with a way round it
    def __init__(s):
        super().__init__(); s.n1 = nn.LayerNorm(D); s.line = Line(); s.n2 = nn.LayerNorm(D)
        s.net = nn.Sequential(nn.Linear(D, 4 * D), nn.GELU(), nn.Linear(4 * D, D))
    def forward(s, x):
        x = x + s.line(s.n1(x)); return x + s.net(s.n2(x))

class Cell(nn.Module):            # points + positions → cubes → a guess at the next character
    def __init__(s):
        super().__init__()
        s.point = nn.Embedding(len(VOCAB), D); s.where = nn.Embedding(CTX, D)
        s.cubes = nn.ModuleList([Cube() for _ in range(L)]); s.n = nn.LayerNorm(D)
        for mod in s.modules():   # small first weights (GPT's 0.02): the head shares the points, so big points mean wild first guesses
            if isinstance(mod, (nn.Linear, nn.Embedding)): nn.init.normal_(mod.weight, 0.0, 0.02)
            if isinstance(mod, nn.Linear) and mod.bias is not None: nn.init.zeros_(mod.bias)
    def forward(s, ids):
        t = ids.shape[1]
        x = s.point(ids) + s.where(torch.arange(t, device=ids.device))
        for c in s.cubes: x = c(x)
        return s.n(x) @ s.point.weight.T                  # the head shares the points' weights

def weights_hash(m):
    h = hashlib.sha256()
    for k, v in sorted(m.state_dict().items()): h.update(k.encode()); h.update(v.detach().cpu().float().numpy().tobytes())
    return h.hexdigest()

def flat(m):
    return torch.cat([v.detach().float().reshape(-1) for _, v in sorted(m.state_dict().items())])

def moved(before, m):
    """how far a mind rewrote itself: the change in all its weights, as a share of their size before"""
    now = flat(m)
    return round(((now - before).norm() / before.norm()).item(), 6)

# ── one training batch: stories, and sums packed line after line (the skill's share of the rows) ──
def batch(rng, skill_lines, bs):
    rows = []
    n_skill = int(round(bs * G['food']['skillShare'])) if skill_lines else 0
    for _ in range(bs - n_skill):
        i = rng.randrange(0, storyIds.numel() - CTX - 1); rows.append(storyIds[i:i + CTX + 1])
    for _ in range(n_skill):
        # a row of sums starts at a random point, as a row of stories does. Found in practice and sizing (dots 102, 103,
        # 201): rows that always began at a line's first character, with every backwards line exactly ten characters,
        # put each sum at the same places every time; asked with a newline in front, every question sat one place off
        # and the grown cousins answered almost nothing right, however many marked sums they had (0 to 1 of 1,000 at 4,000)
        s = ''
        while len(s) < CTX + 1 + 32: s += rng.choice(skill_lines)
        k = rng.randrange(0, 32)
        rows.append(torch.tensor(enc(s[k:k + CTX + 1]), dtype=torch.long, device=DEV))
    x = torch.stack(rows)
    return x[:, :-1], x[:, 1:]

def train(m, steps, rng, skill_lines, curve=None, lr=None):
    lr = lr or G['grow']['lr']
    opt = torch.optim.AdamW(m.parameters(), lr=lr, weight_decay=0.01)
    scaler = torch.amp.GradScaler('cuda', enabled=DEV == 'cuda')
    m.train()
    for step in range(steps):
        x, y = batch(rng, skill_lines, G['grow']['batch'])
        for g in opt.param_groups: g['lr'] = lr * min(1.0, (step + 1) / 200) * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * step / steps)))
        with torch.autocast(DEV, dtype=torch.float16, enabled=DEV == 'cuda'):
            loss = F.cross_entropy(m(x).float().reshape(-1, len(VOCAB)), y.reshape(-1))
        opt.zero_grad(set_to_none=True); scaler.scale(loss).backward(); scaler.unscale_(opt)
        nn.utils.clip_grad_norm_(m.parameters(), 1.0); scaler.step(opt); scaler.update()
        if curve is not None and (step % 200 == 0 or step == steps - 1): curve.append([step, round(loss.item(), 4)])
    m.eval()

@torch.no_grad()
def bits_per_char(m):
    m.eval(); tot = n = 0
    for i in range(0, min(heldIds.numel() - CTX - 1, 400_000), CTX):
        x = heldIds[i:i + CTX].unsqueeze(0); y = heldIds[i + 1:i + CTX + 1].unsqueeze(0)
        tot += F.cross_entropy(m(x).float().reshape(-1, len(VOCAB)), y.reshape(-1), reduction='sum').item(); n += y.numel()
    return round(tot / n / math.log(2), 4)

@torch.no_grad()
def answer(m, prompts):
    """greedy: each prompt starts a fresh line; up to 5 characters, stopping at a newline"""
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

@torch.no_grad()
def sample(m, seed, n=300, start='Once upon a time'):
    g = torch.Generator(device=DEV).manual_seed(seed); x = torch.tensor([enc(start)], dtype=torch.long, device=DEV)
    for _ in range(n):
        p = F.softmax(m(x[:, -CTX:])[:, -1].float() / 0.8, -1); x = torch.cat([x, torch.multinomial(p, 1, generator=g)], 1)
    return dec(x[0].tolist())

BACKWARDS = G['skill'].get('write') == 'backwards'
WIDE = len(str(2 * G['skill']['max']))
def truth(p):                       # code knows every sum, written as the genome writes it (the kernel's want()):
    a, b = p.rstrip('=').split('+')  # plain "37+58=" → "95" · backwards "37+58=" → "590" (095, units first)
    s = str(int(a) + int(b))
    return s.zfill(WIDE)[::-1] if BACKWARDS else s
def read(r):                        # the same reading as the kernel's read()
    first = (r or '').split('\n')[0]
    return first if first.isdigit() and 1 <= len(first) <= 4 and all(c in '0123456789' for c in first) else None
def vote(replies, quorum):          # the same rule as the kernel's vote()
    n = {}
    for r in replies:
        x = read(r)
        if x is not None: n[x] = n.get(x, 0) + 1
    ans, cnt = None, 0
    for x, c in n.items():          # most-written wins; on a tie the earliest model's answer (dict keeps first-seen order)
        if c > cnt: ans, cnt = x, c
    return ans, cnt, ans is not None and cnt >= quorum

# ── grow the cousins from their dots ──
LAB = TK['labelled']; POOL = TK['pool']; HELD = TK['heldOut']; SEEDS = TK['cousinSeeds']
grown, cells = [], []
for i, seed in enumerate(SEEDS):
    torch.manual_seed(seed); m = Cell().to(DEV); curve = []
    params = sum(p.numel() for p in m.parameters())
    t1 = time.time()
    train(m, G['grow']['steps'], random.Random(seed + 1), LAB, curve)
    say(f'cousin {i}: {G["grow"]["steps"]} steps in {time.time() - t1:.0f}s · first loss {curve[0][1]} · last {curve[-1][1]}')
    bpc = bits_per_char(m)
    grown.append({'cousin': i, 'seed': seed, 'params': params, 'curve': curve, 'bitsPerChar': bpc, 'weights': weights_hash(m),
                  'samples': [sample(m, seed + k) for k in range(3)], 'heldOut': answer(m, HELD)})
    cells.append(m)
    torch.save(m.state_dict(), os.path.join(args.out, f'cell-{i}.pt'))
    say(f'cousin {i} grown: {params} weights · {bpc} bits a character · {sum(r is not None and r.split(chr(10))[0] == truth(p) for p, r in zip(HELD, grown[-1]["heldOut"]))} of {len(HELD)} held-out sums right')

if args.grow_only:                  # a sizing run: how much the grown cousins can do, and nothing else
    json.dump({'v': 'genesis-seed/sizing/1', 'dot': args.dot, 'genome': G, 'vocab': VOCAB, 'food': food, 'grown': grown,
               'seconds': round(time.time() - T0)}, open(os.path.join(args.out, 'sizing.json'), 'w', encoding='utf-8'))
    say('done · grow only · sizing written'); sys.exit(0)

def copy_of(m):
    c = Cell().to(DEV); c.load_state_dict(m.state_dict()); return c

Q, R, S, A = G['loop']['quorum'], G['loop']['rounds'], G['loop']['steps'], G['loop']['anchor']
arms = {}
DIFF = G['loop'].get('differentiate', {'memorySlots': 2})
def diet_of(i):                     # cousin i's own diet: a bootstrap of the marked sums, seeded by its own dot
    r = random.Random(SEEDS[i] * 7 + 1)
    return [r.choice(LAB) for _ in LAB]
def eats(i, k, n):                  # cousin i eats pool sum k of the shared memory when its slot is one of its own
    return (k - i) % n < DIFF['memorySlots']

def self_build(name, models, anchor_on, new_answers=True, clones=False, diff=False):
    rounds = []
    for r in range(1, R + 1):
        rec = {'round': r}
        if new_answers:
            pool = [answer(m, POOL) for m in (models[:1] if clones else models)]
            if clones: pool = pool * len(models)      # one mind five times: the same replies, by construction
            kept, dropped = [], []
            for i, p in enumerate(POOL):
                ans, cnt, ok = vote([pool[k][i] for k in range(len(models))], Q)
                if not ok: continue
                if anchor_on and TK['anchored'][i] and ans != truth(p): dropped.append(i); continue
                kept.append(i)
            rec['pool'] = pool[:1] if clones else pool
            rec['kept'] = kept; rec['droppedByAnchor'] = dropped
            mem = {i: POOL[i] + vote([pool[k][i] for k in range(len(models))], Q)[0] + '\n' for i in kept}
            lines = LAB + [mem[i] for i in kept]
        else:
            mem, lines = {}, LAB
        before = flat(models[0])
        if diff:
            rec['memory'] = []
        for k, m in enumerate(models[:1] if clones else models):
            own = lines
            if diff:
                ate = [mem[i] for i in kept if eats(k, i, len(models))]
                rec['memory'].append(len(ate))
                own = diet_of(k) + ate
            train(m, S, random.Random(SEEDS[k] * 31 + r), own, lr=G['grow']['lr'] * 0.3)
        if clones: models = [models[0]] * len(models)
        rec['weights'] = [weights_hash(m) for m in (models[:1] if clones else models)]
        rec['moved'] = moved(before, models[0])
        rec['heldOut'] = [answer(m, HELD) for m in (models[:1] if clones else models)]
        rounds.append(rec)
        right = sum(read(x) == truth(p) for p, x in zip(HELD, rec['heldOut'][0]))
        say(f'{name} round {r}: kept {len(rec.get("kept", []))} · cousin 0 right on {right} of {len(HELD)} held-out sums')
    return rounds

arms['cousins'] = self_build('cousins', [copy_of(m) for m in cells], False)
arms['clones'] = self_build('clones', [copy_of(cells[0])] * len(cells), False, clones=True)
arms['differentiated'] = self_build('differentiated', [copy_of(m) for m in cells], False, diff=True)
arms['more steps, no new answers'] = self_build('more steps, no new answers', [copy_of(m) for m in cells], False, new_answers=False)

record = {
    'v': 'genesis-seed/record/1', 'dot': args.dot, 'genome': G, 'vocab': VOCAB, 'food': food,
    'machine': {'device': torch.cuda.get_device_name(0) if DEV == 'cuda' else 'cpu', 'torch': torch.__version__, 'python': sys.version.split()[0]},
    'grown': grown, 'arms': arms, 'seconds': round(time.time() - T0),
}
json.dump(record, open(os.path.join(args.out, 'record.json'), 'w', encoding='utf-8'))
say('done · record written', os.path.join(args.out, 'record.json'))
