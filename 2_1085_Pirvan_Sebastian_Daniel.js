// 1. MODEL
const playlist = [
  {
    titlu: "film1.mp4",
    src: "media/film1.mp4",
    subtitrari: "media/film1.json",
  },
  {
    titlu: "film2.mp4",
    src: "media/film2.mp4",
    subtitrari: "media/film2.json",
  },
  {
    titlu: "film3.mp4",
    src: "media/film3.mp4",
    subtitrari: "media/film3.json",
  },
  {
    titlu: "film4.mp4",
    src: "media/film4.mp4",
    subtitrari: "media/film4.json",
  },
];

let indexCurent = 0;

let subtitrariCurente = [];

let urlSubtitrariIncarcat = null;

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
  incarcaSubtitrariFilm(film);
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

  deseneazaSubtitrari(videoEl, canvasEl, ctx);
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

function displayVideo(files, listaEl) {
  for (const file of files) {
    if (file.type.startsWith("video/")) {
      playlist.push({
        titlu: file.name,
        src: URL.createObjectURL(file),
        subtitrari: null,
      });
    }
  }

  afisarePlaylist(listaEl);
}

function dropHandler(ev, listaEl) {
  ev.preventDefault();
  const files = [...ev.dataTransfer.items]
    .map((item) => item.getAsFile())
    .filter((file) => file);

  displayVideo(files, listaEl);
}
//FUNCTII JSON Subtitrari
//elimin .json
function eliminaExtensie(numeFisier) {
  const pctExtensie = numeFisier.lastIndexOf(".");
  if (pctExtensie > 0) {
    return numeFisier.slice(0, pctExtensie);
  }

  return numeFisier;
}

function adaugaSubtitrariJson(files, listaEl) {
  let adaugat = false;

  for (const file of files) {
    const esteJson =
      file.type === "application/json" ||
      file.name.toLowerCase().endsWith(".json");

    if (!esteJson) continue;

    const bazaNume = eliminaExtensie(file.name).toLowerCase();

    const filmGasit = playlist.find(
      (film) => eliminaExtensie(film.titlu).toLowerCase() === bazaNume,
    );

    //daca nu are acelasi nume cu nici un film din lista ALERT!
    if (!filmGasit) {
      alert("Subtitrarile trebuie sa aiba acelasi nume cu fisierul video");
      continue;
    }

    filmGasit.subtitrari = URL.createObjectURL(file);
    adaugat = true;
    if (filmGasit === playlist[indexCurent]) {
      incarcaSubtitrariFilm(filmGasit);
    }
  }

  if (adaugat) {
    afisarePlaylist(listaEl);
  }
}

async function incarcaSubtitrariFilm(film) {
  subtitrariCurente = [];
  urlSubtitrariIncarcat = null;

  if (!film || !film.subtitrari) return;

  try {
    const raspuns = await fetch(film.subtitrari);
    if (!raspuns.ok) {
      return;
    }

    //conversie JSON -> Obiect
    const date = await raspuns.json();
    //verificare daca datele sunt un array(vector de replici)
    if (Array.isArray(date)) {
      subtitrariCurente = date;
      urlSubtitrariIncarcat = film.subtitrari;
    }
  } catch (err) {
    console.error("Eroare la citirea JSON-ului de subtitrari:", err);
  }
}

function deseneazaSubtitrari(videoEl, canvasEl, ctx) {
  if (!videoEl || subtitrariCurente.length === 0) return;

  const timpCurent = videoEl.currentTime;

  //primul element din vectorul de subtitrari ce are include timpul curent in [timpStart,timpEnd]
  const replica = subtitrariCurente.find(
    (item) => timpCurent >= item.start && timpCurent <= item.end,
  );

  if (!replica || !replica.text) return;

  const x = canvasEl.width / 2; // mijloc
  const y = canvasEl.height - 25; // la 25px mai sus de amrginea de jos

  ctx.font = "bold 20px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(0, 0, 0, 0.51)";
  ctx.fillRect(0, y - 24, canvasEl.width, 32);

  ctx.fillStyle = "white";
  ctx.fillText(replica.text, x, y);
}

// 4. INITIALIZARE
document.addEventListener("DOMContentLoaded", () => {
  //atribui variabile Js elementelor din HTML
  const video = document.getElementById("videoSursa");
  const canvas = document.getElementById("canvasPlayer");
  const ctx = canvas.getContext("2d");
  const listaPlaylist = document.getElementById("listaPlaylist");
  const dropZone = document.getElementById("drop-zone");
  const preview = document.getElementById("preview");
  const fileInput = document.getElementById("file-input");
  const dropZoneJson = document.getElementById("drop-zone-JSON");
  const fileInputJson = document.getElementById("file-input-JSON");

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

  //Event drop fisier in zona
  dropZone.addEventListener("drop", (e) => dropHandler(e, listaPlaylist));

  dropZone.addEventListener("dragover", (e) => {
    const fileItems = [...e.dataTransfer.items].filter(
      (item) => item.kind === "file",
    );
    if (fileItems.length > 0) {
      e.preventDefault();
      if (fileItems.some((item) => item.type.startsWith("video/"))) {
        e.dataTransfer.dropEffect = "copy";
      } else {
        e.dataTransfer.dropEffect = "none";
      }
    }
  });

  //sa nu mearga daca nu este dropped in zona de drop
  window.addEventListener("drop", (e) => {
    if ([...e.dataTransfer.items].some((item) => item.kind === "file")) {
      e.preventDefault();
    }
  });
  window.addEventListener("dragover", (e) => {
    const fileItems = [...e.dataTransfer.items].filter(
      (item) => item.kind === "file",
    );
    if (fileItems.length > 0) {
      e.preventDefault();
      if (!dropZone.contains(e.target)) {
        e.dataTransfer.dropEffect = "none";
      }
    }
  });
  window.addEventListener("dragover", (e) => {
    const fileItems = [...e.dataTransfer.items].filter(
      (item) => item.kind === "file",
    );
    if (fileItems.length > 0) {
      e.preventDefault();
      if (!dropZone.contains(e.target) && !dropZoneJson.contains(e.target)) {
        e.dataTransfer.dropEffect = "none";
      }
    }
  });

  //Funcioneaza pe click input la fel ca pe  Drag and Drop
  fileInput.addEventListener("change", (e) => {
    displayVideo(e.target.files, listaPlaylist);
  });

  fileInputJson.addEventListener("change", (e) => {
    adaugaSubtitrariJson(e.target.files, listaPlaylist);
    e.target.value = "";

    console.log(playlist);
  });

  // events pentru dropzone JSON
  dropZoneJson.addEventListener("drop", (e) => {
    e.preventDefault();
    const files = [...e.dataTransfer.items]
      .map((item) => item.getAsFile())
      .filter((file) => file);

    adaugaSubtitrariJson(files, listaPlaylist);
  });

  dropZoneJson.addEventListener("dragover", (e) => {
    const fileItems = [...e.dataTransfer.items].filter(
      (item) => item.kind === "file",
    );
    if (fileItems.length > 0) {
      e.preventDefault();
      const areJson = fileItems.some(
        (item) =>
          item.type === "application/json" ||
          (item.getAsFile() &&
            item.getAsFile().name.toLowerCase().endsWith(".json")),
      );
      e.dataTransfer.dropEffect = areJson ? "copy" : "none";
    }
  });

  loopCanvas(video, canvas, ctx);
});
