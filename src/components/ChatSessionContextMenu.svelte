<script lang="ts">
	import { getPluginContext } from "src/services/context";
	import { tooltip } from "./Tooltip.svelte";
	import { icon } from "./Icon.svelte";
	import { App, Menu, Modal, Notice, Setting } from "obsidian";

	const plugin = getPluginContext();

	let { sessionId }: { sessionId: string } = $props();
	const sessionMetadata = $derived(
		plugin.settings.chatSessions.find((s) => s.id === sessionId),
	);

	function onclick(event: MouseEvent) {
		event.stopPropagation();
		const menu = new Menu();

		if (sessionMetadata?.pinned) {
			menu.addItem((item) =>
				item
					.setTitle("Unpin")
					.setIcon("pin-off")
					.setDisabled(!sessionMetadata)
					.onClick(() => {
						if (sessionMetadata) {
							sessionMetadata.pinned = false;
							new Notice("Chat session unpinned.");
						}
					}),
			);
		} else {
			menu.addItem((item) =>
				item
					.setTitle("Pin")
					.setIcon("pin")
					.setDisabled(!sessionMetadata)
					.onClick(() => {
						if (sessionMetadata) {
							sessionMetadata.pinned = true;
							sessionMetadata.lastModifiedDateMs = Date.now();
							new Notice("Chat session pinned.");
						}
					}),
			);
		}

		menu.addItem((item) =>
			item
				.setTitle("Rename...")
				.setIcon("pencil")
				.setDisabled(!sessionMetadata)
				.onClick(() => {
					new RenameModal(
						plugin.app,
						sessionMetadata?.name ?? "",
						(result) => {
							if (sessionMetadata && result && sessionMetadata.name !== result) {
								sessionMetadata.name = result;
								new Notice(`Chat session renamed.`);
							}
						},
					).open();
				}),
		);

		menu.addSeparator();

		menu.addItem((item) =>
			item
				.setTitle("Delete chat")
				.setDisabled(!sessionMetadata)
				.setIcon("trash")
				.onClick(() => {
					plugin.sessionStore.deleteSession(sessionId);
					new Notice("Chat session deleted.");
				}),
		);

		menu.showAtMouseEvent(event);
	}

	class RenameModal extends Modal {
		name = "";
		initialValue = "";
		onSubmit: (name: string) => void;

		constructor(
			app: App,
			initialValue: string,
			onSubmit: (result: string) => void,
		) {
			super(app);
			this.setTitle("Chat name");
			this.modalEl.addClass("lmsc-mod-rename-session");
			this.name = '';
			this.initialValue = initialValue;
			this.onSubmit = onSubmit;

			this.scope.register([], "Enter", (evt: KeyboardEvent) => {
				evt.preventDefault();
				this.save();
			});

			const inputSetting = new Setting(this.contentEl).addText((text) => {
				text.setValue(this.initialValue);
				text.inputEl.select();
				text.onChange((value) => {
					this.name = value.trim();
				});
			});
			inputSetting.setClass("lmsc-rename-session-setting");

			new Setting(this.contentEl)
				.addButton((btn) =>
					btn
						.setButtonText("Save")
						.setCta()
						.onClick(() => {
							this.save();
						}),
				)
				.addButton((btn) =>
					btn.setButtonText("Cancel").onClick(() => {
						this.close();
					}),
				);
		}
		private save(): void {
			if (!this.name.trim()) {
				this.name = this.initialValue;
			}
			this.close();
			this.onSubmit(this.name);
		}
	}
</script>

<div class="container">
	<div
		tabindex="0"
		{@attach icon("more-vertical")}
		{@attach tooltip("More options")}
		class="clickable-icon"
		{onclick}
		onkeydown={null}
		aria-label={"More options"}
		role="button"
	></div>
</div>

<style>
	.container {
		display: flex;
		align-items: center;
		justify-content: flex-end;
	}
</style>
