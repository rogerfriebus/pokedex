const BASE_URL = 'https://pokeapi.co/api/v2/pokemon';
const POKEMON_LIMIT = 151;
const PAGE_SIZE = 20;

const appState = {
  allPokemonNames: [],
  currentPokemonNames: [],
  loadedPokemon: {},
  renderedCount: 0,
  selectedIndex: 0,
  activeSearchTerm: '',
};

const dom = {};

async function init() {
  cacheDomElements();
  bindEvents();
  await loadPokemonNames();
  resetPokemonList();
  await renderNextBatch();
}

function cacheDomElements() {
  dom.searchInput = document.getElementById('searchInput');
  dom.searchButton = document.getElementById('searchButton');
  dom.cardContainer = document.getElementById('cardContainer');
  dom.loadMoreButton = document.getElementById('loadMoreButton');
  dom.loadMoreButtonText = document.getElementById('loadMoreButtonText');
  dom.loadMoreSpinner = document.getElementById('loadMoreSpinner');
  dom.emptyState = document.getElementById('emptyState');
  dom.overlay = document.getElementById('overlay');
  dom.overlayContent = document.getElementById('overlayContent');
  dom.closeOverlayButton = document.getElementById('closeOverlayButton');
  dom.prevButton = document.getElementById('prevButton');
  dom.nextButton = document.getElementById('nextButton');
}

function bindEvents() {
  dom.searchInput.addEventListener('input', handleSearchInput);
  dom.searchInput.addEventListener('keydown', handleSearchKeydown);
  dom.searchButton.addEventListener('click', handleSearchButtonClick);
  dom.loadMoreButton.addEventListener('click', renderNextBatch);
  dom.cardContainer.addEventListener('click', handleCardClick);
  dom.closeOverlayButton.addEventListener('click', closeOverlay);
  dom.overlay.addEventListener('click', handleOverlayClick);
  dom.prevButton.addEventListener('click', showPreviousPokemon);
  dom.nextButton.addEventListener('click', showNextPokemon);
  document.addEventListener('keydown', handleEscapeKey);
}

async function loadPokemonNames() {
  try {
    showListSpinner();
    const data = await getJson(`${BASE_URL}?limit=${POKEMON_LIMIT}&offset=0`);
    appState.allPokemonNames = data.results.map((pokemon) => pokemon.name);
  } catch (error) {
    showErrorState('Could not load Pokémon. Please reload the page.');
  }
}

function handleSearchInput() {
  const searchValue = getSearchValue();
  syncSearchMode(searchValue);
  updateSearchButton(searchValue);

  if (searchValue.length === 0) {
    resetAfterSearch();
  }
}

function handleSearchKeydown(event) {
  if (event.key === 'Enter' && !dom.searchButton.disabled) {
    handleSearchButtonClick();
  }
}

function handleSearchButtonClick() {
  if (isBackButtonState()) {
    resetSearchInput();
    resetAfterSearch();
    return;
  }

  searchPokemon();
}

function getSearchValue() {
  return dom.searchInput.value.trim().toLowerCase();
}

function isBackButtonState() {
  return dom.searchButton.textContent === 'Back';
}

function resetSearchInput() {
  dom.searchInput.value = '';
}

function syncSearchMode(searchValue) {
  if (searchValue !== appState.activeSearchTerm) {
    appState.activeSearchTerm = '';
  }
}

function updateSearchButton(searchValue) {
  if (appState.activeSearchTerm.length > 0) {
    dom.searchButton.disabled = false;
    dom.searchButton.textContent = 'Back';
    return;
  }

  dom.searchButton.disabled = searchValue.length < 3;
  dom.searchButton.textContent = 'Search';
}

function resetPokemonList() {
  appState.currentPokemonNames = [...appState.allPokemonNames];
  appState.renderedCount = 0;
}

async function searchPokemon() {
  const searchValue = getSearchValue();

  if (searchValue.length < 3) {
    return;
  }

  appState.activeSearchTerm = searchValue;
  appState.currentPokemonNames = getFilteredPokemonNames(searchValue);
  updateSearchButton(searchValue);
  await renderFreshList();
}

function getFilteredPokemonNames(searchValue) {
  return appState.allPokemonNames.filter((pokemonName) => {
    return pokemonName.includes(searchValue);
  });
}

async function resetAfterSearch() {
  appState.activeSearchTerm = '';
  resetPokemonList();
  updateSearchButton(getSearchValue());
  await renderFreshList();
}

async function renderFreshList() {
  appState.renderedCount = 0;
  dom.cardContainer.innerHTML = '';
  hideEmptyState();

  if (appState.currentPokemonNames.length === 0) {
    showEmptyState('No Pokémon found', 'Try a different search term.');
    updateLoadMoreButton();
    return;
  }

  await renderNextBatch();
}

async function renderNextBatch() {
  const pokemonNames = getNextPokemonNames();

  if (pokemonNames.length === 0) {
    updateLoadMoreButton();
    return;
  }

  disableLoadMoreButton(true);
  toggleLoadMoreLoading(true);

  try {
    const cardsMarkup = await loadPokemonCardsMarkup(pokemonNames);
    renderLoadedCards(cardsMarkup, pokemonNames.length);
  } catch (error) {
    showErrorState('Could not load more Pokémon. Please try again.');
  }

  toggleLoadMoreLoading(false);
  updateLoadMoreButton();
}

function getNextPokemonNames() {
  const startIndex = appState.renderedCount;
  const endIndex = startIndex + PAGE_SIZE;
  return appState.currentPokemonNames.slice(startIndex, endIndex);
}

function toggleLoadMoreLoading(isLoading) {
  dom.loadMoreSpinner.classList.toggle('d-none', !isLoading);
  dom.loadMoreButtonText.textContent = isLoading ? 'Loading...' : 'Load More';
}

async function getPokemonData(name) {
  if (appState.loadedPokemon[name]) {
    return appState.loadedPokemon[name];
  }

  const pokemon = await getJson(`${BASE_URL}/${name}`);
  appState.loadedPokemon[name] = pokemon;
  return pokemon;
}

async function getJson(url) {
  const response = await fetch(url);
  return response.json();
}

function handleCardClick(event) {
  const card = event.target.closest('[data-name]');

  if (!card) {
    return;
  }

  appState.selectedIndex = appState.currentPokemonNames.indexOf(card.dataset.name);
  openOverlay();
}

async function openOverlay() {
  dom.overlay.classList.remove('d-none');
  document.body.classList.add('no-scroll');
  dom.overlayContent.innerHTML = getOverlaySpinnerTemplate();
  await renderOverlayPokemon();
}

function closeOverlay() {
  dom.overlay.classList.add('d-none');
  document.body.classList.remove('no-scroll');
}

function handleOverlayClick(event) {
  if (event.target.classList.contains('overlay-backdrop')) {
    closeOverlay();
  }
}

function handleEscapeKey(event) {
  const isOverlayOpen = !dom.overlay.classList.contains('d-none');

  if (event.key === 'Escape' && isOverlayOpen) {
    closeOverlay();
  }
}

async function renderOverlayPokemon() {
  const pokemonName = appState.currentPokemonNames[appState.selectedIndex];
  const pokemon = await getPokemonData(pokemonName);
  dom.overlayContent.innerHTML = getOverlayMarkup(pokemon);
  updateOverlayButtons();
}

function getOverlayMarkup(pokemon) {
  const imageBoxClass = getTypeClass(pokemon.types[0].type.name);
  const headerMarkup = getOverlayHeaderMarkup(pokemon);
  const imageMarkup = getPokemonImageMarkup('overlay-image', pokemon);
  const typeListMarkup = getTypeBadgesMarkup(pokemon.types);
  const infoMarkup = getOverlayInfoMarkup(pokemon.stats);

  return getOverlayTemplate(
    imageBoxClass,
    headerMarkup,
    imageMarkup,
    typeListMarkup,
    infoMarkup,
  );
}

function getOverlayHeaderMarkup(pokemon) {
  return getOverlayHeaderTemplate(getPokemonId(pokemon.id), pokemon.name);
}

function getOverlayInfoMarkup(stats) {
  const statsMarkup = getStatsMarkup(stats);
  return getOverlayInfoTemplate(statsMarkup);
}

async function showPreviousPokemon() {
  if (appState.selectedIndex === 0) {
    return;
  }

  appState.selectedIndex--;
  await refreshOverlayContent();
}

async function showNextPokemon() {
  const lastIndex = appState.currentPokemonNames.length - 1;

  if (appState.selectedIndex >= lastIndex) {
    return;
  }

  appState.selectedIndex++;
  await refreshOverlayContent();
}

async function refreshOverlayContent() {
  dom.overlayContent.innerHTML = getOverlaySpinnerTemplate();
  await renderOverlayPokemon();
}

function updateOverlayButtons() {
  const lastIndex = appState.currentPokemonNames.length - 1;
  dom.prevButton.disabled = appState.selectedIndex === 0;
  dom.nextButton.disabled = appState.selectedIndex === lastIndex;
}

function updateLoadMoreButton() {
  const hasMorePokemon = appState.renderedCount < appState.currentPokemonNames.length;
  dom.loadMoreButton.disabled = !hasMorePokemon;
  dom.loadMoreButton.classList.toggle('d-none', appState.currentPokemonNames.length === 0);
}

function disableLoadMoreButton(isDisabled) {
  dom.loadMoreButton.disabled = isDisabled;
}

function showEmptyState(title, text) {
  dom.emptyState.innerHTML = `
    <h2>${title}</h2>
    <p>${text}</p>
  `;
  dom.emptyState.classList.remove('d-none');
}

function hideEmptyState() {
  dom.emptyState.classList.add('d-none');
}

function showErrorState(message) {
  dom.cardContainer.innerHTML = '';
  showEmptyState('Something went wrong', message);
  updateLoadMoreButton();
}

function showListSpinner() {
  dom.cardContainer.innerHTML = '<div class="spinner-box"><div class="spinner"></div></div>';
}

async function loadPokemonCardsMarkup(pokemonNames) {
  const cards = [];

  for (const pokemonName of pokemonNames) {
    const pokemon = await getPokemonData(pokemonName);
    cards.push(getPokemonCardMarkup(pokemon));
  }

  return cards.join('');
}

function getPokemonCardMarkup(pokemon) {
  const typeClass = getTypeClass(pokemon.types[0].type.name);
  const pokemonId = getPokemonId(pokemon.id);
  const imageUrl = getPokemonImage(pokemon);
  const typeListMarkup = getTypeBadgesMarkup(pokemon.types);

  return getPokemonCardTemplate(typeClass, pokemonId, pokemon.name, imageUrl, typeListMarkup);
}

function getPokemonId(id) {
  return String(id).padStart(3, '0');
}

function getPokemonImage(pokemon) {
  return pokemon.sprites.other['official-artwork'].front_default || pokemon.sprites.front_default;
}

function getTypeClass(typeName) {
  return `type-${typeName}`;
}

function getPokemonImageMarkup(className, pokemon) {
  return getPokemonImageTemplate(className, getPokemonImage(pokemon), pokemon.name);
}

function getTypeBadgesMarkup(types) {
  return types.map((type) => {
    return getTypeBadgeTemplate(type.type.name);
  }).join('');
}

function getStatsMarkup(stats) {
  return stats.map((stat) => {
    return getStatMarkup(stat);
  }).join('');
}

function getStatMarkup(stat) {
  const statLabel = formatStatName(stat.stat.name);
  const statValue = stat.base_stat;
  const barWidth = getStatBarWidth(statValue);

  return getStatRowTemplate(statLabel, statValue, barWidth);
}

function formatStatName(statName) {
  return statName.replace('-', ' ');
}

function getStatBarWidth(statValue) {
  const maxValue = 180;
  const safeValue = Math.min(statValue, maxValue);
  return (safeValue / maxValue) * 100;
}

function renderLoadedCards(cardsMarkup, loadedCount) {
  insertCards(cardsMarkup);
  appState.renderedCount += loadedCount;
}

function insertCards(cardsMarkup) {
  if (appState.renderedCount === 0) {
    dom.cardContainer.innerHTML = cardsMarkup;
    return;
  }

  dom.cardContainer.innerHTML += cardsMarkup;
}