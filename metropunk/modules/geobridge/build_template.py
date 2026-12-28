"""Recreate the G9.1 template from the approved, unmodified Edge v1.6 HTML."""
import argparse
import base64
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent

def build(source, output):
    patch = json.loads((HERE / 'template_patch.json').read_text(encoding='utf-8'))
    data = Path(source).read_bytes()
    if hashlib.sha256(data).hexdigest() != patch['base_sha256']:
        raise ValueError('Source is not the approved Edge v1.6 HTML; see README.md')
    chunks = []
    end = 0
    for edit in patch['edits']:
        start, stop = edit['start'], edit['end']
        if not end <= start <= stop <= len(data):
            raise ValueError('Invalid patch ranges')
        replacement = edit['text'].encode('utf-8') if 'text' in edit else base64.b64decode(edit['base64'], validate=True)
        chunks.extend((data[end:start], replacement))
        end = stop
    chunks.append(data[end:])
    result = b''.join(chunks)
    if hashlib.sha256(result).hexdigest() != patch['template_sha256']:
        raise ValueError('Template digest mismatch')
    Path(output).write_bytes(result)
    return patch['template_sha256']

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('edge_html', type=Path)
    p.add_argument('--output', type=Path, default=HERE/'MetroPunk_G63.html')
    args = p.parse_args()
    print(build(args.edge_html, args.output))
