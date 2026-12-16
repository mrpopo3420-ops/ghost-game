// Main Menu, Party Lobby, Map Selector, Horror HUD, Interactive Journal, In-Game Chat & Debrief
import { DIFFICULTIES, EVIDENCE, GHOSTS, TOOLS } from './data.js';
import { MAPS, getMapById, getNextMapId } from './maps.js';

const AVATAR_COLORS = ['#38e2b0', '#f59e0b', '#ff475e', '#a78bfa'];

export class GameUI {
  constructor(root, callbacks) {
    this.root = root;
    this.cb = callbacks;
    this.difficulty = 'intermediate';
    this.mapId = 'willow';
    this.menuTab = 'solo'; // 'solo' | 'party' | 'guide'
    this.playerName = 'Hunter_' + Math.floor(100 + Math.random() * 899);
    this.playerColor = AVATAR_COLORS[0];
    this.partyState = null;
    this.myId = null;
    this.journalOpen = false;
    this.chatOpen = false;
    this.evidenceState = {};
    this.selectedGhost = null;
    this.toastTimer = 0;

    this._renderShell();
    this._bindEvents();
    this.resetJournal();
  }

  _renderShell() {
    this.root.innerHTML = `
      <!-- Night Vision Viewfinder -->
      <div id="nv-overlay" class="overlay hidden">
        <div class="nv-scanlines"></div>
        <div class="nv-hud">
          <div class="nv-rec"><span class="rec-dot"></span> REC &nbsp; NIGHT VISION</div>
          <div id="nv-clock" class="nv-clock">00:00:00</div>
        </div>
        <div class="nv-reticle"></div>
        <div class="nv-hint">Scan dark rooms for floating Ghost Orbs</div>
      </div>

      <!-- Closet Hiding Overlay -->
      <div id="closet-overlay" class="overlay hidden">
        <div class="closet-slats"></div>
        <div class="closet-banner">
          <div class="closet-title">HIDING</div>
          <div id="closet-warn" class="closet-warn hidden">⚠ TURN OFF FLASHLIGHT [F] OR THE GHOST WILL DETECT YOU!</div>
          <div class="closet-sub">Press [E] to exit</div>
        </div>
      </div>

      <!-- Hunt Vignette -->
      <div id="hunt-vignette" class="overlay hidden"></div>

      <!-- In-Game HUD -->
      <div id="hud" class="hidden">
        <div class="hud-top">
          <div class="status-card">
            <div class="loc-kicker" id="hud-map-name">6 Willow Street</div>
            <div id="room-name" class="room-name">Front Porch (Safe Zone)</div>
            <div class="meter-row">
              <span class="meter-label">SANITY</span>
              <div class="meter-track"><div id="sanity-bar" class="meter-fill sanity"></div></div>
              <span id="sanity-val" class="meter-val">100%</span>
            </div>
            <div class="meter-row small">
              <span class="meter-label">STAMINA</span>
              <div class="meter-track"><div id="stamina-bar" class="meter-fill stamina"></div></div>
            </div>
            <div id="hunt-badge" class="hunt-badge hidden">⚠ GHOST HUNT — HIDE &amp; CUT LIGHTS!</div>
          </div>

          <div class="hud-actions">
            <button id="btn-journal" class="hud-btn" type="button">[J] Journal</button>
            <button id="btn-light" class="hud-btn" type="button">[F] Light: ON</button>
            <button id="btn-mute" class="hud-btn" type="button">[M] Audio</button>
            <button id="btn-menu" class="hud-btn" type="button">Menu</button>
          </div>
        </div>

        <div id="crosshair" class="crosshair"></div>
        <div id="interact-prompt" class="interact-prompt hidden"></div>
        <div id="toast" class="toast hidden"></div>

        <!-- In-Game Party Chat Box -->
        <div id="ingame-chat" class="ingame-chat hidden">
          <div id="ingame-chat-log" class="chat-log"></div>
          <form id="ingame-chat-form" class="chat-form hidden">
            <input id="ingame-chat-input" type="text" maxlength="140" placeholder="Message party... (Enter)">
          </form>
        </div>

        <div id="tool-readout" class="tool-readout"></div>

        <div id="hotbar" class="hotbar">
          ${TOOLS.map((t, i) => `
            <button class="slot ${i === 0 ? 'active' : ''}" data-slot="${i}" type="button">
              <span class="slot-key">${t.key}</span>
              <span class="slot-name">${t.short}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <!-- Investigation Journal Modal -->
      <div id="journal-modal" class="modal hidden">
        <div class="journal-book">
          <div class="journal-header">
            <div>
              <div class="kicker">PARANORMAL FIELD JOURNAL</div>
              <h2 id="journal-title">6 Willow Street — Evidence &amp; Deduction</h2>
            </div>
            <button id="btn-close-journal" class="close-btn" type="button">✕ Close [J]</button>
          </div>

          <div class="journal-grid">
            <div class="journal-col">
              <h3>1. Mark Evidence</h3>
              <p class="j-note">Click to cycle: <strong>Unknown</strong> → <strong class="c-yes">✓ Confirmed</strong> → <strong class="c-no">✕ Ruled Out</strong></p>
              <div id="evidence-list" class="evidence-list"></div>
            </div>

            <div class="journal-col">
              <h3>2. Identify Ghost</h3>
              <p class="j-note">Matching ghosts stay highlighted. Pick your final guess:</p>
              <div id="ghost-list" class="ghost-list"></div>
            </div>
          </div>

          <div class="journal-footer">
            <div id="journal-selection" class="j-selection">No ghost selected yet</div>
            <button id="btn-submit-report" class="primary-btn" type="button" disabled>Submit Report &amp; Leave</button>
          </div>
        </div>
      </div>

      <!-- MAIN MENU SCREEN -->
      <div id="main-menu" class="screen">
        <div class="menu-shell">
          <div class="menu-header">
            <div>
              <div class="kicker">PARANORMAL INVESTIGATION HQ</div>
              <h1 class="game-title">PHANTASM</h1>
            </div>
            <div class="menu-tabs">
              <button class="tab-btn active" data-tab="solo" type="button">Solo Contract</button>
              <button class="tab-btn" data-tab="party" type="button">Multiplayer Party</button>
              <button class="tab-btn" data-tab="guide" type="button">Field Guide</button>
            </div>
          </div>

          <!-- TAB: SOLO -->
          <div id="tab-solo" class="tab-pane">
            <div class="section-label">1. Choose Haunted Location</div>
            <div class="map-grid" id="solo-map-grid">
              ${MAPS.map((m) => `
                <button class="map-card ${m.id === 'willow' ? 'active' : ''}" data-map="${m.id}" style="--map-accent:${m.accent}" type="button">
                  <div class="map-top">
                    <span class="map-name">${m.name}</span>
                    <span class="map-size">${m.size}</span>
                  </div>
                  <div class="map-sub">${m.subtitle}</div>
                  <div class="map-desc">${m.desc}</div>
                </button>
              `).join('')}
            </div>

            <div class="section-label">2. Difficulty</div>
            <div class="diff-row">
              ${Object.entries(DIFFICULTIES).map(([id, d]) => `
                <button class="diff-btn ${id === 'intermediate' ? 'active' : ''}" data-diff="${id}" type="button">
                  <span class="diff-name">${d.label}</span>
                  <span class="diff-desc">${d.desc}</span>
                </button>
              `).join('')}
            </div>

            <div class="menu-footer">
              <div class="controls-inline">
                <strong>WASD</strong> Move • <strong>Mouse/Arrows</strong> Look • <strong>1–6</strong> Gear • <strong>E</strong> Interact • <strong>F</strong> Light • <strong>J</strong> Journal
              </div>
              <button id="btn-play-solo" class="primary-btn big" type="button">Start Solo Contract</button>
            </div>
          </div>

          <!-- TAB: MULTIPLAYER PARTY -->
          <div id="tab-party" class="tab-pane hidden">
            <div id="party-entry" class="party-entry">
              <div class="party-profile">
                <label class="field">
                  <span>Investigator Name</span>
                  <input id="input-name" type="text" maxlength="18" value="${this.playerName}">
                </label>
                <div class="field">
                  <span>Suit Color</span>
                  <div class="swatch-row">
                    ${AVATAR_COLORS.map((c, i) => `
                      <button class="swatch ${i === 0 ? 'active' : ''}" data-color="${c}" style="background:${c}" type="button" aria-label="Color ${c}"></button>
                    `).join('')}
                  </div>
                </div>
              </div>

              <div class="party-actions-grid">
                <div class="party-box">
                  <h3>Host a New Party</h3>
                  <p>Create a private 4-player lobby, choose any haunted location, and share your room code.</p>
                  <button id="btn-create-party" class="primary-btn" type="button">Create Party</button>
                </div>
                <div class="party-box">
                  <h3>Join with Room Code</h3>
                  <p>Enter the 4-letter code from your party host (or open a second tab to test live!).</p>
                  <div class="join-row">
                    <input id="input-code" type="text" maxlength="4" placeholder="CODE" class="code-input">
                    <button id="btn-join-party" class="primary-btn" type="button">Join</button>
                  </div>
                </div>
              </div>
              <div id="party-error" class="party-error hidden"></div>
            </div>

            <!-- ACTIVE PARTY LOBBY -->
            <div id="party-lobby" class="party-lobby hidden">
              <div class="lobby-top">
                <div class="code-badge-wrap">
                  <span class="code-label">PARTY CODE</span>
                  <span id="lobby-code" class="code-badge">----</span>
                  <button id="btn-copy-code" class="hud-btn" type="button">Copy</button>
                </div>
                <button id="btn-leave-party" class="close-btn" type="button">Leave Party</button>
              </div>

              <div class="lobby-grid">
                <div class="lobby-col">
                  <div class="section-label">Investigators (<span id="lobby-count">1</span>/4)</div>
                  <div id="lobby-roster" class="roster-list"></div>

                  <div class="section-label" style="margin-top:0.9rem">Party Chat</div>
                  <div id="lobby-chat-log" class="chat-log lobby-chat-log"></div>
                  <form id="lobby-chat-form" class="chat-form">
                    <input id="lobby-chat-input" type="text" maxlength="140" placeholder="Say hello to your team...">
                    <button class="hud-btn" type="submit">Send</button>
                  </form>
                </div>

                <div class="lobby-col">
                  <div class="section-label">Contract Location <span id="host-only-hint" class="muted-tag"></span></div>
                  <div id="lobby-map-list" class="lobby-map-list">
                    ${MAPS.map((m) => `
                      <button class="lobby-map-btn" data-lmap="${m.id}" style="--map-accent:${m.accent}" type="button">
                        <strong>${m.name}</strong>
                        <span>${m.subtitle} • ${m.size}</span>
                      </button>
                    `).join('')}
                  </div>

                  <div class="section-label" style="margin-top:0.8rem">Difficulty</div>
                  <div class="lobby-diff-row">
                    ${Object.entries(DIFFICULTIES).map(([id, d]) => `
                      <button class="lobby-diff-btn" data-ldiff="${id}" type="button">${d.label}</button>
                    `).join('')}
                  </div>

                  <div class="lobby-launch">
                    <button id="btn-ready" class="hud-btn" type="button">Toggle Ready</button>
                    <button id="btn-start-party" class="primary-btn" type="button">Launch Contract</button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- TAB: FIELD GUIDE -->
          <div id="tab-guide" class="tab-pane hidden">
            <div class="guide-grid">
              <div>
                <div class="section-label">Ghost-Hunting Equipment</div>
                ${TOOLS.map((t) => `
                  <div class="guide-item">
                    <strong>[${t.key}] ${t.name}</strong>
                    <span>${t.desc}</span>
                  </div>
                `).join('')}
              </div>
              <div>
                <div class="section-label">Known Ghost Types</div>
                ${GHOSTS.map((g) => `
                  <div class="guide-item">
                    <strong>${g.name}</strong>
                    <span>${g.desc}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- DEBRIEF SCREEN -->
      <div id="debrief-screen" class="screen hidden">
        <div class="screen-card">
          <div id="debrief-kicker" class="kicker">CONTRACT COMPLETE</div>
          <h2 id="debrief-title" class="debrief-title">Ghost Identified!</h2>
          <p id="debrief-msg" class="subtitle"></p>
          <div id="debrief-stats" class="debrief-stats"></div>
          <div class="debrief-actions">
            <button id="btn-next-contract" class="primary-btn big" type="button">Next Contract →</button>
            <button id="btn-back-menu" class="close-btn big-sec" type="button">Main Menu</button>
          </div>
        </div>
      </div>
    `;

    this.els = {
      nvOverlay: this.root.querySelector('#nv-overlay'),
      nvClock: this.root.querySelector('#nv-clock'),
      closetOverlay: this.root.querySelector('#closet-overlay'),
      closetWarn: this.root.querySelector('#closet-warn'),
      huntVignette: this.root.querySelector('#hunt-vignette'),
      hud: this.root.querySelector('#hud'),
      hudMapName: this.root.querySelector('#hud-map-name'),
      roomName: this.root.querySelector('#room-name'),
      sanityBar: this.root.querySelector('#sanity-bar'),
      sanityVal: this.root.querySelector('#sanity-val'),
      staminaBar: this.root.querySelector('#stamina-bar'),
      huntBadge: this.root.querySelector('#hunt-badge'),
      btnJournal: this.root.querySelector('#btn-journal'),
      btnLight: this.root.querySelector('#btn-light'),
      btnMute: this.root.querySelector('#btn-mute'),
      btnMenu: this.root.querySelector('#btn-menu'),
      interactPrompt: this.root.querySelector('#interact-prompt'),
      toast: this.root.querySelector('#toast'),
      toolReadout: this.root.querySelector('#tool-readout'),
      hotbar: this.root.querySelector('#hotbar'),
      ingameChat: this.root.querySelector('#ingame-chat'),
      ingameChatLog: this.root.querySelector('#ingame-chat-log'),
      ingameChatForm: this.root.querySelector('#ingame-chat-form'),
      ingameChatInput: this.root.querySelector('#ingame-chat-input'),
      journalModal: this.root.querySelector('#journal-modal'),
      journalTitle: this.root.querySelector('#journal-title'),
      evidenceList: this.root.querySelector('#evidence-list'),
      ghostList: this.root.querySelector('#ghost-list'),
      journalSelection: this.root.querySelector('#journal-selection'),
      btnSubmitReport: this.root.querySelector('#btn-submit-report'),
      mainMenu: this.root.querySelector('#main-menu'),
      partyEntry: this.root.querySelector('#party-entry'),
      partyLobby: this.root.querySelector('#party-lobby'),
      partyError: this.root.querySelector('#party-error'),
      lobbyCode: this.root.querySelector('#lobby-code'),
      lobbyCount: this.root.querySelector('#lobby-count'),
      lobbyRoster: this.root.querySelector('#lobby-roster'),
      lobbyChatLog: this.root.querySelector('#lobby-chat-log'),
      lobbyChatForm: this.root.querySelector('#lobby-chat-form'),
      lobbyChatInput: this.root.querySelector('#lobby-chat-input'),
      hostOnlyHint: this.root.querySelector('#host-only-hint'),
      btnReady: this.root.querySelector('#btn-ready'),
      btnStartParty: this.root.querySelector('#btn-start-party'),
      debriefScreen: this.root.querySelector('#debrief-screen'),
      debriefKicker: this.root.querySelector('#debrief-kicker'),
      debriefTitle: this.root.querySelector('#debrief-title'),
      debriefMsg: this.root.querySelector('#debrief-msg'),
      debriefStats: this.root.querySelector('#debrief-stats'),
      btnNextContract: this.root.querySelector('#btn-next-contract'),
      btnBackMenu: this.root.querySelector('#btn-back-menu'),
    };
  }

  _bindEvents() {
    // Menu tabs
    this.root.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setMenuTab(btn.dataset.tab);
      });
    });

    // Solo map selection (also previews the 3D map live!)
    this.root.querySelectorAll('#solo-map-grid .map-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.mapId = btn.dataset.map;
        this.root.querySelectorAll('#solo-map-grid .map-card').forEach((b) => b.classList.toggle('active', b === btn));
        this.cb.onPreviewMap?.(this.mapId);
      });
    });

    // Solo difficulty
    this.root.querySelectorAll('.diff-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.difficulty = btn.dataset.diff;
        this.root.querySelectorAll('.diff-btn').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    this.root.querySelector('#btn-play-solo').addEventListener('click', () => {
      this.cb.onStartSolo(this.mapId, this.difficulty);
    });

    // Party profile
    this.root.querySelector('#input-name').addEventListener('input', (e) => {
      this.playerName = e.target.value.trim() || 'Investigator';
    });
    this.root.querySelectorAll('.swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.playerColor = btn.dataset.color;
        this.root.querySelectorAll('.swatch').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    this.root.querySelector('#btn-create-party').addEventListener('click', () => {
      this.els.partyError.classList.add('hidden');
      this.cb.onCreateParty({
        name: this.playerName,
        color: this.playerColor,
        mapId: this.mapId,
        difficulty: this.difficulty,
      });
    });

    this.root.querySelector('#btn-join-party').addEventListener('click', () => {
      this.els.partyError.classList.add('hidden');
      const code = this.root.querySelector('#input-code').value.trim().toUpperCase();
      if (!code) return this.showPartyError('Enter a 4-letter party code.');
      this.cb.onJoinParty({ code, name: this.playerName, color: this.playerColor });
    });

    this.root.querySelector('#btn-copy-code').addEventListener('click', () => {
      if (!this.partyState) return;
      navigator.clipboard?.writeText(this.partyState.code).catch(() => {});
      this.showToast(`Copied party code: ${this.partyState.code}`);
    });

    this.root.querySelector('#btn-leave-party').addEventListener('click', () => {
      this.cb.onLeaveParty();
    });

    this.root.querySelectorAll('.lobby-map-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.partyState || this.partyState.hostId !== this.myId) return;
        this.cb.onUpdatePartySettings({ mapId: btn.dataset.lmap, difficulty: this.partyState.difficulty });
      });
    });

    this.root.querySelectorAll('.lobby-diff-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.partyState || this.partyState.hostId !== this.myId) return;
        this.cb.onUpdatePartySettings({ mapId: this.partyState.mapId, difficulty: btn.dataset.ldiff });
      });
    });

    this.els.btnReady.addEventListener('click', () => this.cb.onToggleReady());
    this.els.btnStartParty.addEventListener('click', () => this.cb.onStartPartyContract());

    this.els.lobbyChatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = this.els.lobbyChatInput.value.trim();
      if (text) {
        this.cb.onSendChat(text);
        this.els.lobbyChatInput.value = '';
      }
    });

    this.els.ingameChatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = this.els.ingameChatInput.value.trim();
      if (text) this.cb.onSendChat(text);
      this.els.ingameChatInput.value = '';
      this.toggleInGameChat(false);
    });

    // HUD buttons
    this.els.btnJournal.addEventListener('click', () => this.toggleJournal());
    this.root.querySelector('#btn-close-journal').addEventListener('click', () => this.toggleJournal(false));
    this.els.btnLight.addEventListener('click', () => this.cb.onToggleFlashlight());
    this.els.btnMute.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.els.btnMute.textContent = muted ? '[M] Muted' : '[M] Audio';
    });
    this.els.btnMenu.addEventListener('click', () => this.cb.onReturnMenu());

    this.els.hotbar.querySelectorAll('.slot').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onSelectTool(Number(btn.dataset.slot)));
    });

    this.els.btnSubmitReport.addEventListener('click', () => {
      if (this.selectedGhost) {
        this.toggleJournal(false);
        this.cb.onSubmitReport(this.selectedGhost);
      }
    });

    // Debrief actions
    this.els.btnNextContract.addEventListener('click', () => this.cb.onNextContract());
    this.els.btnBackMenu.addEventListener('click', () => this.cb.onReturnMenu());
  }

  setMenuTab(tab) {
    this.menuTab = tab;
    this.root.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    ['solo', 'party', 'guide'].forEach((t) => {
      this.root.querySelector(`#tab-${t}`).classList.toggle('hidden', t !== tab);
    });
  }

  showPartyError(msg) {
    this.els.partyError.textContent = msg;
    this.els.partyError.classList.remove('hidden');
  }

  setPartyState(party, myId) {
    this.partyState = party;
    this.myId = myId;
    if (!party) {
      this.els.partyEntry.classList.remove('hidden');
      this.els.partyLobby.classList.add('hidden');
      this.els.ingameChat.classList.add('hidden');
      return;
    }

    this.els.partyEntry.classList.add('hidden');
    this.els.partyLobby.classList.remove('hidden');
    this.els.lobbyCode.textContent = party.code;
    this.els.lobbyCount.textContent = String(party.players.length);

    const isHost = party.hostId === myId;
    this.els.hostOnlyHint.textContent = isHost ? '(Host)' : '(Host selects)';
    this.els.btnStartParty.classList.toggle('hidden', !isHost);
    this.els.btnReady.classList.toggle('hidden', isHost);

    this.els.lobbyRoster.innerHTML = party.players
      .map((p) => `
        <div class="roster-row">
          <span class="dot" style="background:${p.color}"></span>
          <span class="r-name">${p.name} ${p.id === party.hostId ? '<span class="host-pill">HOST</span>' : ''}</span>
          <span class="r-ready ${p.ready ? 'ok' : ''}">${p.ready ? 'READY' : 'WAITING'}</span>
        </div>
      `)
      .join('');

    this.root.querySelectorAll('.lobby-map-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.lmap === party.mapId);
      b.disabled = !isHost;
    });
    this.root.querySelectorAll('.lobby-diff-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.ldiff === party.difficulty);
      b.disabled = !isHost;
    });
  }

  appendChat(msg) {
    const html = msg.system
      ? `<div class="chat-line sys">${msg.text}</div>`
      : `<div class="chat-line"><strong style="color:${msg.color || '#38e2b0'}">${msg.sender}:</strong> ${msg.text}</div>`;

    [this.els.lobbyChatLog, this.els.ingameChatLog].forEach((box) => {
      box.insertAdjacentHTML('beforeend', html);
      box.scrollTop = box.scrollHeight;
    });
  }

  toggleInGameChat(open) {
    this.chatOpen = open;
    this.els.ingameChatForm.classList.toggle('hidden', !open);
    if (open) {
      if (document.pointerLockElement) document.exitPointerLock();
      this.els.ingameChatInput.focus();
    } else {
      this.els.ingameChatInput.blur();
    }
  }

  resetJournal(mapName = '6 Willow Street') {
    this.evidenceState = {};
    for (const ev of EVIDENCE) this.evidenceState[ev.id] = 0;
    this.selectedGhost = null;
    this.journalOpen = false;
    this.els.journalModal.classList.add('hidden');
    this.els.journalTitle.textContent = `${mapName} — Evidence & Deduction`;
    this._renderJournal();
  }

  toggleJournal(force) {
    const next = typeof force === 'boolean' ? force : !this.journalOpen;
    this.journalOpen = next;
    this.els.journalModal.classList.toggle('hidden', !next);
    if (next && document.pointerLockElement) document.exitPointerLock();
    if (next) this._renderJournal();
  }

  _renderJournal() {
    this.els.evidenceList.innerHTML = EVIDENCE.map((ev) => {
      const st = this.evidenceState[ev.id] || 0;
      const cls = st === 1 ? 'yes' : st === -1 ? 'no' : '';
      const mark = st === 1 ? '✓' : st === -1 ? '✕' : '—';
      return `
        <button class="ev-row ${cls}" data-ev="${ev.id}" type="button">
          <span class="ev-mark">${mark}</span>
          <span class="ev-text">
            <strong>${ev.name}</strong>
            <small>${ev.hint}</small>
          </span>
        </button>
      `;
    }).join('');

    this.els.evidenceList.querySelectorAll('.ev-row').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.ev;
        const cur = this.evidenceState[id] || 0;
        this.evidenceState[id] = cur === 0 ? 1 : cur === 1 ? -1 : 0;
        this._renderJournal();
      });
    });

    const confirmed = Object.entries(this.evidenceState).filter(([, v]) => v === 1).map(([k]) => k);
    const ruledOut = Object.entries(this.evidenceState).filter(([, v]) => v === -1).map(([k]) => k);
    const isNightmare = this.difficulty === 'nightmare';

    const nightmareBanner = isNightmare
      ? `<div class="nightmare-banner">⚠ NIGHTMARE: 1 evidence is HIDDEN! Only confirmed clues filter ghosts—use behavioral tells to pick the final suspect.</div>`
      : '';

    this.els.ghostList.innerHTML =
      nightmareBanner +
      GHOSTS.map((g) => {
        const detectable = [...g.evidence, ...(g.fakeEvidence || [])];
        const possible = isNightmare
          ? confirmed.every((c) => detectable.includes(c))
          : confirmed.every((c) => detectable.includes(c)) &&
            ruledOut.every((r) => !detectable.includes(r));
        const selected = this.selectedGhost === g.id;
        return `
        <button class="ghost-card ${possible ? '' : 'ruled-out'} ${selected ? 'selected' : ''}" data-ghost="${g.id}" type="button">
          <div class="ghost-top">
            <span class="ghost-name">${g.name}</span>
            <span class="ghost-tags">
              ${g.evidence
                .map((eid) => {
                  const ev = EVIDENCE.find((e) => e.id === eid);
                  const hit = this.evidenceState[eid] === 1;
                  return `<span class="tag ${hit ? 'hit' : ''}">${ev.short}</span>`;
                })
                .join('')}
              ${(g.fakeEvidence || [])
                .map((eid) => {
                  const ev = EVIDENCE.find((e) => e.id === eid);
                  const hit = this.evidenceState[eid] === 1;
                  return `<span class="tag fake ${hit ? 'hit' : ''}">+${ev.short}?</span>`;
                })
                .join('')}
            </span>
          </div>
          <div class="ghost-trait">${g.trait}</div>
          <div class="ghost-desc">${g.desc}</div>
        </button>
      `;
      }).join('');

    this.els.ghostList.querySelectorAll('.ghost-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedGhost = btn.dataset.ghost;
        this._renderJournal();
      });
    });

    if (this.selectedGhost) {
      const g = GHOSTS.find((x) => x.id === this.selectedGhost);
      this.els.journalSelection.textContent = `Selected Ghost: ${g.name}`;
      this.els.btnSubmitReport.disabled = false;
    } else {
      this.els.journalSelection.textContent = 'Select a ghost to submit your report';
      this.els.btnSubmitReport.disabled = true;
    }
  }

  showMainMenu(tab = null) {
    if (tab) this.setMenuTab(tab);
    this.els.mainMenu.classList.remove('hidden');
    this.els.hud.classList.add('hidden');
    this.els.debriefScreen.classList.add('hidden');
    this.els.nvOverlay.classList.add('hidden');
    this.els.closetOverlay.classList.add('hidden');
    this.els.huntVignette.classList.add('hidden');
    this.els.journalModal.classList.add('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
  }

  showPlaying(mapName, isMultiplayer) {
    this.els.mainMenu.classList.add('hidden');
    this.els.debriefScreen.classList.add('hidden');
    this.els.hud.classList.remove('hidden');
    this.els.hudMapName.textContent = mapName;
    this.els.ingameChat.classList.toggle('hidden', !isMultiplayer);
  }

  showDebrief({ survived, correct, guessName, actualGhost, hiddenEvidence, ghostRoom, map, elapsedSec, isMultiplayer, isHost }) {
    this.els.hud.classList.add('hidden');
    this.els.nvOverlay.classList.add('hidden');
    this.els.closetOverlay.classList.add('hidden');
    this.els.huntVignette.classList.add('hidden');
    this.els.journalModal.classList.add('hidden');
    this.els.debriefScreen.classList.remove('hidden');
    if (document.pointerLockElement) document.exitPointerLock();

    if (!survived) {
      this.els.debriefKicker.textContent = 'INVESTIGATOR LOST';
      this.els.debriefTitle.textContent = 'Killed During a Ghost Hunt';
      this.els.debriefTitle.className = 'debrief-title fail';
      this.els.debriefMsg.textContent = `The ${actualGhost.name} caught you at ${map.name}. Hide inside a closet/locker and press [F] to cut your flashlight during hunts!`;
    } else if (correct) {
      this.els.debriefKicker.textContent = 'CONTRACT SUCCESSFUL';
      this.els.debriefTitle.textContent = `Correct! It was a ${actualGhost.name}`;
      this.els.debriefTitle.className = 'debrief-title win';
      this.els.debriefMsg.textContent = `You solved the haunting at ${map.name} and made it back to the van alive.`;
    } else {
      this.els.debriefKicker.textContent = 'INCORRECT IDENTIFICATION';
      this.els.debriefTitle.textContent = `Wrong Guess — It was a ${actualGhost.name}`;
      this.els.debriefTitle.className = 'debrief-title fail';
      this.els.debriefMsg.textContent = `You reported ${guessName}, but the haunting at ${map.name} was caused by a ${actualGhost.name}.`;
    }

    const mins = Math.floor(elapsedSec / 60);
    const secs = Math.floor(elapsedSec % 60).toString().padStart(2, '0');
    const evNames = actualGhost.evidence
      .map((id) => {
        const name = EVIDENCE.find((e) => e.id === id).name;
        return id === hiddenEvidence ? `${name} (Hidden)` : name;
      })
      .join(' • ');

    this.els.debriefStats.innerHTML = `
      <div class="stat-row"><span>Location</span><strong>${map.name}</strong></div>
      <div class="stat-row"><span>Actual Ghost</span><strong>${actualGhost.name}</strong></div>
      <div class="stat-row"><span>Behavioral Tell</span><strong>${actualGhost.trait}</strong></div>
      <div class="stat-row"><span>Favorite Room</span><strong>${ghostRoom.name}</strong></div>
      <div class="stat-row"><span>Evidence</span><strong>${evNames}</strong></div>
      <div class="stat-row"><span>Time</span><strong>${mins}:${secs}</strong></div>
    `;

    const nextMap = getMapById(getNextMapId(map.id));
    if (isMultiplayer) {
      this.els.btnNextContract.textContent = isHost ? `Next Contract → ${nextMap.name}` : 'Waiting for Host...';
      this.els.btnNextContract.disabled = !isHost;
      this.els.btnBackMenu.textContent = 'Party Lobby';
    } else {
      this.els.btnNextContract.textContent = `Next Contract → ${nextMap.name}`;
      this.els.btnNextContract.disabled = false;
      this.els.btnBackMenu.textContent = 'Main Menu';
    }
  }

  showToast(msg, duration = 3.2) {
    this.els.toast.textContent = msg;
    this.els.toast.classList.remove('hidden');
    this.toastTimer = duration;
  }

  updateHud({
    dt,
    roomName,
    sanity,
    stamina,
    isHunting,
    isHiding,
    flashlightOn,
    activeToolIndex,
    emfLevel,
    tempC,
    spiritLog,
    interactLabel,
    elapsedSec,
  }) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.els.toast.classList.add('hidden');
    }

    this.els.roomName.textContent = roomName;
    const s = Math.max(0, Math.min(100, Math.round(sanity)));
    this.els.sanityVal.textContent = `${s}%`;
    this.els.sanityBar.style.width = `${s}%`;
    this.els.sanityBar.classList.toggle('low', s <= 45);
    this.els.staminaBar.style.width = `${Math.round(stamina)}%`;

    this.els.huntBadge.classList.toggle('hidden', !isHunting);
    this.els.huntVignette.classList.toggle('hidden', !isHunting);
    this.els.btnLight.textContent = `[F] Light: ${flashlightOn ? 'ON' : 'OFF'}`;

    this.els.closetOverlay.classList.toggle('hidden', !isHiding);
    this.els.closetWarn.classList.toggle('hidden', !(isHiding && flashlightOn));

    this.els.hotbar.querySelectorAll('.slot').forEach((btn, idx) => {
      btn.classList.toggle('active', idx === activeToolIndex);
    });

    const tool = TOOLS[activeToolIndex];
    const isCam = tool.id === 'camera' && !isHiding;
    this.els.nvOverlay.classList.toggle('hidden', !isCam);
    if (isCam) {
      const m = Math.floor(elapsedSec / 60).toString().padStart(2, '0');
      const sec = Math.floor(elapsedSec % 60).toString().padStart(2, '0');
      const ms = Math.floor((elapsedSec % 1) * 60).toString().padStart(2, '0');
      this.els.nvClock.textContent = `00:${m}:${sec}:${ms}`;
    }

    if (interactLabel && !this.journalOpen) {
      this.els.interactPrompt.textContent = interactLabel;
      this.els.interactPrompt.classList.remove('hidden');
    } else {
      this.els.interactPrompt.classList.add('hidden');
    }

    if (tool.id === 'emf') {
      const bars = [1, 2, 3, 4, 5].map((lvl) => `<span class="emf-led l${lvl} ${emfLevel >= lvl ? 'on' : ''}"></span>`).join('');
      this.els.toolReadout.innerHTML = `
        <div class="readout-title">EMF READER — LEVEL ${emfLevel}${emfLevel === 5 ? ' <span class="badge-danger">EMF 5!</span>' : ''}</div>
        <div class="emf-bar">${bars}</div>
      `;
    } else if (tool.id === 'thermo') {
      const tempF = tempC * 1.8 + 32;
      const freezing = tempC < 0;
      this.els.toolReadout.innerHTML = `
        <div class="readout-title">THERMOMETER ${freezing ? '<span class="badge-ice">FREEZING!</span>' : ''}</div>
        <div class="thermo-val ${freezing ? 'freezing' : ''}">${tempC.toFixed(1)}°C <small>(${tempF.toFixed(1)}°F)</small></div>
      `;
    } else if (tool.id === 'uv') {
      this.els.toolReadout.innerHTML = `
        <div class="readout-title">UV LIGHT</div>
        <div class="readout-sub">Aim at walls &amp; doors near ghost activity to reveal glowing green handprints.</div>
      `;
    } else if (tool.id === 'spiritbox') {
      this.els.toolReadout.innerHTML = `
        <div class="readout-title">SPIRIT BOX — Press [E] to ask a question</div>
        <div class="readout-sub ${spiritLog.responded ? 'spirit-hit' : ''}">${spiritLog.text}</div>
      `;
    } else if (tool.id === 'camera') {
      this.els.toolReadout.innerHTML = `
        <div class="readout-title">VIDEO CAMERA (NIGHT VISION)</div>
        <div class="readout-sub">Look around the ghost room for floating pale Ghost Orbs.</div>
      `;
    } else {
      this.els.toolReadout.innerHTML = `
        <div class="readout-title">FLASHLIGHT (${flashlightOn ? 'ON' : 'OFF'})</div>
        <div class="readout-sub">Press [F] light • [1–6] gear • [J] Journal${this.partyState ? ' • [T] Party Chat' : ''}</div>
      `;
    }
  }
}
