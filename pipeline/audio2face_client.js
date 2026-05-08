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
// Mapping NVIDIA tongue blendshapes → morphs logara_* (CDC §6.4).
// Valeur "_unmapped_v1" = pas de correspondance phonétiquement justifiée pour le français V1
// (filtré dans _handleMessage pour ne pas polluer les blendshapes envoyés au viewer).
export const A2F_TONGUE_TO_LOGARA = {
  TongueTipUp: "logara_tongueTipUp",        // pointe alvéolaire (/t/ /d/ /n/ /l/)
  TongueTipDown: "logara_tongueTipDown",    // pointe abaissée (repos, /a/ ouvert)
  TongueTipLeft: "_unmapped_v1",            // latéralité non distinctive en français
  TongueTipRight: "_unmapped_v1",           // latéralité non distinctive en français
  TongueRollUp: "logara_tongueDorsumUp",    // dos relevé (palatales /j/ /i/, vélaires /k/ /g/)
  TongueRollDown: "logara_tongueGroove",    // creux central (sifflantes /s/ /z/)
  TongueRollLeft: "_unmapped_v1",           // pas de morph fr (geste latéral hors scope)
  TongueRollRight: "_unmapped_v1",          // pas de morph fr (geste latéral hors scope)
  TongueUp: "logara_tongueDorsumUp",        // élévation globale du dorsum
  TongueDown: "logara_tongueTipDown",       // langue basse (repos, /a/)
  TongueLeft: "_unmapped_v1",               // latéralité non distinctive en français
  TongueRight: "_unmapped_v1",              // latéralité non distinctive en français
  TongueIn: "logara_tongueRetract",         // rétraction chuintante (/ʃ/ /ʒ/, uvulaire /ʁ/)
  TongueStretch: "logara_tongueExtended",   // extension pédagogique (mode démo)
  TongueWide: "_unmapped_v1",               // étalement transverse hors scope V1
  TongueNarrow: "logara_tongueGroove",      // pincement → sillon central (sifflantes)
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
        // Map les blendshapes étendus vers logara_*.
        // Les cibles "_unmapped_v1" sont retirées du flux (pas de morph fr correspondant).
        const bs = { ...msg.blendshapes };
        for (const [a2fName, logaraName] of Object.entries(A2F_TONGUE_TO_LOGARA)) {
          if (a2fName in bs) {
            if (logaraName !== "_unmapped_v1") {
              bs[logaraName] = bs[a2fName];
            }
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
