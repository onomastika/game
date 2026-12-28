#!/usr/bin/env python3
"""Byte-preserving unpack/rebuild of the approved MetroPunk Edge v1.6 HTML.
Python 3.9+ standard library only; no game execution, downloads or in-place writes.
This is a pinned forensic extractor, not a general HTML parser or build pipeline.
"""
import argparse
import base64
import hashlib
import json
import re
import tempfile
from pathlib import Path

SOURCE_COMMIT = "af4aa229de8b1a12f751ef1a7188cc335bda1e02"
SOURCE_PATH = "metropunk/integration/v0.9.6/index.html"
SOURCE_SIZE = 7015124
SOURCE_SHA256 = "98fb76a5d16084d13b2d83c50be3d62f9b54284fd0363b81724515a2ea316b19"
SOURCE_GIT_BLOB = "39505bdcb03bbd49ebb433bfc4ec5fcdf64ec4e8"

BLOCK = re.compile(rb"<(script|style)\b([^>]*)>(.*?)</\1\s*>", re.I | re.S)
IMAGE = re.compile(rb"data:(image/[\w.+-]+);base64,([\w+/=]+)")
PREFIX = b"@@METROPUNK_B3_"
SHELL = "shell.html.template"
MANIFEST = "manifest.json"
SCRIPT_NAMES = ("line-preview", "metroEngine", "interface", "hud-layout-init",
                "phone-interface", "service-worker-registration")
STYLE_NAMES = ("base", "compact", "line-preview", "speed-control", "preview-layout",
               "map-controls", "viewport-base", "hud-layout-fix", "viewport-lock",
               "desktop-visibility", "mobileStyle")
IMAGE_NAMES = ("phaser-service-01", "phaser-white", "phaser-service-03",
               "legacy", "db", "f11", "new10", "birch", "street", "soil",
               "room3", "room4", "room5", "guest", "person",
               *(f"stone{i}" for i in range(12)), "micro77", "rest76")


def require(ok, message):
    if not ok:
        raise ValueError(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def git_blob(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()


def fingerprint(data):
    return {"bytes": len(data), "sha256": sha(data)}


def check_source(data):
    require(len(data) == SOURCE_SIZE and sha(data) == SOURCE_SHA256
            and git_blob(data) == SOURCE_GIT_BLOB,
            "Input/rebuilt bytes are not the pinned Edge v1.6 Git blob")


def token(kind, i):
    return PREFIX + f"{kind}_{i:02d}@@".encode("ascii")


def replace_once(data, key, value):
    require(data.count(key) == 1, f"Expected exactly one placeholder: {key!r}")
    return data.replace(key, value, 1)


def manifest_bytes(manifest):
    return (json.dumps(manifest, ensure_ascii=True, indent=2) + "\n").encode("ascii")


def extract(data):
    """Return in-memory file map and manifest; preserve tags and all gaps verbatim."""
    check_source(data)
    require(PREFIX not in data, "Placeholder prefix collides with input")
    matches = list(BLOCK.finditer(data))
    require(sum(m[1].lower() == b"script" for m in matches) == len(SCRIPT_NAMES)
            and sum(m[1].lower() == b"style" for m in matches) == len(STYLE_NAMES),
            "Unexpected script/style structure")
    files, blocks, images = {}, [], []
    pieces, cursor, si, ci = [], 0, 0, 0
    for i, m in enumerate(matches, 1):
        kind = m[1].lower().decode("ascii")
        is_script = kind == "script"
        name = SCRIPT_NAMES[si] if is_script else STYLE_NAMES[ci]
        si += is_script
        ci += not is_script
        body = m[3]
        path = f"blocks/{i:02d}-{name}." + ("js" if is_script else "css")
        if name == "metroEngine":
            require(m[2] == b' type="text/plain" id="metroEngine"', "Wrong engine tag")
            path += ".template"
            found = list(IMAGE.finditer(body))
            require(len(found) == len(IMAGE_NAMES), "Unexpected data:image count")
            chunks, offset = [], 0
            for j, im in enumerate(found, 1):
                mime = im[1].decode("ascii")
                suffix = {"image/png": "png", "image/webp": "webp"}.get(mime)
                require(suffix is not None, f"Unexpected image MIME type: {mime}")
                raw = base64.b64decode(im[2], validate=True)
                require(base64.b64encode(raw) == im[2], "Noncanonical base64")
                apath = f"assets/{j:02d}-{IMAGE_NAMES[j-1]}.{suffix}"
                files[apath] = raw
                key = token("IMAGE", j)
                chunks.extend((body[offset:im.start()], key))
                offset = im.end()
                images.append({"path": apath, "token": key.decode(),
                               "mime": mime, "source_offset": m.start(3) + im.start(),
                               "source_uri": fingerprint(im[0]), **fingerprint(raw)})
            chunks.append(body[offset:])
            content = b"".join(chunks)
        else:
            content = body
            require(not IMAGE.search(body), "Unexpected image outside engine")
        files[path] = content
        key = token("BLOCK", i)
        pieces.extend((data[cursor:m.start(3)], key))
        cursor = m.end(3)
        blocks.append({"path": path, "token": key.decode(), "kind": kind,
                       "tag_attributes": m[2].decode("ascii"),
                       "source_offset": m.start(3), "source_body": fingerprint(body),
                       **fingerprint(content)})
    pieces.append(data[cursor:])
    shell = b"".join(pieces)
    require(len(images) == len(IMAGE_NAMES) and not IMAGE.search(shell),
            "Image outside engine or missing engine")
    files[SHELL] = shell
    manifest = {"format": "metropunk-edge-byte-roundtrip-v1",
                "source": {"commit": SOURCE_COMMIT, "path": SOURCE_PATH,
                           "bytes": SOURCE_SIZE, "sha256": SOURCE_SHA256,
                           "git_blob": SOURCE_GIT_BLOB},
                "shell": {"path": SHELL, **fingerprint(shell)},
                "blocks": blocks, "images": images}
    files[MANIFEST] = manifest_bytes(manifest)
    return files, manifest


def safe_read(root, path):
    rel = Path(path)
    require(not rel.is_absolute() and ".." not in rel.parts and rel.parts,
            f"Invalid relative path: {path}")
    file = root / rel
    require(file.resolve().is_relative_to(root.resolve()) and file.is_file(),
            f"Missing or out-of-tree file: {path}")
    return file.read_bytes()


def checked_read(root, entry):
    data = safe_read(root, entry["path"])
    require(fingerprint(data) == {"bytes": entry["bytes"], "sha256": entry["sha256"]},
            f"Changed file: {entry['path']}")
    return data


def assemble(root):
    """Strictly reconstruct approved bytes; changed parts are not accepted in B3."""
    manifest = json.loads(safe_read(root, MANIFEST))
    require(manifest["format"] == "metropunk-edge-byte-roundtrip-v1", "Unknown format")
    require(manifest["source"] == {"commit": SOURCE_COMMIT, "path": SOURCE_PATH,
                                   "bytes": SOURCE_SIZE, "sha256": SOURCE_SHA256,
                                   "git_blob": SOURCE_GIT_BLOB}, "Manifest source mismatch")
    require(manifest["shell"]["path"] == SHELL
            and len(manifest["blocks"]) == len(SCRIPT_NAMES) + len(STYLE_NAMES)
            and len(manifest["images"]) == len(IMAGE_NAMES), "Manifest structure mismatch")
    shell = checked_read(root, manifest["shell"])
    uri_values = []
    for i, entry in enumerate(manifest["images"], 1):
        key = token("IMAGE", i)
        require(entry["token"] == key.decode(), "Image token mismatch")
        raw = checked_read(root, entry)
        uri = b"data:" + entry["mime"].encode("ascii") + b";base64," + base64.b64encode(raw)
        require(fingerprint(uri) == entry["source_uri"], "Image URI mismatch")
        uri_values.append((key, uri))
    for i, entry in enumerate(manifest["blocks"], 1):
        key = token("BLOCK", i)
        require(entry["token"] == key.decode(), "Block token mismatch")
        body = checked_read(root, entry)
        if entry["path"].endswith("-metroEngine.js.template"):
            for ikey, uri in uri_values:
                body = replace_once(body, ikey, uri)
        require(fingerprint(body) == entry["source_body"], f"Body mismatch: {entry['path']}")
        shell = replace_once(shell, key, body)
    require(PREFIX not in shell, "Unresolved placeholders")
    check_source(shell)
    # Also verify exact manifest layout incl. offsets and reject altered metadata.
    _, canonical = extract(shell)
    require(manifest == canonical, "Manifest is not canonical")
    return shell


def unpack(source, dest):
    files, manifest = extract(source.read_bytes())
    require(not dest.exists(), f"Output already exists: {dest}")
    dest.mkdir(parents=True)
    for path, data in files.items():
        out = dest / path
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(data)
    return manifest


def rebuild(root, out):
    data = assemble(root)
    require(not out.exists(), f"Output already exists: {out}")
    with out.open("xb") as target:
        target.write(data)
    return data


def selftest(source):
    original = source.read_bytes()
    check_source(original)
    results = {}
    def rejected(name, fn):
        try:
            fn()
        except (ValueError, OSError):
            results[name] = "PASS: rejected"
        else:
            raise AssertionError(f"{name}: should reject")
    with tempfile.TemporaryDirectory(prefix="metropunk-b3-") as td:
        root = Path(td) / "unpacked"
        manifest = unpack(source, root)
        rebuilt = rebuild(root, Path(td) / "rebuilt.html")
        require(rebuilt == original, "Round-trip bytes differ")
        results["roundtrip"] = "PASS: every byte identical"
        rejected("wrong_input", lambda: extract(original + b"\n"))
        rejected("existing_output", lambda: rebuild(root, Path(td) / "rebuilt.html"))
        rejected("existing_unpack_directory", lambda: unpack(source, root))
        for name, path in (("modified_shell", SHELL),
                           ("modified_script", next(e["path"] for e in manifest["blocks"] if e["kind"] == "script")),
                           ("modified_image", manifest["images"][3]["path"])):
            p = root / path
            before = p.read_bytes()
            p.write_bytes(before + b"x")
            rejected(name, lambda: assemble(root))
            p.write_bytes(before)
        p = root / manifest["images"][-1]["path"]
        raw = p.read_bytes()
        p.unlink()
        rejected("missing_image", lambda: assemble(root))
        p.write_bytes(raw)
        p = root / MANIFEST
        before = p.read_bytes()
        manifest["blocks"][0]["source_offset"] += 1
        p.write_bytes(manifest_bytes(manifest))
        rejected("changed_manifest", lambda: assemble(root))
        p.write_bytes(before)
        require(assemble(root) == original, "Restore failed")
        results["restored"] = "PASS: every byte identical"
    return results


def main():
    p = argparse.ArgumentParser(description=__doc__)
    subs = p.add_subparsers(dest="command", required=True)
    u = subs.add_parser("unpack")
    u.add_argument("source", type=Path)
    u.add_argument("directory", type=Path)
    r = subs.add_parser("rebuild")
    r.add_argument("directory", type=Path)
    r.add_argument("output", type=Path)
    v = subs.add_parser("selftest")
    v.add_argument("source", type=Path)
    a = p.parse_args()
    try:
        if a.command == "unpack":
            m = unpack(a.source, a.directory)
            print(json.dumps({"blocks": len(m["blocks"]), "images": len(m["images"]),
                              "git_blob": SOURCE_GIT_BLOB}, indent=2))
        elif a.command == "rebuild":
            data = rebuild(a.directory, a.output)
            print(json.dumps({**fingerprint(data), "git_blob": git_blob(data)}, indent=2))
        else:
            print(json.dumps(selftest(a.source), indent=2))
    except (ValueError, OSError, KeyError, TypeError) as exc:
        p.exit(1, f"B3 refused: {exc}\n")


if __name__ == "__main__":
    main()
