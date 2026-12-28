export type Lesson = {
  id: string; title: string; when: string; idea: string; spot: string[];
  films: string[]; more: string; quiz: { q: string; options: string[]; answer: number; why: string }
}

// `films` contient des identifiants IMDb présents dans public/data/films.json.
const LESSONS: Lesson[] = [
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

// Mêmes leçons en espagnol. Les réponses gardent le même ordre qu'en français.
const ES: Record<string, Omit<Lesson, 'id' | 'films' | 'quiz'> & { quiz: Omit<Lesson['quiz'], 'answer'> }> = {
  neorealisme: { title: 'El neorrealismo italiano', when: 'Italia, años cuarenta y cincuenta',
    idea: 'Después de la guerra, los cineastas italianos salen de los estudios. Filman a gente corriente, en calles de verdad, con problemas concretos: el trabajo, el hambre, la vivienda.',
    spot: ['Escenarios reales', 'Actores no profesionales', 'Una historia sencilla, sin héroes'],
    more: 'Roma, ciudad abierta (Rossellini, 1945) y Umberto D. (De Sica, 1952)',
    quiz: { q: '¿En qué trabajaba el actor principal de Ladrón de bicicletas?', options: ['Obrero de fábrica', 'Cartero', 'Panadero'], why: 'De Sica quería a un trabajador de verdad, no a una estrella.' } },
  'nouvelle-vague': { title: 'La Nouvelle Vague', when: 'Francia, desde finales de los años cincuenta',
    idea: 'Unos jóvenes críticos se ponen detrás de la cámara. Con pocos medios, ruedan en la calle y defienden que el director es el autor de su película.',
    spot: ['El rodaje en plena calle', 'Un montaje más libre', 'Guiños a otras películas'],
    more: 'Al final de la escapada (Godard, 1960) y Cleo de 5 a 7 (Varda, 1962)',
    quiz: { q: '¿De qué cineasta toman Los cuatrocientos golpes una escena de colegio?', options: ['Jean Renoir', 'Jean Vigo', 'Marcel Carné'], why: 'La escena viene de Cero en conducta, de Jean Vigo.' } },
  'japon-classique': { title: 'Dos miradas japonesas', when: 'Japón, años cincuenta',
    idea: 'Ozu y Kurosawa trabajan en la misma época con estilos opuestos. Ozu deja la cámara baja y casi inmóvil. Kurosawa juega con el movimiento, la lluvia y el sol.',
    spot: ['La altura de la cámara', 'El movimiento, o su ausencia', 'El tiempo que hace en la imagen'],
    more: 'Los siete samuráis (Kurosawa, 1954) y Buenos días (Ozu, 1959)',
    quiz: { q: '¿Cómo se hizo visible la lluvia de Rashomon?', options: ['Con leche', 'Con tinta negra', 'Con un efecto en el montaje'], why: 'El agua clara no se veía bien en la imagen.' } },
  coree: { title: 'El nuevo cine coreano', when: 'Corea del Sur, desde finales de los años noventa',
    idea: 'Una generación de directores mezcla géneros en una misma película: comedia, suspense, drama social. El tono puede cambiar de una escena a otra.',
    spot: ['El cambio brusco de tono', 'El decorado que habla de las clases sociales', 'Escenas de acción muy coreografiadas'],
    more: 'Memories of Murder (Bong Joon Ho, 2003) y Burning (Lee Chang-dong, 2018)',
    quiz: { q: '¿Cuántas tomas hicieron falta para la pelea del pasillo de Oldboy?', options: ['3', '17', '54'], why: 'Hicieron falta 17 tomas en tres días para ese plano continuo.' } },
  iran: { title: 'El cine iraní', when: 'Irán, desde finales de los años ochenta',
    idea: 'Con temas sencillos y pocos medios, estas películas borran la frontera entre ficción y realidad. Los cineastas también tienen que lidiar con la censura.',
    spot: ['La duda entre lo real y lo falso', 'Los dilemas morales sin respuesta clara', 'Lo que la película sugiere sin mostrarlo'],
    more: 'El sabor de las cerezas (Kiarostami, 1997) y Taxi Teherán (Panahi, 2015)',
    quiz: { q: '¿Quién hace de juez en Primer plano?', options: ['Un actor famoso', 'Kiarostami', 'El juez de verdad'], why: 'Casi todos hacen de sí mismos.' } },
  dogme: { title: 'Dogma 95', when: 'Dinamarca, 1995',
    idea: 'Lars von Trier y Thomas Vinterberg escriben diez reglas para volver a lo esencial: cámara al hombro, escenarios reales, sin música añadida y sin director en los créditos.',
    spot: ['La cámara en mano', 'La ausencia de música añadida', 'La luz disponible en el lugar'],
    more: 'Los idiotas (Lars von Trier, 1998). Otra ronda no es una película de Dogma: compara las dos de Vinterberg.',
    quiz: { q: '¿Con qué se filmó Celebración?', options: ['Una videocámara Mini-DV', 'Una cámara de 70 mm', 'Un teléfono'], why: 'Una pequeña videocámara Sony que se podía comprar en una tienda.' } },
}
export const lessonsIn = (lang: string): Lesson[] =>
  lang === 'es' ? LESSONS.map((l) => ({ ...l, ...ES[l.id], quiz: { ...ES[l.id].quiz, answer: l.quiz.answer } })) : LESSONS
