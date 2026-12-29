(() => {
  'use strict';

  const IMG = 'assets/images/';

  const recipes = [
    {
      id: 'ndole',
      title: 'Ndolé royal aux crevettes',
      author: 'Amina Nkolo',
      initials: 'AN',
      place: 'Douala · Littoral',
      detailBadge: 'Littoral · Douala',
      badge: 'Mets du Cameroun',
      badgeTone: 'green',
      tabs: ['cameroun'],
      regions: ['Littoral'],
      price: '~ 3 500 FCFA',
      priceValue: 3500,
      description: "Astuce pour enlever l'amertume sans perdre la couleur : deux lavages rapides à l'eau tiède avec une pincée de sel gemme.",
      time: '45 min',
      portions: '4 portions',
      portionsShort: '4 pers.',
      perPersonLong: '~ 875 F / pers.',
      likes: 48,
      commentsCount: 12,
      image: IMG + 'ndole.jpg',
      imageAlt: 'Ndolé royal aux crevettes servi avec du riz, des plantains mûrs et un poisson braisé',
      ingredients: [
        { label: 'Feuilles de ndolé lavées (2 tas)', price: '~ 800 F' },
        { label: 'Arachides fraîches mixées (250 g)', price: '~ 600 F' },
        { label: 'Crevettes fraîches & séchées', price: '~ 1 200 F' },
        { label: 'Plantains mûrs, ail, oignon, huile', price: '~ 900 F' }
      ],
      steps: [
        "Mixer les arachides trempées avec l'ail, le gingembre et un peu d'eau jusqu'à obtenir une pâte lisse.",
        "Cuire la pâte d'arachide à feu doux 15 min en remuant régulièrement pour éviter qu'elle n'accroche.",
        "Ajouter les feuilles de ndolé essorées et laisser mijoter 10 min avec les crevettes séchées.",
        "Faire revenir les oignons et crevettes fraîches dans un peu d'huile chaude, verser sur le ndolé et servir."
      ],
      comments: [
        { author: 'Kevin Mbarga', time: 'Il y a 2 h', text: "L'astuce du lavage à l'eau tiède marche vraiment bien, zéro amertume !" },
        { author: 'Clarisse Tanyi', time: 'Hier', text: 'Testé dimanche avec des bâtons de manioc, toute la famille a adoré.' }
      ],
      profileNote: "Passionnée de cuisine du Littoral et d'astuces pour bien manger à petit budget au marché."
    },
    {
      id: 'plantain',
      title: 'Dîner étudiant plantain & œufs',
      author: 'Kevin Mbarga',
      initials: 'KM',
      place: 'Yaoundé · Ngoa-Ekellé',
      detailBadge: 'Centre · Yaoundé',
      badge: 'Astuce étudiant',
      badgeTone: 'orange',
      tabs: ['astuces', 'petitprix'],
      regions: ['Centre'],
      price: '~ 700 FCFA',
      priceValue: 700,
      description: "Un doigt de plantain bien mûr, deux œufs, oignon et tomate du marché : prêt en 12 minutes sur réchaud à gaz.",
      time: '12 min',
      portions: '1 portion',
      portionsShort: '1 portion',
      perPersonLong: '~ 700 F / pers.',
      likes: 93,
      commentsCount: 21,
      image: IMG + 'plantain.jpg',
      imageAlt: 'Assiette de plantains mûrs dorés accompagnés d’une omelette aux tomates et oignons',
      ingredients: [
        { label: 'Plantain mûr (1 doigt)', price: '~ 250 F' },
        { label: 'Œufs frais (2)', price: '~ 250 F' },
        { label: 'Tomate, oignon, piment', price: '~ 150 F' },
        { label: 'Huile, sel et épices', price: '~ 50 F' }
      ],
      steps: [
        "Éplucher le plantain mûr, le couper en biais puis le faire dorer 5 minutes à la poêle avec un peu d'huile.",
        "Battre les œufs avec l'oignon émincé, la tomate en dés, le sel et une pointe de piment.",
        "Verser l'appareil sur le plantain doré et laisser cuire 5 à 6 minutes à feu doux jusqu'à ce que l'omelette soit prise.",
        'Plier délicatement, servir chaud avec une portion de tomate fraîche si le budget le permet.'
      ],
      comments: [
        { author: 'Nadège Fouda', time: 'Il y a 3 h', text: "J'ajoute un demi cube et un peu de persil : parfait pour le réveil tôt avant les cours." },
        { author: 'Eric Tchoumi', time: 'Hier', text: 'Fait avec trois œufs pour deux, ça reste très économique et rassasiant.' }
      ],
      profileNote: "Étudiant à Ngoa-Ekellé, toujours à la recherche de repas simples, rapides et à moins de 1 000 FCFA."
    },
    {
      id: 'eru',
      title: 'Eru maison au poisson fumé',
      author: 'Clarisse Tanyi',
      initials: 'CT',
      place: 'Buea · Sud-Ouest',
      detailBadge: 'Sud-Ouest · Buea',
      badge: 'Sud-Ouest',
      badgeTone: 'green',
      tabs: ['cameroun'],
      regions: ['Sud-Ouest'],
      price: '~ 2 500 FCFA',
      priceValue: 2500,
      description: "Bien mélanger le waterleaf avant d'ajouter l'huile rouge en fin de cuisson pour garder tout le parfum du plat.",
      time: '40 min',
      portions: '3 portions',
      portionsShort: '3 portions',
      perPersonLong: '~ 833 F / pers.',
      likes: 64,
      commentsCount: 18,
      image: IMG + 'eru.jpg',
      imageAlt: 'Bol d’eru au poisson fumé accompagné de water fufu et de piment',
      ingredients: [
        { label: "Feuilles d'eru (waterleaf)", price: '~ 700 F' },
        { label: 'Poisson fumé (1 pièce)', price: '~ 900 F' },
        { label: 'Huile rouge, piment, sel', price: '~ 300 F' },
        { label: 'Eau, cubes et aromates', price: '~ 600 F' }
      ],
      steps: [
        "Laver soigneusement les feuilles d'eru, les émincer finement et les laisser égoutter dans une passoire.",
        "Effeuiller et laver le poisson fumé, puis le laisser mijoter 10 minutes avec l'oignon, le piment et les aromates.",
        'Ajouter le waterleaf sans remuer et laisser cuire 10 minutes à couvert : il doit rester vert et fondant.',
        "Incorporer l'huile rouge en fin de cuisson, mélanger et servir avec du garri, du water fufu ou du plantain."
      ],
      comments: [
        { author: 'Marcel Enow', time: 'Il y a 5 h', text: "Le water fufu maison avec cet eru, c'était exactement le repas du dimanche." },
        { author: 'Brenda Njie', time: 'Hier', text: "J'ai mis moins d'huile rouge et le goût du poisson fumé ressort vraiment bien." }
      ],
      profileNote: 'Cuisinière passionnée du Sud-Ouest, adepte des plats mijotés et des produits du marché de Buea.'
    }
  ];

  recipes.forEach((recipe) => {
    recipe.source = 'demo';
    recipe.isDemo = true;
    recipe.mediaType = 'photo';
  });

  const storage = {
    read(key, fallback) {
      try {
        const raw = window.localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (error) {
        return fallback;
      }
    },
    write(key, value) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
      } catch (error) {
        /* Storage may be unavailable; la sélection reste en mémoire. */
      }
    }
  };

  const likes = storage.read('myam:likes', []);
  const saved = storage.read('myam:saved', ['plantain']);
  const normalize = (value) => String(value || '').toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const demoRecipes = recipes.slice();

  window.MYAM = {
    demoRecipes,
    recipes: demoRecipes.slice(),
    setRemoteRecipes(remoteRecipes) {
      this.recipes = [...(remoteRecipes || []), ...demoRecipes];
      return this.recipes;
    },
    byId(id) {
      return this.recipes.find((recipe) => recipe.id === id) || null;
    },
    search(query) {
      const term = normalize(query).trim();
      if (!term) return [];
      return this.recipes.filter((recipe) => {
        const haystack = normalize([
          recipe.title,
          recipe.author,
          recipe.place,
          recipe.badge,
          recipe.category,
          (recipe.regions || []).join(' '),
          recipe.description,
          (recipe.ingredients || []).map((item) => item.label).join(' ')
        ].join(' '));
        return term.split(/\s+/).every((word) => haystack.includes(word));
      });
    },
    likeState(id) {
      return likes.includes(id);
    },
    likeCount(id) {
      const recipe = this.byId(id);
      if (!recipe) return 0;
      return recipe.likes + (likes.includes(id) ? 1 : 0);
    },
    toggleLike(id) {
      const index = likes.indexOf(id);
      if (index >= 0) likes.splice(index, 1);
      else likes.push(id);
      storage.write('myam:likes', likes);
      return likes.includes(id);
    },
    savedState(id) {
      return saved.includes(id);
    },
    savedIds() {
      return saved.slice();
    },
    toggleSaved(id) {
      const index = saved.indexOf(id);
      if (index >= 0) saved.splice(index, 1);
      else saved.push(id);
      storage.write('myam:saved', saved);
      return saved.includes(id);
    }
  };
})();
