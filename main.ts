import {
	App,
	Modal,
	Notice,
	Plugin,
	PluginSettingTab,
	Setting,
	ItemView,
	WorkspaceLeaf,
	requestUrl,
	RequestUrlParam,
	TFile,
} from "obsidian";

interface QMGPluginSettings {
	serverUrl: string;
	agentName: string;
}

const DEFAULT_SETTINGS: QMGPluginSettings = {
	serverUrl: "http://localhost:8517",
	agentName: "obsidian",
};

const VIEW_TYPE_QMG = "qmg-sidebar-view";

// ──────────────────────────────────────────────
// Recall Results Modal
// ──────────────────────────────────────────────
class QMGRecallModal extends Modal {
	plugin: QMGPlugin;

	constructor(app: App, plugin: QMGPlugin) {
		super(app);
		this.plugin = plugin;
	}

	onOpen() {
		const { contentEl } = this;
		contentEl.addClass("qmg-recall-modal");

		contentEl.createEl("h2", { text: "Recall Memories" });

		const inputEl = contentEl.createEl("input", {
			type: "text",
			placeholder: "Enter your query...",
		});
		inputEl.focus();

		const resultsContainer = contentEl.createDiv("qmg-recall-results");

		const submitQuery = async () => {
			const query = inputEl.value.trim();
			if (!query) return;

			resultsContainer.empty();
			resultsContainer.createDiv({
				cls: "qmg-recall-loading",
				text: "Searching memory graph...",
			});

			try {
				const response = await requestUrl({
					url: `${this.plugin.settings.serverUrl}/recall`,
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ query, k: 10 }),
				});

				resultsContainer.empty();

				if (response.status === 200) {
					const data = response.json;
					const results = data.results || data.memories || data;

					if (Array.isArray(results) && results.length > 0) {
						for (const item of results) {
							const resultEl = resultsContainer.createDiv("qmg-recall-result");

							if (item.score !== undefined) {
								resultEl.createDiv({
									cls: "qmg-score",
									text: `Score: ${Number(item.score).toFixed(4)}`,
								});
							} else if (item.similarity !== undefined) {
								resultEl.createDiv({
									cls: "qmg-score",
									text: `Similarity: ${Number(item.similarity).toFixed(4)}`,
								});
							}

							const text = item.text || item.content || item.memory || JSON.stringify(item);
							resultEl.createDiv({ cls: "qmg-text", text });
						}
					} else if (data.text) {
						resultsContainer.createDiv({
							cls: "qmg-recall-result",
							text: data.text,
						});
					} else {
						resultsContainer.createDiv({
							cls: "qmg-sidebar-empty",
							text: "No memories found for this query.",
						});
					}
				} else {
					resultsContainer.createDiv({
						cls: "qmg-recall-error",
						text: `Server returned status ${response.status}`,
					});
				}
			} catch (err) {
				resultsContainer.empty();
				resultsContainer.createDiv({
					cls: "qmg-recall-error",
					text: `Failed to reach QMG server: ${err}`,
				});
			}
		};

		inputEl.addEventListener("keydown", (e: KeyboardEvent) => {
			if (e.key === "Enter") {
				e.preventDefault();
				submitQuery();
			}
		});

		// Search button
		const buttonEl = contentEl.createEl("button", {
			text: "Search",
			cls: "mod-cta",
		});
		buttonEl.style.width = "100%";
		buttonEl.style.marginBottom = "12px";
		buttonEl.addEventListener("click", submitQuery);
	}

	onClose() {
		const { contentEl } = this;
		contentEl.empty();
	}
}

// ──────────────────────────────────────────────
// Sidebar View
// ──────────────────────────────────────────────
class QMGSidebarView extends ItemView {
	plugin: QMGPlugin;

	constructor(leaf: WorkspaceLeaf, plugin: QMGPlugin) {
		super(leaf);
		this.plugin = plugin;
	}

	getViewType(): string {
		return VIEW_TYPE_QMG;
	}

	getDisplayText(): string {
		return "Quantum Memory Graph";
	}

	getIcon(): string {
		return "brain-circuit";
	}

	async onOpen() {
		const container = this.containerEl.children[1];
		container.empty();
		container.addClass("qmg-sidebar");

		container.createDiv({
			cls: "qmg-sidebar-header",
			text: "QMG Recent Memories",
		});

		const contentEl = container.createDiv();

		try {
			const response = await requestUrl({
				url: `${this.plugin.settings.serverUrl}/stats`,
				method: "GET",
				headers: { "Content-Type": "application/json" },
			});

			if (response.status === 200) {
				const data = response.json;
				if (data) {
					const statsEl = contentEl.createDiv("qmg-sidebar-item");
					statsEl.createEl("strong", { text: "Graph Stats" });
					statsEl.createEl("br");
					statsEl.createSpan({
						text: `Nodes: ${data.nodes || data.node_count || "?"} | Edges: ${data.edges || data.edge_count || "?"} | Memories: ${data.memories || data.memory_count || data.total_memories || "?"}`,
					});
				}
			}
		} catch {
			contentEl.createDiv({
				cls: "qmg-sidebar-empty",
				text: "QMG server not reachable. Start the server to see graph stats.",
			});
		}
	}

	async onClose() {
		// Cleanup
	}
}

// ──────────────────────────────────────────────
// Settings Tab
// ──────────────────────────────────────────────
class QMGSettingTab extends PluginSettingTab {
	plugin: QMGPlugin;

	constructor(app: App, plugin: QMGPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		containerEl.createEl("h2", { text: "Quantum Memory Graph Settings" });

		new Setting(containerEl)
			.setName("QMG Server URL")
			.setDesc("URL of your Quantum Memory Graph server")
			.addText((text) =>
				text
					.setPlaceholder("http://localhost:8517")
					.setValue(this.plugin.settings.serverUrl)
					.onChange(async (value) => {
						this.plugin.settings.serverUrl = value.trim().replace(/\/+$/, "");
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Agent Name")
			.setDesc("Identifier for this Obsidian instance in QMG")
			.addText((text) =>
				text
					.setPlaceholder("obsidian")
					.setValue(this.plugin.settings.agentName)
					.onChange(async (value) => {
						this.plugin.settings.agentName = value.trim();
						await this.plugin.saveSettings();
					})
			);

		containerEl.createEl("h3", { text: "Actions" });

		const testBtn = containerEl.createEl("button", {
			text: "Test Connection",
			cls: "mod-cta",
		});
		testBtn.addEventListener("click", async () => {
			try {
				const response = await requestUrl({
					url: `${this.plugin.settings.serverUrl}/stats`,
					method: "GET",
					headers: { "Content-Type": "application/json" },
				});
				if (response.status === 200) {
					new Notice("✅ QMG server is reachable!");
				} else {
					new Notice(`⚠️ Unexpected status: ${response.status}`);
				}
			} catch {
				new Notice("❌ Cannot reach QMG server. Check URL and ensure server is running.");
			}
		});
	}
}

// ──────────────────────────────────────────────
// Main Plugin
// ──────────────────────────────────────────────
export default class QMGPlugin extends Plugin {
	settings: QMGPluginSettings;

	async onload() {
		await this.loadSettings();

		// Register sidebar view
		this.registerView(
			VIEW_TYPE_QMG,
			(leaf: WorkspaceLeaf) => new QMGSidebarView(leaf, this)
		);

		// Ribbon icon to toggle sidebar
		this.addRibbonIcon("brain-circuit", "Open QMG Sidebar", () => {
			this.activateView();
		});

		// Status bar item
		const statusBarItem = this.addStatusBarItem();
		statusBarItem.addClass("qmg-status-bar");
		statusBarItem.setText("QMG");
		statusBarItem.addEventListener("click", () => {
			this.activateView();
		});

		// Command: Store current note
		this.addCommand({
			id: "qmg-store-current-note",
			name: "Store current note",
			callback: async () => {
				const file = this.app.workspace.getActiveFile();
				if (!file) {
					new Notice("No active note to store.");
					return;
				}
				if (file.extension !== "md") {
					new Notice("Active file is not a markdown note.");
					return;
				}

				const content = await this.app.vault.read(file);
				if (!content.trim()) {
					new Notice("Note is empty.");
					return;
				}

				new Notice("Storing note in QMG...");
				try {
					const response = await requestUrl({
						url: `${this.settings.serverUrl}/store`,
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({ text: content }),
					});

					if (response.status === 200) {
						new Notice(`✅ Stored "${file.basename}" in QMG.`);
					} else {
						new Notice(`⚠️ QMG returned status ${response.status}`);
					}
				} catch (err) {
					new Notice(`❌ Failed to store: ${err}`);
				}
			},
		});

		// Command: Recall memories
		this.addCommand({
			id: "qmg-recall-memories",
			name: "Recall memories",
			callback: () => {
				new QMGRecallModal(this.app, this).open();
			},
		});

		// Command: Store all notes
		this.addCommand({
			id: "qmg-store-all-notes",
			name: "Store all notes",
			callback: async () => {
				const files = this.app.vault.getMarkdownFiles();
				if (files.length === 0) {
					new Notice("No markdown files in vault.");
					return;
				}

				let stored = 0;
				let failed = 0;
				const total = files.length;

				const progressNotice = new Notice(`Storing 0/${total} notes...`, 0);

				for (const file of files) {
					try {
						const content = await this.app.vault.read(file);
						if (!content.trim()) continue;

						await requestUrl({
							url: `${this.settings.serverUrl}/store`,
							method: "POST",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify({ text: content }),
						});
						stored++;
					} catch {
						failed++;
					}

					progressNotice.setMessage(
						`Storing ${stored + failed}/${total} notes...`
					);
				}

				progressNotice.hide();

				if (failed === 0) {
					new Notice(`✅ Stored all ${stored} notes in QMG.`);
				} else {
					new Notice(
						`⚠️ Stored ${stored} notes, ${failed} failed.`
					);
				}
			},
		});

		// Command: Open sidebar
		this.addCommand({
			id: "qmg-open-sidebar",
			name: "Open QMG sidebar",
			callback: () => this.activateView(),
		});

		// Add settings tab
		this.addSettingTab(new QMGSettingTab(this.app, this));
	}

	onunload() {
		this.app.workspace.detachLeavesOfType(VIEW_TYPE_QMG);
	}

	async activateView() {
		const { workspace } = this.app;

		let leaf: WorkspaceLeaf | null =
			workspace.getLeavesOfType(VIEW_TYPE_QMG)[0] ?? null;

		if (!leaf) {
			const rightLeaf = workspace.getRightLeaf(false);
			if (rightLeaf) {
				await rightLeaf.setViewState({
					type: VIEW_TYPE_QMG,
					active: true,
				});
				leaf = rightLeaf;
			}
		}

		if (leaf) {
			workspace.revealLeaf(leaf);
		}
	}

	async loadSettings() {
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			await this.loadData()
		);
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}
