#!/usr/bin/env python3
"""Valide les fichiers data/days/*.json et régénère data/index.json.

Usage : python tools/build_index.py
Code de sortie 1 si une séance est invalide (rien n'est écrit dans ce cas).
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DAYS = ROOT / "data" / "days"
QTYPES = {"mcq", "tf", "fill", "short"}
errors = []


def err(f, msg):
    errors.append(f"{f}: {msg}")


def check_questions(f, where, qs):
    if not isinstance(qs, list):
        err(f, f"{where}: doit être une liste")
        return
    for i, q in enumerate(qs, 1):
        w = f"{where}[{i}]"
        t = q.get("type")
        if t not in QTYPES:
            err(f, f"{w}: type invalide {t!r} (attendu : {sorted(QTYPES)})")
            continue
        if not q.get("q"):
            err(f, f"{w}: champ 'q' manquant")
        if t == "mcq":
            o = q.get("options")
            a = q.get("answer")
            if not (isinstance(o, list) and len(o) >= 2):
                err(f, f"{w}: 'options' doit être une liste d'au moins 2 éléments")
            elif not (isinstance(a, int) and 0 <= a < len(o)):
                err(f, f"{w}: 'answer' doit être l'index (0..{len(o)-1}) de la bonne option")
        elif t == "tf":
            if not isinstance(q.get("answer"), bool):
                err(f, f"{w}: 'answer' doit être true ou false")
        elif t == "fill":
            a = q.get("answer")
            if not (isinstance(a, str) and a) and not (isinstance(a, list) and a and all(isinstance(x, str) and x for x in a)):
                err(f, f"{w}: 'answer' doit être une chaîne ou une liste de chaînes non vides")
        elif t == "short":
            if not q.get("answer"):
                err(f, f"{w}: 'answer' manquant")


# mots déjà vus (pour détecter les doublons)
seen = {}
for p in sorted(DAYS.glob("*.json")):
    try:
        for v in json.loads(p.read_text(encoding="utf-8")).get("vocab", []):
            seen.setdefault(v.get("word", "").strip().lower(), set()).add(p.name)
    except Exception:
        pass

STRICT_FROM = "2026-12-09"  # à partir de cette date : 20 mots, niveaux, pas de doublons

index = []
for p in sorted(DAYS.glob("*.json")):
    f = p.name
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}\.json", f):
        err(f, "nom de fichier attendu : AAAA-MM-JJ.json")
        continue
    try:
        d = json.loads(p.read_text(encoding="utf-8"))
    except Exception as e:
        err(f, f"JSON invalide : {e}")
        continue
    date = f[:-5]
    if d.get("date") != date:
        err(f, f"'date' doit valoir {date!r}")
    for k in ("theme",):
        if not d.get(k):
            err(f, f"champ '{k}' manquant")
    vocab = d.get("vocab", [])
    for i, v in enumerate(vocab, 1):
        for k in ("word", "fr", "example"):
            if not v.get(k):
                err(f, f"vocab[{i}]: champ '{k}' manquant")
    if date >= STRICT_FROM:
        if len(vocab) != 20:
            err(f, f"vocab doit contenir exactement 20 entrées (actuellement {len(vocab)})")
        for i, v in enumerate(vocab, 1):
            if v.get("level") not in ("courant", "avancé"):
                err(f, f"vocab[{i}]: 'level' doit valoir 'courant' ou 'avancé'")
            if not v.get("ipa"):
                err(f, f"vocab[{i}]: 'ipa' manquant")
            others = seen.get(v.get("word", "").strip().lower(), set()) - {f}
            if others:
                err(f, f"vocab[{i}] '{v.get('word')}' déjà vu dans {sorted(others)}")
        n_adv = sum(1 for v in vocab if v.get("level") == "avancé")
        if vocab and not (5 <= n_adv <= 9):
            err(f, f"{n_adv} mots 'avancé' : il en faut entre 6 et 8")
    if "review" in d:
        check_questions(f, "review.questions", d["review"].get("questions", []))
    if "reading" in d:
        r = d["reading"]
        if not r.get("text"):
            err(f, "reading.text manquant")
        check_questions(f, "reading.questions", r.get("questions", []))
        g = r.get("glossary", {})
        if not isinstance(g, dict):
            err(f, "reading.glossary doit être un objet {mot: définition}")
    if "grammar" in d:
        check_questions(f, "grammar.exercises", d["grammar"].get("exercises", []))
    if "production" in d:
        pr = d["production"]
        if pr.get("type") not in ("translate", "write", "speak"):
            err(f, "production.type doit être translate, write ou speak")
        for i, it in enumerate(pr.get("items", []), 1):
            if not it.get("prompt") or not it.get("model"):
                err(f, f"production.items[{i}]: 'prompt' et 'model' requis")
    index.append({
        "date": date,
        "title": d.get("title", ""),
        "theme": d.get("theme", ""),
        "pronunciation": d.get("pronunciation_focus", ""),
    })

if errors:
    print("ERREURS :")
    print("\n".join(" - " + e for e in errors))
    sys.exit(1)

(ROOT / "data" / "index.json").write_text(
    json.dumps({"days": index}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"OK : {len(index)} séance(s), data/index.json régénéré.")
