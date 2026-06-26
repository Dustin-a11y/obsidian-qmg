# Quantum Memory Graph for Obsidian

**Store and recall vault knowledge using quantum-optimized memory graphs.**

#1 on [LongMemEval](https://longmemeval.github.io/) — a semantic memory plugin that connects your Obsidian vault to a [Quantum Memory Graph](https://github.com/Dustin-a11y/Quantum-Memory-Graph) backend.

## Features

- **Store current note** — Send the active markdown note to QMG for semantic indexing
- **Recall memories** — Query your memory graph with natural language and get ranked results
- **Store all notes** — Batch-index your entire vault
- **Sidebar view** — See graph stats and recent memories at a glance
- **Settings tab** — Configure your QMG server URL and agent name

## Prerequisites

You need a running [Quantum Memory Graph](https://github.com/Dustin-a11y/Quantum-Memory-Graph) server. Default URL: `http://localhost:8517`.

To start QMG:

```bash
git clone https://github.com/Dustin-a11y/Quantum-Memory-Graph.git
cd Quantum-Memory-Graph
pip install -r requirements.txt
python run.py
```

## Installation

### From Community Plugins

1. Open Obsidian → Settings → Community Plugins
2. Turn off Safe Mode
3. Click "Browse" and search for "Quantum Memory Graph"
4. Install and enable

### Manual Installation

```bash
cd /path/to/your/vault/.obsidian/plugins/
git clone https://github.com/Dustin-a11y/obsidian-qmg.git
cd obsidian-qmg
npm install
npm run build
```

Then enable the plugin in Community Plugins settings.

### From Releases

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](https://github.com/Dustin-a11y/obsidian-qmg/releases)
2. Create a folder `qmg` in your vault's `.obsidian/plugins/` directory
3. Copy the three files into that folder
4. Enable the plugin in Community Plugins settings

## Usage

### Settings

Open Settings → Quantum Memory Graph to configure:

- **QMG Server URL** — Where your QMG server is running (default: `http://localhost:8517`)
- **Agent Name** — Identifier for this Obsidian instance in the memory graph

Use the **Test Connection** button to verify your server is reachable.

### Commands

Open the Command Palette (`Ctrl/Cmd + P`) and search for:

| Command | Description |
|---------|-------------|
| `QMG: Store current note` | Sends the active note's content to QMG |
| `QMG: Recall memories` | Opens a modal to search your memory graph |
| `QMG: Store all notes` | Batch-indexes every markdown file in your vault |
| `QMG: Open QMG sidebar` | Opens the QMG sidebar view |

### Sidebar

Click the brain-circuit icon in the ribbon or use the command to open the QMG sidebar, which shows graph statistics.

## Development

```bash
git clone https://github.com/Dustin-a11y/obsidian-qmg.git
cd obsidian-qmg
npm install
npm run dev   # watch mode for development
npm run build # production build
```

Copy or symlink the built files into your vault's plugins folder.

## License

MIT © Coinkong
