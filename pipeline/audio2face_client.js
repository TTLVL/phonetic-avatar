// pipeline/audio2face_client.js
// STUB — client pour bridge browser → Audio2Face-3D NIM (NVIDIA, open source 2025)
// PAS ENCORE INTÉGRÉ AU VIEWER — nécessite un serveur backend GPU.
//
// Pour activer en V2 :
// 1. Stand up le NIM A2F-3D côté serveur (Docker, GPU NVIDIA RTX 30+)
//    https://github.com/NVIDIA/Audio2Face-3D
//    https://docs.nvidia.com/nim/digital-human/a2f-3d/latest/
// 2. Écrire un proxy Node/FastAPI qui :
//    - reçoit l'audio depuis le browser via WebSocket
//    - bridge vers gRPC du NIM (port 50051 par défaut)
//    - stream les ARKit blendshapes (52 + 16 tongue étendus) en retour
// 3. Pointer A2F_PROXY_URL ci-dessous vers ton proxy
// 4. Importer dans viewer/index.html et appeler audio2faceSpeak(audioBuffer)
//
// Output natif : 30 fps de frames {time_ms, blendshapes: {<arkit_name>: 0..1, ...}}
// avec optionnellement les 16 tongue blendshapes étendus :
//   TongueTipUp, TongueTipDown, TongueTipLeft, TongueTipRight,
//   TongueRollUp, TongueRollDown, TongueRollLeft, TongueRollRight,
//   TongueUp, TongueDown, TongueLeft, TongueRight,
//   TongueIn, TongueStretch, TongueWide, TongueNarrow
//
// Mapping vers nos morphs logara_* (CDC §6.4) :
//   TongueTipUp     → logara_tongueTipUp
//   TongueIn        → logara_tongueRetract
//   TongueRollUp    → logara_tongueDorsumUp
//   TongueStretch   → logara_tongueExtended
//   etc. — voir notes/models.md pour la table complète

const A2F_PROXY_URL = "ws://localhost:8089/a2f"; // à customiser
const A2F_TONGUE_TO_LOGARA = {
  TongueTipUp: "logara_tongueTipUp",
  TongueTipDown: "logara_tongueTipDown",
  TongueIn: "logara_tongueRetract",
  TongueRollUp: "logara_tongueDorsumUp",
  TongueStretch: "logara_tongueExtended",
  // … à compléter selon validation orthophonique
};

export class Audio2FaceClient {
  constructor(proxyUrl = A2F_PROXY_URL) {
    this.url = proxyUrl;
    this.ws = null;
    this.onFrame = null;
    this.connected = false;
  }

  async connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.url);
      this.ws.binaryType = "arraybuffer";
      this.ws.onopen = () => { this.connected = true; resolve(); };
      this.ws.onerror = (e) => reject(e);
      this.ws.onmessage = (event) => this._handleMessage(event.data);
      this.ws.onclose = () => { this.connected = false; };
    });
  }

  _handleMessage(data) {
    // Frames JSON encodées : {frame_idx, time_ms, blendshapes}
    if (typeof data === "string") {
      const msg = JSON.parse(data);
      if (msg.type === "frame" && this.onFrame) {
        // Map les blendshapes étendus vers logara_*
        const bs = { ...msg.blendshapes };
        for (const [a2fName, logaraName] of Object.entries(A2F_TONGUE_TO_LOGARA)) {
          if (a2fName in bs) {
            bs[logaraName] = bs[a2fName];
            delete bs[a2fName];
          }
        }
        this.onFrame({ time_ms: msg.time_ms, blendshapes: bs });
      }
    }
  }

  async speak(audioBuffer, opts = {}) {
    if (!this.connected) throw new Error("A2F client not connected");
    // Envoie audio chunks (PCM 16kHz mono)
    this.ws.send(JSON.stringify({ type: "speak_start", emotion: opts.emotion || "neutral", enable_tongue: true }));
    this.ws.send(audioBuffer);
    this.ws.send(JSON.stringify({ type: "speak_end" }));
  }

  disconnect() {
    if (this.ws) this.ws.close();
    this.connected = false;
  }
}

// Exemple d'usage (à intégrer dans viewer V2) :
// const a2f = new Audio2FaceClient();
// await a2f.connect();
// a2f.onFrame = ({ time_ms, blendshapes }) => {
//   currentBlendshapes = blendshapes;
// };
// // Synthétiser audio fr-FR via TTS, puis :
// a2f.speak(audioBuffer);
