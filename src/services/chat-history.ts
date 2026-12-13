import { App, normalizePath, type DataAdapter, type PluginManifest } from "obsidian";
import type { Exchange } from "./models";

const FILE = "latest.json";

/** Persists the current chat to the plugin's config directory. */
export class ChatHistory {
	private readonly adapter: DataAdapter;
	private readonly path: string;

	constructor(app: App, manifest: PluginManifest) {
		this.adapter = app.vault.adapter;
		this.path = normalizePath(`${app.vault.configDir}/plugins/${manifest.id}/${FILE}`);
	}

	async load(): Promise<Exchange[]> {
		try {
			const parsed: unknown = JSON.parse(await this.adapter.read(this.path));
			return Array.isArray(parsed) ? (parsed as Exchange[]) : [];
		} catch {
			return [];
		}
	}

	async save(exchanges: Exchange[]) {
		this.adapter.mkdir
		await this.adapter.write(this.path, JSON.stringify(exchanges));
	}

	async delete() {
		if (await this.adapter.exists(this.path)) await this.adapter.remove(this.path);
	}
}
