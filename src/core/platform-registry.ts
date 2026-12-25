import type { Platform } from './platform.js';

export class PlatformRegistry {
  private readonly platforms = new Map<string, Platform>();

  constructor(platforms: readonly Platform[] = []) {
    platforms.forEach((platform) => this.register(platform));
  }

  register(platform: Platform): void {
    if (this.platforms.has(platform.id)) {
      throw new Error(`Platform "${platform.id}" is already registered.`);
    }
    this.platforms.set(platform.id, platform);
  }

  find(id: string): Platform | undefined {
    return this.platforms.get(id);
  }

  ids(): string[] {
    return [...this.platforms.keys()];
  }
}
