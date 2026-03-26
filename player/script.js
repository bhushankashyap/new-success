let audio = new Audio();
let songs = []; // Database data
let order = [];
let currentSongIndex = 0;
let isPlaying = false;

const songsContainer = document.getElementById('songsContainer');
const playBtn = document.getElementById('play');
const progressBar = document.getElementById('progressBar');

// 1. Fetch from Server
async function fetchLibrary() {
    try {
        const res = await fetch('http://localhost:5000/songs');
        songs = await res.json();
        order = [...songs];

        if (songs.length > 0) {
            renderUI();
            loadSong(0); // Pehla gaana load karein par bajayein nahi
        } else {
            songsContainer.innerHTML = "<p>Library empty. Add songs from Admin.</p>";
        }
    } catch (err) {
        console.error("Fetch Error:", err);
        songsContainer.innerHTML = "<p style='color:red;'>Server not connected!</p>";
    }
}

// 2. Render Music Cards
function renderUI() {
    songsContainer.innerHTML = '';
    songs.forEach((song, i) => {
        const card = document.createElement('div');
        card.className = 'music-card';
        card.innerHTML = `
            <img src="${song.image_path}">
            <div class="music-play-btn"><i class="playMusic fa-solid fa-circle-play" id="btn-${i}"></i></div>
            <div class="img-title">${song.title}</div>
            <div class="img-description">${song.artist}</div>
        `;
        
        // Card ke icon par click karne se gaana bajega
        card.querySelector('.playMusic').onclick = () => playSong(i);
        songsContainer.appendChild(card);
    });
}

function loadSong(index) {
    currentSongIndex = index;
    const song = order[currentSongIndex];
    if(song) {
        audio.src = song.file_path;
        document.getElementById('masterImg').src = song.image_path;
        document.getElementById('masterTitle').innerText = song.title;
        document.getElementById('masterArtist').innerText = song.artist;
        
        // Sidebar audio ko stop karne ke liye (agar chal raha ho)
        if (typeof sidebarAudio !== 'undefined') {
            sidebarAudio.pause();
            document.querySelectorAll('.mini-play-btn i').forEach(i => i.classList.replace('fa-pause', 'fa-play'));
        }
    }
}

function playSong(i) {
    resetIcons();
    loadSong(i);
    audio.play();
    isPlaying = true;
    playBtn.classList.replace('fa-circle-play', 'fa-circle-pause');
    
    const currentBtn = document.getElementById(`btn-${i}`);
    if(currentBtn) currentBtn.classList.replace('fa-circle-play', 'fa-circle-pause');
}

function resetIcons() {
    document.querySelectorAll('.playMusic').forEach(icon => {
        icon.classList.replace('fa-circle-pause', 'fa-circle-play');
    });
}

// Main Play/Pause Toggle
playBtn.onclick = () => {
    if (audio.src) {
        if (audio.paused) {
            audio.play();
            playBtn.classList.replace('fa-circle-play', 'fa-circle-pause');
            // Grid icon update
            const currentBtn = document.getElementById(`btn-${currentSongIndex}`);
            if(currentBtn) currentBtn.classList.replace('fa-circle-play', 'fa-circle-pause');
        } else {
            audio.pause();
            playBtn.classList.replace('fa-circle-pause', 'fa-circle-play');
            resetIcons();
        }
    }
};

// Progress Bar Update
audio.ontimeupdate = () => {
    if(audio.duration) {
        let progress = (audio.currentTime / audio.duration) * 100;
        progressBar.value = progress || 0;
    }
};

progressBar.oninput = () => {
    audio.currentTime = (progressBar.value * audio.duration) / 100;
};

// Forward & Backward Functionality
function nextSong() {
    currentSongIndex = (currentSongIndex + 1) % order.length;
    playSong(currentSongIndex);
}

function prevSong() {
    currentSongIndex = (currentSongIndex - 1 + order.length) % order.length;
    playSong(currentSongIndex);
}

// Event Listeners for Buttons
document.getElementById('forward').onclick = nextSong;
document.getElementById('backward').onclick = prevSong;

// Auto-play Next Song when current ends
audio.onended = () => {
    nextSong();
};

// Initial load
fetchLibrary();