/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** '1' builds the local Sapling lab. Any other value or unset leaves it out. */
  readonly VITE_SAPLING_LAB?: string;
}
