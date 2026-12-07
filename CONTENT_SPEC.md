# Format des séances (pour la routine quotidienne)

Chaque jour, créer **un seul fichier** `data/days/AAAA-MM-JJ.json` (date NZ, `TZ=Pacific/Auckland date +%Y-%m-%d`),
puis lancer `python tools/build_index.py` : il valide le fichier et régénère `data/index.json`.
**Ne jamais modifier les fichiers HTML/JS/CSS** : le site s'adapte tout seul aux nouveaux JSON.
Si le script signale des erreurs, corriger le JSON et relancer jusqu'à « OK ».

Langue : explications en français, contenu à étudier en anglais standard (pas de mots māori, pas d'argot kiwi).
Le texte des champs `*_html` accepte du HTML simple (`<p> <b> <i> <ul> <li>`). Les autres champs sont du texte brut.

## Squelette

```json
{
  "date": "2026-12-08",
  "title": "Titre court de la séance",
  "theme": "Thème du jour (ex. Entretien d'embauche)",
  "pronunciation_focus": "Le son du jour (ex. th /θ/ et /ð/)",

  "review": {
    "intro": "Phrase d'intro (ex. 5 questions sur hier).",
    "questions": [ /* questions, voir types ci-dessous */ ]
  },

  "vocab": [
    { "word": "deadline", "ipa": "/ˈdedlaɪn/", "fr": "date limite", "example": "The deadline is next Friday.", "level": "courant" },
    { "word": "scrutinise", "ipa": "/ˈskruːtənaɪz/", "fr": "examiner minutieusement", "example": "The auditors scrutinised every invoice.", "level": "avancé" }
  ],
  "vocab_note": "Optionnel : une ligne sur un faux-ami ou un piège.",

  "pronunciation": {
    "title": "Le son /θ/ (think)",
    "explanation_html": "<p>Comment produire le son, en français, en comparant au français.</p>",
    "french_pitfall": "L'erreur typique des francophones.",
    "pairs": [ { "a": "think", "a_ipa": "/θɪŋk/", "b": "sink", "b_ipa": "/sɪŋk/" } ],
    "words": [ { "word": "three", "ipa": "/θriː/" } ],
    "sentences": [ { "text": "I think they're three thousand.", "note": "Optionnel : accent / liaison." } ],
    "tongue_twister": { "text": "…", "tip": "Optionnel" },
    "protocol_html": "<p>Enregistre-toi, compare avec Cambridge Dictionary…</p>"
  },

  "reading": {
    "title": "Titre du texte",
    "text": "Paragraphe 1.\n\nParagraphe 2.",
    "glossary": {
      "mot ou expression": "traduction / définition courte en français",
      "other": { "ipa": "/ˈʌðə/", "fr": "autre", "en": "optionnel : définition anglaise simple" }
    },
    "questions": [ /* 4 à 5 questions */ ]
  },

  "grammar": {
    "title": "Point de grammaire",
    "explanation_html": "<p>Explication courte en français…</p>",
    "exercises": [ /* 6 questions */ ]
  },

  "production": {
    "type": "translate",
    "intro": "Consigne en français.",
    "checklist": ["Optionnel : points à inclure (pour type write)"],
    "seconds": 60,
    "items": [ { "prompt": "Phrase ou situation en français", "model": "Modèle en anglais" } ]
  }
}
```

Toutes les sections sont optionnelles, mais en pratique toutes doivent être présentes
(`review`, `vocab`, `pronunciation`, `reading`, `grammar`, `production`).
Pour `vocab` : **exactement 20 entrées** par jour, qui mélangent :
- **12 à 14 mots/expressions « courants »** (`"level": "courant"`) : de vrais mots et expressions qu'on entend ou lit réellement tous les jours
  (conversation, travail, commerces, e-mails, médias) : mots fréquents, phrasal verbs usuels, collocations, expressions idiomatiques courantes
  (ex. *run out of*, *catch up*, *sort out*, *get back to someone*, *it's up to you*) ;
- **6 à 8 mots plus complexes** (`"level": "avancé"`, niveau B2-C1) mais réellement utilisés (presse, réunions, e-mails pro) :
  pas de mots rares, archaïques ou purement littéraires.
Chaque entrée a **exactement** `word`, `ipa` (avec ˈ avant la syllabe accentuée), `fr` (courte), `example` (UNE phrase naturelle), `level`.
La plupart des mots tournent autour du thème du jour ; quelques mots très fréquents hors thème sont bienvenus.
Ce vocabulaire alimente aussi la page `vocab.html` : ne jamais répéter un mot déjà présent dans un autre fichier de `data/days/`
(le script de validation le vérifie).

## Types de questions (`review.questions`, `reading.questions`, `grammar.exercises`)

| type | champs | correction |
|---|---|---|
| `mcq` | `q`, `options` (liste), `answer` (**index** de la bonne option, à partir de 0), `explanation` | automatique, au clic |
| `tf` | `q`, `answer` (`true`/`false`), `explanation` | automatique, au clic |
| `fill` | `q` (avec `______`), `answer` (chaîne **ou liste de variantes acceptées**), `explanation` | automatique ; l'utilisateur tape la réponse |
| `short` | `q`, `answer` (réponse type), `explanation` | réponse libre : le corrigé s'affiche à la demande |

Règles pour `fill` :
- la réponse attendue est UNIQUEMENT ce qui remplit le blanc (ex. `["have worked", "'ve worked"]`) ;
- lister toutes les variantes valables (contractions, formes équivalentes) ; la casse et la ponctuation sont ignorées ;
- pour « corrige la phrase », demander de réécrire la phrase entière et lister les variantes de phrase complète ;
- utiliser l'apostrophe droite `'` dans les réponses.

## Texte de lecture et glossaire

- 120 à 160 mots, niveau B1-B2, qui réutilise le vocabulaire du jour.
- Chaque mot est cliquable sur le site. Les mots présents dans `glossary` sont soulignés et affichent leur traduction.
- Mettre dans `glossary` **tous** les mots susceptibles d'être inconnus d'un B1-B2 (en plus des mots de vocabulaire du jour),
  y compris les expressions de plusieurs mots (clé = l'expression exacte, ex. `"turn down"`). Ajouter `ipa` pour les mots
  difficiles à prononcer. Ajouter aussi les formes fléchies utilisées dans le texte (ex. `"deadlines"`).
- Les autres mots affichent un lien vers le dictionnaire Cambridge.

## Prononciation

Un seul point par jour, différent des jours précédents (regarder `pronunciation_focus` dans `data/index.json`).
Les boutons 🔊 / 🐢 du site utilisent la synthèse vocale du navigateur : ne rien faire de spécial pour l'audio.
