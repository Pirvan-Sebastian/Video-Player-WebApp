// -------------------------------------1. MODEL------------------------------------------
//--pentru test:
// const playlist = [
//   {
//     titlu: "film1.mp4",
//     src: "media/film1.mp4",
//     subtitrari: "upload/film1.json",
//   },
//   {
//     titlu: "film2.mp4",
//     src: "media/film2.mp4",
//     subtitrari: "",
//   },
//   {
//     titlu: "film3.mp4",
//     src: "media/film3.mp4",
//     subtitrari: "",
//   },
//   {
//     titlu: "film4.mp4",
//     src: "media/film4.mp4",
//     subtitrari: "",
//   },
// ];
const playlist = [];
let indexCurent = 0;
let subtitrariCurente = [];
let urlSubtitrariIncarcat = null;
let mouseX = -1;
let mouseY = -1;
let ultimulTimpCerut = -1;
let videoPreview = null;
let efectCurent = "normal";

//----------------------- 2. AFISARE------------------------------------------------------------
function afisarePlaylist(listaEl) {
  // golesc lista (reset)
  listaEl.innerHTML = "";

  // adaug filmele din vectorul playlist ca list element in html
  playlist.forEach((film, index) => {
    const li = document.createElement("li");
    li.dataset.index = index;

    if (index === indexCurent) {
      li.classList.add("activ");
    }

    //construiesc fiecare list item pe bucati
    const titluSpan = document.createElement("span");
    titluSpan.textContent = film.titlu;

    //BTN SUS
    const btnSus = document.createElement("button");
    btnSus.textContent = "↑";
    btnSus.dataset.actiune = "sus";
    btnSus.dataset.index = index;
    //daca e pe prima pozitie(0) atunci index === 0 e TRUE si enu poate urca mai sus
    btnSus.disabled = index === 0;

    //BTN JOS
    const btnJos = document.createElement("button");
    btnJos.textContent = "↓";
    btnJos.dataset.actiune = "jos";
    btnJos.dataset.index = index;
    //ANALOG: nu poate merge mai jos
    btnJos.disabled = index === playlist.length - 1;

    //BTN DELETE
    const btnSterge = document.createElement("button");
    btnSterge.textContent = "×";
    btnSterge.dataset.actiune = "sterge";
    btnSterge.dataset.index = index;

    //adaug ce am construit la li
    li.appendChild(titluSpan);
    li.appendChild(btnSus);
    li.appendChild(btnJos);
    li.appendChild(btnSterge);

    //adaug li in lista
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

  //efectele
  aplicaEfectCanvas(ctx, cw, ch);

  deseneazaSubtitrari(videoEl, canvasEl, ctx);
  deseneazaControaleCanvas(videoEl, canvasEl, ctx);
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

//desenare butoane
function deseneazaControaleCanvas(videoEl, canvasEl, ctx) {
  if (mouseX < 0 || mouseY < 0) return; //nu desenez cand mouse ul e in afara deci -1

  // Coordonate butoane Width Height Y-pozitie pe verticala X-poz pe orizontala
  const cw = canvasEl.width;
  const ch = canvasEl.height;
  const baraH = 34;
  const baraY = ch - baraH - 10;

  //fac ca la subtitrari o bara semitransparenta
  ctx.fillStyle = "rgba(0, 0, 0, 0.43)";
  ctx.fillRect(10, baraY, cw - 20, baraH);

  const btnW = 32; //width comun pt toate butoanele
  const btnH = 24; //height analog
  const btnY = baraY + 5; // margine interior
  const gap = 6;

  const prevX = 10 + 8; // margine 10px + margine interior 8px = 18
  const playX = prevX + btnW + gap; // 18 + 32 + 6 = 56
  const nextX = playX + btnW + gap; // 56 + 32 + 6 = 94

  ctx.font = " 10px Arial, sans-serif"; //pentru a nu lua bold si 20px de la subtitrari
  ctx.textAlign = "center";
  ctx.textBaseline = "middle"; //centrez elementele pe mijloc ca in excel

  let simbolPlay;
  if (videoEl.paused || videoEl.ended) {
    simbolPlay = "▶";
  } else {
    simbolPlay = "❚❚";
  }

  const butoane = [
    { x: prevX, text: "|<" },
    { x: playX, text: simbolPlay },
    { x: nextX, text: ">|" },
  ];

  for (const b of butoane) {
    let hover = false;

    //daca se afla in buton
    if (
      mouseX >= b.x &&
      mouseX <= b.x + btnW &&
      mouseY >= btnY &&
      mouseY <= btnY + btnH
    ) {
      hover = true;
    }
    if (hover) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    } else {
      ctx.fillStyle = "rgba(255, 255, 255, 0.1)";
    }
    ctx.fillRect(b.x, btnY, btnW, btnH);
    ctx.fillStyle = "white";
    ctx.fillText(b.text, b.x + btnW / 2, btnY + btnH / 2);
  }

  // Bara de Progres
  const volW = 70;
  const progX = 136;
  const volX = cw - 18 - volW;
  const progW = volX - progX - 12;
  const barY = baraY + baraH / 2 - 4;

  ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
  ctx.fillRect(progX, barY, progW, 8);
  if (videoEl.duration > 0) {
    ctx.fillStyle = "white";
    ctx.fillRect(
      progX,
      barY,
      progW * (videoEl.currentTime / videoEl.duration),
      8,
    );
  }

  // Volum
  ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
  ctx.fillRect(volX, barY, volW, 8);
  let volCurent = videoEl.volume;
  if (videoEl.muted) {
    volCurent = 0;
  }
  ctx.fillStyle = "white";
  ctx.fillRect(volX, barY, volW * volCurent, 8);

  deseneazaPreviewCadru(videoEl, canvasEl, ctx, progX, progW, baraY);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic"; //resetez asezarea textului pentru subtitrari
}

function deseneazaPreviewCadru(videoEl, canvasEl, ctx, progX, progW, baraY) {
  const cw = canvasEl.width;
  const barY = baraY + 34 / 2 - 4;
  const barH = 8;

  //vad daca e hover peste bara de progress
  let hoverProgress = false;
  if (
    mouseX >= progX &&
    mouseX <= progX + progW &&
    mouseY >= barY - 8 &&
    mouseY <= barY + barH + 8
  ) {
    hoverProgress = true;
  }
  if (!hoverProgress) return;

  //raportul dintre bara si timpul din video
  let raport = (mouseX - progX) / progW;
  if (raport < 0) raport = 0;
  if (raport > 1) raport = 1;

  const timpDorit = raport * videoEl.duration;

  //daca sursa pentru preview e alta fata de videoclipul curent
  const srcPrez = videoEl.src;
  if (srcPrez && videoPreview.src !== srcPrez) {
    videoPreview.src = srcPrez;
    ultimulTimpCerut = -1;
  }

  //verificat daca a trecut o perioada mai mare de timp deorece mousemove se executa foarte des
  if (Math.abs(timpDorit - ultimulTimpCerut) > 0.25) {
    ultimulTimpCerut = timpDorit;
    if (videoPreview.readyState >= 1) {
      videoPreview.currentTime = timpDorit;
    }
  }

  // dimenisuni feresastra preview
  const prevW = 120;
  const prevH = 68;
  let prevX = mouseX - prevW / 2;
  const prevY = baraY - prevH - 8;

  ctx.fillStyle = "rgba(0, 0, 0, 0.66)";
  ctx.fillRect(prevX - 2, prevY - 2, prevW + 4, prevH + 4);

  // Desenam daca are date incarcate
  if (
    videoPreview.readyState >= 2 &&
    videoPreview.videoWidth &&
    videoPreview.videoHeight
  ) {
    ctx.drawImage(videoPreview, prevX, prevY, prevW, prevH);
  } else {
    ctx.fillStyle = "#222";
    ctx.fillRect(prevX, prevY, prevW, prevH);
  }
}

function aplicaEfectCanvas(ctx, cw, ch) {
  if (!efectCurent || efectCurent === "normal") return;

  const imgData = ctx.getImageData(0, 0, cw, ch);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    if (efectCurent === "invert") {
      r = 255 - r;
      g = 255 - g;
      b = 255 - b;
    } else if (efectCurent === "grayscale") {
      const gri = (r + g + b) / 3;
      r = gri;
      g = gri;
      b = gri;
    } else if (efectCurent === "contrast") {
      const factor = 1.4;
      r = factor * (r - 128) + 128;
      g = factor * (g - 128) + 128;
      b = factor * (b - 128) + 128;
    }

    //le pastrez intre 0 si 255
    if (r < 0) r = 0;
    if (r > 255) r = 255;
    if (g < 0) g = 0;
    if (g > 255) g = 255;
    if (b < 0) b = 0;
    if (b > 255) b = 255;

    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }

  ctx.putImageData(imgData, 0, 0);
}
// ---------------------------------3. EVENIMENTE----------------------------------------------------------------------------
function onFilmTerminat(videoEl, listaEl) {
  if (playlist.length === 0) return;

  //avansez cu 1 in lista de filme, iar daca termina de ultimul se intoarce la 0 adica primul
  indexCurent = (indexCurent + 1) % playlist.length;
  salveazaSetari(videoEl); //fac update la setarile din local storage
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

  salveazaSetari(videoEl);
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

function mutaFilmSus(index, listaEl, videoEl) {
  if (index <= 0 || index >= playlist.length) return;

  //swap
  const temp = playlist[index - 1];
  playlist[index - 1] = playlist[index];
  playlist[index] = temp;

  //tratez mutarea filmului curent
  if (indexCurent === index) {
    indexCurent = index - 1;
  } else if (indexCurent === index - 1) {
    indexCurent = index;
  }

  //refresh lista
  afisarePlaylist(listaEl);
  salveazaSetari(videoEl); //fac update la setarile din local storage
}

function mutaFilmJos(index, listaEl, videoEl) {
  if (index < 0 || index >= playlist.length - 1) return;

  const temp = playlist[index + 1];
  playlist[index + 1] = playlist[index];
  playlist[index] = temp;

  if (indexCurent === index) {
    indexCurent = index + 1;
  } else if (indexCurent === index + 1) {
    indexCurent = index;
  }

  afisarePlaylist(listaEl);
  salveazaSetari(videoEl); //fac update la setarile din local storage
}

function stergeFilm(index, videoEl, listaEl, canvasEl, ctx) {
  if (index < 0 || index >= playlist.length) return;

  playlist.splice(index, 1);

  //Daca am sters tot
  if (playlist.length === 0) {
    indexCurent = 0;
    subtitrariCurente = [];
    urlSubtitrariIncarcat = null;
    videoEl.pause();
    videoEl.removeAttribute("src");
    videoEl.load();
    if (ctx && canvasEl) {
      ctx.fillStyle = "black";
      ctx.fillRect(0, 0, canvasEl.width, canvasEl.height);
    }
    afisarePlaylist(listaEl);
    salveazaSetari(videoEl); //fac update la setarile din local storage
    return;
  }

  //daca am sters de pe poz mai mica decat filmul curent
  if (index < indexCurent) {
    indexCurent -= 1;
  } else if (index === indexCurent) //daca am sters filmul curent
  {
    //daca era ultimul din lista, altfel se da play la ce vine automat in locul lui
    if (indexCurent >= playlist.length) {
      //incarc ultimul film
      indexCurent = playlist.length - 1;
    }
    incarcaFilmCurent(videoEl);
  }

  afisarePlaylist(listaEl);
  salveazaSetari(videoEl); //fac update la setarile din local storage
}

//tratez cazul in care apas pe un buton din li sau daca apas pe li pentru a schimba filmul
function onClickListaPlaylist(event, videoEl, listaEl, canvasEl, ctx) {
  const buton = event.target.closest("button[data-actiune]");

  if (buton) {
    const index = Number(buton.dataset.index);
    const actiune = buton.dataset.actiune;

    if (Number.isNaN(index)) return;

    if (actiune === "sus") {
      mutaFilmSus(index, listaEl, videoEl);
    } else if (actiune === "jos") {
      mutaFilmJos(index, listaEl, videoEl);
    } else if (actiune === "sterge") {
      stergeFilm(index, videoEl, listaEl, canvasEl, ctx);
    }
    return;
  }

  onSelectareFilm(event, videoEl, listaEl);
}

//Functii Local Storage

/*
player_indexCurent= filmul din lista pe care a ramas
player_volum=volumul videoclipului
player_mute= true/false daca e pe mute
*/

function salveazaSetari(videoEl) {
  localStorage.setItem("player_indexCurent", String(indexCurent));

  if (videoEl) {
    localStorage.setItem("player_volum", String(videoEl.volume));
    localStorage.setItem("player_mute", String(videoEl.muted));
  }
}

function incarcaSetari(videoEl) {
  const indexSalvat = Number(localStorage.getItem("player_indexCurent"));
  if (
    Number.isNaN(indexSalvat) === false &&
    indexSalvat >= 0 &&
    indexSalvat < playlist.length
  ) {
    indexCurent = indexSalvat;
  }

  if (videoEl) {
    const volumSalvat = Number(localStorage.getItem("player_volum"));
    if (
      Number.isNaN(volumSalvat) === false &&
      volumSalvat >= 0 &&
      volumSalvat <= 1
    ) {
      videoEl.volume = volumSalvat;
    }

    const muteSalvat = localStorage.getItem("player_mute");
    if (muteSalvat === "true") {
      videoEl.muted = true;
    } else if (muteSalvat === "false") {
      videoEl.muted = false;
    }
  }
}

//functii mouse
function onMouseMoveCanvas(event, canvasEl) {
  const rect = canvasEl.getBoundingClientRect();
  mouseX = ((event.clientX - rect.left) * canvasEl.width) / rect.width;
  mouseY = ((event.clientY - rect.top) * canvasEl.height) / rect.height;
}

function onMouseLeaveCanvas() {
  mouseX = -1;
  mouseY = -1;
}

function onClickCanvas(event, videoEl, canvasEl, listaEl) {
  const rect = canvasEl.getBoundingClientRect();
  const clickX = ((event.clientX - rect.left) * canvasEl.width) / rect.width;
  const clickY = ((event.clientY - rect.top) * canvasEl.height) / rect.height;

  //recalculez si declar marimile ca in deseneazaControaleCanvas
  const cw = canvasEl.width;
  const ch = canvasEl.height;
  const baraH = 34;
  const baraY = ch - baraH - 10;

  const btnW = 32;
  const btnH = 24;
  const btnY = baraY + 5;
  const gap = 6;

  const prevX = 10 + 8;
  const playX = prevX + btnW + gap;
  const nextX = playX + btnW + gap;

  const volW = 70;
  const progX = 136;
  const volX = cw - 18 - volW;
  const progW = volX - progX - 12;
  const barY = baraY + baraH / 2 - 4;
  const barH = 8;

  //Previous
  if (
    clickX >= prevX &&
    clickX <= prevX + btnW &&
    clickY >= btnY &&
    clickY <= btnY + btnH
  ) {
    if (playlist.length === 0) return;
    indexCurent = (indexCurent - 1 + playlist.length) % playlist.length; // ca sa o iau de la capat daca dau next la ultimul sau invers daca dau prev la primul
    salveazaSetari(videoEl);
    incarcaFilmCurent(videoEl);
    afisarePlaylist(listaEl);
    videoEl.play().catch((err) => {
      console.error("NU a putut porni Video!:", err);
    });
    return;
  }

  //Play pause
  if (
    clickX >= playX &&
    clickX <= playX + btnW &&
    clickY >= btnY &&
    clickY <= btnY + btnH
  ) {
    playVideo(videoEl);
    return;
  }

  // Next
  if (
    clickX >= nextX &&
    clickX <= nextX + btnW &&
    clickY >= btnY &&
    clickY <= btnY + btnH
  ) {
    if (playlist.length === 0) return;
    indexCurent = (indexCurent + 1) % playlist.length; // ca sa o iau de la capat daca dau next la ultimul sau invers daca dau prev la primul
    salveazaSetari(videoEl);
    incarcaFilmCurent(videoEl);
    afisarePlaylist(listaEl);
    videoEl.play().catch((err) => {
      console.error("NU a putut porni Video!:", err);
    });
    return;
  }

  //progress bar
  if (
    clickX >= progX &&
    clickX <= progX + progW &&
    clickY >= barY - 6 &&
    clickY <= barY + barH + 6
  ) {
    if (videoEl.duration > 0) {
      let raport = (clickX - progX) / progW;
      if (raport < 0) raport = 0;
      if (raport > 1) raport = 1;
      videoEl.currentTime = raport * videoEl.duration;
    }
    return;
  }

  // Volum
  if (
    clickX >= volX &&
    clickX <= volX + volW &&
    clickY >= barY - 6 &&
    clickY <= barY + barH + 6
  ) {
    let nivel = (clickX - volX) / volW;
    if (nivel < 0) nivel = 0;
    if (nivel > 1) nivel = 1;
    videoEl.volume = nivel;
    videoEl.muted = false;
    salveazaSetari(videoEl);
    return;
  }
  playVideo(videoEl);
}

// ------------------------------------------4. INITIALIZARE-----------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
  //atribui variabile Js elementelor din HTML
  const video = document.getElementById("videoSursa");
  const canvas = document.getElementById("canvasPlayer");
  const ctx = canvas.getContext("2d");
  const listaPlaylist = document.getElementById("listaPlaylist");
  const dropZone = document.getElementById("drop-zone");
  const fileInput = document.getElementById("file-input");
  const dropZoneJson = document.getElementById("drop-zone-JSON");
  const fileInputJson = document.getElementById("file-input-JSON");
  const selectEfect = document.getElementById("selectEfect");

  videoPreview = document.createElement("video");
  videoPreview.muted = true;
  videoPreview.preload = "metadata";

  //incarc setarile din local storage
  incarcaSetari(video);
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
  // canvas.addEventListener("click", () => {
  //   playVideo(video);
  // });
  canvas.addEventListener("click", (e) => {
    onClickCanvas(e, video, canvas, listaPlaylist);
  });
  canvas.addEventListener("mousemove", (e) => {
    onMouseMoveCanvas(e, canvas);
  });

  canvas.addEventListener("mouseleave", () => {
    onMouseLeaveCanvas();
  });

  //cand dau lcik pe un li im ida play la videoul respectiv
  // listaPlaylist.addEventListener("click", (event) => {
  //   onSelectareFilm(event, video, listaPlaylist);
  // });
  listaPlaylist.addEventListener("click", (event) => {
    onClickListaPlaylist(event, video, listaPlaylist, canvas, ctx);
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

  selectEfect.addEventListener("change", (e) => {
      efectCurent = e.target.value;
    });

  loopCanvas(video, canvas, ctx);
});
