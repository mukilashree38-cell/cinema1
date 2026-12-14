
// ==========================================
// CINEWORLD - COMPLETE BEGINNER FRIENDLY JS
// ==========================================

// Add your TMDB API key between the quotes.
const API_KEY = "e1510647308cad317a97db13c4d7326b";

console.log("CineWorld JavaScript Loaded");

const BASE_URL = "https://api.themoviedb.org/3";
const IMAGE_URL = "https://image.tmdb.org/t/p/w500";

// Website selections
let selectedType = "movie";
let selectedLanguage = "";
let selectedEra = "All";

let currentPage = 1;
let currentLetter = "";
let currentTitles = [];
let currentSearchMode = false;

// Era year ranges
const eraYears = {
    "80s": ["1980-01-01", "1989-12-31"],
    "90s": ["1990-01-01", "1999-12-31"],
    "2K": ["2000-01-01", "2010-12-31"],
    "Gen Z": ["2011-01-01", "2026-12-31"]
};

// Local Storage
let watchlist = [];
let recentlyViewed = [];

try {
    watchlist = JSON.parse(localStorage.getItem("cineWorldWatchlist") || "[]");
    recentlyViewed = JSON.parse(localStorage.getItem("cineWorldRecentlyViewed") || "[]");
} catch (error) {
    console.warn("Saved data could not be read.", error);
    watchlist = [];
    recentlyViewed = [];
}


// ==========================================
// 1. BASIC PAGE FLOW
// ==========================================

function chooseType(type) {

    selectedType = type;

    document.getElementById("typePage").classList.add("hidden");
    document.getElementById("languagePage").classList.remove("hidden");

    if (type === "tv") {
        document.body.classList.add("series-mode");
    } else {
        document.body.classList.remove("series-mode");
    }
}


function continueToEra() {

    selectedLanguage = document.getElementById("language").value;

    if (!selectedLanguage) {
        alert("Please select a language.");
        return;
    }

    document.getElementById("languagePage").classList.add("hidden");
    document.getElementById("eraPage").classList.remove("hidden");
}


function selectEra(era) {

    selectedEra = era;

    document.getElementById("eraPage").classList.add("hidden");
    document.getElementById("homePage").classList.remove("hidden");

    const typeName = selectedType === "movie" ? "Movies" : "Series";

    document.getElementById("browseHeading").textContent =
        "Explore " + typeName;

    document.getElementById("heroTitle").textContent =
        selectedType === "movie"
            ? "Discover Movies. Feel Every Story."
            : "Discover Series. Enjoy Every Episode.";

    createAlphabetButtons();

    loadMainCollection();
    loadTrending();
    loadTopRated();
    loadUpcoming();

    displayWatchlist();
    displayRecentlyViewed();
}


function backToStart() {

    document.getElementById("homePage").classList.add("hidden");
    document.getElementById("typePage").classList.remove("hidden");

    document.getElementById("languagePage").classList.add("hidden");
    document.getElementById("eraPage").classList.add("hidden");

    closeDetails();
}


function showSection(sectionId) {

    const section = document.getElementById(sectionId);

    if (!section) {
        console.warn("Section not found:", sectionId);
        return;
    }

    document.getElementById("detailsSection").classList.add("hidden");

    section.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// ==========================================
// 2. TMDB API HELPER
// ==========================================

async function getData(endpoint) {

    if (!API_KEY || API_KEY.trim() === "") {

        alert("Please add your TMDB API key in script.js.");

        throw new Error("TMDB API key is missing.");
    }

    const joiner = endpoint.includes("?") ? "&" : "?";

    const url =
        BASE_URL + endpoint +
        joiner + "api_key=" + encodeURIComponent(API_KEY);

    const response = await fetch(url);

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.status_message || "TMDB request failed: " + response.status
        );
    }

    return data;
}


// ==========================================
// 3. COMMON FUNCTIONS
// ==========================================

function getTitle(item) {

    return selectedType === "movie"
        ? item.title
        : item.name;
}


function getDate(item) {

    return selectedType === "movie"
        ? item.release_date
        : item.first_air_date;
}


function getEndpointName() {

    return selectedType === "movie" ? "movie" : "tv";
}


function getLanguageParameter() {

    return "&with_original_language=" + selectedLanguage;
}


function getEraParameter() {

    if (selectedEra === "All" || !eraYears[selectedEra]) {
        return "";
    }

    const dates = eraYears[selectedEra];

    if (selectedType === "movie") {

        return "&primary_release_date.gte=" + dates[0] +
            "&primary_release_date.lte=" + dates[1];
    }

    return "&first_air_date.gte=" + dates[0] +
        "&first_air_date.lte=" + dates[1];
}


function showError(message, containerId = "movieContainer") {

    const container = document.getElementById(containerId);

    if (container) {

        container.innerHTML = "";

        const errorText = document.createElement("p");
        errorText.textContent = message;

        container.appendChild(errorText);
    }
}


function saveToStorage() {

    localStorage.setItem(
        "cineWorldWatchlist",
        JSON.stringify(watchlist)
    );

    localStorage.setItem(
        "cineWorldRecentlyViewed",
        JSON.stringify(recentlyViewed)
    );
}


// ==========================================
// 4. MAIN COLLECTION
// ==========================================

async function loadMainCollection() {

    currentPage = 1;
    currentLetter = "";
    currentSearchMode = false;

    // Remove active style from A-Z buttons
    document.querySelectorAll(".alphabet-list button").forEach(function(button) {
        button.classList.remove("active");
    });

    document.getElementById("loadMoreButton")
        .classList.remove("hidden");

    await loadTitles(false);
}


async function loadTitles(addMore) {

    const container = document.getElementById("movieContainer");

    if (!addMore) {
        container.innerHTML = "<p>Loading...</p>";
    }

    try {

        const sortBy = document.getElementById("sortSelect").value;

        let dateSort = sortBy;

        if (selectedType === "tv") {

            if (sortBy === "primary_release_date.desc") {
                dateSort = "first_air_date.desc";
            }

            if (sortBy === "primary_release_date.asc") {
                dateSort = "first_air_date.asc";
            }
        }

        const endpoint =
            "/discover/" + selectedType +
            "?language=" + selectedLanguage +
            "&sort_by=" + dateSort +
            getLanguageParameter() +
            getEraParameter() +
            "&page=" + currentPage;

        const data = await getData(endpoint);

        if (!addMore) {

            currentTitles = data.results || [];
            container.innerHTML = "";

        } else {

            currentTitles = currentTitles.concat(data.results || []);
        }

        displayTitles(data.results || [], container);

        updateCompareOptions();

        document.getElementById("loadMoreButton").classList.toggle(
            "hidden",
            currentPage >= data.total_pages || currentPage >= 500
        );

        if (currentTitles.length === 0) {
            container.innerHTML = "<p>No titles found.</p>";
        }

    } catch (error) {

        console.error("Loading error:", error);

        showError(
            "Unable to load titles. " + error.message
        );
    }
}


function loadMoreTitles() {

    currentPage++;

    loadTitles(true);
}


function changeSort() {

    loadMainCollection();
}


// ==========================================
// 5. DOWNLOAD / OFFICIAL VIEWING OPTIONS
// ==========================================

// Opens official viewing options listed by TMDB.
// This is not a direct movie file download.

async function openDownloadOptions(id, type) {

    try {

        const data = await getData(
            "/" + type + "/" + id + "/watch/providers"
        );

        const india = data.results && data.results.IN;

        if (india && india.link) {

            window.location.href = india.link;

        } else {

            alert(
                "No official streaming provider is currently listed for this title in India."
            );
        }

    } catch (error) {

        console.error("Official viewing options error:", error);

        alert(
            "Unable to find official viewing options. Please check your API key and try again."
        );
    }
}


function addDownloadButton(buttons, id, type) {

    const downloadButton = document.createElement("button");

    downloadButton.textContent = "Download";
    downloadButton.className = "secondary-button";
    downloadButton.title = "Open official streaming / offline-download options";

    downloadButton.onclick = function() {
        openDownloadOptions(id, type);
    };

    buttons.appendChild(downloadButton);
}


// ==========================================
// 6. CREATE TITLE CARDS
// ==========================================

function displayTitles(items, container) {

    items.forEach(function(item) {

        const title =
            selectedType === "movie"
                ? item.title || "Untitled"
                : item.name || "Untitled";

        const date =
            selectedType === "movie"
                ? item.release_date
                : item.first_air_date;

        const poster = item.poster_path
            ? IMAGE_URL + item.poster_path
            : "https://via.placeholder.com/500x750?text=No+Poster";

        const rating = item.vote_average
            ? item.vote_average.toFixed(1)
            : "N/A";

        const card = document.createElement("div");
        card.className = "movie-card";

        const image = document.createElement("img");

        image.src = poster;
        image.alt = title;
        image.loading = "lazy";

        const info = document.createElement("div");
        info.className = "card-info";

        const heading = document.createElement("h3");
        heading.textContent = title;

        const dateText = document.createElement("p");
        dateText.textContent = "Release: " + (date || "Not available");

        const ratingText = document.createElement("p");
        ratingText.textContent = "⭐ " + rating;

        const buttons = document.createElement("div");
        buttons.className = "card-buttons";

        // View Details
        const detailsButton = document.createElement("button");

        detailsButton.textContent = "View Details";

        detailsButton.onclick = function() {
            openDetails(item.id, selectedType);
        };

        // Watchlist
        const saveButton = document.createElement("button");

        saveButton.textContent = "＋ Watchlist";
        saveButton.className = "secondary-button";

        saveButton.onclick = function() {
            saveTitle(item);
        };

        buttons.appendChild(detailsButton);
        buttons.appendChild(saveButton);

        // Download
        addDownloadButton(buttons, item.id, selectedType);

        info.appendChild(heading);
        info.appendChild(dateText);
        info.appendChild(ratingText);
        info.appendChild(buttons);

        card.appendChild(image);
        card.appendChild(info);

        container.appendChild(card);
    });
}


// ==========================================
// 7. SEARCH
// ==========================================

async function searchTitles() {

    const query = document.getElementById("searchInput").value.trim();

    if (!query) {

        alert("Please enter a title to search.");
        return;
    }

    const container = document.getElementById("movieContainer");

    container.innerHTML = "<p>Searching...</p>";

    currentSearchMode = true;
    currentLetter = "";

    document.querySelectorAll(".alphabet-list button").forEach(function(button) {
        button.classList.remove("active");
    });

    try {

        const endpoint =
            "/search/" + selectedType +
            "?query=" + encodeURIComponent(query) +
            "&language=" + selectedLanguage;

        const data = await getData(endpoint);

        currentTitles = data.results || [];

        container.innerHTML = "";

        displayTitles(currentTitles, container);

        updateCompareOptions();

        document.getElementById("loadMoreButton")
            .classList.add("hidden");

        if (currentTitles.length === 0) {
            container.innerHTML = "<p>No results found.</p>";
        }

    } catch (error) {

        console.error(error);

        showError("Search failed. " + error.message);
    }
}


function clearSearch() {

    document.getElementById("searchInput").value = "";

    document.getElementById("loadMoreButton")
        .classList.remove("hidden");

    loadMainCollection();
}


// ==========================================
// 8. A-Z ALPHABET FILTER - UPDATED
// ==========================================

// Get the title shown on the website.
function getAlphabetTitle(item) {

    return getTitle(item) || "";

}


// Get the first letter of a title.
function getFirstLetter(item) {

    const title = getAlphabetTitle(item).trim();

    return title.charAt(0).toUpperCase();

}


// Create A-Z buttons.
function createAlphabetButtons() {

    const container = document.getElementById("alphabetButtons");

    container.innerHTML = "";

    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

    letters.forEach(function(letter) {

        const button = document.createElement("button");

        button.textContent = letter;

        button.onclick = function() {
            filterByLetter(letter, button);
        };

        container.appendChild(button);

    });

}


// Load titles beginning with the selected letter.
async function filterByLetter(letter, selectedButton) {

    currentLetter = letter;
    currentPage = 1;
    currentSearchMode = false;

    // Highlight the selected letter.
    const buttons = document.querySelectorAll(".alphabet-list button");

    buttons.forEach(function(button) {
        button.classList.remove("active");
    });

    selectedButton.classList.add("active");

    const container = document.getElementById("movieContainer");

    container.innerHTML = "<p>Finding titles starting with " + letter + "...</p>";

    document.getElementById("loadMoreButton").classList.add("hidden");

    try {

        // Sort by the title displayed on the website.
        const sortBy = selectedType === "movie"
            ? "title.asc"
            : "name.asc";

        // Build the API URL for each page.
        function getAlphabetEndpoint(page) {

            return "/discover/" + selectedType +
                "?language=" + selectedLanguage +
                "&sort_by=" + sortBy +
                getLanguageParameter() +
                getEraParameter() +
                "&page=" + page;

        }


        // First request tells us how many pages are available.
        const firstData = await getData(getAlphabetEndpoint(1));

        const totalPages = Math.min(firstData.total_pages || 1, 500);

        // Binary search finds the first page that may contain this letter.
        let low = 1;
        let high = totalPages;
        let firstMatchingPage = totalPages + 1;

        while (low <= high) {

            const middle = Math.floor((low + high) / 2);

            const pageData = middle === 1
                ? firstData
                : await getData(getAlphabetEndpoint(middle));

            const results = pageData.results || [];

            if (results.length === 0) {
                high = middle - 1;
                continue;
            }

            const lastTitle = getAlphabetTitle(results[results.length - 1])
                .trim()
                .toUpperCase();

            const lastLetter = lastTitle.charAt(0);

            if (lastLetter < letter) {
                low = middle + 1;
            } else {
                firstMatchingPage = middle;
                high = middle - 1;
            }

        }


        // Read pages from the first possible matching page onwards.
        let matchingTitles = [];

        for (let page = Math.max(1, firstMatchingPage); page <= totalPages; page++) {

            const pageData = page === 1
                ? firstData
                : await getData(getAlphabetEndpoint(page));

            const results = pageData.results || [];

            if (results.length === 0) {
                break;
            }

            const firstTitle = getAlphabetTitle(results[0]).trim().toUpperCase();
            const firstPageLetter = firstTitle.charAt(0);

            // All later pages will start with a later letter.
            if (firstPageLetter > letter) {
                break;
            }

            const filteredTitles = results.filter(function(item) {
                return getFirstLetter(item) === letter;
            });

            matchingTitles = matchingTitles.concat(filteredTitles);

            const lastTitle = getAlphabetTitle(results[results.length - 1])
                .trim()
                .toUpperCase();

            const lastPageLetter = lastTitle.charAt(0);

            if (lastPageLetter > letter) {
                break;
            }

        }


        // Save results and display them.
        currentTitles = matchingTitles;
        container.innerHTML = "";

        if (matchingTitles.length > 0) {

            displayTitles(matchingTitles, container);
            updateCompareOptions();

        } else {

            container.innerHTML =
                "<p>No titles beginning with " + letter + " found in this collection.</p>";

            updateCompareOptions();

        }

    } catch (error) {

        console.error("Alphabetical search error:", error);

        showError("Unable to load alphabetical titles. " + error.message);

    }

}


// ==========================================
// 9. TRENDING NOW
// ==========================================

async function loadTrending() {

    const container = document.getElementById("trendingContainer");

    container.innerHTML = "<p>Loading trending titles...</p>";

    try {

        const endpoint =
            "/trending/" + selectedType + "/week" +
            "?language=" + selectedLanguage;

        const data = await getData(endpoint);

        container.innerHTML = "";

        displayTitles(data.results || [], container);

        if (!data.results || data.results.length === 0) {
            container.innerHTML = "<p>No trending titles found.</p>";
        }

    } catch (error) {

        console.error(error);

        showError("Unable to load trending titles.", "trendingContainer");
    }
}


// ==========================================
// 10. TOP RATED
// ==========================================

async function loadTopRated() {

    const container = document.getElementById("topRatedContainer");

    container.innerHTML = "<p>Loading top rated titles...</p>";

    try {

        const endpoint =
            "/" + selectedType + "/top_rated" +
            "?language=" + selectedLanguage;

        const data = await getData(endpoint);

        container.innerHTML = "";

        displayTitles(data.results || [], container);

        if (!data.results || data.results.length === 0) {
            container.innerHTML = "<p>No top rated titles found.</p>";
        }

    } catch (error) {

        console.error(error);

        showError("Unable to load top rated titles.", "topRatedContainer");
    }
}


// ==========================================
// 11. UPCOMING / ON THE AIR
// ==========================================

async function loadUpcoming() {

    const container = document.getElementById("upcomingContainer");

    container.innerHTML = "<p>Loading...</p>";

    try {

        const endpoint = selectedType === "movie"
            ? "/movie/upcoming?language=" + selectedLanguage
            : "/tv/on_the_air?language=" + selectedLanguage;

        const data = await getData(endpoint);

        container.innerHTML = "";

        displayTitles(data.results || [], container);

        if (!data.results || data.results.length === 0) {
            container.innerHTML = "<p>No titles found.</p>";
        }

    } catch (error) {

        console.error(error);

        showError("Unable to load titles.", "upcomingContainer");
    }
}


// ==========================================
// 12. WATCHLIST
// ==========================================

function saveTitle(item) {

    const alreadySaved = watchlist.some(function(saved) {

        return saved.id === item.id &&
            saved.media_type === selectedType;
    });

    if (alreadySaved) {

        alert("This title is already in your Watchlist.");
        return;
    }

    const savedItem = {
        ...item,
        media_type: selectedType
    };

    watchlist.push(savedItem);

    saveToStorage();

    displayWatchlist();

    alert("Added to Watchlist!");
}


function displayWatchlist() {

    const container = document.getElementById("watchlistContainer");

    container.innerHTML = "";

    if (watchlist.length === 0) {

        container.innerHTML = "<p>Your Watchlist is empty.</p>";
        return;
    }

    watchlist.forEach(function(item) {

        const originalType = selectedType;

        selectedType = item.media_type || "movie";

        const title = getTitle(item) || "Untitled";

        const poster = item.poster_path
            ? IMAGE_URL + item.poster_path
            : "https://via.placeholder.com/500x750?text=No+Poster";

        const card = document.createElement("div");
        card.className = "movie-card";

        const image = document.createElement("img");
        image.src = poster;
        image.alt = title;

        const info = document.createElement("div");
        info.className = "card-info";

        const heading = document.createElement("h3");
        heading.textContent = title;

        // View Details
        const detailsButton = document.createElement("button");

        detailsButton.textContent = "View Details";

        detailsButton.onclick = function() {
            openDetails(item.id, item.media_type || "movie");
        };

        // Remove
        const removeButton = document.createElement("button");

        removeButton.textContent = "Remove";
        removeButton.className = "secondary-button";

        removeButton.onclick = function() {

            watchlist = watchlist.filter(function(saved) {

                return !(
                    saved.id === item.id &&
                    saved.media_type === item.media_type
                );
            });

            saveToStorage();
            displayWatchlist();
        };

        info.appendChild(heading);

        const cardButtons = document.createElement("div");
        cardButtons.className = "card-buttons";

        cardButtons.appendChild(detailsButton);
        cardButtons.appendChild(removeButton);

        // Download
        addDownloadButton(
            cardButtons,
            item.id,
            item.media_type || "movie"
        );

        info.appendChild(cardButtons);

        card.appendChild(image);
        card.appendChild(info);

        container.appendChild(card);

        selectedType = originalType;
    });
}


// ==========================================
// 13. RECENTLY VIEWED
// ==========================================

function addToRecentlyViewed(item) {

    const recentItem = {
        ...item,
        media_type: selectedType
    };

    recentlyViewed = recentlyViewed.filter(function(saved) {

        return !(
            saved.id === item.id &&
            saved.media_type === selectedType
        );
    });

    recentlyViewed.unshift(recentItem);

    recentlyViewed = recentlyViewed.slice(0, 10);

    saveToStorage();

    displayRecentlyViewed();
}


function displayRecentlyViewed() {

    const container = document.getElementById("recentContainer");

    container.innerHTML = "";

    if (recentlyViewed.length === 0) {

        container.innerHTML = "<p>No recently viewed titles.</p>";
        return;
    }

    const originalType = selectedType;

    recentlyViewed.forEach(function(item) {

        selectedType = item.media_type || "movie";

        const title = getTitle(item) || "Untitled";

        const card = document.createElement("div");
        card.className = "movie-card";

        const image = document.createElement("img");

        image.src = item.poster_path
            ? IMAGE_URL + item.poster_path
            : "https://via.placeholder.com/500x750?text=No+Poster";

        image.alt = title;

        const info = document.createElement("div");
        info.className = "card-info";

        const heading = document.createElement("h3");
        heading.textContent = title;

        const detailsButton = document.createElement("button");

        detailsButton.textContent = "View Details";

        detailsButton.onclick = function() {
            openDetails(item.id, item.media_type || "movie");
        };

        info.appendChild(heading);

        const cardButtons = document.createElement("div");
        cardButtons.className = "card-buttons";

        cardButtons.appendChild(detailsButton);

        // Download
        addDownloadButton(
            cardButtons,
            item.id,
            item.media_type || "movie"
        );

        info.appendChild(cardButtons);

        card.appendChild(image);
        card.appendChild(info);

        container.appendChild(card);
    });

    selectedType = originalType;
}


// ==========================================
// 14. UPDATE COMPARE DROPDOWNS
// ==========================================

function updateCompareOptions() {

    const first = document.getElementById("compareOne");
    const second = document.getElementById("compareTwo");

    first.innerHTML = '<option value="">Select first title</option>';
    second.innerHTML = '<option value="">Select second title</option>';

    currentTitles.forEach(function(item) {

        const title = getTitle(item) || "Untitled";

        const option1 = document.createElement("option");
        option1.value = item.id;
        option1.textContent = title;

        const option2 = document.createElement("option");
        option2.value = item.id;
        option2.textContent = title;

        first.appendChild(option1);
        second.appendChild(option2);
    });
}


// ==========================================
// 15. COMPARE TWO TITLES
// ==========================================

async function compareTitles() {

    const firstId = document.getElementById("compareOne").value;
    const secondId = document.getElementById("compareTwo").value;

    const result = document.getElementById("compareResult");

    if (!firstId || !secondId) {

        alert("Please select two titles.");
        return;
    }

    if (firstId === secondId) {

        alert("Please select two different titles.");
        return;
    }

    result.innerHTML = "<p>Comparing titles...</p>";

    try {

        const type = selectedType;

        const firstData = await getData(
            "/" + type + "/" + firstId + "?append_to_response=credits"
        );

        const secondData = await getData(
            "/" + type + "/" + secondId + "?append_to_response=credits"
        );

        function getDirector(data) {

            if (type === "movie") {

                const director = data.credits.crew.find(function(person) {
                    return person.job === "Director";
                });

                return director ? director.name : "Not available";
            }

            return data.created_by && data.created_by.length
                ? data.created_by.map(function(person) {
                    return person.name;
                }).join(", ")
                : "Not available";
        }

        const title1 = type === "movie" ? firstData.title : firstData.name;
        const title2 = type === "movie" ? secondData.title : secondData.name;

        const date1 = type === "movie"
            ? firstData.release_date
            : firstData.first_air_date;

        const date2 = type === "movie"
            ? secondData.release_date
            : secondData.first_air_date;

        const genres1 = firstData.genres.map(function(g) {
            return g.name;
        }).join(", ");

        const genres2 = secondData.genres.map(function(g) {
            return g.name;
        }).join(", ");

        result.innerHTML = `
            <table class="compare-table">
                <tr>
                    <th>Details</th>
                    <th>${title1}</th>
                    <th>${title2}</th>
                </tr>

                <tr>
                    <td>Rating</td>
                    <td>${firstData.vote_average.toFixed(1)}</td>
                    <td>${secondData.vote_average.toFixed(1)}</td>
                </tr>

                <tr>
                    <td>Release Date</td>
                    <td>${date1 || "Not available"}</td>
                    <td>${date2 || "Not available"}</td>
                </tr>

                <tr>
                    <td>Genres</td>
                    <td>${genres1 || "Not available"}</td>
                    <td>${genres2 || "Not available"}</td>
                </tr>

                <tr>
                    <td>Director / Creator</td>
                    <td>${getDirector(firstData)}</td>
                    <td>${getDirector(secondData)}</td>
                </tr>
            </table>
        `;

    } catch (error) {

        console.error(error);

        result.textContent =
            "Unable to compare titles: " + error.message;
    }
}


// ==========================================
// 16. MOVIE / SERIES DETAILS
// ==========================================

async function openDetails(id, type) {

    if (type) {
        selectedType = type;
    }

    const detailsSection = document.getElementById("detailsSection");
    const container = document.getElementById("detailsContainer");

    detailsSection.classList.remove("hidden");

    document.getElementById("homeSection").classList.add("hidden");
    document.getElementById("browseSection").classList.add("hidden");

    container.innerHTML = "<p>Loading details...</p>";

    try {

        const endpoint =
            "/" + selectedType + "/" + id +
            "?append_to_response=credits,videos";

        const data = await getData(endpoint);

        addToRecentlyViewed(data);

        const title = getTitle(data) || "Untitled";

        const date = getDate(data) || "Not available";

        const overview = data.overview || "No overview available.";

        const poster = data.poster_path
            ? IMAGE_URL + data.poster_path
            : "https://via.placeholder.com/500x750?text=No+Poster";

        const genres = (data.genres || []).map(function(g) {
            return g.name;
        }).join(", ");

        const cast = ((data.credits && data.credits.cast) || [])
            .slice(0, 8)
            .map(function(person) {
                return person.name;
            }).join(", ");

        let director = "Not available";

        if (selectedType === "movie") {

            const directorPerson =
                ((data.credits && data.credits.crew) || [])
                .find(function(person) {
                    return person.job === "Director";
                });

            if (directorPerson) {
                director = directorPerson.name;
            }

        } else if (data.created_by && data.created_by.length) {

            director = data.created_by.map(function(person) {
                return person.name;
            }).join(", ");
        }

        const runtime = selectedType === "movie"
            ? (data.runtime ? data.runtime + " minutes" : "Not available")
            : (data.number_of_seasons
                ? data.number_of_seasons + " Seasons"
                : "Not available");

        const trailer = ((data.videos && data.videos.results) || [])
            .find(function(video) {

                return video.site === "YouTube" &&
                    (video.type === "Trailer" || video.type === "Teaser");
            });

        container.innerHTML = `
            <div class="details-layout">

                <img class="details-poster"
                     src="${poster}"
                     alt="${title}">

                <div class="details-info">

                    <h2>${title}</h2>

                    <p><strong>Release:</strong> ${date}</p>

                    <p><strong>Rating:</strong> ⭐ ${data.vote_average.toFixed(1)}</p>

                    <p><strong>Genres:</strong> ${genres || "Not available"}</p>

                    <p><strong>Director / Creator:</strong> ${director}</p>

                    <p><strong>Runtime:</strong> ${runtime}</p>

                    <p><strong>Cast:</strong> ${cast || "Not available"}</p>

                    <p><strong>Overview:</strong> ${overview}</p>

                    ${trailer
                        ? `<a class="trailer-button"
                              href="https://www.youtube.com/watch?v=${trailer.key}"
                              target="_blank"
                              rel="noopener noreferrer">
                              Watch Trailer
                           </a>`
                        : "<p>Trailer not available.</p>"
                    }

                    <p>
                        <button class="secondary-button"
                            onclick="openDownloadOptions(${id}, '${selectedType}')">
                            Download / Official Viewing Options
                        </button>
                    </p>

                </div>

            </div>
        `;

        detailsSection.scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {

        console.error(error);

        container.textContent =
            "Unable to load details: " + error.message;
    }
}


function closeDetails() {

    document.getElementById("detailsSection").classList.add("hidden");

    document.getElementById("homeSection").classList.remove("hidden");

    document.getElementById("browseSection").classList.remove("hidden");
}


// ==========================================
// 17. ACTOR SEARCH
// ==========================================

async function searchActor() {

    const actorName = document.getElementById("actorInput").value.trim();

    const container = document.getElementById("actorResults");

    if (!actorName) {

        alert("Please enter an actor name.");
        return;
    }

    container.innerHTML = "<p>Searching actor...</p>";

    try {

        const searchData = await getData(
            "/search/person?query=" + encodeURIComponent(actorName)
        );

        if (!searchData.results || searchData.results.length === 0) {

            container.innerHTML = "<p>Actor not found.</p>";
            return;
        }

        const actorId = searchData.results[0].id;

        const credits = await getData(
            "/person/" + actorId + "/" +
            (selectedType === "movie" ? "movie_credits" : "tv_credits")
        );

        const titles = credits.cast || [];

        container.innerHTML = "";

        const originalTitles = currentTitles;

        currentTitles = titles;

        displayTitles(titles, container);

        currentTitles = originalTitles;

        if (titles.length === 0) {
            container.innerHTML = "<p>No titles found for this actor.</p>";
        }

    } catch (error) {

        console.error(error);

        showError(
            "Actor search failed: " + error.message,
            "actorResults"
        );
    }
}


// ==========================================
// 18. MOOD RECOMMENDATIONS
// ==========================================

async function getMoodRecommendations() {

    const mood = document.getElementById("moodSelect").value;

    const container = document.getElementById("moodResults");

    if (!mood) {

        alert("Please choose your mood.");
        return;
    }

    container.innerHTML = "<p>Finding recommendations...</p>";

    try {

        let genreId = mood;

        if (selectedType === "tv") {

            const tvGenres = {
                "35": "35",
                "10749": "10749",
                "878": "10765",
                "28": "10759",
                "53": "9648",
                "14": "10765",
                "16": "16"
            };

            genreId = tvGenres[mood] || mood;
        }

        const endpoint =
            "/discover/" + selectedType +
            "?with_genres=" + genreId +
            "&with_original_language=" + selectedLanguage +
            "&language=" + selectedLanguage +
            "&sort_by=popularity.desc";

        const data = await getData(endpoint);

        container.innerHTML = "";

        displayTitles(data.results || [], container);

        if (!data.results || data.results.length === 0) {
            container.innerHTML = "<p>No recommendations found.</p>";
        }

    } catch (error) {

        console.error(error);

        showError(
            "Unable to find recommendations.",
            "moodResults"
        );
    }
}


// ==========================================
// 19. SURPRISE ME
// ==========================================

async function surpriseMe() {

    const container = document.getElementById("moodResults");

    container.innerHTML = "<p>Finding a surprise title...</p>";

    try {

        const endpoint =
            "/discover/" + selectedType +
            "?with_original_language=" + selectedLanguage +
            "&sort_by=popularity.desc&page=" +
            (Math.floor(Math.random() * 5) + 1);

        const data = await getData(endpoint);

        if (!data.results || data.results.length === 0) {

            container.innerHTML = "<p>No titles found.</p>";
            return;
        }

        const randomIndex = Math.floor(
            Math.random() * data.results.length
        );

        const randomTitle = data.results[randomIndex];

        container.innerHTML = "";

        displayTitles([randomTitle], container);

    } catch (error) {

        console.error(error);

        showError(
            "Unable to find a surprise title.",
            "moodResults"
        );
    }
}


// ==========================================
// 20. KEYBOARD SEARCH
// ==========================================

document.addEventListener("DOMContentLoaded", function() {

    const searchBox = document.getElementById("searchInput");

    if (searchBox) {

        searchBox.addEventListener("keydown", function(event) {

            if (event.key === "Enter") {
                searchTitles();
            }

        });
    }

});
