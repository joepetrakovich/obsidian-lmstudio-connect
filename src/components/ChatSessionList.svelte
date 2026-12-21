<script lang="ts">
	import { getPluginContext } from "src/services/context";
	import { tooltip } from "./Tooltip.svelte";
	import { icon } from "./Icon.svelte";
	import ChatSessionContextMenu from "./ChatSessionContextMenu.svelte";
	import { t } from "src/i18n";
	import { signalChatViewActive } from "src/services/settings.svelte";

	let { ontoggle }: { ontoggle: () => void } = $props();

	const plugin = getPluginContext();
	const sessionStore = plugin.sessionStore;

	function openSession(id: string) {
		sessionStore.setCurrentSessionId(id);
		ontoggle();
		signalChatViewActive();
	}
</script>

<div class="container">
	<div class="toolbar">
		<div
			tabindex="0"
			{@attach icon("undo-2")}
			{@attach tooltip(t("chat.returnToChat"))}
			class="clickable-icon"
			onclick={ontoggle}
			onkeydown={ontoggle}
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
	{#await sessionStore.listSessions()}
		<div
			class="connecting"
			{@attach tooltip(t("modelPicker.lookingForServer"))}
		>
			<span {@attach icon("loader")}></span>
			{t("modelPicker.connecting")}
		</div>
	{:then sessions}
		<ul>
			{#each sessions as session}
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
				<li
					class={[
						{
							selected:
								sessionStore.currentSessionId === session.id,
						},
					]}
					onclick={() => openSession(session.id)}
				>
					<span>
						{session.name}
					</span>
					<div>
						{#if session.pinned}<span {@attach icon("pin")}></span>{/if}
						<ChatSessionContextMenu sessionId={session.id} />
					</div>
				</li>
			{:else}
				<span class="empty">{t("chatSessions.noSavedChats")}</span>
			{/each}
		</ul>
	{/await}
</div>

<style>
	.toolbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-bottom: var(--size-4-1);
	}
	.toolbar span {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		color: var(--text-faint);
		max-width: 60%;
		font-size: var(--font-ui-medium);
		user-select: none;
	}
	.spacing {
		visibility: hidden;
	}

	ul {
		list-style-type: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--size-4-1);
	}
	li.selected {
		background-color: var(--nav-item-background-active);
		color: var(--nav-item-color-active);
	}
	li:hover {
		background-color: var(--nav-item-background-hover);
		color: var(--nav-item-color-hover);
	}
	li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		color: var(--nav-item-color);
		padding: var(--nav-item-padding);
		border-radius: var(--nav-item-radius);
		cursor: var(--cursor);
		font-size: var(--nav-item-size);
	}
	li div {
		display: flex;
		align-items: center;
	}
	li span {
		flex-grow: 1;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		user-select: none;
	}

	span.empty {
		padding-top: var(--size-4-4);
		margin: 0 auto;
		user-select: none;
		color: var(--text-faint);
	}
</style>
