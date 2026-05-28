// Facial Recognition Engine (Quantum Logic)
// Powering LEI 10: API Forge

export class FaceEngine {
  private static instance: FaceEngine;
  private faceapi: any = null;
  private modelsLoaded = false;

  private constructor() {}

  static getInstance() {
    if (!FaceEngine.instance) {
      FaceEngine.instance = new FaceEngine();
    }
    return FaceEngine.instance;
  }

  async loadModels() {
    if (this.modelsLoaded) return;
    
    try {
      // Import face-api.js dynamically from esm.sh to avoid local installation issues
      // @ts-ignore
      this.faceapi = await import("https://esm.sh/face-api.js");
      
      const MODEL_URL = "/models";
      
      await Promise.all([
        this.faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
        this.faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        this.faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      ]);

      this.modelsLoaded = true;
      console.log("Quantum Face Models Loaded Successfully");
    } catch (error) {
      console.error("Failed to load Face Models:", error);
      throw new Error("Erro ao carregar modelos de biometria. Verifique a pasta /public/models.");
    }
  }

  async generateEmbedding(imageSource: HTMLImageElement | HTMLVideoElement): Promise<number[] | null> {
    if (!this.modelsLoaded) await this.loadModels();

    try {
      const detection = await this.faceapi
        .detectSingleFace(imageSource)
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!detection) return null;

      // Returns a Float32Array of 128 dimensions
      return Array.from(detection.descriptor);
    } catch (error) {
      console.error("Embedding generation failed:", error);
      return null;
    }
  }

  /**
   * Compares two embeddings using distance threshold.
   * Euclidean distance < 0.6 is usually considered a match.
   */
  calculateSimilarity(embedding1: number[], embedding2: number[]): number {
    const distance = this.faceapi.euclideanDistance(embedding1, embedding2);
    // Convert distance to a similarity score (0 to 1)
    return Math.max(0, 1 - distance);
  }
}

export const faceEngine = FaceEngine.getInstance();
