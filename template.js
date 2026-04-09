function getPokemonCardTemplate(typeClass, pokemonId, name, imageUrl, typeListMarkup) {
  return `
    <article class="pokemon-card ${typeClass}" data-name="${name}">
      ${getPokemonIdTemplate(pokemonId)}
      <h2 class="card-name">${name}</h2>
      ${getPokemonImageTemplate('card-image', imageUrl, name)}
      ${getTypeListTemplate(typeListMarkup)}
    </article>
  `;
}

function getOverlayTemplate(imageBoxClass, headerMarkup, imageMarkup, typeListMarkup, infoMarkup) {
  return `
    <div class="overlay-content">
      <div class="overlay-image-box ${imageBoxClass}">
        ${headerMarkup}
        ${imageMarkup}
        ${getTypeListTemplate(typeListMarkup)}
      </div>
      <div class="overlay-info">${infoMarkup}</div>
    </div>
  `;
}

function getPokemonIdTemplate(pokemonId) {
  return `<p class="pokemon-id">#${pokemonId}</p>`;
}

function getOverlayHeaderTemplate(pokemonId, name) {
  return `
    <div>
      ${getPokemonIdTemplate(pokemonId)}
      <h2 class="overlay-name">${name}</h2>
    </div>
  `;
}

function getOverlayInfoTemplate(statsMarkup) {
  return `
    <h3>Base stats</h3>
    <div class="stat-list">${statsMarkup}</div>
  `;
}

function getPokemonImageTemplate(className, imageUrl, name) {
  return `<img class="${className}" src="${imageUrl}" alt="${name}">`;
}

function getTypeListTemplate(typeListMarkup) {
  return `<ul class="type-list">${typeListMarkup}</ul>`;
}

function getTypeBadgeTemplate(typeName) {
  return `<li class="type-badge">${typeName}</li>`;
}

function getStatRowTemplate(statName, statValue, barWidth) {
  return `
    <div class="stat-row">
      <div class="stat-bar-label">
        <span>${statName}</span>
        <span>${statValue}</span>
      </div>
      <div class="stat-bar"><div class="stat-bar-fill" style="width: ${barWidth}%"></div></div>
    </div>
  `;
}

function getOverlaySpinnerTemplate() {
  return '<div class="overlay-spinner"></div>';
}