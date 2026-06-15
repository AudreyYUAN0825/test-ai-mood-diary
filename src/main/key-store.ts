import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

export interface EncryptionProvider {
  isEncryptionAvailable: () => boolean;
  encryptString: (value: string) => Buffer;
  decryptString: (value: Buffer) => string;
}

const KEY_FILE = 'deepseek-key.enc';

export class ApiKeyStore {
  private readonly filePath: string;

  constructor(
    userDataPath: string,
    private readonly encryption: EncryptionProvider,
  ) {
    this.filePath = path.join(userDataPath, KEY_FILE);
  }

  async has(): Promise<boolean> {
    return (await this.read()) !== null;
  }

  async save(apiKey: string): Promise<void> {
    const value = apiKey.trim();
    if (!value) {
      await this.remove();
      return;
    }
    this.ensureEncryption();
    await mkdir(path.dirname(this.filePath), { recursive: true });
    const temporaryPath = `${this.filePath}.tmp`;
    const encrypted = this.encryption.encryptString(value);
    await writeFile(temporaryPath, encrypted.toString('base64'), {
      encoding: 'utf8',
      mode: 0o600,
    });
    await rename(temporaryPath, this.filePath);
  }

  async remove(): Promise<void> {
    try {
      await unlink(this.filePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }

  async read(): Promise<string | null> {
    try {
      this.ensureEncryption();
      const raw = await readFile(this.filePath, 'utf8');
      return this.encryption.decryptString(Buffer.from(raw.trim(), 'base64'));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      if (
        error instanceof Error &&
        error.message.includes('系统安全存储不可用')
      ) {
        throw error;
      }
      return null;
    }
  }

  private ensureEncryption(): void {
    if (!this.encryption.isEncryptionAvailable()) {
      throw new Error('系统安全存储不可用，无法安全保存 API Key');
    }
  }
}
