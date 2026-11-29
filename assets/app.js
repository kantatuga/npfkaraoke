const STORAGE_KEY = "karaoke_animasom_fifo_state_v1";

const DEFAULT_STATE = {
  serviceActive: true,
  currentOrderId: "5546",
  queue: [
    {
      id: "5547",
      participant: "Fábio Brás",
      artist: "Xutos & Pontapés",
      song: "Contentores",
      isMine: true,
      createdAt: 1732890001000
    },
    {
      id: "5548",
      participant: "Fábio Brás",
      artist: "Rui Veloso",
      song: "Não Há Estrelas no Céu",
      isMine: true,
      createdAt: 1732890002000
    },
    {
      id: "5549",
      participant: "Inês Costa",
      artist: "Ana Moura",
      song: "Desfolhada",
      isMine: false,
      createdAt: 1732890003000
    }
  ],
  poolOrders: {
    "5546": {
      id: "5546",
      participant: "Tiago Almeida",
      artist: "Ornatos Violeta",
      song: "Ouvi Dizer",
      isMine: false,
      createdAt: 1732890000000
    }
  }
};

let appState = loadInitialState();

function loadInitialState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return cloneState(DEFAULT_STATE);
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.queue)) {
      return cloneState(DEFAULT_STATE);
    }
    return {
      serviceActive: typeof parsed.serviceActive === "boolean" ? parsed.serviceActive : true,
      currentOrderId: parsed.currentOrderId ? String(parsed.currentOrderId) : null,
      queue: parsed.queue.slice().sort((a, b) => Number(a.createdAt) - Number(b.createdAt)),
      poolOrders: parsed.poolOrders && typeof parsed.poolOrders === "object" ? parsed.poolOrders : {}
    };
  } catch (_err) {
    return cloneState(DEFAULT_STATE);
  }
}

function cloneState(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function persistState() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  } catch (_err) {
    // Ignorar restrições de armazenamento local
  }
}

function formatOrdinal(positionOneBased) {
  return `${positionOneBased}.º`;
}

function formatTwoDigit(num) {
  return String(num).padStart(2, "0");
}

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function computeRealtimeQueueData() {
  // Ordenação estrita FIFO (ordem de chegada)
  const orderedQueue = appState.queue
    .slice()
    .sort((a, b) => Number(a.createdAt) - Number(b.createdAt));

  let nowSinging = null;
  if (appState.currentOrderId) {
    const idxInQueue = orderedQueue.findIndex((item) => String(item.id) === String(appState.currentOrderId));
    if (idxInQueue !== -1) {
      nowSinging = orderedQueue[idxInQueue];
      orderedQueue.splice(idxInQueue, 1);
    } else if (appState.poolOrders && appState.poolOrders[appState.currentOrderId]) {
      nowSinging = appState.poolOrders[appState.currentOrderId];
    }
  }

  // Garante que quem está a cantar nunca surge na lista de próximos participantes
  const upcomingQueue = nowSinging
    ? orderedQueue.filter((item) => String(item.id) !== String(nowSinging.id))
    : orderedQueue;

  const firstMineIndex = upcomingQueue.findIndex((item) => Boolean(item.isMine));
  const firstMineOrder = firstMineIndex !== -1 ? upcomingQueue[firstMineIndex] : null;
  const requestsAheadCount = firstMineIndex !== -1 ? firstMineIndex : 0;

  return {
    nowSinging,
    upcomingQueue,
    firstMineIndex,
    firstMineOrder,
    requestsAheadCount
  };
}

function switchView(viewName) {
  const viewParticipantes = document.getElementById("viewParticipantes");
  const viewGestao = document.getElementById("viewGestao");
  const tabParticipantes = document.getElementById("tabParticipantes");
  const tabGestao = document.getElementById("tabGestao");

  if (viewName === "gestao") {
    viewParticipantes.classList.add("hidden");
    viewGestao.classList.remove("hidden");
    tabGestao.classList.add("tab-btn-active");
    tabParticipantes.classList.remove("tab-btn-active");
  } else {
    viewGestao.classList.add("hidden");
    viewParticipantes.classList.remove("hidden");
    tabParticipantes.classList.add("tab-btn-active");
    tabGestao.classList.remove("tab-btn-active");
  }
  renderAll();
}

function renderNowSinging(data) {
  const { nowSinging } = data;
  const orderIdEl = document.getElementById("nowSingingOrderId");
  const userBadgeEl = document.getElementById("nowSingingUserBadge");
  const contentEl = document.getElementById("nowSingingContent");
  const stageSummaryEl = document.getElementById("stageCurrentSummary");

  if (!nowSinging) {
    orderIdEl.textContent = "#----";
    userBadgeEl.classList.add("hidden");
    contentEl.innerHTML = `
      <p class="now-singing-singer">Ninguém em palco de momento</p>
      <p class="now-singing-song">A aguardar o próximo pedido da fila</p>
    `;
    stageSummaryEl.innerHTML = `
      <p class="stage-singer">Ninguém em palco</p>
      <p class="stage-song">Clique em "Próximo da Fila" para chamar ao palco</p>
    `;
    return;
  }

  orderIdEl.textContent = `#${escapeHtml(nowSinging.id)}`;
  if (nowSinging.isMine) {
    userBadgeEl.classList.remove("hidden");
  } else {
    userBadgeEl.classList.add("hidden");
  }

  const safeSinger = escapeHtml(nowSinging.participant);
  const safeArtist = escapeHtml(nowSinging.artist);
  const safeSong = escapeHtml(nowSinging.song);

  contentEl.innerHTML = `
    <p class="now-singing-singer">${safeSinger}</p>
    <p class="now-singing-song">${safeArtist} — ${safeSong}</p>
  `;

  stageSummaryEl.innerHTML = `
    <p class="stage-singer">${safeSinger} <span class="order-id-pill">#${escapeHtml(nowSinging.id)}</span></p>
    <p class="stage-song">${safeArtist} — ${safeSong}</p>
  `;
}

function renderTracker(data) {
  const { nowSinging, upcomingQueue, firstMineIndex, firstMineOrder, requestsAheadCount } = data;

  const aheadCountEl = document.getElementById("aheadCountValue");
  const aheadSubtextEl = document.getElementById("aheadStageSubtext");
  const myPositionCardEl = document.getElementById("myPositionCard");
  const myPositionValueEl = document.getElementById("myPositionValue");
  const myPositionNextBadgeEl = document.getElementById("myPositionNextBadge");
  const myPositionDetailEl = document.getElementById("myPositionDetail");

  const currentStageName = nowSinging ? nowSinging.participant : "—";
  const nextInQueueName = upcomingQueue.length > 0 ? upcomingQueue[0].participant : "Sem ninguém a seguir";

  if (!firstMineOrder || firstMineIndex === -1) {
    aheadCountEl.textContent = "0";
    aheadSubtextEl.textContent = `Em palco: ${currentStageName} · A seguir na fila: ${nextInQueueName}`;

    myPositionCardEl.classList.remove("stat-box-next-turn");
    myPositionCardEl.classList.add("stat-box-neutral");
    myPositionValueEl.textContent = "—";
    myPositionNextBadgeEl.classList.add("hidden");
    myPositionDetailEl.textContent = "Sem pedidos ativos na fila";
    return;
  }

  aheadCountEl.textContent = String(requestsAheadCount);
  aheadSubtextEl.textContent = `Em palco: ${currentStageName} · A seguir na fila: ${nextInQueueName}`;

  const oneBasedPos = firstMineIndex + 1;
  myPositionValueEl.textContent = formatOrdinal(oneBasedPos);
  myPositionDetailEl.textContent = `${firstMineOrder.participant} · ${firstMineOrder.artist} — ${firstMineOrder.song}`;

  if (oneBasedPos === 1) {
    myPositionCardEl.classList.remove("stat-box-neutral");
    myPositionCardEl.classList.add("stat-box-next-turn");
    myPositionNextBadgeEl.classList.remove("hidden");
  } else {
    myPositionCardEl.classList.remove("stat-box-next-turn");
    myPositionCardEl.classList.add("stat-box-neutral");
    myPositionNextBadgeEl.classList.add("hidden");
  }
}

function buildParticipantCardHtml(item, indexZeroBased, firstMineIndex) {
  const posNumber = indexZeroBased + 1;
  const posLabel = formatTwoDigit(posNumber);
  const safeName = escapeHtml(item.participant);
  const safeArtist = escapeHtml(item.artist);
  const safeSong = escapeHtml(item.song);

  // Item "01" quando pertence ao utilizador
  if (posNumber === 1 && item.isMine) {
    return `
      <article class="participant-item participant-item-highlighted">
        <div class="pos-square pos-square-gold">${posLabel}</div>
        <div class="participant-content">
          <div class="participant-header-line">
            <span class="participant-name-text">${safeName}</span>
            <span class="badge-next-participant">● És o próximo</span>
            <span class="badge-own-prepare">O TEU PEDIDO · PREPARA-TE!</span>
          </div>
          <p class="participant-song-line">${safeArtist} — ${safeSong}</p>
        </div>
      </article>
    `;
  }

  // Restantes pedidos do utilizador (ex: "02")
  if (item.isMine) {
    return `
      <article class="participant-item participant-item-neutral">
        <div class="pos-square pos-square-neutral">${posLabel}</div>
        <div class="participant-content">
          <div class="participant-header-line">
            <span class="participant-name-text">${safeName}</span>
            <span class="badge-own-request">O TEU PEDIDO</span>
            <span class="badge-in-queue">Na fila</span>
          </div>
          <p class="participant-song-line">${safeArtist} — ${safeSong}</p>
        </div>
      </article>
    `;
  }

  // Pedidos de outros participantes (sem selos "O TEU PEDIDO")
  return `
    <article class="participant-item participant-item-neutral">
      <div class="pos-square pos-square-neutral">${posLabel}</div>
      <div class="participant-content">
        <div class="participant-header-line">
          <span class="participant-name-text">${safeName}</span>
        </div>
        <p class="participant-song-line">${safeArtist} — ${safeSong}</p>
      </div>
    </article>
  `;
}

function renderUpcomingAndQueue(data) {
  const { upcomingQueue, firstMineIndex } = data;
  const counterEl = document.getElementById("liveQueueCounter");
  const upcomingListEl = document.getElementById("upcomingList");
  const fullQueueListEl = document.getElementById("fullQueueList");

  counterEl.textContent = `Fila ao vivo (${upcomingQueue.length})`;

  if (upcomingQueue.length === 0) {
    upcomingListEl.innerHTML = `<p class="empty-state">Não existem participantes na fila de momento.</p>`;
    fullQueueListEl.innerHTML = `<p class="empty-state">A fila de pedidos está vazia.</p>`;
    return;
  }

  const cardsHtml = upcomingQueue
    .map((item, idx) => buildParticipantCardHtml(item, idx, firstMineIndex))
    .join("");

  upcomingListEl.innerHTML = cardsHtml;
  fullQueueListEl.innerHTML = cardsHtml;
}

function renderServiceStatus() {
  const statusTextEl = document.getElementById("serviceStatusText");
  const btnLigar = document.getElementById("btnLigar");
  const btnDesligar = document.getElementById("btnDesligar");

  if (appState.serviceActive) {
    statusTextEl.textContent = "Estado atual: Ligado (a aceitar novos pedidos)";
    btnLigar.disabled = true;
    btnDesligar.disabled = false;
  } else {
    statusTextEl.textContent = "Estado atual: Desligado (pedidos em pausa)";
    btnLigar.disabled = false;
    btnDesligar.disabled = true;
  }
}

function renderAll() {
  const realtimeData = computeRealtimeQueueData();
  renderNowSinging(realtimeData);
  renderTracker(realtimeData);
  renderUpcomingAndQueue(realtimeData);
  renderServiceStatus();
  persistState();
}

function handleAddRequest(event) {
  event.preventDefault();
  if (!appState.serviceActive) {
    showAlertBanner("A Área de Participantes está desligada de momento.");
    return;
  }

  const nameInput = document.getElementById("participantName");
  const artistInput = document.getElementById("artistName");
  const songInput = document.getElementById("songTitle");
  const isMineCheckbox = document.getElementById("isMyRequestCheckbox");

  const participant = nameInput.value.trim();
  const artist = artistInput.value.trim();
  const song = songInput.value.trim();
  const isMine = Boolean(isMineCheckbox.checked);

  if (!participant || !artist || !song) {
    return;
  }

  const nextId = String(Math.floor(5550 + Math.random() * 4400));
  const newItem = {
    id: nextId,
    participant,
    artist,
    song,
    isMine,
    createdAt: Date.now()
  };

  appState.queue.push(newItem);
  appState.queue.sort((a, b) => Number(a.createdAt) - Number(b.createdAt));

  if (!appState.currentOrderId) {
    const first = appState.queue.shift();
    if (first) {
      appState.currentOrderId = first.id;
      appState.poolOrders[first.id] = first;
    }
  }

  songInput.value = "";
  artistInput.value = "";
  renderAll();
}

function advanceQueue() {
  const ordered = appState.queue
    .slice()
    .sort((a, b) => Number(a.createdAt) - Number(b.createdAt));

  if (ordered.length === 0) {
    appState.currentOrderId = null;
    renderAll();
    return;
  }

  const nextItem = ordered.shift();
  appState.queue = ordered;
  appState.currentOrderId = nextItem.id;
  appState.poolOrders[nextItem.id] = nextItem;
  renderAll();
}

function finishCurrentPerformance() {
  appState.currentOrderId = null;
  renderAll();
}

function setServiceActive(isActive) {
  appState.serviceActive = Boolean(isActive);
  renderAll();
}

function clearAllQueue() {
  appState.queue = [];
  appState.currentOrderId = null;
  appState.poolOrders = {};
  renderAll();
}

function showAlertBanner(message) {
  const banner = document.getElementById("alertBanner");
  banner.textContent = message;
  banner.classList.remove("hidden");
}

function triggerAlertNotice() {
  const data = computeRealtimeQueueData();
  if (!data.firstMineOrder) {
    showAlertBanner("Não tens pedidos ativos na fila neste momento.");
    return;
  }
  const pos = data.firstMineIndex + 1;
  showAlertBanner(
    `Aviso ativo: o teu pedido "${data.firstMineOrder.artist} — ${data.firstMineOrder.song}" está na posição ${formatOrdinal(pos)} (${data.requestsAheadCount} pedido(s) à tua frente).`
  );
}

document.addEventListener("DOMContentLoaded", () => {
  renderAll();
});
