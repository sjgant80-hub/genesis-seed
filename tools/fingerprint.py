"""fingerprint.py — the trainer's weights fingerprint of a saved cell, worked out WITHOUT PyTorch and without running
the file's pickle: the .pt file is a zip; its pickle is only read opcode by opcode (pickletools, nothing executed) to
learn which raw tensor file belongs to which weight, and the raw float32 bytes are hashed in the trainer's order.

    python -I tools/fingerprint.py cell-0.pt [cell-1.pt ...]      prints one fingerprint per file

The trainer (py/genesis_seed.py, weights_hash) hashes, over the state dict sorted by name: the name, then the
weight's float32 bytes. A saved cell holds exactly those float32 tensors, one storage each, so the same hash comes out.
"""
import hashlib, pickletools, sys, zipfile


class G:          # a reference to a global (a class or function), never imported
    def __init__(s, mod, name): s.mod, s.name = mod, name
class R:          # a call to a global, never made
    def __init__(s, fn, args): s.fn, s.args = fn, args
class P:          # a persistent id: in a torch save, a pointer to one raw storage file
    def __init__(s, pid): s.pid = pid


def read_pickle(data):
    """the object a torch state-dict pickle describes, built from its opcodes with nothing executed"""
    stack, marks, memo = [], [], {}
    def into(d):                                     # the dict a SETITEM fills: a plain dict, or a dict-like global's items
        if isinstance(d, dict): return d
        if not hasattr(d, 'items'): d.items = {}
        return d.items
    def pop_mark():
        i = marks.pop(); items = stack[i:]; del stack[i:]; return items
    for op, arg, _ in pickletools.genops(data):
        n = op.name
        if n in ('PROTO', 'FRAME', 'STOP'): continue
        elif n == 'MARK': marks.append(len(stack))
        elif n in ('EMPTY_DICT',): stack.append({})
        elif n in ('EMPTY_LIST',): stack.append([])
        elif n == 'EMPTY_TUPLE': stack.append(())
        elif n in ('BINUNICODE', 'SHORT_BINUNICODE', 'BINUNICODE8', 'UNICODE', 'BININT', 'BININT1', 'BININT2', 'LONG1', 'BINFLOAT', 'SHORT_BINBYTES', 'BINBYTES'): stack.append(arg)
        elif n == 'NONE': stack.append(None)
        elif n == 'NEWTRUE': stack.append(True)
        elif n == 'NEWFALSE': stack.append(False)
        elif n == 'TUPLE': stack.append(tuple(pop_mark()))
        elif n == 'TUPLE1': stack[-1:] = [tuple(stack[-1:])]
        elif n == 'TUPLE2': stack[-2:] = [tuple(stack[-2:])]
        elif n == 'TUPLE3': stack[-3:] = [tuple(stack[-3:])]
        elif n == 'GLOBAL': mod, name = arg.split(' ', 1); stack.append(G(mod, name))
        elif n == 'STACK_GLOBAL': name = stack.pop(); mod = stack.pop(); stack.append(G(mod, name))
        elif n == 'BINPERSID': stack.append(P(stack.pop()))
        elif n == 'REDUCE': args = stack.pop(); fn = stack.pop(); stack.append(R(fn, args))
        elif n == 'NEWOBJ': args = stack.pop(); cls = stack.pop(); stack.append(R(cls, args))
        elif n == 'BUILD': stack.pop()                       # state set on an object: not needed for the tensors
        elif n == 'SETITEM': v = stack.pop(); k = stack.pop(); into(stack[-1])[k] = v
        elif n == 'SETITEMS':
            items = pop_mark(); target = into(stack[-1])
            for i in range(0, len(items), 2): target[items[i]] = items[i + 1]
        elif n == 'APPENDS': items = pop_mark(); stack[-1].extend(items) if isinstance(stack[-1], list) else None
        elif n in ('BINPUT', 'LONG_BINPUT'): memo[arg] = stack[-1]
        elif n == 'MEMOIZE': memo[len(memo)] = stack[-1]
        elif n in ('BINGET', 'LONG_BINGET'): stack.append(memo[arg])
        else: raise SystemExit(f'an opcode this reader does not know: {n}')
    return stack[-1]


def fingerprint(path):
    with zipfile.ZipFile(path) as z:
        names = z.namelist(); root = names[0].split('/')[0]
        obj = read_pickle(z.read(f'{root}/data.pkl'))
        sd = obj if isinstance(obj, dict) else getattr(obj, 'items', {})
        h, total = hashlib.sha256(), 0
        for key in sorted(sd):
            t = sd[key]
            if not (isinstance(t, R) and isinstance(t.fn, G) and t.fn.name == '_rebuild_tensor_v2'):
                raise SystemExit(f'{key}: not a plain tensor')
            pid, offset, size = t.args[0], t.args[1], t.args[2]
            _, stype, skey, _loc, numel = pid.pid
            if stype.name != 'FloatStorage' and not (isinstance(stype, G) and stype.name == 'FloatStorage'):
                raise SystemExit(f'{key}: not float32 ({stype.name})')
            n = 1
            for d in size: n *= d
            if offset != 0 or n != numel: raise SystemExit(f'{key}: a view into a larger storage, which this reader does not take')
            raw = z.read(f'{root}/data/{skey}')
            if len(raw) != 4 * n: raise SystemExit(f'{key}: {len(raw)} bytes, not {4 * n}')
            h.update(key.encode()); h.update(raw); total += n
        return h.hexdigest(), total


if __name__ == '__main__':
    for p in sys.argv[1:]:
        fp, n = fingerprint(p)
        print(p, fp, n)
