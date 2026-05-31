# Boids Simulator

Salut ! Je m'appelle Charlie, et voici mon petit projet de simulation de nuées d'oiseaux et de bancs de poissons. 

## Présentation

Ce dépôt contient une simulation de boids simple (oiseaux simulés) écrite en JavaScript.

## Comment lancer

1. Ouvrir `index.html` dans votre navigateur (double-clic ou via un serveur local).
2. Aucun build nécessaire — tout tourne en natif avec du JavaScript et du HTML.

Si vous voulez lancer un petit serveur local (recommandé pour éviter les restrictions de fichiers) :

```bash
# avec Python 3
python3 -m http.server 8000

# puis ouvrez http://localhost:8000
```

## Usage

- Ajustez les paramètres dans `boids.js` pour changer le nombre d'agents, les vitesses, et les rayons d'interaction.
- Cliquez/glissez la souris sur la zone pour interagir (selon les contrôles implémentés).

## Détails techniques

- Langage : JavaScript (vanilla)
- Fichiers principaux : `boids.js`, `index.html`, `style.css`
- Approche : mise à jour par frame, règles simples d'alignement, cohésion et séparation.

## Contributions

Toutes contributions sont les bienvenues — issues, idées d'amélioration, et PR petites ou grandes. Si tu veux proposer une fonctionnalité (obstacles, comportements supplémentaires, optimisation), ouvre simplement une issue.

## Licence

Utilise ce code comme bon te semble — je n'ai rien de particulier à protéger ici. Si tu veux réutiliser, mentionne l'origine, ça fait toujours plaisir.

---
