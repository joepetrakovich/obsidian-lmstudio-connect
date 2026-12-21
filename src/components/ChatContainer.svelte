<script lang="ts">
	import LMStudioConnectPlugin from "src/main";
	import { setPluginContext } from "src/services/context";
	import { ChatSession } from "src/services/chat-session.svelte";
	import EmptyView from "./EmptyView.svelte";
	import ChatInput from "./ChatInput.svelte";
	import TopToolbar from "./TopToolbar.svelte";
	import ExchangeView from "./Exchange.svelte";
	import { tooltip } from "./Tooltip.svelte";
	import { icon } from "./Icon.svelte";
	import ChatSessionList from "./ChatSessionList.svelte";
	import { signalChatViewActive } from "src/services/settings.svelte";
	import { t } from "src/i18n";

	let { plugin }: { plugin: LMStudioConnectPlugin } = $props();
	// svelte-ignore state_referenced_locally
	setPluginContext(plugin);
	const useVaultTools = $derived(plugin.settings.useVaultTools);

	let showSidebar: boolean = $state(false);
	let input = $state<ChatInput>();
	// svelte-ignore state_referenced_locally
	const session = $derived(
		new ChatSession(plugin, plugin.sessionStore.currentSessionId, (text) =>
			input?.set(text),
		),
	);

	let bufferHeight = $state(0);

	async function onsend() {
		if (!input) return;
		const text = await input.text();
		const display = input.contentHTML();
		input.clear();
		await session.send({ text, display });
	}

	function resend() {
		void session.resend();
	}

	function toggleChatList() {
		showSidebar = !showSidebar;
		if (!showSidebar) {
			signalChatViewActive();
		}
	}
</script>

<div class={["lmsc container", { showSidebar }]}>
	<aside>
		<div class="toolbar">
			<div
				tabindex="0"
				{@attach icon("undo-2")}
				{@attach tooltip(t("chat.returnToChat"))}
				class="clickable-icon"
				onclick={toggleChatList}
				onkeydown={toggleChatList}
				aria-label={t("chat.returnToChat")}
				role="button"
			></div>
			<span>{t("chatSessions.chats")}</span>
			<div
				tabindex="0"
				{@attach icon("undo-2")}
				class="clickable-icon spacing"
				role="button"
			></div>
		</div>
		<ChatSessionList ontoggle={toggleChatList} />
	</aside>
	<main>
		<TopToolbar sessionId={session.id} ontoggle={toggleChatList} />

		{#if session.exchanges.length}
			<ul
				bind:clientHeight={bufferHeight}
				style="--buffer-height: {bufferHeight}px"
			>
				{#each session.exchanges as exchange}
					<ExchangeView {exchange} onretry={resend} />
				{/each}
			</ul>
		{:else}
			<EmptyView />
		{/if}

		{#key useVaultTools}
			<ChatInput
				bind:this={input}
				{onsend}
				onabort={session.onabort}
				disablenoterefs={!useVaultTools}
			/>
		{/key}
	</main>
</div>

<style>
	.container {
		container-type: inline-size;
		height: 100%;
	}
	.container > main {
		container-type: inline-size;
		height: 100%;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		gap: var(--size-4-1);
		padding-bottom: var(--size-4-1);
	}
	.lmsc aside {
		display: none;
	}
	.lmsc.showSidebar main {
		display: none;
	}
	.lmsc.showSidebar aside {
		display: block;
	}
	aside .toolbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-bottom: var(--size-4-1);
	}
	aside .toolbar span {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		color: var(--text-faint);
		max-width: 60%;
		font-size: var(--font-ui-medium);
		user-select: none;
	}
	aside .spacing {
		visibility: hidden;
	}

	ul {
		flex: 1;
		overflow-y: auto;
		list-style-type: none;
		display: flex;
		flex-direction: column;
		gap: var(--size-4-3);
		padding: 0;
		margin: var(--size-4-1) 0;
	}

	ul > :global(li:last-of-type) {
		min-height: var(--buffer-height);
		flex-shrink: 0;
	}
</style>
