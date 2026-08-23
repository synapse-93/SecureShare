import type { CapsuleRepository, CreateCapsuleData, StoredCapsule } from "./../repository/capsule.repository.js";

export class CapsuleService {
  constructor(private readonly repo: CapsuleRepository) {}

  async createCapsule(data: {
    ciphertext: string;
    nonce: string;
    algorithm: "AES-GCM-256";
    recipe: string;
    ttlSeconds: number;
    maxViews: number;
    requiresPassword: boolean;
    burnAfterRead: boolean;
  }): Promise<StoredCapsule> {
    const expiresAt = new Date(Date.now() + data.ttlSeconds * 1000);

    const createData: CreateCapsuleData = {
      ciphertext: data.ciphertext,
      nonce: data.nonce,
      algorithm: data.algorithm,
      recipe: data.recipe as any,
      expiresAt,
      maxViews: data.maxViews,
      requiresPassword: data.requiresPassword,
      burnAfterRead: data.burnAfterRead,
    };

    return this.repo.create(createData);
  }

  async consumeCapsule(id: string): Promise<StoredCapsule> {
    return this.repo.consumeView(id);
  }
}
