(() => {
  'use strict';

  const hasConfig = typeof SUPABASE_URL !== 'undefined'
    && typeof SUPABASE_PUBLISHABLE_KEY !== 'undefined'
    && /^https:\/\//.test(SUPABASE_URL)
    && typeof SUPABASE_PUBLISHABLE_KEY === 'string'
    && SUPABASE_PUBLISHABLE_KEY.length > 20
    && !/service_role/i.test(SUPABASE_PUBLISHABLE_KEY);
  const hasLib = Boolean(window.supabase && typeof window.supabase.createClient === 'function');
  const configured = hasConfig && hasLib;

  let client = null;
  if (configured) {
    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
  }

  const state = {
    session: null,
    user: null,
    profile: null,
    likedIds: new Set(),
    savedIds: new Set(),
    listeners: new Set(),
    authListenerAttached: false,
    pageGuarded: false
  };

  const RECIPE_SELECT = 'id, author_id, title, description, ingredients, steps, cost_fcfa, region_id, media_path, media_type, category, portions, cook_time_minutes, is_student_tip, created_at, author:profiles!recipes_author_id_fkey(display_name), likes(count), comments(count)';
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const REGION_GROUPS = {
    'Grand Nord': ['Nord', 'Extrême-Nord', 'Adamaoua'],
    'Est & Sud': ['Est', 'Sud']
  };

  const emit = (event) => {
    state.listeners.forEach((listener) => {
      try { listener(event || 'CHANGE'); } catch (error) { /* listener isolé */ }
    });
  };

  const authRequiredError = () => {
    const error = new Error('AUTH_REQUIRED');
    error.code = 'AUTH_REQUIRED';
    return error;
  };

  const describeAuthError = (error) => {
    if (!error) return 'Une erreur est survenue. Réessayez dans quelques instants.';
    const code = String(error.code || error.error_code || '').toLowerCase();
    const status = Number(error.status || 0);
    const message = String(error.message || error.error_description || '');
    if (error.name === 'AuthRetryableFetchError' || status === 0 || /failed to fetch|networkerror|network request failed|load failed/i.test(message)) {
      return 'Connexion au serveur impossible. Vérifiez votre connexion Internet puis réessayez.';
    }
    if (code === 'invalid_credentials' || code === 'invalid_grant' || /invalid login credentials/i.test(message)) {
      return 'E-mail ou mot de passe incorrect.';
    }
    if (code === 'email_not_confirmed' || /email not confirmed/i.test(message)) {
      return 'Votre adresse e-mail n’est pas encore confirmée. Ouvrez le lien reçu par e-mail ou demandez un nouvel envoi.';
    }
    if (code === 'user_already_exists' || code === 'email_exists' || /already registered|already exists/i.test(message)) {
      return 'Un compte existe déjà avec cette adresse e-mail. Connectez-vous ou réinitialisez votre mot de passe.';
    }
    if (code === 'weak_password' || /password should be at least/i.test(message)) {
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    }
    if (code === 'same_password' || /should be different from the old password/i.test(message)) {
      return 'Le nouveau mot de passe doit être différent de l’actuel.';
    }
    if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || status === 429 || /rate limit|too many requests/i.test(message)) {
      return 'L’envoi d’e-mail est temporairement limité par Supabase. Patientez quelques minutes avant de réessayer; vérifiez aussi vos courriers indésirables.';
    }
    if (code === 'email_address_invalid' || code === 'validation_failed' || /invalid email|unable to validate email/i.test(message)) {
      return 'Adresse e-mail invalide.';
    }
    if (code === 'signup_disabled' || /signups not allowed/i.test(message)) {
      return 'La création de compte est momentanément désactivée.';
    }
    if (code === 'otp_expired') {
      return 'Ce lien a expiré ou a déjà été utilisé. Demandez un nouveau lien.';
    }
    if (code === 'flow_state_expired' || code === 'flow_state_not_found') {
      return 'Ce lien n’est pas valide dans ce navigateur. Demandez un nouveau lien et ouvrez-le dans le même navigateur.';
    }
    if (/error sending (confirmation|recovery) email|smtp/i.test(message)) {
      return 'L’envoi de l’e-mail a échoué. Réessayez plus tard ou contactez l’équipe M’YAM.';
    }
    if (status >= 500) {
      return 'Le service d’authentification est momentanément indisponible. Réessayez dans quelques instants.';
    }
    return 'Une erreur est survenue. Réessayez dans quelques instants.';
  };

  /* ---------- Messages d'erreur ---------- */

  const friendlyError = (error, fallback = 'Une erreur est survenue. Réessayez.') => {
    const code = String(error?.code || '');
    const status = Number(error?.status || 0);
    const raw = String(error?.message || error?.error_description || '');
    const lower = raw.toLowerCase();
    if (code === 'AUTH_REQUIRED') return 'Connectez-vous pour continuer.';
    if (/invalid login credentials|invalid_credentials/.test(lower)) return 'E-mail ou mot de passe incorrect.';
    if (/email not confirmed/.test(lower)) return "Confirmez d'abord votre adresse e-mail via le lien reçu.";
    if (/user already registered|already been registered/.test(lower)) return 'Un compte existe déjà avec cette adresse. Connectez-vous.';
    if (/weak password|password should be at least/.test(lower)) return 'Le mot de passe doit contenir au moins 6 caractères.';
    if (/rate limit|too many requests|over_email_send_rate_limit|over_request_rate_limit/.test(lower) || status === 429) {
      return 'L’envoi d’e-mail est temporairement limité par Supabase. Patientez quelques minutes, puis réessayez.';
    }
    if (/invalid email|unable to validate email|email address.*invalid/.test(lower)) return 'Saisissez une adresse e-mail valide.';
    if (/payload too large|exceeded the maximum allowed size|file size|too large/.test(lower) || status === 413) {
      return 'Le fichier dépasse la limite de 20 Mo. Choisissez un fichier plus léger.';
    }
    if (/mime type|invalid_mime_type/.test(lower)) return 'Format non pris en charge. Utilisez JPG, PNG, WebP ou MP4.';
    if (/row-level security|violates row-level security/.test(lower)) return 'Action non autorisée. Reconnectez-vous puis réessayez.';
    if (/jwt expired|invalid jwt|refresh token/.test(lower)) return 'Votre session a expiré. Reconnectez-vous.';
    if (/failed to fetch|networkerror|network request failed|load failed|fetch failed|network error/.test(lower) || error?.name === 'TypeError' && /fetch/i.test(raw)) {
      return 'Connexion au service impossible. Vérifiez votre réseau puis réessayez.';
    }
    return fallback;
  };

  /* ---------- Formatage ---------- */

  const initials = (name) => {
    const words = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return 'MY';
    const letters = words.slice(0, 2).map((word) => word.charAt(0).toLocaleUpperCase('fr'));
    return letters.join('') || 'MY';
  };

  const formatFcfa = (value) => {
    const number = Math.round(Number(value));
    if (!Number.isFinite(number)) return '';
    return String(number).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const formatRelativeDate = (value) => {
    const date = value ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) return '';
    const diffMs = Date.now() - date.getTime();
    if (diffMs < 60 * 1000) return "À l'instant";
    const minutes = Math.floor(diffMs / (60 * 1000));
    if (minutes < 60) return `Il y a ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `Il y a ${hours} h`;
    const days = Math.floor(hours / 24);
    if (days === 1) return 'Hier';
    if (days < 7) return `Il y a ${days} j`;
    const sameYear = date.getFullYear() === new Date().getFullYear();
    try {
      return new Intl.DateTimeFormat('fr-FR', sameYear
        ? { day: 'numeric', month: 'short' }
        : { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
    } catch (error) {
      return date.toLocaleDateString('fr-FR');
    }
  };

  const truncateAtWord = (value, max) => {
    const text = String(value || '').trim().replace(/\s+/g, ' ');
    if (text.length <= max) return text;
    const cut = text.slice(0, max);
    const lastSpace = cut.lastIndexOf(' ');
    const result = (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trim();
    return result.replace(/[\s,.;:!?-]+$/, '');
  };

  const deriveTitle = (text) => {
    const clean = String(text || '').trim();
    const firstLine = clean.split(/\r?\n/).map((line) => line.trim()).find(Boolean) || clean;
    let title = firstLine;
    if (title.length > 80) {
      const sentence = title.split(/[.!?…](?:\s|$)/)[0].trim();
      title = sentence.length >= 12 ? sentence : title;
    }
    title = truncateAtWord(title, 80);
    if (title.length < 3) title = truncateAtWord(clean, 80);
    if (title.length < 3) title = "Publication M'YAM";
    return title.slice(0, 120);
  };

  const splitLines = (text) => String(text || '')
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const splitSteps = (text) => {
    const raw = String(text || '').trim();
    if (!raw) return [];
    const lines = splitLines(raw);
    if (lines.length > 1) return lines;
    const sentences = raw.split(/(?<=[.!?…])\s+/).map((item) => item.trim()).filter(Boolean);
    return sentences.length > 1 ? sentences : [raw];
  };

  const parseBudgetValue = (text) => {
    const match = String(text || '').match(/\d[\d\s\u00a0\u202f.]*/);
    if (!match) return null;
    const digits = match[0].replace(/\D/g, '');
    if (!digits) return null;
    const value = Number(digits);
    if (!Number.isFinite(value)) return null;
    return Math.min(value, 100000000);
  };

  /* ---------- Session & profil ---------- */

  const applySession = (session) => {
    const previousUserId = state.user?.id || null;
    state.session = session || null;
    state.user = session?.user || null;
    if (!state.user) {
      state.profile = null;
      state.likedIds = new Set();
      state.savedIds = new Set();
    } else if (previousUserId !== state.user.id) {
      state.profile = null;
      state.likedIds = new Set();
      state.savedIds = new Set();
    }
  };

  const ensureProfile = async (user) => {
    if (!client || !user) return null;
    let { data, error } = await client
      .from('profiles')
      .select('id, display_name, created_at')
      .eq('id', user.id)
      .maybeSingle();
    if (error) console.warn("[M'YAM] profil", error);
    if (data) {
      state.profile = data;
      return data;
    }
    const metaName = String(user.user_metadata?.display_name || user.user_metadata?.name || '').trim().slice(0, 60);
    const fallbackName = String(user.email || '').split('@')[0].trim().slice(0, 60) || 'Nouveau membre';
    const displayName = metaName.length >= 2 ? metaName : fallbackName;
    const inserted = await client
      .from('profiles')
      .insert({ id: user.id, display_name: displayName })
      .select('id, display_name, created_at')
      .single();
    if (inserted.error) {
      const retry = await client
        .from('profiles')
        .select('id, display_name, created_at')
        .eq('id', user.id)
        .maybeSingle();
      data = retry.data || { id: user.id, display_name: displayName, created_at: new Date().toISOString() };
    } else {
      data = inserted.data;
    }
    state.profile = data;
    return data;
  };

  let initPromise = null;
  const init = () => {
    if (!configured) {
      refreshAuthUI();
      return Promise.resolve({ configured: false, session: null, user: null, profile: null });
    }
    if (initPromise) return initPromise;
    initPromise = (async () => {
      try {
        const { data: { session } } = await client.auth.getSession();
        applySession(session);
        if (session?.user) await ensureProfile(session.user);
      } catch (error) {
        console.warn("[M'YAM] session", error);
      }
      if (!state.authListenerAttached) {
        state.authListenerAttached = true;
        client.auth.onAuthStateChange((event, session) => {
          const previous = state.user?.id || null;
          applySession(session);
          if (!session?.user) {
            state.profile = null;
            refreshAuthUI();
            emit(event);
            if (state.pageGuarded) {
              state.pageGuarded = false;
              window.location.replace('connexion.html');
            }
            return;
          }
          if (session.user.id !== previous || !state.profile) {
            window.setTimeout(async () => {
              try { await ensureProfile(session.user); } catch (error) { /* profil best effort */ }
              refreshAuthUI();
              emit(event);
            }, 0);
          } else {
            refreshAuthUI();
            emit(event);
          }
        });
      }
      refreshAuthUI();
      return { configured: true, session: state.session, user: state.user, profile: state.profile };
    })();
    return initPromise;
  };

  const signIn = async (email, password) => {
    if (!client) throw new Error('Service indisponible.');
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    applySession(data.session);
    await ensureProfile(data.user);
    refreshAuthUI();
    emit('SIGNED_IN');
    return data;
  };

  const appOrigin = () => {
    const origin = window.location.origin;
    if (origin && /^https:\/\//.test(origin) && origin !== 'null') return origin;
    return 'https://m-yam.vercel.app';
  };

  const signUp = async (email, password, displayName) => {
    if (!client) throw new Error('Service indisponible.');
    const redirectTo = new URL('/m%27yam%20app/connexion.html', appOrigin());
    redirectTo.searchParams.set('next', 'regles.html');
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName, name: displayName },
        emailRedirectTo: redirectTo.href
      }
    });
    if (error) throw error;
    if (data.session && data.user) {
      applySession(data.session);
      await ensureProfile(data.user);
      refreshAuthUI();
      emit('SIGNED_IN');
    }
    return data;
  };

  const signOut = async () => {
    if (!client) return;
    let failure = null;
    try {
      const { error } = await client.auth.signOut();
      failure = error || null;
    } catch (error) {
      failure = error;
    }
    if (failure) {
      try {
        const { error } = await client.auth.signOut({ scope: 'local' });
        failure = error || null;
      } catch (error) {
        failure = error;
      }
    }
    applySession(null);
    refreshAuthUI();
    emit('SIGNED_OUT');
    if (failure) throw failure;
  };

  const updatePassword = async (password) => {
    if (!client || !state.user) throw authRequiredError();
    const { data, error } = await client.auth.updateUser({ password });
    if (error) throw error;
    return data;
  };

  const reauthenticate = async (currentPassword) => {
    if (!client || !state.user) throw authRequiredError();
    const email = state.user.email;
    if (!email) throw new Error('Aucune adresse e-mail associée à ce compte.');
    const { error } = await client.auth.signInWithPassword({ email, password: currentPassword });
    if (error) throw error;
  };

  const resetPassword = async (email) => {
    if (!client) throw new Error('Service indisponible.');
    const redirectTo = new URL('/m%27yam%20app/connexion.html', appOrigin());
    redirectTo.searchParams.set('reset', '1');
    const { data, error } = await client.auth.resetPasswordForEmail(email, { redirectTo: redirectTo.href });
    if (error) throw error;
    return data;
  };

  const resendConfirmation = async (email) => {
    if (!client) throw new Error('Service indisponible.');
    const redirectTo = new URL('/m%27yam%20app/connexion.html', appOrigin());
    redirectTo.searchParams.set('next', 'regles.html');
    const { data, error } = await client.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: redirectTo.href }
    });
    if (error) throw error;
    return data;
  };

  /* ---------- Lecture des recettes ---------- */

  const extractCount = (value) => {
    if (Array.isArray(value)) {
      if (value.length && value[0] && typeof value[0] === 'object' && 'count' in value[0]) {
        return Number(value[0].count) || 0;
      }
      return value.length;
    }
    if (value && typeof value === 'object' && 'count' in value) return Number(value.count) || 0;
    return Number(value) || 0;
  };

  const relationName = (value) => {
    if (Array.isArray(value)) value = value[0];
    return value && value.display_name ? value.display_name : '';
  };

  const mediaUrl = (path) => {
    if (!client || !path) return '';
    const cleanPath = String(path).replace(/^\/+/, '');
    const { data } = client.storage.from('media').getPublicUrl(cleanPath);
    return data.publicUrl;
  };

  const normalizeComment = (row) => {
    const author = relationName(row.author) || "Membre M'YAM";
    return {
      id: row.id,
      author,
      initials: initials(author),
      time: formatRelativeDate(row.created_at),
      text: row.body,
      createdAt: row.created_at
    };
  };

  const normalizeRecipe = (row) => {
    const author = relationName(row.author) || "Membre M'YAM";
    const category = row.category || 'Cuisine camerounaise';
    const isStudent = Boolean(row.is_student_tip) || category === 'Astuce étudiante';
    const cost = row.cost_fcfa === null || row.cost_fcfa === undefined ? null : Number(row.cost_fcfa);
    const portions = row.portions === null || row.portions === undefined ? null : Number(row.portions);
    const cookTime = row.cook_time_minutes === null || row.cook_time_minutes === undefined ? null : Number(row.cook_time_minutes);
    const mediaType = row.media_type === 'video' ? 'video' : 'photo';
    const badgeText = isStudent
      ? 'Astuce étudiant'
      : (category === 'Cuisine camerounaise' ? 'Mets du Cameroun' : category);
    const tags = new Set();
    if (isStudent) tags.add('astuces');
    if ((cost !== null && cost <= 1500) || category === 'Repas économique') tags.add('petitprix');
    if (!isStudent) tags.add('cameroun');
    const ingredientLines = splitLines(row.ingredients);
    return {
      id: row.id,
      source: 'remote',
      isDemo: false,
      author,
      initials: initials(author),
      place: "Membre M'YAM",
      detailBadge: category,
      badge: badgeText,
      badgeTone: isStudent || category === 'Recette rapide' ? 'orange' : 'green',
      tabs: [...tags],
      regions: [],
      category,
      isStudentTip: isStudent,
      price: cost !== null ? `~ ${formatFcfa(cost)} FCFA` : 'Budget libre',
      priceValue: cost,
      cost,
      description: row.description || '',
      time: cookTime ? `${cookTime} min` : 'Non précisé',
      cookTime,
      portions: portions ? `${portions} portion${portions > 1 ? 's' : ''}` : 'Portions libres',
      portionsShort: portions ? `${portions} pers.` : '—',
      portionsValue: portions,
      perPersonLong: cost !== null && portions ? `~ ${formatFcfa(Math.round(cost / portions))} F / pers.` : '—',
      likes: extractCount(row.likes),
      commentsCount: extractCount(row.comments),
      mediaType,
      image: mediaUrl(row.media_path),
      mediaPath: row.media_path,
      imageAlt: row.title || "Publication M'YAM",
      title: row.title || "Publication M'YAM",
      ingredients: ingredientLines.map((line) => ({ label: line, price: '' })),
      steps: splitSteps(row.steps || row.description),
      comments: [],
      createdAt: row.created_at,
      relativeDate: formatRelativeDate(row.created_at)
    };
  };

  const applyUserState = (recipe) => {
    recipe.liked = state.likedIds.has(recipe.id);
    recipe.saved = state.savedIds.has(recipe.id);
    recipe.baseLikes = Math.max(0, recipe.likes - (recipe.liked ? 1 : 0));
    return recipe;
  };

  const loadUserStates = async () => {
    if (!client || !state.user) return;
    const [likesRes, savedRes] = await Promise.all([
      client.from('likes').select('recipe_id').eq('user_id', state.user.id),
      client.from('saved_recipes').select('recipe_id').eq('user_id', state.user.id)
    ]);
    if (!likesRes.error) state.likedIds = new Set((likesRes.data || []).map((item) => item.recipe_id));
    if (!savedRes.error) state.savedIds = new Set((savedRes.data || []).map((item) => item.recipe_id));
  };

  const fetchRecipes = async (options = {}) => {
    if (!client) return [];
    await init();
    if (state.user) await loadUserStates();
    if (options.ids && !options.ids.length) return [];
    let query = client
      .from('recipes')
      .select(RECIPE_SELECT)
      .order('created_at', { ascending: false })
      .limit(options.limit || 60);
    if (options.authorId) query = query.eq('author_id', options.authorId);
    if (options.ids) query = query.in('id', options.ids);
    const { data, error } = await query;
    if (error) throw error;
    const list = (data || []).map((row) => applyUserState(normalizeRecipe(row)));
    if (options.ids) {
      const order = new Map(options.ids.map((id, index) => [id, index]));
      list.sort((left, right) => (order.get(left.id) ?? 0) - (order.get(right.id) ?? 0));
    }
    return list;
  };

  const fetchComments = async (recipeId) => {
    if (!client) return [];
    const { data, error } = await client
      .from('comments')
      .select('id, body, created_at, author:profiles!comments_author_id_fkey(display_name)')
      .eq('recipe_id', recipeId)
      .order('created_at', { ascending: true })
      .limit(100);
    if (error) throw error;
    return (data || []).map(normalizeComment);
  };

  const fetchRecipe = async (id) => {
    if (!client || !UUID_RE.test(String(id || ''))) return null;
    await init();
    if (state.user) await loadUserStates();
    const { data, error } = await client
      .from('recipes')
      .select(RECIPE_SELECT)
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const recipe = applyUserState(normalizeRecipe(data));
    try {
      recipe.comments = await fetchComments(id);
      recipe.commentsCount = recipe.comments.length;
    } catch (error) {
      console.warn("[M'YAM] commentaires", error);
    }
    return recipe;
  };

  const fetchMyRecipes = async () => {
    await init();
    if (!client || !state.user) return [];
    return fetchRecipes({ authorId: state.user.id, limit: 100 });
  };

  const fetchSavedRecipes = async () => {
    await init();
    if (!client || !state.user) return [];
    const { data, error } = await client
      .from('saved_recipes')
      .select('recipe_id, created_at')
      .eq('user_id', state.user.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    const ids = (data || []).map((item) => item.recipe_id);
    state.savedIds = new Set(ids);
    return fetchRecipes({ ids });
  };

  /* ---------- Actions ---------- */

  const toggleLike = async (recipeId) => {
    await init();
    if (!client || !state.user) throw authRequiredError();
    const liked = state.likedIds.has(recipeId);
    if (liked) {
      const { error } = await client.from('likes').delete().eq('user_id', state.user.id).eq('recipe_id', recipeId);
      if (error) throw error;
      state.likedIds.delete(recipeId);
    } else {
      const { error } = await client.from('likes').insert({ user_id: state.user.id, recipe_id: recipeId });
      if (error && error.code !== '23505') throw error;
      state.likedIds.add(recipeId);
    }
    emit('LIKE');
    return !liked;
  };

  const toggleSaved = async (recipeId) => {
    await init();
    if (!client || !state.user) throw authRequiredError();
    const saved = state.savedIds.has(recipeId);
    if (saved) {
      const { error } = await client.from('saved_recipes').delete().eq('user_id', state.user.id).eq('recipe_id', recipeId);
      if (error) throw error;
      state.savedIds.delete(recipeId);
    } else {
      const { error } = await client.from('saved_recipes').insert({ user_id: state.user.id, recipe_id: recipeId });
      if (error && error.code !== '23505') throw error;
      state.savedIds.add(recipeId);
    }
    emit('SAVE');
    return !saved;
  };

  const addComment = async (recipeId, body) => {
    await init();
    if (!client || !state.user) throw authRequiredError();
    const text = String(body || '').trim();
    if (!text) throw new Error('Commentaire vide.');
    const { data, error } = await client
      .from('comments')
      .insert({ recipe_id: recipeId, author_id: state.user.id, body: text })
      .select('id, body, created_at')
      .single();
    if (error) throw error;
    const author = state.profile?.display_name || "Membre M'YAM";
    return {
      id: data.id,
      author,
      initials: initials(author),
      time: "À l'instant",
      text: data.body,
      createdAt: data.created_at
    };
  };

  const uploadMedia = async (blob, options = {}) => {
    await init();
    if (!client || !state.user) throw authRequiredError();
    const mediaType = options.mediaType === 'video' ? 'video' : 'photo';
    const extension = /^[a-z0-9]+$/i.test(options.ext || '') ? options.ext.toLowerCase() : (mediaType === 'video' ? 'mp4' : 'jpg');
    const unique = (window.crypto && typeof window.crypto.randomUUID === 'function')
      ? window.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const path = `${state.user.id}/${unique}.${extension}`;
    const { error } = await client.storage.from('media').upload(path, blob, {
      contentType: options.contentType || (mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
      upsert: false,
      cacheControl: '31536000'
    });
    if (error) throw error;
    return { path, mediaType, url: mediaUrl(path) };
  };

  const deleteMedia = async (path) => {
    if (!client || !state.user || !path) return;
    try {
      await client.storage.from('media').remove([path]);
    } catch (error) {
      /* nettoyage best effort */
    }
  };

  const createRecipe = async (input) => {
    await init();
    if (!client || !state.user) throw authRequiredError();
    const text = String(input.text || '').trim();
    if (text.length < 3) throw new Error('TEXTE_TROP_COURT');
    if (text.length > 3000) throw new Error('TEXTE_TROP_LONG');
    if (!input.mediaPath) throw new Error('MEDIA_MANQUANT');
    const category = String(input.category || 'Cuisine camerounaise').trim().slice(0, 40) || 'Cuisine camerounaise';
    const asInt = (value) => (Number.isInteger(value) ? value : null);
    const { data, error } = await client
      .from('recipes')
      .insert({
        author_id: state.user.id,
        title: deriveTitle(text),
        description: text,
        ingredients: '',
        steps: text,
        cost_fcfa: asInt(input.cost),
        portions: asInt(input.portions),
        cook_time_minutes: asInt(input.time),
        category,
        is_student_tip: Boolean(input.isStudentTip) || category === 'Astuce étudiante',
        media_path: input.mediaPath,
        media_type: input.mediaType === 'video' ? 'video' : 'photo'
      })
      .select('id')
      .single();
    if (error) throw error;
    return data.id;
  };

  /* ---------- Préférences ---------- */

  let regionsPromise = null;
  const fetchRegions = async () => {
    if (!client) return [];
    if (!regionsPromise) {
      regionsPromise = client.from('regions').select('id, name').order('id').then(({ data, error }) => {
        if (error) throw error;
        return data || [];
      }).catch((error) => {
        regionsPromise = null;
        throw error;
      });
    }
    return regionsPromise;
  };

  const regionNamesForGroups = (names) => {
    const out = [];
    (names || []).forEach((name) => {
      const group = REGION_GROUPS[name] || [name];
      group.forEach((regionName) => { if (!out.includes(regionName)) out.push(regionName); });
    });
    return out;
  };

  const groupForRegionName = (name) => {
    if (name === 'Adamaoua' || name === 'Nord' || name === 'Extrême-Nord') return 'Grand Nord';
    if (name === 'Est' || name === 'Sud') return 'Est & Sud';
    return name;
  };

  const fetchPreferences = async () => {
    await init();
    if (!client || !state.user) return null;
    const [prefRes, favRes, regions] = await Promise.all([
      client.from('preferences').select('city, region_id, budget_mode, budget_fcfa, privacy_accepted_at').eq('user_id', state.user.id).maybeSingle(),
      client.from('favorite_regions').select('region_id, regions(name)').eq('user_id', state.user.id),
      fetchRegions().catch(() => [])
    ]);
    if (prefRes.error) throw prefRes.error;
    if (favRes.error) throw favRes.error;
    const pref = prefRes.data || null;
    const regionMap = new Map(regions.map((region) => [region.id, region.name]));
    const favoriteRegions = (favRes.data || []).map((item) => {
      const joined = Array.isArray(item.regions) ? item.regions[0] : item.regions;
      return (joined && joined.name) || regionMap.get(item.region_id) || '';
    }).filter(Boolean);
    return {
      city: pref?.city || '',
      regionId: pref?.region_id || null,
      region: pref?.region_id ? (regionMap.get(pref.region_id) || '') : '',
      budgetMode: pref?.budget_mode || '',
      budgetFcfa: pref?.budget_fcfa ?? null,
      privacyAcceptedAt: pref?.privacy_accepted_at || null,
      regions: favoriteRegions
    };
  };

  const savePreferences = async (input = {}) => {
    await init();
    if (!client || !state.user) throw authRequiredError();
    const regions = await fetchRegions();
    const nameToId = new Map(regions.map((region) => [region.name, region.id]));
    const patch = { user_id: state.user.id };
    if (input.city !== undefined) patch.city = String(input.city).trim().slice(0, 80) || null;
    if (input.regionName !== undefined) patch.region_id = nameToId.get(input.regionName) || null;
    if (input.period !== undefined || input.mode !== undefined) {
      const mode = input.mode || input.period;
      patch.budget_mode = (mode === 'month' || mode === 'manuel') ? 'manuel' : 'journalier';
    }
    if (input.budgetFcfa !== undefined) {
      const value = Number(input.budgetFcfa);
      patch.budget_fcfa = Number.isFinite(value) ? Math.max(0, Math.round(value)) : null;
    } else if (input.budgetText !== undefined) {
      patch.budget_fcfa = parseBudgetValue(input.budgetText);
    }
    if (input.privacyAccepted) patch.privacy_accepted_at = new Date().toISOString();
    if (Object.keys(patch).length > 1) {
      const { error } = await client.from('preferences').upsert(patch, { onConflict: 'user_id' });
      if (error) throw error;
    }
    if (input.favoriteRegions !== undefined) {
      const ids = [];
      regionNamesForGroups(input.favoriteRegions).forEach((name) => {
        const id = nameToId.get(name);
        if (id && !ids.includes(id)) ids.push(id);
      });
      const removed = await client.from('favorite_regions').delete().eq('user_id', state.user.id);
      if (removed.error) throw removed.error;
      if (ids.length) {
        const inserted = await client.from('favorite_regions').insert(ids.map((id) => ({ user_id: state.user.id, region_id: id })));
        if (inserted.error) throw inserted.error;
      }
    }
  };

  /* ---------- Navigation & UI d'authentification ---------- */

  const currentRelative = () => {
    const file = window.location.pathname.split('/').pop() || 'fil.html';
    return `${file}${window.location.search || ''}${window.location.hash || ''}`;
  };

  const safeNext = (value, fallback = 'fil.html') => {
    const raw = String(value || '').trim();
    if (!raw) return fallback;
    if (!/^[a-zA-Z0-9_%.-]+\.html(?:[?#].*)?$/.test(raw)) return fallback;
    if (/^(connexion|inscription|index)\.html/i.test(raw)) return fallback;
    return raw;
  };

  const loginUrl = (next) => `connexion.html?next=${encodeURIComponent(next || 'fil.html')}`;

  const ensureSignedIn = (next) => {
    if (state.user) return true;
    window.location.href = loginUrl(next || currentRelative());
    return false;
  };

  const refreshAuthUI = () => {
    const user = state.user;
    const profile = state.profile;
    const displayName = profile?.display_name
      || user?.user_metadata?.display_name
      || (user?.email ? String(user.email).split('@')[0] : '');

    document.querySelectorAll('.sidebar-user').forEach((link) => {
      const avatar = link.querySelector('.avatar');
      const title = link.querySelector('strong');
      const subtitle = link.querySelector('small');
      if (user) {
        link.setAttribute('href', 'profil.html');
        if (avatar) avatar.textContent = initials(displayName || "Membre M'YAM");
        if (title) title.textContent = displayName || 'Mon profil';
        if (subtitle) subtitle.textContent = "Membre M'YAM";
      } else {
        link.setAttribute('href', loginUrl(currentRelative()));
        if (avatar) avatar.textContent = '?';
        if (title) title.textContent = 'Se connecter';
        if (subtitle) subtitle.textContent = 'Créer un compte';
      }
    });

    const setLink = (key, href, text) => {
      const element = document.querySelector(`[data-auth-link="${key}"]`);
      if (!element) return;
      element.setAttribute('href', href);
      if (text) element.textContent = text;
    };
    if (user) {
      setLink('login', 'profil.html', 'Mon profil');
      setLink('create', 'publier.html', 'Publier');
      setLink('mobile-primary', 'publier.html', 'Publier une recette');
      setLink('mobile-secondary', 'profil.html', 'Mon profil');
      setLink('visitor', 'fil.html', 'Explorer le fil');
    } else {
      setLink('login', 'connexion.html', 'Se connecter');
      setLink('create', 'connexion.html?mode=register', 'Créer un compte');
      setLink('mobile-primary', 'connexion.html?mode=register', 'Créer un compte');
      setLink('mobile-secondary', 'connexion.html', 'Se connecter');
      setLink('visitor', 'fil.html', 'Découvrir en tant que visiteur');
    }
  };

  const showUnavailable = () => {
    document.body.removeAttribute('data-auth-guard');
    const main = document.querySelector('.app-content') || document.querySelector('main');
    if (!main) return;
    const notice = document.createElement('p');
    notice.className = 'notice is-error';
    notice.setAttribute('role', 'alert');
    notice.textContent = "Le service M'YAM est momentanément indisponible. Vérifiez votre connexion puis rechargez la page.";
    if (main.matches('.rules-layout, .interests-layout')) {
      main.textContent = '';
      main.append(notice);
      return;
    }
    main.textContent = '';
    const wrap = document.createElement('div');
    wrap.className = 'app-frame';
    wrap.append(notice);
    main.append(wrap);
  };

  const guardPage = async () => {
    if (!configured) {
      showUnavailable();
      return false;
    }
    await init();
    if (!state.user) {
      window.location.replace(loginUrl(currentRelative()));
      return false;
    }
    state.pageGuarded = true;
    document.body.removeAttribute('data-auth-guard');
    refreshAuthUI();
    return true;
  };

  window.MYAM_BACKEND = {
    configured,
    client,
    init,
    get session() { return state.session; },
    get user() { return state.user; },
    get profile() { return state.profile; },
    onChange(listener) { if (typeof listener === 'function') state.listeners.add(listener); },
    isLiked(id) { return state.likedIds.has(id); },
    isSaved(id) { return state.savedIds.has(id); },
    signIn,
    signUp,
    resendConfirmation,
    signOut,
    updatePassword,
    reauthenticate,
    resetPassword,
    describeAuthError,
    fetchRecipes,
    fetchRecipe,
    fetchMyRecipes,
    fetchSavedRecipes,
    fetchComments,
    toggleLike,
    toggleSaved,
    addComment,
    uploadMedia,
    deleteMedia,
    createRecipe,
    mediaUrl,
    fetchRegions,
    fetchPreferences,
    savePreferences,
    regionNamesForGroups,
    groupForRegionName,
    parseBudgetValue,
    guardPage,
    ensureSignedIn,
    loginUrl,
    safeNext,
    currentRelative,
    initials,
    formatFcfa,
    formatRelativeDate,
    normalizeRecipe,
    refreshAuthUI,
    friendlyError
  };
})();
