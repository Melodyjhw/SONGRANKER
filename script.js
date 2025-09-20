const CLIENT_ID = "9712105cf7344278b48c8b25e49d7d52";
const CLIENT_SECRET = "cd12b8530fa848be8a72094a14370b92";
const TOKEN_URL = "https://accounts.spotify.com/api/token";

let accessToken = null;
let selectedArtistId = null;
let selectedArtistName = "";
let selectedAlbumId = null;
let currentTracks = [];
let manualRankings = {};

function showView(viewId) {
  ["artistView", "albumView", "rankingsView"].forEach(id => {
    document.getElementById(id).style.display = id === viewId ? "block" : "none";
  });
  if (viewId === "rankingsView") renderRankingsTab();
}

function showLoading() {
  document.getElementById("loading").style.display = "block";
}
function hideLoading() {
  document.getElementById("loading").style.display = "none";
}

async function getToken() {
  if (accessToken) return;
  const result = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Authorization": "Basic " + btoa(CLIENT_ID + ":" + CLIENT_SECRET)
    },
    body: "grant_type=client_credentials"
  });
  const data = await result.json();
  accessToken = data.access_token;
}

async function searchArtists(name) {
  await getToken();
  const res = await fetch(
    `https://api.spotify.com/v1/search?q=${encodeURIComponent(name)}&type=artist&limit=5`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const data = await res.json();
  return data.artists.items;
}

function renderArtistResults(artists) {
  const container = document.getElementById("artistResults");
  container.innerHTML = "";

  if (!artists.length) {
    container.innerHTML = `<p class="muted">No artists found.</p>`;
    return;
  }

  artists.forEach(artist => {
    const div = document.createElement("div");
    div.className = "card";
    div.onclick = () => selectArtist(artist);

    const img = document.createElement("img");
    img.className = "thumb";
    img.src = artist.images?.[0]?.url || "https://via.placeholder.com/50?text=A";
    img.alt = artist.name;

    const name = document.createElement("span");
    name.textContent = artist.name;

    div.appendChild(img);
    div.appendChild(name);
    container.appendChild(div);
  });
}

async function getArtistTopTracks(artistId) {
  await getToken();
  const res = await fetch(
    `https://api.spotify.com/v1/artists/${artistId}/top-tracks?market=AU`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const data = await res.json();
  return data.tracks || [];
}

async function selectArtist(artist) {
  selectedArtistId = artist.id;
  selectedArtistName = artist.name;
  selectedAlbumId = null;

  document.getElementById("selectedArtistName").textContent = selectedArtistName;
  document.getElementById("albumResults").innerHTML = "";
  document.getElementById("songSearchSection").style.display = "none";
  document.getElementById("songs").innerHTML = "";

  showView("albumView");

  showLoading();
  const topTracks = await getArtistTopTracks(selectedArtistId);
  hideLoading();
  renderSongs(topTracks);
}

async function searchAlbum(albumName) {
  await getToken();
  if (!selectedArtistId) return [];
  const res = await fetch(
    `https://api.spotify.com/v1/search?q=${encodeURIComponent(albumName)}&type=album&limit=5`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const data = await res.json();
  return data.albums.items.filter(album =>
    album.artists.some(a => a.id === selectedArtistId)
  );
}

function renderAlbumResults(albums) {
  const container = document.getElementById("albumResults");
  container.innerHTML = "";

  if (!albums.length) {
    container.innerHTML = `<p class="muted">No albums found.</p>`;
    return;
  }

  albums.forEach(album => {
    const div = document.createElement("div");
    div.className = "card";
    div.onclick = () => selectAlbum(album.id);

    const img = document.createElement("img");
    img.className = "thumb";
    img.src = album.images?.[0]?.url || "https://via.placeholder.com/50?text=ALB";
    img.alt = album.name;

    const name = document.createElement("span");
    name.textContent = album.name;

    div.appendChild(img);
    div.appendChild(name);
    container.appendChild(div);
  });
}

async function selectAlbum(albumId) {
  selectedAlbumId = albumId;
  document.getElementById("albumResults").innerHTML = "";
  document.getElementById("songSearchSection").style.display = "block";

  showLoading();
  const tracksRes = await fetch(
    `https://api.spotify.com/v1/albums/${albumId}/tracks`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const tracksData = await tracksRes.json();
  hideLoading();
  renderSongs(tracksData.items);
}

async function searchSong(songName) {
  await getToken();
  if (!selectedAlbumId) return [];
  const tracksRes = await fetch(
    `https://api.spotify.com/v1/albums/${selectedAlbumId}/tracks`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const tracksData = await tracksRes.json();
  return tracksData.items.filter(track =>
    track.name.toLowerCase().includes(songName.toLowerCase())
  );
}

function renderSongs(tracks) {
  const songsDiv = document.getElementById("songs");
  songsDiv.innerHTML = "";

  if (!tracks.length) {
    songsDiv.innerHTML = `<p class="muted">No songs to display.</p>`;
    currentTracks = [];
    return;
  }

  currentTracks = tracks.map(track => {
    const cover =
      track.album?.images?.[0]?.url ||
      track.images?.[0]?.url ||
      "https://via.placeholder.com/56?text=♪";
    return {
      id: track.id || track.uri || track.name,
      name: track.name,
      cover,
      artists: (track.artists || []).map(a => a.name).join(", "),
    };
  });

  currentTracks.forEach(track => {
    const wrapper = document.createElement("div");
    wrapper.className = "song";

    const header = document.createElement("div");
    header.className = "song-header";
    header.style.cursor = "pointer";

    const img = document.createElement("img");
    img.className = "song-cover";
    img.src = track.cover;
    img.alt = track.name;

    const textWrap = document.createElement("div");
    const title = document.createElement("span");
    title.className = "song-title";
    title.textContent = track.name;

    const meta = document.createElement("div");
    meta.className = "song-meta";
    meta.textContent = track.artists ? `by ${track.artists}` : "";

    textWrap.appendChild(title);
    textWrap.appendChild(meta);

    header.appendChild(img);
    header.appendChild(textWrap);

    const rankWrap = document.createElement("div");
    rankWrap.className = "rank-container";
    rankWrap.style.display = "none";

    const select = document.createElement("select");
    select.className = "rank-select";
    select.dataset.song = track.name;
    select.innerHTML = `<option value="">--</option>` +
      Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join("");

    const confirmBtn = document.createElement("button");
    confirmBtn.textContent = "Rank";
    confirmBtn.addEventListener("click", () => {
      const score = Number(select.value);
      if (score >= 1 && score <= 10) {
        saveSongRanking(track.name, score);
        confirmBtn.textContent = "Ranked ✅";
        confirmBtn.disabled = true;
        wrapper.classList.add("ranked");
      }
    });

    rankWrap.appendChild(document.createTextNode("Rank: "));
    rankWrap.appendChild(select);
    rankWrap.appendChild(confirmBtn);

    wrapper.appendChild(header);
    wrapper.appendChild(rankWrap);

    header.addEventListener("click", () => {
      rankWrap.style.display = rankWrap.style.display === "none" ? "block" : "none";
    });

    songsDiv.appendChild(wrapper);
  });
}

function saveSongRanking(songName, score) {
  if (!selectedArtistName) return;
  if (!manualRankings[selectedArtistName]) {
    manualRankings[selectedArtistName] = [];
  }

  // Remove old entry for this song if exists
  manualRankings[selectedArtistName] = manualRankings[selectedArtistName].filter(
    item => item.song !== songName
  );

  // Add new entry
  manualRankings[selectedArtistName].push({ song: songName, score });

  // Sort by score
  manualRankings[selectedArtistName].sort((a, b) => b.score - a.score);

  // Refresh the on‑screen ranking list
  const ranking = document.getElementById("ranking");
  if (ranking) {
    ranking.innerHTML = "";
    manualRankings[selectedArtistName].forEach(item => {
      const li = document.createElement("li");
      li.textContent = `${item.song} — Score: ${item.score}`;
      ranking.appendChild(li);
    });
  }
}

// ===== Rankings View Renderer =====
function renderRankingsTab() {
  const container = document.getElementById("rankingsByArtist");
  container.innerHTML = "";

  const artists = Object.keys(manualRankings);
  if (!artists.length) {
    container.innerHTML = `<p class="muted">No rankings yet. Rank some songs to see them here.</p>`;
    return;
  }

  artists.forEach(artist => {
    const section = document.createElement("div");
    section.innerHTML = `<h3>${artist}</h3>`;
    const ul = document.createElement("ul");

    (manualRankings[artist] || []).forEach(item => {
      const li = document.createElement("li");
      li.textContent = `${item.song} — Score: ${item.score}`;
      ul.appendChild(li);
    });

    section.appendChild(ul);
    container.appendChild(section);
  });
}

// ===== Event Listeners =====
document.addEventListener("DOMContentLoaded", () => {
  // Artist search
  document.getElementById("searchArtistBtn").addEventListener("click", async () => {
    const name = document.getElementById("artistInput").value.trim();
    if (!name) return;
    try {
      showLoading();
      const artists = await searchArtists(name);
      hideLoading();
      renderArtistResults(artists);
    } catch (err) {
      hideLoading();
      console.error(err);
      alert("Artist search failed. Try again.");
    }
  });

  // Album search
  document.getElementById("albumSearchBtn").addEventListener("click", async () => {
    const name = document.getElementById("albumInput").value.trim();
    if (!name) return;
    try {
      showLoading();
      const albums = await searchAlbum(name);
      hideLoading();
      renderAlbumResults(albums);
    } catch (err) {
      hideLoading();
      console.error(err);
      alert("Album search failed. Try again.");
    }
  });

  // Song search
  document.getElementById("songSearchBtn").addEventListener("click", async () => {
    const name = document.getElementById("songInput").value.trim();
    if (!name) return;
    try {
      showLoading();
      const tracks = await searchSong(name);
      hideLoading();
      renderSongs(tracks);
    } catch (err) {
      hideLoading();
      console.error(err);
      alert("Song search failed. Try again.");
    }
  });
});