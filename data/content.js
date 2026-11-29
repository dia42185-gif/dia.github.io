/* ==========================================================================
   CONTENU DU SITE : le seul fichier à modifier pour ajouter ou changer
   une information. Le portfolio (index.html) et le CV (cv.html) lisent
   tous les deux ce fichier.

   Comment ajouter :
   - une expérience   → copier un objet dans `experiences`
   - un projet        → copier un objet dans `projects`
   - une compétence   → ajouter un texte dans la liste `items` d'un groupe
                        (ou un nouveau groupe dans `skills`)
   - une formation    → copier un objet dans `education`
   - une langue       → copier un objet dans `languages`
   - une certification → voir data/certificates.js

   Toujours mettre la plus récente en premier. Un champ inconnu = null
   (il n'est alors pas affiché). Ne rien inventer.
   ========================================================================== */
window.SITE = {

  person: {
    name: "Abdou Latif Dia",
    role: "Étudiant en Licence 2, Développement et Administration d'Applications",
    email: "fullstackdev202@gmail.com",
    phone: "+221 75 446 88 32",
    city: "Thiès, Sénégal",
    github: "https://dia42185-gif.github.io/dia.github.io/index.html",
    githubLabel: "dia42185-gif.github.io/dia.github.io",
    seeking: "Stages et collaborations"
  },

  languages: [
    { name: "Français", level: "Natif" },
    { name: "Anglais",  level: "Intermédiaire" }
  ],

  education: [
    {
      period: "2026", note: "en cours",
      title: "Licence 2, Développement et Administration d'Applications",
      place: "Université Alioune Diop de Bambey, Sénégal"
    },
    {
      period: "2024", note: null,
      title: "Baccalauréat, série S2",
      place: "Sénégal"
    },
    {
      period: "2021", note: null,
      title: "CFEE, Certificat de fin d'études élémentaires",
      place: "Sénégal"
    }
  ],

  experiences: [
    {
      id: "club-environnement",
      role: "Secrétaire général",
      organization: "Club environnement du lycée",
      place: null,                       // nom du lycée à compléter, ex. "Lycée de Thiès"
      period: "2023 – 2024",
      note: "Année scolaire 2023-2024",
      missions: []                       // ajouter vos missions réelles, une phrase chacune
    }
  ],

  projects: [
    {
      id: "suivi-apprentissage",
      title: "Application de suivi d'apprentissage",
      kind: "Application web locale",
      stack: ["PHP"],
      summary: "Une application pour piloter sa formation de bout en bout : fixer des objectifs, planifier ses sessions, programmer ses révisions, tenir un journal et tenir compte des périodes de vacances.",
      modules: ["Formations", "Objectifs", "Planning", "Sessions d'apprentissage", "Révisions", "Journal", "Périodes de vacances"],
      repo: "https://github.com/VOTRE-COMPTE/NOM-DU-DEPOT",   // ← remplacer par le vrai lien
      demo: null
    }
  ],

  skills: [
    { group: "Développement web",   items: ["HTML5", "CSS3", "JavaScript", "Angular", "React", "Next.js", "PHP", "Laravel", "Tailwind CSS"] },
    { group: "Bases de données",    items: ["SQL", "MySQL", "PostgreSQL", "Modélisation"] },
    { group: "Python et IA",        items: ["Python", "Django", "Deep learning", "Réseaux de neurones"] },
    { group: "Systèmes et réseaux", items: ["Linux", "Windows Server", "TCP/IP", "Routage", "Cisco Packet Tracer"] },
    { group: "Outils",              items: ["Git", "GitHub", "Docker"] },
    { group: "Autres langages",     items: [{ n: "C", note: "bases systèmes" }, { n: "C#", note: "initiation, .NET" }] }
  ],

  /* Pile applicative affichée par la scène 3D, de l'interface (haut) au réseau (bas).
     Ajouter ou retirer une couche ici : la scène et la légende s'adaptent (3 à 7 couches). */
  stack: [
    { name: "Interface",   tech: ["HTML5", "CSS3", "JavaScript", "Angular", "React", "Next.js", "Tailwind CSS"] },
    { name: "Application", tech: ["PHP", "Laravel", "Django", "Python"] },
    { name: "Données",     tech: ["SQL", "MySQL", "PostgreSQL"] },
    { name: "Systèmes",    tech: ["Linux", "Windows Server", "Docker", "Git"] },
    { name: "Réseau",      tech: ["TCP/IP", "Routage", "Cisco Packet Tracer"] }
  ],

  interests: ["Intelligence artificielle", "Développement web", "Open source", "Réseaux informatiques", "Veille technologique", "Numérique en Afrique"]
};
