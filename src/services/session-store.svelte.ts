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
	private readonly legacyLatestPath: string;
	private _currentSessionId = $state("");
	private _refreshSessionsListRequested = $state(0);

	constructor(app: App, settings: PluginSettings, manifest: PluginManifest) {
		this._settings = settings;
		this.adapter = app.vault.adapter;
		const manifestPath = normalizePath(`${app.vault.configDir}/plugins/${manifest.id}`);
		this.path = normalizePath(`${manifestPath}/sessions/`);
		// where older releases saved the single most recent chat (up to 1.9.4)
		this.legacyLatestPath = normalizePath(`${manifestPath}/latest.json`);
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
				name: this.#nameForSession(exchanges),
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

	#nameForSession(exchanges: Exchange[]): string {
		return exchanges.first()?.userMessage.content.substring(0, 30) ?? "Unnamed";
	}

	/**
	 * Imports the single session saved by older releases as latest.json in the
	 * plugin's manifest directory, then removes that file so it is not
	 * imported again on subsequent loads.
	 * **/
	async migrateLatestSession() {
		let parsed: unknown;
		try {
			parsed = JSON.parse(await this.adapter.read(this.legacyLatestPath));
		}
		catch {
			// file missing (nothing to migrate) or unreadable; leave it alone so data isn't lost
			return;
		}

		if (Array.isArray(parsed) && (parsed as Exchange[]).length > 0) {
			const exchanges = parsed as Exchange[];
			const sessionId = crypto.randomUUID();
			await this.#ensureSessionFolderExists();
			await this.adapter.write(normalizePath(`${this.path}/${sessionId}.json`), JSON.stringify(exchanges));
			this._settings.chatSessions.push({
				id: sessionId,
				name: this.#nameForSession(exchanges),
				lastModifiedDateMs: Date.now(),
				pinned: false
			});
			this.setCurrentSessionId(sessionId);
			this._refreshSessionsListRequested += 1;
		}

		await this.adapter.remove(this.legacyLatestPath);
	}

}
