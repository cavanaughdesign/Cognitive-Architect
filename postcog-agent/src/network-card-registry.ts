import * as fs from 'fs/promises';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { existsSync, watch } from 'fs';
import { PostcogNetworkCard } from './network-identity.js';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE_ROOT = process.env.POSTCOG_WORKSPACE_ROOT
  ? path.resolve(process.env.POSTCOG_WORKSPACE_ROOT)
  : path.resolve(MODULE_DIR, '..', '..');
const REGISTRY_DIR = process.env.POSTCOG_REGISTRY_DIR
  ? path.resolve(process.env.POSTCOG_REGISTRY_DIR)
  : path.join(WORKSPACE_ROOT, 'data', 'network', 'cards');

async function ensureRegistryDir(): Promise<void> {
  await fs.mkdir(REGISTRY_DIR, { recursive: true });
}

export function getRegistryFilePath(cardId: string): string {
  return path.join(REGISTRY_DIR, `${cardId}.json`);
}

export async function registerNetworkCard(card: PostcogNetworkCard): Promise<void> {
  try {
    await ensureRegistryDir();
    const payload = {
      ...card,
      identity: {
        ...(card.identity || {}),
        registeredAt: new Date().toISOString()
      }
    };
    await fs.writeFile(getRegistryFilePath(card.id), JSON.stringify(payload, null, 2), 'utf8');
  } catch (error) {
    console.error(`Postcog: Failed to register network card: ${(error as Error).message}`);
  }
}

export async function deregisterNetworkCard(cardId: string): Promise<void> {
  try {
    const filePath = getRegistryFilePath(cardId);
    if (existsSync(filePath)) {
      await fs.unlink(filePath);
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.error(`Postcog: Failed to deregister network card: ${(error as Error).message}`);
    }
  }
}

export async function refreshNetworkCardRegistration(card: PostcogNetworkCard): Promise<void> {
  await registerNetworkCard(card);
}

export function watchRegistry(callback: (event: 'change' | 'remove', cardId: string) => void): () => void {
  let watcher: ReturnType<typeof watch> | null = null;
  try {
    if (!existsSync(REGISTRY_DIR)) {
      return () => undefined;
    }
    watcher = watch(REGISTRY_DIR, (eventType, filename) => {
      if (!filename || path.extname(filename) !== '.json') {
        return;
      }
      const cardId = path.basename(filename, '.json');
      if (eventType === 'rename') {
        if (existsSync(getRegistryFilePath(cardId))) {
          callback('change', cardId);
        } else {
          callback('remove', cardId);
        }
      } else if (eventType === 'change') {
        callback('change', cardId);
      }
    });
  } catch (error) {
    console.error(`Postcog: Failed to watch network card registry: ${(error as Error).message}`);
  }

  return () => {
    watcher?.close();
  };
}
