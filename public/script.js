// public/script.js
// This file makes the website work.
// It uses the Fetch API to talk to our Express API. It never talks to Supabase directly.

const API_URL = '/api/v1/movies';

// ----- Page elements -----

const movieGrid = document.querySelector('#movie-grid');
const listMessage = document.querySelector('#list-message');
const listMessageText = document.querySelector('#list-message-text');
const listMessageButton = document.querySelector('#list-message-button');

const filtersForm = document.querySelector('#filters');
const searchInput = document.querySelector('#search');
const genreFilter = document.querySelector('#genre-filter');
const statusFilter = document.querySelector('#status-filter');
const sortSelect = document.querySelector('#sort');

const movieDialog = document.querySelector('#movie-dialog');
const movieForm = document.querySelector('#movie-form');
const formTitle = document.querySelector('#form-title');
const formError = document.querySelector('#form-error');
const saveButton = document.querySelector('#save-button');

const deleteDialog = document.querySelector('#delete-dialog');
const deleteText = document.querySelector('#delete-text');
const deleteError = document.querySelector('#delete-error');
const confirmDeleteButton = document.querySelector('#confirm-delete');

const toast = document.querySelector('#toast');

// ----- Values the page needs to remember -----

let editingMovieId = null; // null means the form is adding a new movie
let deletingMovieId = null;
let latestRequest = 0; // helps us ignore old search results
let searchTimer;
let toastTimer;

// ----- API helper -----

// Send a request to the API and return its JSON.
// If the API reports a problem, throw an error with its message.
async function callApi(path = '', options = {}) {
  let response;
  let result;

  try {
    response = await fetch(API_URL + path, options);
    result = await response.json();
  } catch {
    throw new Error('Could not reach the server. Check that it is running, then try again.');
  }

  if (!response.ok) {
    const error = new Error(result.message);
    error.fields = result.errors || [];
    throw error;
  }

  return result;
}

// ----- Small helpers -----

// Create an element with a class and text.
// textContent is safe: the browser shows the text and never runs it as HTML.
function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 3000);
}

// Show a message in place of the movies, with an optional button.
function showListMessage(text, buttonText, buttonAction) {
  movieGrid.replaceChildren();
  listMessageText.textContent = text;
  listMessageButton.hidden = !buttonText;
  listMessageButton.textContent = buttonText || '';
  listMessageButton.onclick = buttonAction || null;
  listMessage.hidden = false;
}

// ----- Dashboard -----

async function loadStats() {
  const { data } = await callApi('/stats');

  document.querySelector('#stat-total').textContent = data.total;
  document.querySelector('#stat-plan').textContent = data.plan_to_watch;
  document.querySelector('#stat-watching').textContent = data.watching;
  document.querySelector('#stat-completed').textContent = data.completed;
}

// ----- Genre list -----

// Fill the genre filter with the genres that are in the watchlist.
async function loadGenres() {
  const { data: movies } = await callApi('?sort=title');

  // "Action" and "action" are the same genre, so keep only the first one.
  const genres = new Map();
  for (const movie of movies) {
    const key = movie.genre.toLowerCase();
    if (!genres.has(key)) genres.set(key, movie.genre);
  }
  const names = [...genres.values()].sort((a, b) => a.localeCompare(b));

  const selectedGenre = genreFilter.value;
  genreFilter.replaceChildren(
    new Option('All genres', ''),
    ...names.map((name) => new Option(name, name))
  );
  // Keep the selected genre if it still exists.
  genreFilter.value = names.includes(selectedGenre) ? selectedGenre : '';

  // Suggest the same genres in the add and edit form.
  document
    .querySelector('#genre-list')
    .replaceChildren(...names.map((name) => new Option(name, name)));
}

// ----- Watchlist -----

// Build the query string from the filters, for example ?search=star&status=Watching
function getFilterQuery() {
  const [sort, order] = sortSelect.value.split(':');
  const query = new URLSearchParams({ sort, order });

  if (searchInput.value.trim()) query.set('search', searchInput.value.trim());
  if (genreFilter.value) query.set('genre', genreFilter.value);
  if (statusFilter.value) query.set('status', statusFilter.value);

  return `?${query}`;
}

function hasFilters() {
  return Boolean(searchInput.value.trim() || genreFilter.value || statusFilter.value);
}

function clearFilters() {
  filtersForm.reset();
  loadMovies();
}

// Create the poster, or the first letter of the title if there is no poster.
function createPoster(movie) {
  const poster = createElement('div', 'poster');
  const letter = createElement('span', 'poster-letter', movie.title[0].toUpperCase());
  letter.setAttribute('aria-hidden', 'true');

  if (!movie.poster_url) {
    poster.append(letter);
    return poster;
  }

  const image = document.createElement('img');
  image.src = movie.poster_url;
  image.alt = `Poster of ${movie.title}`;
  image.loading = 'lazy';
  // If the image link is broken, show the letter.
  image.onerror = () => image.replaceWith(letter);
  poster.append(image);
  return poster;
}

function createMovieCard(movie) {
  const card = createElement('li', 'movie-card');

  // Status with its colored circle, and the rating.
  const dotClasses = {
    'Plan to Watch': 'plan',
    Watching: 'watching',
    Completed: 'completed',
  };
  const status = createElement('span');
  status.append(createElement('span', `dot ${dotClasses[movie.status]}`), movie.status);

  const state = createElement('div', 'movie-state');
  state.append(
    status,
    createElement('span', '', movie.rating ? `★ ${movie.rating} / 5` : 'Not rated')
  );

  const editButton = createElement('button', 'button', 'Edit');
  editButton.type = 'button';
  editButton.setAttribute('aria-label', `Edit ${movie.title}`);
  editButton.onclick = () => openMovieForm(movie);

  const deleteButton = createElement('button', 'button danger', 'Delete');
  deleteButton.type = 'button';
  deleteButton.setAttribute('aria-label', `Delete ${movie.title}`);
  deleteButton.onclick = () => openDeleteDialog(movie);

  const buttons = createElement('div', 'card-buttons');
  buttons.append(editButton, deleteButton);

  card.append(
    createPoster(movie),
    createElement('h3', '', movie.title),
    createElement('p', 'movie-details', `${movie.genre}, ${movie.release_year}`),
    state,
    buttons
  );
  return card;
}

async function loadMovies() {
  // Give this request a number. If a newer one starts, ignore this one's result.
  latestRequest += 1;
  const thisRequest = latestRequest;

  movieGrid.setAttribute('aria-busy', 'true');
  if (movieGrid.children.length === 0) {
    showListMessage('Loading movies…');
  }

  try {
    const { data: movies } = await callApi(getFilterQuery());
    if (thisRequest !== latestRequest) return;

    if (movies.length > 0) {
      listMessage.hidden = true;
      movieGrid.replaceChildren(...movies.map(createMovieCard));
    } else if (hasFilters()) {
      showListMessage('No movies match your search or filters.', 'Clear filters', clearFilters);
    } else {
      showListMessage('Your watchlist is empty.', 'Add your first movie', () => openMovieForm());
    }
  } catch (error) {
    if (thisRequest !== latestRequest) return;
    showListMessage(error.message, 'Try again', loadPage);
  }

  movieGrid.removeAttribute('aria-busy');
}

// Load every part of the page.
async function loadPage() {
  // If the numbers or genres fail to load, the watchlist below shows the error.
  await Promise.allSettled([loadStats(), loadGenres()]);
  await loadMovies();
}

// ----- Add and edit form -----

function clearFormErrors() {
  formError.textContent = '';
  for (const element of movieForm.querySelectorAll('.field-error')) {
    element.textContent = '';
  }
  for (const input of movieForm.querySelectorAll('[aria-invalid]')) {
    input.removeAttribute('aria-invalid');
  }
}

// Open the form. If a movie is given, fill the form with its details.
function openMovieForm(movie) {
  editingMovieId = movie ? movie.id : null;
  formTitle.textContent = movie ? 'Edit movie' : 'Add movie';
  saveButton.textContent = movie ? 'Save changes' : 'Save movie';

  movieForm.reset();
  clearFormErrors();

  if (movie) {
    for (const [field, value] of Object.entries(movie)) {
      const input = movieForm.elements[field];
      if (input) input.value = value ?? '';
    }
  }

  movieDialog.showModal();
}

// Read the form and prepare it for the API.
function getFormMovie() {
  const movie = Object.fromEntries(new FormData(movieForm));

  // Form values are always text. The API needs real numbers.
  movie.release_year = movie.release_year === '' ? null : Number(movie.release_year);
  movie.rating = movie.rating === '' ? null : Number(movie.rating);

  return movie;
}

// Show each API error below its field.
function showFormErrors(error) {
  if (!error.fields || error.fields.length === 0) {
    formError.textContent = error.message;
    return;
  }

  for (const { field, message } of error.fields) {
    movieForm.querySelector(`[data-error-for="${field}"]`).textContent = message;
    movieForm.elements[field].setAttribute('aria-invalid', 'true');
  }
  movieForm.querySelector('[aria-invalid]').focus();
}

async function saveMovie(event) {
  // Stop the browser from reloading the page.
  event.preventDefault();
  clearFormErrors();

  const buttonText = saveButton.textContent;
  saveButton.disabled = true;
  saveButton.textContent = 'Saving…';

  try {
    const result = await callApi(editingMovieId ? `/${editingMovieId}` : '', {
      method: editingMovieId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(getFormMovie()),
    });

    movieDialog.close();
    showToast(result.message);
    await loadPage();
  } catch (error) {
    showFormErrors(error);
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = buttonText;
  }
}

// ----- Delete -----

function openDeleteDialog(movie) {
  deletingMovieId = movie.id;
  deleteText.textContent = `"${movie.title}" will be removed from your watchlist. You cannot undo this.`;
  deleteError.textContent = '';
  deleteDialog.showModal();
}

async function deleteMovie() {
  deleteError.textContent = '';
  confirmDeleteButton.disabled = true;
  confirmDeleteButton.textContent = 'Deleting…';

  try {
    const result = await callApi(`/${deletingMovieId}`, { method: 'DELETE' });

    deleteDialog.close();
    showToast(result.message);
    await loadPage();
  } catch (error) {
    deleteError.textContent = error.message;
  } finally {
    confirmDeleteButton.disabled = false;
    confirmDeleteButton.textContent = 'Delete movie';
  }
}

// ----- Connect the buttons and fields to the functions -----

document.querySelector('#add-button').addEventListener('click', () => openMovieForm());
document.querySelector('#cancel-form').addEventListener('click', () => movieDialog.close());
document.querySelector('#cancel-delete').addEventListener('click', () => deleteDialog.close());
movieForm.addEventListener('submit', saveMovie);
confirmDeleteButton.addEventListener('click', deleteMovie);

// Wait until the user stops typing before searching.
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadMovies, 300);
});
genreFilter.addEventListener('change', loadMovies);
statusFilter.addEventListener('change', loadMovies);
sortSelect.addEventListener('change', loadMovies);

// Pressing Enter in the search box should search, not reload the page.
filtersForm.addEventListener('submit', (event) => {
  event.preventDefault();
  clearTimeout(searchTimer);
  loadMovies();
});

// Start the page.
loadPage();
