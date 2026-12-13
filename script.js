const TMDB_IMG = "https://image.tmdb.org/t/p";
const MAX_THEMES_SHOWN = 6;

let movies = [];
let currentPage = 1;
let rowsPerPage = 100;
let currentSortKey = null;
let currentSortOrder = "asc";

function debounce(func, delay) {
  let timeout;
  return function (...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), delay);
  };
}

document.addEventListener("DOMContentLoaded", () => {
  // Click a poster thumbnail to see a larger version
  document.addEventListener("click", e => {
    const link = e.target.closest(".poster-link");
    if (!link) return;
    e.preventDefault();
    openLightbox(link.href, link.dataset.title);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeLightbox();
  });

  fetch("movies.json")
    .then(res => res.json())
    .then(data => {
      movies = data;
      const searchInput = document.getElementById("search-bar");
      searchInput.addEventListener("input", debounce(() => {
        currentPage = 1;
        applyFilters();
      }, 300));

      populateFilters(data);
      applyFilters();
    });

  document.querySelectorAll("th").forEach(th => {
    const key = th.dataset.key;
    if (!key) return; // Skip unsortable headers

    th.addEventListener("click", () => {
      if (currentSortKey === key) {
        currentSortOrder = currentSortOrder === "asc" ? "desc" : "asc";
      } else {
        currentSortKey = key;
        currentSortOrder = "asc";
      }
      applyFilters();
    });
  });

  document.querySelectorAll("#controls input, #controls select").forEach(el => {
    el.addEventListener("input", () => {
      currentPage = 1;
      applyFilters();
    });
  });

  document.getElementById("reset-filters").addEventListener("click", () => {
    document.querySelectorAll("#controls input, #controls select").forEach(el => {
      el.value = "";
    });
    currentPage = 1;
    applyFilters();
  });

  document.getElementById("prevPage").addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      applyFilters();
    }
  });

  document.getElementById("nextPage").addEventListener("click", () => {
    const totalPages = Math.ceil(filteredMovies.length / rowsPerPage);
    if (currentPage < totalPages) {
      currentPage++;
      applyFilters();
    }
  });

  document.getElementById("rows-select").addEventListener("change", e => {
    rowsPerPage = parseInt(e.target.value);
    currentPage = 1;
    applyFilters();
  });
});

function populateFilters(data) {
  const genreSet = new Set();
  const yearSet = new Set();
  const bearSet = new Set();
  const hubbySet = new Set();

  data.forEach(movie => {
    movie.genre.forEach(g => genreSet.add(g));
    yearSet.add(movie.year);
    bearSet.add(movie.bearHandsRating);
    hubbySet.add(movie.hubbyBearRating);
  });

  populateSelect("genre-select", [...genreSet], "alpha");
  populateSelect("year-select", [...yearSet], "numeric");
  populateSelect("bear-rating-select", [...bearSet], "numeric");
  populateSelect("hubby-rating-select", [...hubbySet], "numeric");
}

function populateSelect(id, values, sortType = "numeric") {
  const select = document.getElementById(id);

  // Clear existing options
  select.innerHTML = '<option value="">All</option>';

  // Sort values
  if (sortType === "alpha") {
    values.sort((a, b) => a.localeCompare(b));
  } else {
    values.sort((a, b) => a - b);
  }

  // Populate options
  values.forEach(val => {
    const option = document.createElement("option");
    option.value = val;
    option.textContent = val;
    select.appendChild(option);
  });
}

let filteredMovies = [];

function applyFilters() {
  const genre = document.getElementById("genre-select").value;
  const year = document.getElementById("year-select").value;
  const director = document.getElementById("director-filter").value.toLowerCase();
  const writer = document.getElementById("writer-filter").value.toLowerCase();
  const bearRating = document.getElementById("bear-rating-select").value;
  const hubbyRating = document.getElementById("hubby-rating-select").value;
  const actorQuery = document.getElementById("actor-filter").value.toLowerCase();
  const producerQuery = document.getElementById("producer-filter").value.toLowerCase();
  const productionQuery = document.getElementById("production-filter").value.toLowerCase();
  const themeQuery = document.getElementById("theme-filter").value.toLowerCase();
  const startDate = document.getElementById("start-date").value;
  const endDate = document.getElementById("end-date").value;
  const searchQuery = document.getElementById("search-bar").value.toLowerCase();

  filteredMovies = movies.filter(movie => {
    const matchesSearch =
      !searchQuery ||
        movie.title?.toLowerCase().includes(searchQuery) ||
        movie.directors?.some(d => d.toLowerCase().includes(searchQuery)) ||
        movie.writers?.some(w => w.toLowerCase().includes(searchQuery)) ||
        movie.producers?.some(p => p.toLowerCase().includes(searchQuery)) ||
        movie.actors?.some(a => a.toLowerCase().includes(searchQuery)) ||
        movie.productionCompanies?.some(p => p.toLowerCase().includes(searchQuery)) ||
        movie.themesKeywords?.some(t => t.toLowerCase().includes(searchQuery));


    return (
      matchesSearch &&
      (!genre || movie.genre.includes(genre)) &&
      (!year || movie.year == year) &&
      (!bearRating || movie.bearHandsRating == bearRating) &&
      (!hubbyRating || movie.hubbyBearRating == hubbyRating) &&
      (!director || movie.directors.some(d => d.toLowerCase().includes(director))) &&
      (!writer || movie.writers.some(w => w.toLowerCase().includes(writer))) &&
      (!actorQuery || movie.actors.some(a => a.toLowerCase().includes(actorQuery))) &&
      (!producerQuery || movie.producers?.some(p => p.toLowerCase().includes(producerQuery))) &&
      (!productionQuery || movie.productionCompanies?.some(p => p.toLowerCase().includes(productionQuery))) &&
      (!themeQuery || movie.themesKeywords.some(t => t.toLowerCase().includes(themeQuery))) &&
      (!startDate || new Date(movie.dateWatched) >= new Date(startDate)) &&
      (!endDate || new Date(movie.dateWatched) <= new Date(endDate))
    );
  });


  if (currentSortKey) {
    filteredMovies.sort((a, b) => {
      const valA = a[currentSortKey];
      const valB = b[currentSortKey];

      if (typeof valA === "boolean" && typeof valB === "boolean") {
        return currentSortOrder === "asc"
          ? Number(valA) - Number(valB)
          : Number(valB) - Number(valA);
      }

      if (typeof valA === "string" && typeof valB === "string") {
        return currentSortOrder === "asc"
          ? valA.localeCompare(valB)
          : valB.localeCompare(valA);
      }

      return currentSortOrder === "asc" ? valA - valB : valB - valA;
    });
  }

  renderTable();
}

function formatDate(dateStr) {
  // "YYYY-MM-DD" -> "MM/DD/YYYY"
  const [year, month, day] = dateStr.split("-");
  return `${month.padStart(2, "0")}/${day.padStart(2, "0")}/${year}`;
}

function renderTable() {
  const tbody = document.querySelector("#movie-table tbody");
  tbody.innerHTML = "";

  const start = (currentPage - 1) * rowsPerPage;
  const pageMovies = filteredMovies.slice(start, start + rowsPerPage);

  pageMovies.forEach(movie => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td class="poster-cell">${renderPoster(movie)}</td>
      <td class="title-cell">${movie.title}</td>
      <td>${movie.year}</td>
      <td>${movie.genre.join(", ")}</td>
      <td class="rating">${movie.bearHandsRating}</td>
      <td class="rating">${movie.hubbyBearRating}</td>
      <td>${renderExpandableCell(movie.actors)}</td>
      <td>${renderExpandableCell(movie.directors)}</td>
      <td>${renderExpandableCell(movie.writers)}</td>
      <td>${renderExpandableCell(movie.producers)}</td>
      <td>${renderExpandableCell(movie.productionCompanies)}</td>
      <td>${formatDate(movie.dateWatched)}</td>
      <td>${movie.themesKeywords.slice(0, MAX_THEMES_SHOWN).join(", ")}</td>
    `;
    tbody.appendChild(row);
  });

  const totalPages = Math.ceil(filteredMovies.length / rowsPerPage);
  document.getElementById("pageIndicator").textContent = `Page ${currentPage} of ${totalPages}`;
}

function renderPoster(movie) {
  if (!movie.posterPath) return "";
  const title = String(movie.title).replace(/"/g, "&quot;");
  return `<a class="poster-link" href="${TMDB_IMG}/w500${movie.posterPath}" data-title="${title}" target="_blank" rel="noopener">` +
    `<img class="poster" src="${TMDB_IMG}/w92${movie.posterPath}" alt="${title} poster" loading="lazy"></a>`;
}

function openLightbox(src, title) {
  closeLightbox();
  const box = document.createElement("div");
  box.id = "lightbox";
  box.innerHTML = `<img src="${src}" alt=""><div class="caption"></div>`;
  box.querySelector(".caption").textContent = title || "";
  box.addEventListener("click", closeLightbox);
  document.body.appendChild(box);
}

function closeLightbox() {
  const box = document.getElementById("lightbox");
  if (box) box.remove();
}

function renderExpandableCell(items) {
  if (!items || items.length === 0) return "";

  const preview = items.slice(0, 3).join(", ");
  const full = items.join(", ");
  const moreCount = items.length - 3;

  return `
    <div class="toggle-wrapper">
      <div class="preview">${preview}${moreCount > 0 ? ` <a href="#" onclick="toggleField(event, this)">+${moreCount} more</a>` : ""}</div>
      <div class="full" style="display:none;">${full} <a href="#" onclick="toggleField(event, this)">Show less</a></div>
    </div>
  `;
}

function toggleField(event, el) {
  event.preventDefault();
  const wrapper = el.closest(".toggle-wrapper");
  const preview = wrapper.querySelector(".preview");
  const full = wrapper.querySelector(".full");

  const isExpanding = preview.style.display !== "none";
  preview.style.display = isExpanding ? "none" : "inline";
  full.style.display = isExpanding ? "inline" : "none";
}