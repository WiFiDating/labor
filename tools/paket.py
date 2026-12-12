#!/usr/bin/env python3
"""Baut paket/manifest.json (Prüfsumme je Datei) und kopiert das Faden-Spiel in das Paket.
Aufruf: python3 tools/paket.py   (läuft auch automatisch per GitHub Action)"""
import hashlib, json, os, shutil, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, 'paket')
meta = json.load(open(os.path.join(P, 'paket.json'), encoding='utf-8'))
# Faden-Spiel: eine Quelle (spiel/), im Paket als Kopie
dst = os.path.join(P, 'spiel')
shutil.rmtree(dst, ignore_errors=True)
shutil.copytree(os.path.join(ROOT, 'spiel'), dst)
files = []
for d, _, fs in os.walk(P):
    for f in sorted(fs):
        full = os.path.join(d, f); rel = os.path.relpath(full, P).replace(os.sep, '/')
        if rel in ('manifest.json', 'paket.json'): continue
        b = open(full, 'rb').read()
        files.append({'p': rel, 'sha': hashlib.sha256(b).hexdigest(), 'n': len(b)})
files.sort(key=lambda x: x['p'])
out = {'version': meta['version'], 'stand': meta['stand'], 'notiz': meta['notiz'], 'files': files}
open(os.path.join(P, 'manifest.json'), 'w', encoding='utf-8').write(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
print('manifest', meta['version'], len(files), 'Dateien')
