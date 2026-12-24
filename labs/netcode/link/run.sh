timeout 100 node "$(dirname "$0")/lab.cjs" "$@" 2>&1 | cut -c1-700 | head -5 | python3 -c "
import sys,json
for l in sys.stdin:
    try: d=json.loads(l)
    except Exception: print(l.strip()); continue
    if 'peers' not in d: print(d); continue
    print(d['bin'],'inorder' if d['order'] else 'reorder','p',d['peers'],'loss',d['loss'],'delay',d['delay'],'jit',d['jitter'],'x',d['burst'],d['mode'],'cpu',d['cpuPct'],'UP',d['up']['pps'],d['up']['kBps'],'DOWN',d['down']['pps'],d['down']['kBps'],'arr',d['arrived'],'gap99',d['gapMs']['p99'],d['gapMs']['max'],d['closed'])"
