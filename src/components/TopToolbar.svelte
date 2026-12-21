<script lang="ts">
	import { getPluginContext } from "src/services/context";
	import { icon } from "./Icon.svelte";
	import { tooltip } from "./Tooltip.svelte";
	import { signalChatViewActive } from "src/services/settings.svelte";
	const plugin = getPluginContext();
	const sessionStore = plugin.sessionStore;
	//TODO: really the store could know current session id stuff instead of passing

	let { sessionId, ontoggle }: { sessionId: string; ontoggle: () => void } =
		$props();
	const sessionMetadata = $derived(
		plugin.settings.chatSessions.find((s) => s.id === sessionId) ?? {
			name: "",
		},
	);

	function newChat() {
		sessionStore.setCurrentSessionId("");
		signalChatViewActive();
	}
</script>

<div class="container">
	<div
		tabindex="0"
		{@attach icon("text-align-start")}
		{@attach tooltip("Toggle chat list")}
		class="clickable-icon"
		onclick={ontoggle}
		onkeydown={ontoggle}
		aria-label={"Toggle chat list"}
		role="button"
	></div>
	<span>{sessionMetadata.name}</span>
	<div
		tabindex="0"
		{@attach icon("plus")}
		{@attach tooltip("New chat")}
		class="new-chat clickable-icon"
		onclick={newChat}
		onkeydown={newChat}
		aria-label={"New chat"}
		role="button"
	></div>
</div>

<style>
	.container {
		display: flex;
		justify-content: space-between;
	}

	span {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		color: var(--text-faint);
		max-width: 60%;
		font-size: var(--font-ui-medium);
		user-select: none;
	}
</style>
