export type Lesson = {
  id: string; title: string; when: string; idea: string; spot: string[];
  films: string[]; more: string; quiz: { q: string; options: string[]; answer: number; why: string }
}

// `films` contient des identifiants IMDb présents dans public/data/films.json.
export const LESSONS: Lesson[] = [
  { id: 'neorealisme', title: 'Le néoréalisme italien', when: 'Italie, années 1940 et 1950',
    idea: "Après la guerre, des cinéastes italiens sortent des studios. Ils filment des gens ordinaires, dans de vraies rues, avec des problèmes concrets : le travail, la faim, le logement.",
    spot: ['Des décors réels', 'Des acteurs non professionnels', 'Une histoire simple, sans héros'],
    films: ['tt0040522', 'tt0048473'], more: 'Rome, ville ouverte (Rossellini, 1945) et Umberto D. (De Sica, 1952)',
    quiz: { q: 'Quel métier exerçait l’acteur principal du Voleur de bicyclette ?', options: ['Ouvrier d’usine', 'Facteur', 'Boulanger'], answer: 0, why: 'De Sica voulait un vrai travailleur, pas une vedette.' } },
  { id: 'nouvelle-vague', title: 'La Nouvelle Vague', when: 'France, à partir de la fin des années 1950',
    idea: "De jeunes critiques passent derrière la caméra. Avec peu de moyens, ils tournent dans la rue et défendent l'idée que le réalisateur est l'auteur de son film.",
    spot: ['Le tournage en pleine rue', 'Un montage plus libre', 'Des clins d’œil à d’autres films'],
    films: ['tt0053198'], more: 'À bout de souffle (Godard, 1960) et Cléo de 5 à 7 (Varda, 1962)',
    quiz: { q: 'À quel cinéaste Les Quatre Cents Coups emprunte-t-il une scène d’école ?', options: ['Jean Renoir', 'Jean Vigo', 'Marcel Carné'], answer: 1, why: 'La scène vient de Zéro de conduite, de Jean Vigo.' } },
  { id: 'japon-classique', title: 'Deux regards japonais', when: 'Japon, années 1950',
    idea: "Ozu et Kurosawa travaillent à la même époque avec des styles opposés. Ozu garde une caméra basse et presque immobile. Kurosawa joue avec le mouvement, la pluie et le soleil.",
    spot: ['La hauteur de la caméra', 'Le mouvement, ou son absence', 'La météo dans l’image'],
    films: ['tt0046438', 'tt0042876'], more: 'Les Sept Samouraïs (Kurosawa, 1954) et Bonjour (Ozu, 1959)',
    quiz: { q: 'Comment la pluie de Rashōmon a-t-elle été rendue visible ?', options: ['Avec du lait', 'Avec de l’encre noire', 'Avec un effet au montage'], answer: 1, why: 'L’eau claire ne se voyait pas assez à l’image.' } },
  { id: 'coree', title: 'Le nouveau cinéma coréen', when: 'Corée du Sud, depuis la fin des années 1990',
    idea: "Une génération de réalisateurs mélange les genres dans un même film : comédie, thriller, drame social. Le ton peut changer d'une scène à l'autre.",
    spot: ['Le changement brusque de ton', 'Le décor qui raconte les classes sociales', 'Des scènes d’action très chorégraphiées'],
    films: ['tt6751668', 'tt0364569'], more: 'Memories of Murder (Bong Joon Ho, 2003) et Burning (Lee Chang-dong, 2018)',
    quiz: { q: 'Combien de prises a demandé la bagarre du couloir d’Oldboy ?', options: ['3', '17', '54'], answer: 1, why: 'Il a fallu 17 prises sur trois jours pour ce plan continu.' } },
  { id: 'iran', title: 'Le cinéma iranien', when: 'Iran, depuis la fin des années 1980',
    idea: "Avec des sujets simples et peu de moyens, ces films brouillent la frontière entre fiction et réalité. Les cinéastes composent aussi avec la censure.",
    spot: ['Le doute entre vrai et faux', 'Les dilemmes moraux sans réponse claire', 'Ce que le film suggère sans le montrer'],
    films: ['tt0100234', 'tt1832382'], more: 'Le Goût de la cerise (Kiarostami, 1997) et Taxi Téhéran (Panahi, 2015)',
    quiz: { q: 'Qui joue le juge dans Close-Up ?', options: ['Un acteur célèbre', 'Kiarostami', 'Le vrai juge'], answer: 2, why: 'Presque tout le monde joue son propre rôle.' } },
  { id: 'dogme', title: 'Le Dogme 95', when: 'Danemark, 1995',
    idea: "Lars von Trier et Thomas Vinterberg écrivent dix règles pour revenir à l'essentiel : caméra à l'épaule, décors réels, pas de musique ajoutée, pas de réalisateur au générique.",
    spot: ['La caméra portée', 'L’absence de musique ajoutée', 'La lumière disponible sur place'],
    films: ['tt0154420', 'tt10288566'], more: 'Les Idiots (Lars von Trier, 1998). Drunk n’est pas un film du Dogme : compare les deux Vinterberg.',
    quiz: { q: 'Avec quel matériel Festen a-t-il été filmé ?', options: ['Un caméscope Mini-DV', 'Une caméra 70 mm', 'Un téléphone'], answer: 0, why: 'Un petit caméscope Sony que l’on pouvait acheter en magasin.' } },
]
