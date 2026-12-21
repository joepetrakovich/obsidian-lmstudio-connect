import { App, normalizePath, type DataAdapter, type PluginManifest } from "obsidian";
import type { Exchange } from "./models";
import { type PluginSettings } from "src/services/settings.svelte";

// const FILE = "latest.json";

/** Persists the current chat to the plugin's config directory. */
export class ChatHistory {
	private _settings: PluginSettings;
	private readonly adapter: DataAdapter;
	private readonly path: string;
	private _currentSessionId = $state("");

	constructor(app: App, settings: PluginSettings, manifest: PluginManifest) {
		this._settings = settings;
		this.adapter = app.vault.adapter;
		this.path = normalizePath(`${app.vault.configDir}/plugins/${manifest.id}/`);
		this._currentSessionId = this._settings.lastActiveSessionId;
	}
	
	get currentSessionId() {
		return this._currentSessionId;
	}

	async load(sessionId: string): Promise<Exchange[]> {
		try {
			const parsed: unknown = JSON.parse(await this.adapter.read(`${this.path}/${sessionId}`));
			return Array.isArray(parsed) ? (parsed as Exchange[]) : [];
		} catch {
			return [];
		}
	}

	// async save(exchanges: Exchange[]) {
	// 	await this.adapter.write(this.path, JSON.stringify(exchanges));
	// }

	// async delete() {
	// 	if (await this.adapter.exists(this.path)) await this.adapter.remove(this.path);
	// }
}
