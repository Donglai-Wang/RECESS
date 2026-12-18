// ============================================================
//  RECESS — net.js : serverless P2P (host-relayed star)
//   * Room codes via PeerJS public broker (WebRTC, LAN-direct when possible, TURN fallback)
//   * No-internet "manual link": compact SDP codes, pure LAN WebRTC
// ============================================================
const PEER_PREFIX = 'recess-lan-fps-v1-';
const Net = {
  mode: 'offline',   // 'offline' | 'host' | 'client'
  peer: null, code: null,
  links: new Map(),  // host: pid -> link
  hostLink: null,    // client: link to host
  onHost: null, onClient: null, onJoin: null, onLeave: null, onDisconnect: null,
  bytesOut: 0, bytesIn: 0,
};

// ---- link wrappers: {send(obj), close(), pid, kind} ----
function wrapPeerConn(conn) {
  const link = {
    kind: 'peer', conn, pid: null, open: false,
    send(o) { if (this.open) { try { conn.send(o); } catch (e) { } } },
    close() { try { conn.close(); } catch (e) { } },
  };
  conn.on('open', () => { link.open = true; link.onopen && link.onopen(); });
  conn.on('data', d => { link.onmessage && link.onmessage(d); });
  conn.on('close', () => { if (link.dead) return; link.dead = true; link.open = false; link.onclose && link.onclose(); });
  conn.on('error', () => { if (link.dead) return; link.dead = true; link.open = false; link.onclose && link.onclose(); });
  return link;
}
function wrapChannel(dc, pc) {
  const link = {
    kind: 'raw', dc, pc, pid: null, open: dc.readyState === 'open',
    send(o) { if (dc.readyState === 'open') { const s = JSON.stringify(o); Net.bytesOut += s.length; try { dc.send(s); } catch (e) { } } },
    close() { try { dc.close(); pc.close(); } catch (e) { } },
  };
  dc.onopen = () => { link.open = true; link.onopen && link.onopen(); };
  dc.onmessage = e => { let o; try { o = JSON.parse(e.data); } catch (er) { return; } link.onmessage && link.onmessage(o); };
  dc.onclose = () => { if (link.dead) return; link.dead = true; link.open = false; link.onclose && link.onclose(); };
  pc.onconnectionstatechange = () => { if ((pc.connectionState === 'failed' || pc.connectionState === 'closed') && !link.dead) { link.dead = true; link.onclose && link.onclose(); } };
  return link;
}

// ---- host side ----
function netStartOffline() { netShutdown(); Net.mode = 'host'; Net.code = null; }

function netHost(onStatus) {
  netShutdown();
  Net.mode = 'host';
  return new Promise((resolve, reject) => {
    if (typeof Peer === 'undefined') { reject(new Error('Networking library missing')); return; }
    let tries = 0;
    const attempt = () => {
      const code = makeCode(5);
      onStatus && onStatus('Registering room code…');
      const peer = new Peer(PEER_PREFIX + code, { debug: 0 });
      let settled = false;
      const to = setTimeout(() => { if (!settled) { settled = true; try { peer.destroy(); } catch (e) { } reject(new Error('Could not reach the matchmaker (no internet?). Try the No-internet link, or a phone hotspot.')); } }, 12000);
      peer.on('open', () => {
        if (settled) return; settled = true; clearTimeout(to);
        Net.peer = peer; Net.code = code;
        resolve(code);
      });
      peer.on('connection', conn => hostAcceptLink(wrapPeerConn(conn)));
      peer.on('error', err => {
        if (!settled && err.type === 'unavailable-id' && tries++ < 4) { settled = true; clearTimeout(to); try { peer.destroy(); } catch (e) { } attempt(); return; }
        if (!settled) { settled = true; clearTimeout(to); try { peer.destroy(); } catch (e) { } reject(new Error(niceErr(err))); return; }
        console.warn('peer error', err.type);
      });
      peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { } }); // keep code alive for late joiners
    };
    attempt();
  });
}
function niceErr(err) {
  const t = err && err.type;
  if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') return 'Could not reach the matchmaker (no internet?). Try the No-internet link, or a phone hotspot.';
  if (t === 'peer-unavailable') return 'No room with that code. Check the code and that the host is still in the game.';
  if (t === 'browser-incompatible') return 'This browser does not support WebRTC. Use Chrome or Edge.';
  return 'Connection error: ' + (t || err);
}
function hostAcceptLink(link) {
  link.onmessage = msg => {
    link.lastMsg = performance.now();
    if (!msg || typeof msg !== 'object') return;
    if (!link.pid) { if (msg.t === 'hello') Net.onJoin && Net.onJoin(link, msg); return; }
    Net.onHost && Net.onHost(msg, link.pid);
  };
  link.onclose = () => { if (link.pid) { Net.links.delete(link.pid); Net.onLeave && Net.onLeave(link.pid); } };
}
function netSendTo(pid, msg) {
  if (pid === G.localId) { Net.onClient && Net.onClient(msg); return; }
  const l = Net.links.get(pid); if (l) l.send(msg);
}
// broadcast to every client (including the host's own client side via loopback)
function netBroadcast(msg, except) {
  for (const [pid, l] of Net.links) if (pid !== except) l.send(msg);
  if (except !== G.localId) Net.onClient && Net.onClient(msg);
}

// ---- public lobby slots: lets friends find rooms without typing a code ----
const LOBBY_SLOTS = 8;
function netLobbyRegister(infoFn) {
  let i = 1;
  const tryNext = () => {
    if (i > LOBBY_SLOTS || Net.mode !== 'host' || !Net.peer) return;
    const slot = i++;
    const lp = new Peer(PEER_PREFIX + 'lobby-' + slot, { debug: 0 });
    lp.on('open', () => { Net.lobbyPeer = lp; });
    lp.on('error', e => { if (e.type === 'unavailable-id') { try { lp.destroy(); } catch (er) { } tryNext(); } });
    lp.on('connection', c => { c.on('open', () => { try { c.send(infoFn()); } catch (e) { } setTimeout(() => { try { c.close(); } catch (e) { } }, 3000); }); });
  };
  tryNext();
}
function netBrowse() {
  return new Promise(resolve => {
    if (typeof Peer === 'undefined') return resolve({ err: 'Networking library missing', rooms: [] });
    const rooms = [], p = new Peer({ debug: 0 });
    let opened = false;
    const done = () => { try { p.destroy(); } catch (e) { } resolve({ err: opened ? null : 'Could not reach the matchmaker (no internet?)', rooms }); };
    const to = setTimeout(done, 6000);
    p.on('open', () => {
      opened = true;
      for (let i = 1; i <= LOBBY_SLOTS; i++) {
        const c = p.connect(PEER_PREFIX + 'lobby-' + i, { reliable: true, serialization: 'json' });
        c.on('data', d => { if (d && d.t === 'room' && d.proto === NET_PROTO && !rooms.some(r => r.code === d.code)) rooms.push(d); });
      }
      setTimeout(() => { clearTimeout(to); done(); }, 3500);
    });
    p.on('error', () => { });
  });
}

// ---- client side ----
function netJoin(code, onStatus) {
  netShutdown();
  Net.mode = 'client';
  code = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return new Promise((resolve, reject) => {
    if (typeof Peer === 'undefined') { reject(new Error('Networking library missing')); return; }
    onStatus && onStatus('Reaching matchmaker…');
    const peer = new Peer({ debug: 0 });
    Net.peer = peer;
    let settled = false;
    const fail = m => { if (settled) return; settled = true; clearTimeout(to); reject(new Error(m)); };
    const to = setTimeout(() => fail('Timed out. Is the host still in the game? If school Wi-Fi blocks it, try a phone hotspot or the No-internet link.'), 16000);
    peer.on('open', () => {
      onStatus && onStatus('Found matchmaker — connecting to room ' + code + '…');
      const conn = peer.connect(PEER_PREFIX + code, { reliable: true, serialization: 'json' });
      const link = wrapPeerConn(conn);
      clientUseLink(link);
      link.onopen = () => { if (settled) return; settled = true; clearTimeout(to); resolve(link); };
    });
    peer.on('error', err => fail(niceErr(err)));
  });
}
function clientUseLink(link) {
  Net.hostLink = link;
  link.onmessage = msg => { if (msg && typeof msg === 'object') Net.onClient && Net.onClient(msg); };
  link.onclose = () => { if (Net.hostLink === link) { Net.hostLink = null; Net.onDisconnect && Net.onDisconnect(); } };
}
function netToHost(msg) {
  if (Net.mode === 'host') { Net.onHost && Net.onHost(msg, G.localId); return; }
  if (Net.hostLink) Net.hostLink.send(msg);
}

function netShutdown() {
  for (const l of Net.links.values()) l.close();
  Net.links.clear();
  if (Net.hostLink) { const l = Net.hostLink; Net.hostLink = null; l.close(); }
  if (Net.peer) { try { Net.peer.destroy(); } catch (e) { } Net.peer = null; }
  if (Net.lobbyPeer) { try { Net.lobbyPeer.destroy(); } catch (e) { } Net.lobbyPeer = null; }
  for (const pc of Manual.pending) try { pc.close(); } catch (e) { }
  Manual.pending.length = 0;
  Net.mode = 'offline'; Net.code = null;
}

// ============================================================
//  Manual (no-internet) linking with compact SDP codes
// ============================================================
const Manual = { pending: [] };
const RTC_CFG = { iceServers: [] };

function waitIce(pc, ms = 2500) {
  return new Promise(res => {
    if (pc.iceGatheringState === 'complete') return res();
    const t = setTimeout(res, ms);
    pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } });
  });
}
function hexToB64(hex) { const b = hex.split(':').map(h => parseInt(h, 16)); return btoa(String.fromCharCode(...b)).replace(/=+$/, ''); }
function b64ToHex(s) { const bin = atob(s); return [...bin].map(c => c.charCodeAt(0).toString(16).padStart(2, '0').toUpperCase()).join(':'); }
function packSDP(desc) {
  const sdp = desc.sdp;
  const get = re => { const m = sdp.match(re); return m ? m[1] : ''; };
  const ufrag = get(/a=ice-ufrag:(\S+)/), pwd = get(/a=ice-pwd:(\S+)/), fp = get(/a=fingerprint:sha-256 (\S+)/), setup = get(/a=setup:(\S+)/);
  const cands = [];
  for (const line of sdp.split(/\r?\n/)) {
    const m = line.match(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ (host|srflx)/i);
    if (m) cands.push((m[3] === 'host' ? 'h' : 's') + m[1] + '/' + m[2]);
  }
  const s = { actpass: 'a', active: 'c', passive: 'p' }[setup] || 'a';
  return ['R' + NET_PROTO, desc.type === 'offer' ? 'O' : 'A', ufrag, pwd, hexToB64(fp), s, cands.join(';')].join('|');
}
function unpackSDP(code) {
  code = code.trim().replace(/\s+/g, '');
  const f = code.split('|');
  if (f.length < 7 || !/^R\d+$/.test(f[0])) throw new Error('That code doesn\'t look right — copy the whole thing.');
  if (f[0] !== 'R' + NET_PROTO) throw new Error('Version mismatch — everyone needs the same game file.');
  const type = f[1] === 'O' ? 'offer' : 'answer';
  const setup = { a: 'actpass', c: 'active', p: 'passive' }[f[5]] || 'actpass';
  let lines = ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=msid-semantic: WMS', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0'];
  let i = 1;
  for (const c of f[6].split(';').filter(Boolean)) {
    const typ = c[0] === 'h' ? 'host' : 'srflx', body = c.slice(1), k = body.lastIndexOf('/');
    const ip = body.slice(0, k), port = body.slice(k + 1);
    lines.push(`a=candidate:${i++} 1 udp ${typ === 'host' ? 2122260223 : 1686052607} ${ip} ${port} typ ${typ}${typ === 'srflx' ? ' raddr 0.0.0.0 rport 0' : ''} generation 0`);
  }
  lines.push('a=end-of-candidates', `a=ice-ufrag:${f[2]}`, `a=ice-pwd:${f[3]}`, 'a=ice-options:trickle', `a=fingerprint:sha-256 ${b64ToHex(f[4])}`, `a=setup:${setup}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144');
  return { type, sdp: lines.join('\r\n') + '\r\n' };
}
// Joiner step 1: create offer code
async function manualJoinCreate() {
  const pc = new RTCPeerConnection(RTC_CFG);
  Manual.pending.push(pc);
  const dc = pc.createDataChannel('recess', { ordered: true });
  Manual.joinPc = pc; Manual.joinDc = dc;
  await pc.setLocalDescription(await pc.createOffer());
  await waitIce(pc);
  return packSDP(pc.localDescription);
}
// Joiner step 2: accept host reply, resolves with link when open
async function manualJoinFinish(code) {
  const pc = Manual.joinPc, dc = Manual.joinDc;
  if (!pc) throw new Error('Make a join code first.');
  await pc.setRemoteDescription(unpackSDP(code));
  return new Promise((res, rej) => {
    const link = wrapChannel(dc, pc);
    const to = setTimeout(() => rej(new Error('Could not connect. Are both PCs on the same Wi-Fi/hotspot? Some school networks isolate devices — try a phone hotspot.')), 15000);
    const ok = () => { clearTimeout(to); res(link); };
    if (dc.readyState === 'open') ok(); else link.onopen = ok;
  });
}
// Host: take a joiner's offer code, return reply code; connection completes in background
async function manualHostAccept(code) {
  const pc = new RTCPeerConnection(RTC_CFG);
  Manual.pending.push(pc);
  pc.ondatachannel = e => {
    const link = wrapChannel(e.channel, pc);
    hostAcceptLink(link);
  };
  await pc.setRemoteDescription(unpackSDP(code));
  await pc.setLocalDescription(await pc.createAnswer());
  await waitIce(pc);
  return packSDP(pc.localDescription);
}
