// Table meeting audio in the browser: a small WebRTC mesh (one audio connection per pair of people at the table).
// The server only relays connection messages through /api/tables/voice. There is no TURN relay, so a few strict
// networks may not connect; everything else is direct between the people at the table.

export interface VoicePeerState {
  handle: string;
  name: string;
  /** They muted their microphone. */
  muted: boolean;
  /** Audio is flowing between us. */
  connected: boolean;
  speaking: boolean;
}
export interface VoiceState {
  status: 'starting' | 'live' | 'listen' | 'error' | 'closed';
  error: string;
  micMuted: boolean;
  deafened: boolean;
  meSpeaking: boolean;
  peers: VoicePeerState[];
}
export interface Voice {
  setMuted(m: boolean): void;
  setDeafened(d: boolean): void;
  stop(): void;
  state(): VoiceState;
}

interface Link {
  pc: RTCPeerConnection;
  audio: HTMLAudioElement | null;
  analyser: AnalyserNode | null;
  level: number;
  pendingIce: RTCIceCandidateInit[];
  remoteSet: boolean;
  connected: boolean;
}

const ICE: RTCConfiguration = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] };

export function voiceSupported(): boolean {
  return typeof window !== 'undefined' && typeof RTCPeerConnection !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
}

export function startVoice(room: string, me: string, onChange: (s: VoiceState) => void): Voice {
  let stopped = false;
  let since = '';
  let micMuted = false;
  let deafened = false;
  let status: VoiceState['status'] = 'starting';
  let error = '';
  let stream: MediaStream | null = null;
  let ctx: AudioContext | null = null;
  let meAnalyser: AnalyserNode | null = null;
  let meLevel = 0;
  let lastHello = 0;
  let timer = 0;
  let meter = 0;
  const outbox: { to?: string; kind: string; payload?: string }[] = [];
  const links = new Map<string, Link>();
  const known = new Map<string, { name: string; muted: boolean; seen: number }>();
  const seenSignals = new Set<string>();

  const snapshot = (): VoiceState => ({
    status,
    error,
    micMuted,
    deafened,
    meSpeaking: !micMuted && meLevel > 0.04,
    peers: [...known.entries()].map(([handle, k]) => {
      const l = links.get(handle);
      return { handle, name: k.name, muted: k.muted, connected: Boolean(l?.connected), speaking: !k.muted && (l?.level ?? 0) > 0.04 };
    }),
  });
  let lastKey = '';
  const emit = () => {
    const s = snapshot();
    const key = JSON.stringify(s);
    if (key === lastKey) return;
    lastKey = key;
    onChange(s);
  };

  const level = (an: AnalyserNode, buf: Uint8Array<ArrayBuffer>): number => {
    an.getByteTimeDomainData(buf);
    let sum = 0;
    for (let i = 0; i < buf.length; i++) {
      const v = (buf[i] - 128) / 128;
      sum += v * v;
    }
    return Math.sqrt(sum / buf.length);
  };
  const buf = new Uint8Array(new ArrayBuffer(512));

  const makeLink = (handle: string): Link => {
    const pc = new RTCPeerConnection(ICE);
    const link: Link = { pc, audio: null, analyser: null, level: 0, pendingIce: [], remoteSet: false, connected: false };
    if (stream) for (const t of stream.getTracks()) pc.addTrack(t, stream);
    else pc.addTransceiver('audio', { direction: 'recvonly' });
    pc.onicecandidate = (e) => {
      if (e.candidate) outbox.push({ to: handle, kind: 'ice', payload: JSON.stringify(e.candidate.toJSON()) });
    };
    pc.ontrack = (e) => {
      const remote = e.streams[0] ?? new MediaStream([e.track]);
      if (!link.audio) {
        const a = new Audio();
        a.autoplay = true;
        a.srcObject = remote;
        a.muted = deafened;
        link.audio = a;
        void a.play().catch(() => undefined);
        if (ctx) {
          try {
            const src = ctx.createMediaStreamSource(remote);
            const an = ctx.createAnalyser();
            an.fftSize = 512;
            src.connect(an);
            link.analyser = an;
          } catch {
            /* no meter */
          }
        }
      }
    };
    pc.onconnectionstatechange = () => {
      link.connected = pc.connectionState === 'connected';
      if (pc.connectionState === 'failed') {
        closeLink(handle);
      }
      emit();
    };
    links.set(handle, link);
    return link;
  };
  const closeLink = (handle: string) => {
    const l = links.get(handle);
    if (!l) return;
    l.pc.onicecandidate = null;
    l.pc.ontrack = null;
    l.pc.close();
    if (l.audio) {
      l.audio.srcObject = null;
      l.audio.remove();
    }
    links.delete(handle);
  };
  const flushIce = async (l: Link) => {
    while (l.pendingIce.length) {
      const c = l.pendingIce.shift()!;
      try {
        await l.pc.addIceCandidate(c);
      } catch {
        /* stale candidate */
      }
    }
  };

  const handle = async (s: { id: string; from: string; kind: string; payload: string }) => {
    if (seenSignals.has(s.id)) return;
    seenSignals.add(s.id);
    try {
      if (s.kind === 'offer') {
        closeLink(s.from); // a fresh offer replaces an old connection
        const l = makeLink(s.from);
        await l.pc.setRemoteDescription(JSON.parse(s.payload) as RTCSessionDescriptionInit);
        l.remoteSet = true;
        await flushIce(l);
        const ans = await l.pc.createAnswer();
        await l.pc.setLocalDescription(ans);
        outbox.push({ to: s.from, kind: 'answer', payload: JSON.stringify(l.pc.localDescription) });
      } else if (s.kind === 'answer') {
        const l = links.get(s.from);
        if (!l) return;
        await l.pc.setRemoteDescription(JSON.parse(s.payload) as RTCSessionDescriptionInit);
        l.remoteSet = true;
        await flushIce(l);
      } else if (s.kind === 'ice') {
        const l = links.get(s.from);
        if (!l) return;
        const c = JSON.parse(s.payload) as RTCIceCandidateInit;
        if (l.remoteSet) await l.pc.addIceCandidate(c).catch(() => undefined);
        else l.pendingIce.push(c);
      }
    } catch {
      /* a bad message from one peer must not stop the meeting */
    }
  };

  const tick = async () => {
    if (stopped) return;
    const now = Date.now();
    if (now - lastHello > 3500) {
      outbox.push({ kind: 'hello', payload: JSON.stringify({ muted: micMuted }) });
      lastHello = now;
    }
    const send = outbox.splice(0, 20);
    try {
      const r = await fetch('/api/tables/voice', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ room, send, since }), cache: 'no-store' });
      if (r.status === 401 || r.status === 403) {
        const j = (await r.json().catch(() => ({}))) as { error?: string };
        status = 'error';
        error = j.error ?? 'You cannot join this meeting.';
        emit();
        return;
      }
      if (r.ok) {
        const j = (await r.json()) as { signals: { id: string; from: string; kind: string; payload: string }[]; peers: { handle: string; name: string; muted: boolean }[]; at: string };
        since = j.at;
        const ids = new Set(j.peers.map((p) => p.handle));
        for (const p of j.peers) {
          known.set(p.handle, { name: p.name, muted: p.muted, seen: now });
          // the person whose handle sorts first makes the call, so two people never call each other at once
          if (!links.has(p.handle) && me < p.handle) {
            const l = makeLink(p.handle);
            const offer = await l.pc.createOffer();
            await l.pc.setLocalDescription(offer);
            outbox.push({ to: p.handle, kind: 'offer', payload: JSON.stringify(l.pc.localDescription) });
          }
        }
        for (const s of j.signals) await handle(s);
        for (const [h, k] of known) {
          if (!ids.has(h) && now - k.seen > 15000) {
            known.delete(h);
            closeLink(h);
          }
        }
        if (status === 'starting') status = stream ? 'live' : 'listen';
      }
    } catch {
      /* offline for a moment: try again */
    }
    emit();
    if (!stopped) timer = window.setTimeout(tick, outbox.length ? 250 : 1200);
  };

  const begin = async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
    } catch {
      stream = null; // you can still listen
    }
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC();
      if (stream) {
        const src = ctx.createMediaStreamSource(stream);
        meAnalyser = ctx.createAnalyser();
        meAnalyser.fftSize = 512;
        src.connect(meAnalyser);
      }
    } catch {
      /* no meters */
    }
    if (stopped) return;
    meter = window.setInterval(() => {
      if (meAnalyser) meLevel = level(meAnalyser, buf);
      for (const l of links.values()) l.level = l.analyser ? level(l.analyser, buf) : 0;
      emit();
    }, 140);
    void tick();
  };
  void begin();
  emit();

  return {
    setMuted(m) {
      micMuted = m;
      stream?.getAudioTracks().forEach((t) => (t.enabled = !m));
      lastHello = 0; // tell the others now
      emit();
    },
    setDeafened(d) {
      deafened = d;
      for (const l of links.values()) if (l.audio) l.audio.muted = d;
      emit();
    },
    stop() {
      if (stopped) return;
      stopped = true;
      window.clearTimeout(timer);
      window.clearInterval(meter);
      try {
        void fetch('/api/tables/voice', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ room, send: [{ kind: 'bye' }], since }), keepalive: true });
      } catch {
        /* leaving anyway */
      }
      for (const h of [...links.keys()]) closeLink(h);
      stream?.getTracks().forEach((t) => t.stop());
      void ctx?.close().catch(() => undefined);
      status = 'closed';
      onChange(snapshot());
    },
    state: snapshot,
  };
}
