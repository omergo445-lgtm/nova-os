import type { VfsNode } from './types';

function makeLandscapePhotoSvg(
  variant: 'tahoe' | 'yosemite' | 'bigsur' | 'sonoma'
): string {
  const palettes = {
    tahoe: {
      sky: ['#0A2B54', '#1E74B8', '#98D4F5'],
      sun: '#FFE8BE',
      far: '#5A8AB8',
      near: '#123052',
      water: ['#2E8BC4', '#0A335C'],
    },
    yosemite: {
      sky: ['#1F2942', '#7B526B', '#F4A261'],
      sun: '#FFD699',
      far: '#6B5E7A',
      near: '#2A2D3D',
      water: ['#4A4E69', '#1B1E2B'],
    },
    bigsur: {
      sky: ['#0D3B66', '#2A85B5', '#8BE0F2'],
      sun: '#FFF1D0',
      far: '#2F6E7D',
      near: '#183D47',
      water: ['#1DA2B8', '#094159'],
    },
    sonoma: {
      sky: ['#1A355B', '#4E82AD', '#F4B172'],
      sun: '#FFE5AD',
      far: '#4B7F65',
      near: '#214736',
      water: ['#386B54', '#163024'],
    },
  }[variant];

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800">
  <defs>
    <linearGradient id="sky" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${palettes.sky[0]}"/>
      <stop offset="55%" stop-color="${palettes.sky[1]}"/>
      <stop offset="100%" stop-color="${palettes.sky[2]}"/>
    </linearGradient>
    <radialGradient id="sun" cx="68%" cy="44%" r="38%">
      <stop offset="0%" stop-color="${palettes.sun}" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="${palettes.sun}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="water" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${palettes.water[0]}"/>
      <stop offset="100%" stop-color="${palettes.water[1]}"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="500" fill="url(#sky)"/>
  <rect width="1200" height="500" fill="url(#sun)"/>
  <polygon points="0,500 0,410 180,320 340,390 520,270 710,375 910,255 1080,350 1200,310 1200,500" fill="${palettes.far}"/>
  <polygon points="0,500 0,445 220,370 430,435 640,355 860,425 1060,365 1200,420 1200,500" fill="${palettes.near}"/>
  <rect y="498" width="1200" height="302" fill="url(#water)"/>
  <ellipse cx="816" cy="560" rx="280" ry="48" fill="${palettes.sun}" fill-opacity="0.18"/>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createSeedNodes(): VfsNode[] {
  const now = Date.now();
  const nodes: Array<Omit<VfsNode, 'id' | 'size' | 'createdAt' | 'updatedAt'>> = [
    { name: 'Users', path: '/Users', parentPath: '/', type: 'folder', mimeType: 'inode/directory', content: '' },
    { name: 'nova', path: '/Users/nova', parentPath: '/Users', type: 'folder', mimeType: 'inode/directory', content: '' },
    { name: 'Desktop', path: '/Users/nova/Desktop', parentPath: '/Users/nova', type: 'folder', mimeType: 'inode/directory', content: '' },
    { name: 'Documents', path: '/Users/nova/Documents', parentPath: '/Users/nova', type: 'folder', mimeType: 'inode/directory', content: '' },
    { name: 'Downloads', path: '/Users/nova/Downloads', parentPath: '/Users/nova', type: 'folder', mimeType: 'inode/directory', content: '' },
    { name: 'Notes', path: '/Users/nova/Documents/Notes', parentPath: '/Users/nova/Documents', type: 'folder', mimeType: 'inode/directory', content: '' },
    { name: 'Projects', path: '/Users/nova/Projects', parentPath: '/Users/nova', type: 'folder', mimeType: 'inode/directory', content: '' },
    { name: 'nova-playground', path: '/Users/nova/Projects/nova-playground', parentPath: '/Users/nova/Projects', type: 'folder', mimeType: 'inode/directory', content: '' },
    { name: 'Pictures', path: '/Users/nova/Pictures', parentPath: '/Users/nova', type: 'folder', mimeType: 'inode/directory', content: '' },
    { name: 'Music', path: '/Users/nova/Music', parentPath: '/Users/nova', type: 'folder', mimeType: 'inode/directory', content: '' },

    {
      name: 'Welcome to macOS 27.md',
      path: '/Users/nova/Desktop/Welcome to macOS 27.md',
      parentPath: '/Users/nova/Desktop',
      type: 'file',
      mimeType: 'text/markdown',
      tags: ['pinned', 'blue'],
      content: `# Welcome to macOS Tahoe 27

Experience the refined **Liquid Glass** desktop architecture on Mac — combining optical translucency, effortless window tiling, and the full suite of Apple apps.

## What's New in macOS 27
- **Liquid Glass Materials**: Real-time specular highlights, Clear & Tinted surface appearances, and adaptive legibility across Light and Dark modes.
- **26pt Translucent Menu Bar**: Edge-to-edge optical clarity with Apple Menu, app menus, Control Center, Notification Center, and Spotlight.
- **Complete Apple App Suite**: Finder (with Miller Columns & Quick Look), Safari, Messages, Mail, Photos, Music, Calendar, Weather, Notes, Freeform, TextEdit, Calculator, Clock, Terminal, Activity Monitor, and System Settings.
- **Window Tiling & Tab Groups**: Drag windows to any edge or hover the green zoom button to tile halves, quarters, or merge apps into tabs.
- **Spotlight Search** (\`Alt+Space\` / \`⌘K\`): Launch apps, search files, evaluate math & unit conversions, and browse Clipboard History.
`,
    },
    {
      name: 'Release Notes.md',
      path: '/Users/nova/Desktop/Release Notes.md',
      parentPath: '/Users/nova/Desktop',
      type: 'file',
      mimeType: 'text/markdown',
      tags: ['orange'],
      content: `# macOS Tahoe 27.0 — Release Notes (Build 26A340)

## Highlights
1. **Appearance & Liquid Glass**: Toggle between *Clear* and *Tinted* Liquid Glass in **System Settings → Appearance**.
2. **Finder**: Browse Favorites, Applications, iCloud Drive, and Locations across Icons, List, Miller Columns, and Gallery views.
3. **Safari 27**:Redesigned Start Page with Favorites, Privacy Report, live Wikipedia reader, and local VFS preview (\`vfs://\`).
4. **Messages & Mail**: Tapback reactions in iMessage and smart Primary / Transactions / Updates categories in Mail.
5. **Terminal**: Run \`sw_vers\`, \`uname -a\`, or \`neofetch\` to inspect the Darwin 26.0 arm64 environment.
`,
    },
    {
      name: 'Human Interface Guidelines.md',
      path: '/Users/nova/Documents/Human Interface Guidelines.md',
      parentPath: '/Users/nova/Documents',
      type: 'file',
      mimeType: 'text/markdown',
      tags: ['purple'],
      content: `# Apple Human Interface Guidelines — Liquid Glass

- **Concentric Geometry**: Windows use a \`14pt\` corner radius paired with floating inset sidebars and \`12pt\` menus.
- **Optical Hierarchy**: Sidebars, toolbars, and popovers float above content using vibrancy layers rather than heavy opaque borders.
- **Typography**: System UI is set in SF Pro at \`13pt\` with crisp tabular numerals for clocks, monitors, and calculators.
`,
    },
    {
      name: 'Architecture Overview.md',
      path: '/Users/nova/Downloads/Architecture Overview.md',
      parentPath: '/Users/nova/Downloads',
      type: 'file',
      mimeType: 'text/markdown',
      tags: ['green'],
      content: `# MacBook Pro (16-inch, M5 Max)

- **Chip**: Apple M5 Max (16-core CPU, 40-core GPU, 16-core Neural Engine)
- **Memory**: 64 GB Unified Memory
- **Display**: 16.2-inch Liquid Retina XDR (3456 × 2234, ProMotion 120Hz)
- **OS**: macOS Tahoe 27.0 (26A340)
`,
    },
    {
      name: 'Product Roadmap.md',
      path: '/Users/nova/Documents/Notes/Product Roadmap.md',
      parentPath: '/Users/nova/Documents/Notes',
      type: 'file',
      mimeType: 'text/markdown',
      tags: ['yellow'],
      content: `# Design Studio Priorities\n- [x] Finalize Liquid Glass Clear vs Tinted contrast curves\n- [x] Ship Miller Columns & Quick Look in Finder\n- [ ] Review Safari Start Page & Privacy Report cards\n- [ ] Test \`sw_vers\` and \`neofetch\` output in Terminal`,
    },
    {
      name: 'Tahoe Field Trip.md',
      path: '/Users/nova/Documents/Notes/Tahoe Field Trip.md',
      parentPath: '/Users/nova/Documents/Notes',
      type: 'file',
      mimeType: 'text/markdown',
      content: `# Lake Tahoe Photography Notes\n\n1. **Emerald Bay Sunrise**: Best alpine water reflections between 6:15 AM and 7:00 AM.\n2. **Sand Harbor**: Crystal-clear turquoise granite boulders — inspiration for the macOS 27 default wallpaper.\n3. **Weather Check**: 72° and sunny in Cupertino; 58° crisp alpine air at South Lake Tahoe.`,
    },
    {
      name: 'index.html',
      path: '/Users/nova/Projects/nova-playground/index.html',
      parentPath: '/Users/nova/Projects/nova-playground',
      type: 'file',
      mimeType: 'text/html',
      content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif;
      background: linear-gradient(160deg, #0b2948 0%, #1968a8 55%, #67b8e8 100%);
      color: #ffffff;
    }
    .card {
      padding: 2.2rem 2.6rem;
      border-radius: 22px;
      background: rgba(255, 255, 255, 0.16);
      backdrop-filter: blur(28px) saturate(190%);
      -webkit-backdrop-filter: blur(28px) saturate(190%);
      border: 0.5px solid rgba(255, 255, 255, 0.45);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.32), inset 0 0.5px 0 rgba(255, 255, 255, 0.65);
      text-align: center;
      max-width: 380px;
    }
    h1 { margin: 0 0 0.5rem; font-size: 1.55rem; font-weight: 600; letter-spacing: -0.02em; }
    p { opacity: 0.88; line-height: 1.5; font-size: 0.92rem; margin: 0; }
    button {
      margin-top: 1.25rem;
      padding: 0.55rem 1.25rem;
      border-radius: 999px;
      border: 0.5px solid rgba(255, 255, 255, 0.4);
      background: #007AFF;
      color: white;
      font-size: 0.88rem;
      font-weight: 500;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>macOS Tahoe Liquid Glass</h1>
    <p>Live WebKit preview rendered directly from your Mac Virtual File System.</p>
    <button onclick="this.textContent = 'Specular Optics Verified ✓'">Inspect Material</button>
  </div>
</body>
</html>`,
    },
    {
      name: 'liquid-glass.ts',
      path: '/Users/nova/Projects/nova-playground/liquid-glass.ts',
      parentPath: '/Users/nova/Projects/nova-playground',
      type: 'file',
      mimeType: 'text/typescript',
      content: `// macOS 27 Quartz Liquid Glass Material Helper
export interface MaterialOptics {
  ior: number;
  blurRadius: number;
  variant: 'clear' | 'tinted';
}

export function computeFresnelHighlight(cosTheta: number, ior = 1.52): number {
  const r0 = Math.pow((1 - ior) / (1 + ior), 2);
  return r0 + (1 - r0) * Math.pow(1 - Math.max(0, cosTheta), 5);
}
`,
    },
    {
      name: 'Lake-Tahoe-Morning.svg',
      path: '/Users/nova/Pictures/Lake-Tahoe-Morning.svg',
      parentPath: '/Users/nova/Pictures',
      type: 'file',
      mimeType: 'image/svg+xml',
      content: makeLandscapePhotoSvg('tahoe'),
    },
    {
      name: 'Yosemite-Half-Dome.svg',
      path: '/Users/nova/Pictures/Yosemite-Half-Dome.svg',
      parentPath: '/Users/nova/Pictures',
      type: 'file',
      mimeType: 'image/svg+xml',
      content: makeLandscapePhotoSvg('yosemite'),
    },
    {
      name: 'Big-Sur-Coastline.svg',
      path: '/Users/nova/Pictures/Big-Sur-Coastline.svg',
      parentPath: '/Users/nova/Pictures',
      type: 'file',
      mimeType: 'image/svg+xml',
      content: makeLandscapePhotoSvg('bigsur'),
    },
    {
      name: 'Sonoma-Vineyards.svg',
      path: '/Users/nova/Pictures/Sonoma-Vineyards.svg',
      parentPath: '/Users/nova/Pictures',
      type: 'file',
      mimeType: 'image/svg+xml',
      content: makeLandscapePhotoSvg('sonoma'),
    },
    {
      name: 'Lake Tahoe Dawn.nova-track',
      path: '/Users/nova/Music/Lake Tahoe Dawn.nova-track',
      parentPath: '/Users/nova/Music',
      type: 'file',
      mimeType: 'audio/x-nova-track',
      content: JSON.stringify({ trackId: 'neon-horizon', title: 'Lake Tahoe Dawn', artist: 'Cupertino Ensemble' }),
    },
    {
      name: 'Glass Meridian.nova-track',
      path: '/Users/nova/Music/Glass Meridian.nova-track',
      parentPath: '/Users/nova/Music',
      type: 'file',
      mimeType: 'audio/x-nova-track',
      content: JSON.stringify({ trackId: 'glass-meridian', title: 'Glass Meridian', artist: 'Aeroforms' }),
    },
    {
      name: 'Sierra Horizon.nova-track',
      path: '/Users/nova/Music/Sierra Horizon.nova-track',
      parentPath: '/Users/nova/Music',
      type: 'file',
      mimeType: 'audio/x-nova-track',
      content: JSON.stringify({ trackId: 'alpine-static', title: 'Sierra Horizon', artist: 'Boreal Field' }),
    },
  ];

  return nodes.map((item, idx) => ({
    ...item,
    id: `seed-${idx}-${item.name.replace(/\s+/g, '-').toLowerCase()}`,
    size: item.content.length,
    createdAt: now - (nodes.length - idx) * 60_000,
    updatedAt: now - (nodes.length - idx) * 30_000,
  }));
}
