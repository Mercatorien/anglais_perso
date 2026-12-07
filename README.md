# Anglais perso

Site de révision d'anglais (GitHub Pages) : une séance par jour, vocabulaire cumulé, frise des temps.

- `index.html` : liste des jours · `day.html?d=AAAA-MM-JJ` : une séance
- `vocab.html` : tout le vocabulaire (avec masquage des traductions) · `tenses.html` : les temps
- `data/days/*.json` : le contenu de chaque jour (généré chaque matin) · `CONTENT_SPEC.md` : format des fichiers
- `python tools/build_index.py` : valide les JSON et régénère `data/index.json`
- `daily/` : archive des anciens PDF
