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
sp = os.path.join(dst, 'index.html'); sh = open(sp, encoding='utf-8').read()
a = sh.index('<p class="sub" style="text-align:center;margin-top:18px">'); b = sh.index('</p>', a) + 4
sh = sh[:a] + '<p class="sub" style="text-align:center;margin-top:18px"><a href="../index.html">← Zurück zur Startseite</a></p>' + sh[b:]
open(sp, 'w', encoding='utf-8').write(sh)
# Labor-Simulation (Radar, Chat, Zone, Spiel) als Kopie im Paket; Google-Schrift entfernt (Hülle blockiert fremde Adressen)
lab = os.path.join(P, 'labor'); shutil.rmtree(lab, ignore_errors=True); os.makedirs(lab)
for f in ('world.js', 'phone.js', 'spiel.js', 'echt.js', 'maestro.js', 'lab.js', 'labor.css', 'messdaten.html'):
    t = open(os.path.join(ROOT, f), encoding='utf-8').read()
    if f == 'lab.js': t = t.replace('href="spiel/index.html"', 'href="../spiel/index.html"')
    open(os.path.join(lab, f), 'w', encoding='utf-8').write(t)
h = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
h = '\n'.join(l for l in h.split('\n') if 'fonts.googleapis.com' not in l)
open(os.path.join(lab, 'index.html'), 'w', encoding='utf-8').write(h)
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
