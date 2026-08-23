export const SECURITY_RECIPE_VALUES = ["QUICK", "SECURE", "NUCLEAR"] as const;

export type SecurityRecipe = (typeof SECURITY_RECIPE_VALUES)[number];

export type EncryptedPayload = {
  ciphertext: string;
  iv?: string;
  nonce?: string;
  salt: string;
  authTag?: string;
  algorithm: string;
  kdf?: {
    name: string;
    params?: Record<string, string | number | boolean>;
  };
};

export type CapsuleCreationRequest = {
  encryptedPayload: EncryptedPayload;
  recipe: SecurityRecipe;
  ttlSeconds: number;
  maxViews: number;
  requiresPassword: boolean;
  passwordVerifier?: string;
  burnAfterRead: boolean;
};

export type CapsuleMetadata = {
  id: string;
  recipe: SecurityRecipe;
  createdAt: string;
  expiresAt: string;
  maxViews: number;
  currentViews: number;
  requiresPassword: boolean;
  burnAfterRead: boolean;
};

export type CapsuleResponse = {
  metadata: CapsuleMetadata;
  encryptedPayload: EncryptedPayload;
};
