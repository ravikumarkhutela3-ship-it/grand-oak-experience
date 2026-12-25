"""Shrinks cars.glb after exporting it from Blender: 16-bit positions, 8-bit normals (KHR_mesh_quantization).

    python blender/pack_cars.py exported.glb src/assets/cars.glb
"""
import json, struct, sys
from array import array

src, dst = sys.argv[1:3]
raw = open(src, 'rb').read()
n = struct.unpack('<I', raw[12:16])[0]
doc, blob = json.loads(raw[20:20 + n]), raw[28 + n:]
SCALE = 3.0
out, views, accs = bytearray(), [], []


def read(i, kind):
    a = doc['accessors'][i]
    v = doc['bufferViews'][a['bufferView']]
    size = {'VEC3': 3, 'SCALAR': 1}[a['type']] * a['count']
    start = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    d = array(kind)
    d.frombytes(blob[start:start + size * d.itemsize])
    return a, d


def add(data, target, stride=None, **acc):
    while len(out) % 4: out.append(0)
    view = dict(buffer=0, byteOffset=len(out), byteLength=len(data), target=target)
    if stride: view['byteStride'] = stride
    out.extend(data); views.append(view)
    accs.append(dict(bufferView=len(views) - 1, **acc))
    return len(accs) - 1


for mesh in doc['meshes']:
    for p in mesh['primitives']:
        a, pos = read(p['attributes']['POSITION'], 'f')
        _, nor = read(p['attributes']['NORMAL'], 'f')
        ia = doc['accessors'][p['indices']]
        _, idx = read(p['indices'], {5121: 'B', 5123: 'H', 5125: 'I'}[ia['componentType']])
        q, m = array('h'), array('b')
        for i in range(a['count']):
            q.extend([*(round(c / SCALE * 32767) for c in pos[i * 3:i * 3 + 3]), 0])
            m.extend([*(round(max(-1, min(1, c)) * 127) for c in nor[i * 3:i * 3 + 3]), 0])
        lo = [min(q[k::4]) for k in range(3)]
        hi = [max(q[k::4]) for k in range(3)]
        p['attributes'] = {
            'POSITION': add(q.tobytes(), 34962, 8, componentType=5122, normalized=True, count=a['count'], type='VEC3', min=lo, max=hi),
            'NORMAL': add(m.tobytes(), 34962, 4, componentType=5120, normalized=True, count=a['count'], type='VEC3'),
        }
        p['indices'] = add(idx.tobytes(), 34963, componentType=ia['componentType'], count=ia['count'], type='SCALAR')

for node in doc['nodes']:
    node.pop('translation', None)
    node['scale'] = [SCALE] * 3
while len(out) % 4: out.append(0)
doc.update(accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(out))])
doc['extensionsUsed'] = doc['extensionsRequired'] = ['KHR_mesh_quantization']
head = json.dumps(doc, separators=(',', ':')).encode()
head += b' ' * (-len(head) % 4)
with open(dst, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(head) + len(out)))
    f.write(struct.pack('<I4s', len(head), b'JSON') + head + struct.pack('<I4s', len(out), b'BIN\0') + out)
