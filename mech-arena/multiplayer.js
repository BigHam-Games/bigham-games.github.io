// ============================================================================
// Iron Clash: Mech Dominion — Real-Time Live Multiplayer Presence & Combat Sync
// Works on static GitHub Pages with zero backend setup via MQTT-over-WSS relays
// (with multi-broker failover) + BroadcastChannel for instant local multi-tab!
// ============================================================================
(function (global) {
  'use strict';

  const TOPIC_PREFIX = 'bigham/icmd/v1';
  const TOPIC_SUB = TOPIC_PREFIX + '/#';
  const BC_NAME = 'bigham_mech_dominion_live_v1';
  const BROKERS = [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://test.mosquitto.org:8081/',
    'wss://broker.hivemq.com:8884/mqtt',
  ];

  const enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
  const dec = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;

  function toUtf8(str) {
    if (enc) return enc.encode(str);
    const arr = [];
    for (let i = 0; i < str.length; i++) arr.push(str.charCodeAt(i) & 0xff);
    return new Uint8Array(arr);
  }

  function fromUtf8(u8) {
    if (dec) return dec.decode(u8);
    let s = '';
    for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
    return s;
  }

  function encodeRemLen(len) {
    const out = [];
    do {
      let b = len % 128;
      len = Math.floor(len / 128);
      if (len > 0) b |= 0x80;
      out.push(b);
    } while (len > 0);
    return out;
  }

  function encodeMqttStr(str) {
    const b = toUtf8(str);
    const out = new Uint8Array(2 + b.length);
    out[0] = (b.length >> 8) & 0xff;
    out[1] = b.length & 0xff;
    out.set(b, 2);
    return out;
  }

  function buildPacket(typeByte, parts) {
    let bodyLen = 0;
    for (let i = 0; i < parts.length; i++) bodyLen += parts[i].length;
    const rem = encodeRemLen(bodyLen);
    const pkt = new Uint8Array(1 + rem.length + bodyLen);
    pkt[0] = typeByte;
    for (let i = 0; i < rem.length; i++) pkt[1 + i] = rem[i];
    let off = 1 + rem.length;
    for (let i = 0; i < parts.length; i++) {
      pkt.set(parts[i], off);
      off += parts[i].length;
    }
    return pkt;
  }

  function buildConnect(clientId) {
    const vh = new Uint8Array([0x00, 0x04, 0x4d, 0x51, 0x54, 0x54, 0x04, 0x02, 0x00, 0x3c]);
    return buildPacket(0x10, [vh, encodeMqttStr(clientId)]);
  }

  function buildSubscribe(packetId, topicFilter) {
    const vh = new Uint8Array([(packetId >> 8) & 0xff, packetId & 0xff]);
    return buildPacket(0x82, [vh, encodeMqttStr(topicFilter), new Uint8Array([0x00])]);
  }

  function buildPublish(topic, payloadStr) {
    return buildPacket(0x30, [encodeMqttStr(topic), toUtf8(payloadStr)]);
  }

  function parsePackets(buf, onPublish, onConnack) {
    let off = 0;
    while (off < buf.length) {
      if (off + 2 > buf.length) break;
      const b0 = buf[off++];
      let mult = 1;
      let remLen = 0;
      let b = 0;
      let bad = false;
      do {
        if (off >= buf.length) { bad = true; break; }
        b = buf[off++];
        remLen += (b & 0x7f) * mult;
        mult *= 128;
      } while ((b & 0x80) !== 0 && mult <= 2097152);
      if (bad || off + remLen > buf.length) break;

      const pktType = b0 & 0xf0;
      const pktEnd = off + remLen;
      if (pktType === 0x20 && remLen >= 2) {
        if (onConnack) onConnack(buf[off + 1]);
      } else if (pktType === 0x30 && remLen >= 2) {
        const tLen = (buf[off] << 8) | buf[off + 1];
        const qos = (b0 >> 1) & 0x03;
        const pStart = off + 2 + tLen + (qos > 0 ? 2 : 0);
        if (pStart <= pktEnd) {
          const topic = fromUtf8(buf.subarray(off + 2, off + 2 + tLen));
          const payload = fromUtf8(buf.subarray(pStart, pktEnd));
          if (onPublish) onPublish(topic, payload);
        }
      }
      off = pktEnd;
    }
  }

  class LiveMultiplayer {
    constructor(handlers = {}) {
      this.id = 'p_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
      this.handlers = handlers;
      this.peers = new Map(); // id -> { ...state, lastSeen }
      this.ws = null;
      this.connected = false;
      this.brokerIdx = 0;
      this.retryDelay = 1200;
      this.reconnectTimer = null;
      this.pingTimer = null;
      this.closed = false;
      this.bc = null;

      this.initBroadcastChannel();
      this.connectBroker();

      window.addEventListener('beforeunload', () => this.sendBye());
      window.addEventListener('pagehide', () => this.sendBye());
    }

    initBroadcastChannel() {
      if (typeof BroadcastChannel === 'undefined') return;
      try {
        this.bc = new BroadcastChannel(BC_NAME);
        this.bc.onmessage = (ev) => {
          if (ev && ev.data) this.handleMessage(ev.data);
        };
      } catch (_) {}
    }

    connectBroker() {
      if (this.closed || typeof WebSocket === 'undefined') return;
      if (this.reconnectTimer) { clearTimeout(this.reconnectTimer); this.reconnectTimer = null; }
      const url = BROKERS[this.brokerIdx % BROKERS.length];
      let ws;
      try {
        ws = new WebSocket(url, 'mqtt');
      } catch (_) {
        this.scheduleReconnect();
        return;
      }
      ws['binary' + 'Type'] = 'arraybuffer';
      this.ws = ws;
      let opened = false;

      const failTimeout = setTimeout(() => {
        if (!this.connected && this.ws === ws) {
          try { ws.close(); } catch (_) {}
        }
      }, 6500);

      ws.onopen = () => {
        opened = true;
        try {
          ws.send(buildConnect('icmd_' + this.id.slice(2, 14)));
        } catch (_) {}
      };

      ws.onmessage = (ev) => {
        if (!(ev.data instanceof ArrayBuffer)) return;
        const u8 = new Uint8Array(ev.data);
        parsePackets(
          u8,
          (_topic, payload) => {
            try { this.handleMessage(JSON.parse(payload)); } catch (_) {}
          },
          (rc) => {
            clearTimeout(failTimeout);
            if (rc === 0) {
              this.connected = true;
              this.retryDelay = 1200;
              try { ws.send(buildSubscribe(1, TOPIC_SUB)); } catch (_) {}
              if (this.pingTimer) clearInterval(this.pingTimer);
              this.pingTimer = setInterval(() => {
                if (this.ws === ws && ws.readyState === 1) {
                  try { ws.send(new Uint8Array([0xc0, 0x00])); } catch (_) {}
                }
              }, 24000);
              if (this.handlers.onStatus) this.handlers.onStatus(true);
            }
          }
        );
      };

      const onDown = () => {
        clearTimeout(failTimeout);
        if (this.pingTimer) { clearInterval(this.pingTimer); this.pingTimer = null; }
        const wasConnected = this.connected;
        this.connected = false;
        if (this.ws === ws) this.ws = null;
        if (wasConnected && this.handlers.onStatus) this.handlers.onStatus(false);
        if (!opened) this.brokerIdx = (this.brokerIdx + 1) % BROKERS.length;
        this.scheduleReconnect();
      };

      ws.onerror = () => {};
      ws.onclose = onDown;
    }

    scheduleReconnect() {
      if (this.closed || this.reconnectTimer) return;
      this.reconnectTimer = setTimeout(() => {
        this.reconnectTimer = null;
        this.brokerIdx = (this.brokerIdx + 1) % BROKERS.length;
        this.connectBroker();
      }, this.retryDelay);
      this.retryDelay = Math.min(12000, Math.round(this.retryDelay * 1.4));
    }

    publish(subtopic, obj) {
      obj.id = this.id;
      if (this.bc) {
        try { this.bc.postMessage(obj); } catch (_) {}
      }
      if (this.connected && this.ws && this.ws.readyState === 1) {
        try {
          this.ws.send(buildPublish(TOPIC_PREFIX + '/' + subtopic, JSON.stringify(obj)));
        } catch (_) {}
      }
    }

    sendState(st) {
      this.publish('s/' + this.id, Object.assign({ t: 's' }, st));
    }

    sendFire(ev) {
      this.publish('f/' + this.id, Object.assign({ t: 'f' }, ev));
    }

    sendHit(ev) {
      this.publish('h/' + this.id, Object.assign({ t: 'h' }, ev));
    }

    sendMatchEnd(ev) {
      this.publish('e/' + this.id, Object.assign({ t: 'end' }, ev));
    }

    sendCubeShare(ev) {
      this.publish('c/' + this.id, Object.assign({ t: 'cube' }, ev));
    }

    sendBye() {
      this.publish('s/' + this.id, { t: 'bye' });
    }

    handleMessage(msg) {
      if (!msg || !msg.id || msg.id === this.id) return;
      const now = performance.now();
      if (msg.t === 'bye') {
        if (this.peers.has(msg.id)) {
          const old = this.peers.get(msg.id);
          this.peers.delete(msg.id);
          if (this.handlers.onPeerLeave) this.handlers.onPeerLeave(msg.id, old);
        }
        return;
      }
      if (msg.t === 's') {
        const isNew = !this.peers.has(msg.id);
        const prev = this.peers.get(msg.id);
        const merged = Object.assign(prev || {}, msg, { lastSeen: now });
        this.peers.set(msg.id, merged);
        if (isNew && this.handlers.onPeerJoin) this.handlers.onPeerJoin(merged);
        if (this.handlers.onPeerState) this.handlers.onPeerState(merged);
      } else if (msg.t === 'f') {
        if (this.handlers.onPeerFire) this.handlers.onPeerFire(msg);
      } else if (msg.t === 'h') {
        if (msg.to === this.id && this.handlers.onPeerHit) this.handlers.onPeerHit(msg);
      } else if (msg.t === 'end') {
        if (this.handlers.onPeerMatchEnd) this.handlers.onPeerMatchEnd(msg);
      } else if (msg.t === 'cube') {
        if (this.handlers.onPeerCubeShare) this.handlers.onPeerCubeShare(msg);
      }
    }

    pruneStale(maxAgeMs = 5500) {
      const now = performance.now();
      for (const [id, p] of this.peers.entries()) {
        if (now - p.lastSeen > maxAgeMs) {
          this.peers.delete(id);
          if (this.handlers.onPeerLeave) this.handlers.onPeerLeave(id, p);
        }
      }
    }

    getActiveArenaPeers(modeFilter = null) {
      const out = [];
      for (const p of this.peers.values()) {
        if (p.sc === 'arena' && (!modeFilter || p.md === modeFilter)) out.push(p);
      }
      return out;
    }

    getPreferredLiveMap(mode) {
      // Prefer joining a live player's map in the same mode, or any active arena map!
      for (const p of this.peers.values()) {
        if (p.sc === 'arena' && p.md === mode && p.mp && p.mp !== 'testrange') return p.mp;
      }
      for (const p of this.peers.values()) {
        if (p.sc === 'arena' && p.mp && p.mp !== 'testrange') return p.mp;
      }
      return null;
    }

    getOnlineCount() {
      return 1 + this.peers.size;
    }
  }

  global.MechArenaMultiplayer = { LiveMultiplayer, _test: { buildConnect, buildSubscribe, buildPublish, parsePackets } };
})(window);
