import { App, normalizePath, type DataAdapter, type PluginManifest } from "obsidian";
import { type ChatSession, type PluginSettings } from "src/services/settings.svelte";
import type { Exchange } from "./models";

/**
* Provides access to past and current chat sessions. 
* **/
export class SessionStore {
	private _settings: PluginSettings;
	private readonly adapter: DataAdapter;
	private readonly path: string;
	private _currentSessionId = $state("");
	private _refreshSessionsListRequested = $state(0);

	constructor(app: App, settings: PluginSettings, manifest: PluginManifest) {
		this._settings = settings;
		this.adapter = app.vault.adapter;
		this.path = normalizePath(`${app.vault.configDir}/plugins/${manifest.id}/sessions/`);
		this._currentSessionId = this._settings.lastActiveSessionId;
	}

	get currentSessionId() {
		return this._currentSessionId;
	}

	setCurrentSessionId(id: string) {
		this._settings.lastActiveSessionId = id;
		this._currentSessionId = id;
	}

	async load(sessionId: string): Promise<Exchange[]> {
		try {
			const parsed: unknown = JSON.parse(await this.adapter.read(normalizePath(`${this.path}/${sessionId}.json`)));
			return Array.isArray(parsed) ? (parsed as Exchange[]) : [];
		} catch {
			return [];
		}
	}
	async save(sessionId: string, exchanges: Exchange[]) {
		await this.#ensureSessionFolderExists();
		await this.adapter.write(normalizePath(`${this.path}/${sessionId}.json`), JSON.stringify(exchanges));
		var session = this._settings.chatSessions.find(s => s.id === sessionId);
		if (session) {
			session.lastModifiedDateMs = Date.now();
		} else {
			this._settings.chatSessions.push({
				id: sessionId,
				name: exchanges.first()?.userMessage.content.substring(0, 30) ?? "Unnamed",
				lastModifiedDateMs: Date.now(),
				pinned: false
			})
		}

		if (this.currentSessionId === '') {
			this.setCurrentSessionId(sessionId);
		}

		this._refreshSessionsListRequested += 1;
	}

	async deleteSession(sessionId: string) {
		try {
			const path = normalizePath(`${this.path}/${sessionId}.json`);
			if (await this.adapter.exists(path)) {
				await this.adapter.remove(path);
			}
		}
		catch {
			console.log("Failed to remove session file.  Was it already deleted?");
		}

		const index = this._settings.chatSessions.findIndex(s => s.id === sessionId);
		this._settings.chatSessions.splice(index, 1);
		if (this.currentSessionId === sessionId) {
			this.setCurrentSessionId('');
		}

		this._refreshSessionsListRequested += 1;
	}

	async #listSessions(): Promise<ChatSession[]> {
		try {
			// sort a copy: sorting the $state array in place is an unsafe mutation
			// when this runs inside a render effect (state_unsafe_mutation)
			return [...this._settings.chatSessions].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.lastModifiedDateMs - a.lastModifiedDateMs);
		} catch {
			return [];
		}
	}
	listSessions = $derived.by(() => {
		void this._refreshSessionsListRequested;
		return (async () => {
			return this.#listSessions();
		});
	});

	async #ensureSessionFolderExists() {
		if (!await this.adapter.exists(this.path)) {
			await this.adapter.mkdir(this.path);
		}
	}

}
