// 1. MODEL
const playlist = [
  { titlu: "Film 1", src: "media/film1.mp4", subtitrari: "media/film1.json" },
  { titlu: "Film 2", src: "media/film2.mp4", subtitrari: "media/film2.json" },
  { titlu: "Film 3", src: "media/film3.mp4", subtitrari: "media/film3.json" },
  { titlu: "Film 4", src: "media/film4.mp4", subtitrari: "media/film4.json" },
];

let indexCurent = 0;


// 2. AFISARE
function afisarePlaylist(listaEl) {
  //golesc lista ( reset)
  listaEl.innerHTML = "";

  //adaug filmele din vectorul Playlist ca list element in html
  playlist.forEach((film, index) => {
    const li = document.createElement("li");
    li.textContent = film.titlu;
    li.dataset.index = index;

    if (index === indexCurent) {
      li.classList.add("activ");
    }

    listaEl.appendChild(li);
  });
}

//incarca in video filmul selectat
function incarcaFilmCurent(videoEl) {
  const film = playlist[indexCurent];

  //cazul in care lista e goala return
  if (!film) return;
  videoEl.src = film.src;
  videoEl.load();
}

function deseneazaVideo(videoEl, canvasEl, ctx) {
  // readystate <2 inseamna ca nu am cadru incarcat
  if (!videoEl || videoEl.readyState < 2) return;
  //are dimensiuni != 0
  if (!videoEl.videoWidth || !videoEl.videoHeight) return;

  const vw = videoEl.videoWidth;
  const vh = videoEl.videoHeight;
  const cw = canvasEl.width;
  const ch = canvasEl.height;

  //Raportul minim mentine video in canvas
  const scale = Math.min(cw / vw, ch / vh);

  //aplic raportul din scale pe video pentru a nu avea turtiri
  const dw = vw * scale;
  const dh = vh * scale;

  //centrez desenul din canvas
  const dx = (cw - dw) / 2;
  const dy = (ch - dh) / 2;

  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(videoEl, 0, 0, vw, vh, dx, dy, dw, dh);
}

// 3. EVENIMENTE
function onFilmTerminat(videoEl, listaEl) {
  if (playlist.length === 0) return;

  //avansez cu 1 in lista de filme, iar daca termina de ultimul se intoarce la 0 adica primul
  indexCurent = (indexCurent + 1) % playlist.length;
  incarcaFilmCurent(videoEl);
  afisarePlaylist(listaEl);
  videoEl.play();
}

function playVideo(videoEl) {
  if (!videoEl) return;

  if (videoEl.paused || videoEl.ended) {
    videoEl.play().catch((err) => {
      console.error("NU a putut porni Video!:", err);
    });
  } else {
    videoEl.pause();
  }
}

function loopCanvas(videoEl, canvasEl, ctx) {
  deseneazaVideo(videoEl, canvasEl, ctx);

  requestAnimationFrame(() => {
    loopCanvas(videoEl, canvasEl, ctx);
  });
}

function onSelectareFilm(event, videoEl, listaEl) {
  const li = event.target.closest("li");
  if (!li) return;

  const indexNou = Number(li.dataset.index);
  if (Number.isNaN(indexNou) || !playlist[indexNou]) return;

  indexCurent = indexNou;
  incarcaFilmCurent(videoEl);
  afisarePlaylist(listaEl);
  videoEl.play().catch((err) => {
    console.error("NU a putut porni Video!:", err);
  });
}

// 4. INITIALIZARE
document.addEventListener("DOMContentLoaded", () => {
  //atribui variabile Js elementelor din HTML
  const video = document.getElementById("videoSursa");
  const canvas = document.getElementById("canvasPlayer");
  const ctx = canvas.getContext("2d");
  const listaPlaylist = document.getElementById("listaPlaylist");

  incarcaFilmCurent(video);
  afisarePlaylist(listaPlaylist);

  //events video
  video.addEventListener("loadeddata", () => {
    deseneazaVideo(video, canvas, ctx);
  });

  video.addEventListener("ended", () => {
    onFilmTerminat(video, listaPlaylist);
  });
  //events canvas
  canvas.addEventListener("click", () => {
    playVideo(video);
  });

  //cand dau lcik pe un li im ida play la videoul respectiv
  listaPlaylist.addEventListener("click", (event) => {
    onSelectareFilm(event, video, listaPlaylist);
  });

  loopCanvas(video, canvas, ctx);
});
