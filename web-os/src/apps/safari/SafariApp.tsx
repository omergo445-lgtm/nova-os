import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  ExternalLink,
  FileCode,
  GitFork,
  Globe,
  Lock,
  MessageSquare,
  PanelLeft,
  Plus,
  RotateCw,
  Search,
  Share,
  Shield,
  Sparkles,
  Star,
  Triangle,
  X,
} from 'lucide-react';
import { useVfsStore } from '../../core/vfs/vfsStore';
import { useSettingsStore } from '../../core/theme/settingsStore';
import { useOsStore } from '../../core/os/osStore';

export interface SafariAppProps {
  initialUrl?: string;
}

interface BrowserTab {
  id: string;
  url: string;
  title: string;
  history: string[];
  historyIndex: number;
}

interface ReadingListItem {
  id: string;
  title: string;
  url: string;
  domain: string;
  excerpt: string;
  readTime: string;
}

interface WikiArticleData {
  title: string;
  subtitle: string;
  extract: string;
  sections: Array<{ heading: string; body: string }>;
  infobox: Array<{ label: string; value: string }>;
  thumbnailGradient?: string;
  isLive?: boolean;
}

interface HnStory {
  id: number;
  title: string;
  domain: string;
  url: string;
  points: number;
  author: string;
  timeAgo: string;
  category: 'top' | 'show' | 'ask';
  comments: Array<{ id: string; author: string; time: string; text: string }>;
}

const INITIAL_READING_LIST: ReadingListItem[] = [
  {
    id: 'rl-1',
    title: 'Introducing Liquid Glass Optics in macOS Tahoe 27',
    url: 'https://www.apple.com/macos/macos-27',
    domain: 'apple.com',
    excerpt: 'How real-time specular highlights, optical refraction, and adaptive tinting unify Apple platforms.',
    readTime: '4 min read',
  },
  {
    id: 'rl-2',
    title: 'Backdrop Filter & Specular Compositing in WebKit',
    url: 'https://webkit.org',
    domain: 'webkit.org',
    excerpt: 'Deep dive into GPU-accelerated multi-pass Gaussian blur and wide-gamut P3 vibrancy.',
    readTime: '6 min read',
  },
  {
    id: 'rl-3',
    title: 'History of Graphical User Interfaces & Aqua',
    url: 'https://en.wikipedia.org/wiki/MacOS',
    domain: 'en.wikipedia.org',
    excerpt: 'From classic Macintosh System 1 and NeXTSTEP to Aqua and macOS Tahoe.',
    readTime: '8 min read',
  },
];

const OFFLINE_WIKI_ARTICLES: Record<string, WikiArticleData> = {
  macos: {
    title: 'macOS',
    subtitle: 'Unix-based graphical operating system developed by Apple Inc.',
    extract:
      'macOS is a proprietary graphical operating system developed and marketed by Apple Inc. since 2001. It is the primary operating system for Apple’s Mac computers and the second most widely used desktop OS globally after Microsoft Windows.',
    infobox: [
      { label: 'Developer', value: 'Apple Inc.' },
      { label: 'OS family', value: 'Unix (BSD / Darwin)' },
      { label: 'Latest release', value: 'macOS Tahoe 27.0' },
      { label: 'Platforms', value: 'Apple silicon (ARM64)' },
      { label: 'Kernel type', value: 'Hybrid (XNU)' },
      { label: 'Graphical UI', value: 'Aqua • Liquid Glass' },
    ],
    sections: [
      {
        heading: 'Architecture & Darwin Foundation',
        body: 'At the core of macOS lies Darwin, a POSIX-compliant open-source Unix operating system built atop the XNU hybrid kernel, combining Mach microkernel primitives with FreeBSD system services and I/O Kit device drivers.',
      },
      {
        heading: 'Liquid Glass Design Language',
        body: 'Introduced with the Tahoe generation, Liquid Glass brings physical optical properties—real-time Gaussian refraction, specular edge highlights, and context-aware wallpaper luminance adaptation—to toolbars, sidebars, controls, and the Dock while maintaining crisp SF Pro typography.',
      },
      {
        heading: 'Apple Silicon Transition',
        body: 'Beginning in 2020 and culminating in the M-series architecture (through M5 Max), macOS runs natively on custom ARM64 system-on-chips featuring unified high-bandwidth memory, Neural Engine accelerators, and hardware-ray-traced Metal graphics.',
      },
    ],
  },
  webkit: {
    title: 'WebKit',
    subtitle: 'Open-source browser engine developed by Apple and contributors',
    extract:
      'WebKit is a browser engine developed by Apple and primarily used in its Safari web browser, as well as all browsers on iOS and iPadOS. WebKit includes the WebCore layout engine and JavaScriptCore multi-tier JIT engine.',
    infobox: [
      { label: 'Maintainer', value: 'Apple Inc.' },
      { label: 'Written in', value: 'C++, Swift' },
      { label: 'JS Engine', value: 'JavaScriptCore (FTL JIT)' },
      { label: 'License', value: 'BSD / LGPLv2.1' },
    ],
    sections: [
      {
        heading: 'Performance & Energy Efficiency',
        body: 'WebKit is engineered specifically for coherent memory sharing with Quartz Compositor and Core Animation on Apple silicon, delivering 120Hz ProMotion scrolling and sub-millisecond CSS backdrop-filter compositing.',
      },
      {
        heading: 'Intelligent Tracking Prevention',
        body: 'Safari and WebKit pioneered on-device machine learning anti-tracking defenses, partitioning third-party storage and stripping cross-site tracking parameters automatically.',
      },
    ],
  },
  'lake tahoe': {
    title: 'Lake Tahoe',
    subtitle: 'Large freshwater alpine lake in the Sierra Nevada',
    extract:
      'Lake Tahoe is a large freshwater lake in the Sierra Nevada of the United States, straddling the border of California and Nevada at an elevation of 6,225 ft (1,897 m). Known for the clarity of its cobalt-blue water and panoramic mountain peaks, it inspired Apple’s macOS Tahoe aesthetic.',
    infobox: [
      { label: 'Location', value: 'California / Nevada, US' },
      { label: 'Max. depth', value: '1,645 ft (501 m)' },
      { label: 'Surface elevation', value: '6,225 ft (1,897 m)' },
      { label: 'Water clarity', value: '70+ ft visibility' },
    ],
    sections: [
      {
        heading: 'Geography & Clarity',
        body: 'Lake Tahoe is the largest alpine lake in North America and the second deepest lake in the United States after Crater Lake. Nearly 99.994% pure in pristine inflows, its waters reflect surrounding granite ridges like a natural optical lens.',
      },
      {
        heading: 'Cultural Namesake',
        body: 'Continuing Apple’s California landmark naming tradition—following Big Sur, Monterey, Ventura, Sonoma, and Sequoia—Lake Tahoe lends its crystal refraction motif to the Liquid Glass interface.',
      },
    ],
  },
  'apple silicon': {
    title: 'Apple silicon',
    subtitle: 'System on a chip (SoC) processors designed by Apple Inc.',
    extract:
      'Apple silicon is a series of system on a chip (SoC) and system in a package (SiP) processors designed by Apple Inc., mainly using the ARM architecture. It forms the basis of Mac, iPhone, iPad, Apple Watch, and Apple Vision Pro hardware.',
    infobox: [
      { label: 'Designer', value: 'Apple Inc.' },
      { label: 'ISA', value: 'ARMv9-A (64-bit)' },
      { label: 'Flagship Mac SoC', value: 'Apple M5 Max' },
      { label: 'Memory', value: 'Unified LPDDR5X' },
    ],
    sections: [
      {
        heading: 'Unified Memory Architecture',
        body: 'Unlike traditional PC architectures that copy textures and tensors over PCIe between CPU RAM and discrete GPU VRAM, Apple silicon shares a single low-latency memory pool across CPU, GPU, Media Engine, and Neural Engine.',
      },
    ],
  },
};

const INITIAL_HN_STORIES: HnStory[] = [
  {
    id: 1,
    title: 'Safari 27 and WebKit introduce hardware-accelerated Liquid Glass CSS primitives',
    domain: 'webkit.org',
    url: 'https://webkit.org',
    points: 642,
    author: 'darin_adler',
    timeAgo: '2 hours ago',
    category: 'top',
    comments: [
      {
        id: 'c1',
        author: 'quartz_dev',
        time: '1 hour ago',
        text: 'The specular inner-border compositing at 120Hz ProMotion uses almost zero extra GPU power on M-series chips because it piggybacks on the tile shader pass.',
      },
      {
        id: 'c2',
        author: 'css_enthusiast',
        time: '48 minutes ago',
        text: 'Having adaptive luminance tokens exposed cleanly while respecting prefers-reduced-transparency is the right engineering tradeoff.',
      },
    ],
  },
  {
    id: 2,
    title: 'macOS Tahoe 27: Architecture of the Unified Glass Window Server',
    domain: 'apple.com',
    url: 'https://www.apple.com/macos/macos-27',
    points: 518,
    author: 'cfederighi_fan',
    timeAgo: '3 hours ago',
    category: 'top',
    comments: [
      {
        id: 'c3',
        author: 'nextstep_vet',
        time: '2 hours ago',
        text: 'What stands out most is how readable 13px SF Pro stays over complex alpine wallpapers thanks to dynamic backdrop saturation clamping.',
      },
    ],
  },
  {
    id: 3,
    title: 'Show HN: Local VFS HTML Live Playground running directly inside Safari',
    domain: 'vfs://local',
    url: 'vfs:///Users/nova/Projects/nova-playground/index.html',
    points: 289,
    author: 'mac_builder',
    timeAgo: '4 hours ago',
    category: 'show',
    comments: [
      {
        id: 'c4',
        author: 'sandboxed',
        time: '3 hours ago',
        text: 'Zero X-Frame-Options issues and instant live-reload whenever you edit the file in TextEdit. Super clean!',
      },
    ],
  },
  {
    id: 4,
    title: 'Swift 6.2 Strict Concurrency: Lessons from rewriting a 400k LOC macOS app',
    domain: 'github.com/apple/swift',
    url: 'https://github.com/apple/swift',
    points: 374,
    author: 'lattner_notes',
    timeAgo: '5 hours ago',
    category: 'top',
    comments: [
      {
        id: 'c5',
        author: 'actor_isolation',
        time: '4 hours ago',
        text: 'MainActor-by-default for UI modules eliminated 90% of the annotation noise we had in early Swift 6.0 migrations.',
      },
    ],
  },
  {
    id: 5,
    title: 'Ask HN: Favorite native macOS utilities in 2026?',
    domain: 'news.ycombinator.com',
    url: 'https://news.ycombinator.com',
    points: 215,
    author: 'tahoe_hiker',
    timeAgo: '6 hours ago',
    category: 'ask',
    comments: [
      {
        id: 'c6',
        author: 'menubar_minimalist',
        time: '5 hours ago',
        text: 'Built-in Window Tiling on the green zoom button plus Spotlight Quick Actions honestly replaced three third-party apps for me.',
      },
    ],
  },
  {
    id: 6,
    title: 'Lake Tahoe clarity reaches highest winter reading in four decades',
    domain: 'en.wikipedia.org',
    url: 'https://en.wikipedia.org/wiki/Lake_Tahoe',
    points: 198,
    author: 'sierra_limnology',
    timeAgo: '8 hours ago',
    category: 'top',
    comments: [
      {
        id: 'c7',
        author: 'alpine_skier',
        time: '7 hours ago',
        text: 'Fine sediment reduction and watershed restoration work around Emerald Bay have paid off.',
      },
    ],
  },
];

const FALLBACK_PLAYGROUND_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif;
      background: linear-gradient(135deg, #0c2340 0%, #1d4ed8 50%, #38bdf8 100%);
      color: #ffffff;
    }
    .glass-card {
      padding: 32px 36px;
      border-radius: 22px;
      background: rgba(255, 255, 255, 0.16);
      backdrop-filter: blur(28px) saturate(190%);
      -webkit-backdrop-filter: blur(28px) saturate(190%);
      border: 0.5px solid rgba(255, 255, 255, 0.45);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.55);
      text-align: center;
      max-width: 400px;
    }
    .badge {
      display: inline-block;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.2);
      margin-bottom: 12px;
    }
    h1 { margin: 0 0 8px; font-size: 24px; font-weight: 600; letter-spacing: -0.02em; }
    p { margin: 0 0 20px; font-size: 13.5px; line-height: 1.55; opacity: 0.9; }
    button {
      padding: 9px 18px;
      border-radius: 999px;
      border: none;
      background: #007AFF;
      color: #fff;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(0, 122, 255, 0.45);
    }
    button:active { transform: scale(0.97); }
  </style>
</head>
<body>
  <div class="glass-card">
    <div class="badge">VFS Local Sandbox</div>
    <h1>macOS 27 Web Playground</h1>
    <p>Rendered directly from the Virtual File System inside Safari without external iframe errors.</p>
    <button onclick="this.textContent = 'Specular Glass Active ✓'">Trigger Interaction</button>
  </div>
</body>
</html>`;

function normalizeInputToUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'favorites://start';
  if (trimmed.startsWith('/Users/') || trimmed.startsWith('/')) {
    return `vfs://${trimmed}`;
  }
  if (
    trimmed.startsWith('favorites://') ||
    trimmed.startsWith('vfs://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://')
  ) {
    return trimmed;
  }
  const lower = trimmed.toLowerCase();
  if (lower === 'start' || lower === 'favorites') return 'favorites://start';
  if (lower.startsWith('apple.com')) return `https://www.${trimmed}`;
  if (
    lower.startsWith('webkit.org') ||
    lower.startsWith('news.ycombinator.com') ||
    lower.startsWith('github.com') ||
    lower.startsWith('en.wikipedia.org') ||
    lower.startsWith('wikipedia.org')
  ) {
    return `https://${trimmed}`;
  }
  if (/^[a-z0-9-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(trimmed)}`;
}

function getDisplayDomain(url: string): string {
  if (url === 'favorites://start') return 'Start Page';
  if (url.startsWith('vfs://')) {
    const path = url.replace(/^vfs:\/\//, '');
    return `vfs://${path}`;
  }
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function getTitleForUrl(url: string): string {
  if (url === 'favorites://start') return 'Start Page';
  if (url.includes('apple.com')) return 'macOS Tahoe 27 - Apple';
  if (url.includes('webkit.org')) return 'WebKit — Liquid Glass Optical Engine';
  if (url.includes('news.ycombinator.com')) return 'Hacker News';
  if (url.includes('github.com')) return 'apple/swift: The Swift Programming Language';
  if (url.includes('wikipedia.org')) {
    const parts = url.split('/wiki/');
    const slug = parts[1] ? decodeURIComponent(parts[1]).replace(/_/g, ' ') : 'macOS';
    return `${slug} — Wikipedia`;
  }
  if (url.startsWith('vfs://')) {
    const clean = url.replace(/^vfs:\/\//, '');
    const base = clean.split('/').pop() || 'index.html';
    return `${base} — Local VFS`;
  }
  return getDisplayDomain(url);
}

export const SafariApp: React.FC<SafariAppProps> = ({ initialUrl }) => {
  const theme = useSettingsStore((s) => s.theme);
  const isLight = theme === 'light';

  const vfsNodes = useVfsStore((s) => s.nodes);
  const readFile = useVfsStore((s) => s.readFile);
  const copyToClipboard = useOsStore((s) => s.copyToClipboard);

  const resolvedStart = useMemo(
    () => (initialUrl ? normalizeInputToUrl(initialUrl) : 'favorites://start'),
    [initialUrl]
  );

  const [tabs, setTabs] = useState<BrowserTab[]>(() => [
    {
      id: 'tab-1',
      url: resolvedStart,
      title: getTitleForUrl(resolvedStart),
      history: [resolvedStart],
      historyIndex: 0,
    },
  ]);
  const [activeTabId, setActiveTabId] = useState<string>('tab-1');
  const [addressFocused, setAddressFocused] = useState(false);
  const [addressInput, setAddressInput] = useState(resolvedStart === 'favorites://start' ? '' : resolvedStart);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarSection, setSidebarSection] = useState<'bookmarks' | 'reading'>('bookmarks');
  const [privacyPopoverOpen, setPrivacyPopoverOpen] = useState(false);
  const [sharePopoverOpen, setSharePopoverOpen] = useState(false);
  const [isReloading, setIsReloading] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [readingList, setReadingList] = useState<ReadingListItem[]>(INITIAL_READING_LIST);

  // Interactive page states
  const [appleGlassBlur, setAppleGlassBlur] = useState(28);
  const [appleGlassSpec, setAppleGlassSpec] = useState(65);
  const [appleTab, setAppleTab] = useState<'overview' | 'glass' | 'silicon'>('overview');

  const [wkBlur, setWkBlur] = useState(26);
  const [wkSaturate, setWkSaturate] = useState(190);
  const [wkTint, setWkTint] = useState<'clear' | 'tinted'>('clear');
  const [copiedCss, setCopiedCss] = useState(false);

  const [hnStories, setHnStories] = useState<HnStory[]>(INITIAL_HN_STORIES);
  const [hnFilter, setHnFilter] = useState<'top' | 'show' | 'ask'>('top');
  const [upvotedIds, setUpvotedIds] = useState<Record<number, boolean>>({});
  const [expandedStoryId, setExpandedStoryId] = useState<number | null>(1);
  const [hnCommentDraft, setHnCommentDraft] = useState('');

  const [wikiSearchInput, setWikiSearchInput] = useState('');
  const [wikiArticle, setWikiArticle] = useState<WikiArticleData>(OFFLINE_WIKI_ARTICLES.macos);
  const [wikiLoading, setWikiLoading] = useState(false);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId]
  );

  // Keep address bar synced when active tab changes
  useEffect(() => {
    if (!addressFocused) {
      setAddressInput(activeTab.url === 'favorites://start' ? '' : activeTab.url);
    }
  }, [activeTab.url, addressFocused]);

  const navigateTo = (rawTarget: string) => {
    const nextUrl = normalizeInputToUrl(rawTarget);
    const nextTitle = getTitleForUrl(nextUrl);
    setPrivacyPopoverOpen(false);
    setSharePopoverOpen(false);

    setTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== activeTab.id) return tab;
        const sliced = tab.history.slice(0, tab.historyIndex + 1);
        const nextHistory = sliced[sliced.length - 1] === nextUrl ? sliced : [...sliced, nextUrl];
        return {
          ...tab,
          url: nextUrl,
          title: nextTitle,
          history: nextHistory,
          historyIndex: nextHistory.length - 1,
        };
      })
    );
    setAddressInput(nextUrl === 'favorites://start' ? '' : nextUrl);
    setAddressFocused(false);
  };

  const goBack = () => {
    if (activeTab.historyIndex <= 0) return;
    const nextIdx = activeTab.historyIndex - 1;
    const nextUrl = activeTab.history[nextIdx];
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? { ...t, url: nextUrl, title: getTitleForUrl(nextUrl), historyIndex: nextIdx }
          : t
      )
    );
  };

  const goForward = () => {
    if (activeTab.historyIndex >= activeTab.history.length - 1) return;
    const nextIdx = activeTab.historyIndex + 1;
    const nextUrl = activeTab.history[nextIdx];
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? { ...t, url: nextUrl, title: getTitleForUrl(nextUrl), historyIndex: nextIdx }
          : t
      )
    );
  };

  const handleReload = () => {
    setIsReloading(true);
    setReloadNonce((n) => n + 1);
    window.setTimeout(() => setIsReloading(false), 380);
  };

  const createNewTab = (targetUrl = 'favorites://start') => {
    const id = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const normalized = normalizeInputToUrl(targetUrl);
    const newTab: BrowserTab = {
      id,
      url: normalized,
      title: getTitleForUrl(normalized),
      history: [normalized],
      historyIndex: 0,
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(id);
  };

  const closeTabById = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (tabs.length === 1) {
      navigateTo('favorites://start');
      return;
    }
    const idx = tabs.findIndex((t) => t.id === id);
    const remaining = tabs.filter((t) => t.id !== id);
    setTabs(remaining);
    if (activeTabId === id) {
      const nextActive = remaining[Math.max(0, idx - 1)] ?? remaining[0];
      setActiveTabId(nextActive.id);
    }
  };

  const addCurrentToReadingList = () => {
    if (activeTab.url === 'favorites://start') return;
    const exists = readingList.some((r) => r.url === activeTab.url);
    if (!exists) {
      setReadingList((prev) => [
        {
          id: `rl-${Date.now()}`,
          title: activeTab.title,
          url: activeTab.url,
          domain: getDisplayDomain(activeTab.url),
          excerpt: `Saved from ${getDisplayDomain(activeTab.url)} for offline reading in Safari.`,
          readTime: '3 min read',
        },
        ...prev,
      ]);
    }
    setSharePopoverOpen(false);
    setSidebarSection('reading');
    setSidebarOpen(true);
  };

  // Fetch Wikipedia live summary if on wikipedia route, with rich offline fallback
  useEffect(() => {
    if (!activeTab.url.includes('wikipedia.org')) return;
    const parts = activeTab.url.split('/wiki/');
    const rawSlug = parts[1] ? decodeURIComponent(parts[1]).replace(/_/g, ' ') : 'macOS';
    const key = rawSlug.trim().toLowerCase();

    const fallbackMatch =
      OFFLINE_WIKI_ARTICLES[key] ??
      Object.entries(OFFLINE_WIKI_ARTICLES).find(([k]) => key.includes(k) || k.includes(key))?.[1];

    const defaultFallback: WikiArticleData = fallbackMatch ?? {
      title: rawSlug,
      subtitle: 'Encyclopedia article — Offline Knowledge Cache',
      extract: `${rawSlug} is a notable topic in computing, design, and modern science. Safari renders Wikipedia articles natively with clean typography, structured infoboxes, and distraction-free Reader styling.`,
      infobox: [
        { label: 'Topic', value: rawSlug },
        { label: 'Source', value: 'Wikipedia Encyclopedia' },
        { label: 'Format', value: 'Safari Native Reader' },
      ],
      sections: [
        {
          heading: 'Overview',
          body: `In modern computing ecosystems such as macOS Tahoe 27, ${rawSlug} plays an important role in shaping responsive interfaces, open standards, and user-centric workflows.`,
        },
        {
          heading: 'See Also',
          body: 'Explore related articles including macOS, WebKit, Apple silicon, and Lake Tahoe using the topic bar above.',
        },
      ],
    };

    setWikiArticle(defaultFallback);

    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2400);

    setWikiLoading(true);
    fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        rawSlug.replace(/\s+/g, '_')
      )}`,
      { signal: controller.signal }
    )
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('not ok'))))
      .then((data: { title?: string; description?: string; extract?: string }) => {
        if (cancelled || !data.extract) return;
        setWikiArticle({
          title: data.title || rawSlug,
          subtitle: data.description || defaultFallback.subtitle,
          extract: data.extract,
          infobox: defaultFallback.infobox,
          sections: defaultFallback.sections,
          isLive: true,
        });
      })
      .catch(() => {
        // Offline or sandboxed environment: keep seamless fallback article without console noise
      })
      .finally(() => {
        window.clearTimeout(timer);
        if (!cancelled) setWikiLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [activeTab.url, reloadNonce]);

  const htmlVfsFiles = useMemo(
    () =>
      vfsNodes.filter(
        (n) => !n.trashed && n.type === 'file' && (n.name.endsWith('.html') || n.mimeType === 'text/html')
      ),
    [vfsNodes]
  );

  const activeVfsHtml = useMemo(() => {
    if (!activeTab.url.startsWith('vfs://')) return FALLBACK_PLAYGROUND_HTML;
    const targetPath = activeTab.url.replace(/^vfs:\/\//, '') || '/Users/nova/Projects/nova-playground/index.html';
    const direct = readFile(targetPath);
    if (direct) return direct;
    if (htmlVfsFiles.length > 0) return htmlVfsFiles[0].content;
    return FALLBACK_PLAYGROUND_HTML;
  }, [activeTab.url, readFile, htmlVfsFiles, reloadNonce]);

  const toggleUpvote = (storyId: number) => {
    const already = !!upvotedIds[storyId];
    setUpvotedIds((prev) => ({ ...prev, [storyId]: !already }));
    setHnStories((prev) =>
      prev.map((s) => (s.id === storyId ? { ...s, points: s.points + (already ? -1 : 1) } : s))
    );
  };

  const submitHnComment = (storyId: number) => {
    const text = hnCommentDraft.trim();
    if (!text) return;
    setHnStories((prev) =>
      prev.map((s) =>
        s.id === storyId
          ? {
              ...s,
              comments: [
                ...s.comments,
                { id: `c-${Date.now()}`, author: 'mac_user', time: 'just now', text },
              ],
            }
          : s
      )
    );
    setHnCommentDraft('');
  };

  const renderPageBody = () => {
    const url = activeTab.url;

    // 1. SAFARI START PAGE
    if (url === 'favorites://start') {
      const favorites = [
        {
          id: 'fav-apple',
          label: 'Apple',
          url: 'https://www.apple.com/macos/macos-27',
          bg: 'linear-gradient(180deg, #2C2C2E 0%, #141416 100%)',
          icon: (
            <svg viewBox="0 0 24 24" className="w-7 h-7 fill-white">
              <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
            </svg>
          ),
        },
        {
          id: 'fav-wiki',
          label: 'Wikipedia',
          url: 'https://en.wikipedia.org/wiki/MacOS',
          bg: 'linear-gradient(180deg, #FFFFFF 0%, #EAEAEF 100%)',
          icon: <span className="font-serif text-[26px] font-bold text-[#1C1C1E] tracking-tighter">W</span>,
        },
        {
          id: 'fav-hn',
          label: 'Hacker News',
          url: 'https://news.ycombinator.com',
          bg: 'linear-gradient(180deg, #FF7A1A 0%, #FF5500 100%)',
          icon: (
            <span className="font-sans text-[24px] font-bold text-white border border-white/80 w-8 h-8 flex items-center justify-center rounded-[4px]">
              Y
            </span>
          ),
        },
        {
          id: 'fav-gh',
          label: 'GitHub',
          url: 'https://github.com/apple/swift',
          bg: 'linear-gradient(180deg, #24292F 0%, #0D1117 100%)',
          icon: (
            <svg viewBox="0 0 24 24" className="w-7 h-7 fill-white">
              <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.09 3.29 9.4 7.86 10.92.58.11.79-.25.79-.56v-2.02c-3.2.7-3.87-1.39-3.87-1.39-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.7 5.39-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
            </svg>
          ),
        },
        {
          id: 'fav-webkit',
          label: 'WebKit',
          url: 'https://webkit.org',
          bg: 'linear-gradient(180deg, #32ADE6 0%, #007AFF 100%)',
          icon: <Compass className="w-7 h-7 text-white" strokeWidth={2} />,
        },
        {
          id: 'fav-vfs',
          label: 'VFS Playground',
          url: 'vfs:///Users/nova/Projects/nova-playground/index.html',
          bg: 'linear-gradient(180deg, #6366F1 0%, #4338CA 100%)',
          icon: <FileCode className="w-7 h-7 text-white" strokeWidth={2} />,
        },
      ];

      return (
        <div
          className="h-full overflow-y-auto px-8 py-9"
          style={{
            background: isLight
              ? 'radial-gradient(circle at 20% 15%, rgba(56, 189, 248, 0.24), transparent 52%), radial-gradient(circle at 82% 24%, rgba(99, 102, 241, 0.18), transparent 55%), linear-gradient(180deg, #E8F0FA 0%, #F4F6FA 100%)'
              : 'radial-gradient(circle at 22% 14%, rgba(14, 165, 233, 0.26), transparent 52%), radial-gradient(circle at 80% 25%, rgba(99, 102, 241, 0.22), transparent 54%), linear-gradient(180deg, #0D192B 0%, #111624 100%)',
          }}
        >
          <div className="max-w-[740px] mx-auto space-y-8">
            {/* Favorites Grid */}
            <section>
              <h2 className="text-[18px] font-semibold tracking-tight mb-4 opacity-90">Favorites</h2>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-4">
                {favorites.map((fav) => (
                  <button
                    key={fav.id}
                    type="button"
                    onClick={() => navigateTo(fav.url)}
                    className="group flex flex-col items-center gap-2 p-2 rounded-2xl transition hover:scale-[1.03] active:scale-[0.97]"
                  >
                    <div
                      className="w-[60px] h-[60px] rounded-[15px] flex items-center justify-center shadow-[0_8px_20px_rgba(0,0,0,0.22),inset_0_1px_0_rgba(255,255,255,0.35)] transition group-hover:shadow-[0_12px_26px_rgba(0,0,0,0.3)]"
                      style={{ background: fav.bg }}
                    >
                      {fav.icon}
                    </div>
                    <span className="text-[12px] font-medium opacity-90 text-center leading-tight">
                      {fav.label}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* Privacy Report Glass Card */}
            <section>
              <h2 className="text-[18px] font-semibold tracking-tight mb-3 opacity-90">Privacy Report</h2>
              <div
                onClick={() => setPrivacyPopoverOpen(true)}
                className={`cursor-pointer rounded-[16px] p-4 flex items-center gap-4 border backdrop-blur-2xl transition ${
                  isLight
                    ? 'bg-white/65 hover:bg-white/80 border-black/8 shadow-[0_8px_28px_rgba(15,23,42,0.06)]'
                    : 'bg-white/[0.08] hover:bg-white/[0.12] border-white/15 shadow-[0_10px_30px_rgba(0,0,0,0.28)]'
                }`}
              >
                <div className="w-11 h-11 rounded-[12px] bg-gradient-to-br from-[#34C759] to-[#0A84FF] flex items-center justify-center text-white shrink-0 shadow-sm">
                  <Shield size={22} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[20px] font-semibold tabular-nums">0</span>
                    <span className="text-[13px] font-medium opacity-90">
                      Trackers prevented from profiling you on active pages
                    </span>
                  </div>
                  <p className="text-[12px] opacity-65 mt-0.5 leading-snug">
                    Intelligent Tracking Prevention hides your IP address from known cross-site trackers and isolates third-party cookies automatically.
                  </p>
                </div>
              </div>
            </section>

            {/* Reading List */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[18px] font-semibold tracking-tight opacity-90">Reading List</h2>
                <span className="text-[12px] opacity-55">{readingList.length} articles</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {readingList.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.url)}
                    className={`text-left rounded-[15px] p-4 border backdrop-blur-xl transition flex flex-col justify-between gap-2 ${
                      isLight
                        ? 'bg-white/65 hover:bg-white/85 border-black/8 shadow-sm'
                        : 'bg-white/[0.07] hover:bg-white/[0.12] border-white/14'
                    }`}
                  >
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#007AFF] mb-1">
                        {item.domain}
                      </div>
                      <div className="text-[13.5px] font-semibold leading-snug mb-1.5 line-clamp-2">
                        {item.title}
                      </div>
                      <p className="text-[12px] opacity-65 line-clamp-2 leading-relaxed">{item.excerpt}</p>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] opacity-50 pt-1">
                      <Clock size={11} />
                      <span>{item.readTime}</span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>
        </div>
      );
    }

    // 2. APPLE.COM/MACOS/MACOS-27 SHOWCASE PAGE
    if (url.includes('apple.com')) {
      return (
        <div className="h-full overflow-y-auto bg-[#000000] text-[#F5F5F7] nova-selectable">
          {/* Global Apple Nav */}
          <nav className="h-11 bg-[#161617]/90 backdrop-blur-xl border-b border-white/10 px-6 flex items-center justify-center gap-7 text-[12px] text-white/80 sticky top-0 z-20">
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-white shrink-0" aria-label="Apple">
              <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
            </svg>
            <span>Store</span>
            <span className="text-white font-medium">Mac</span>
            <span>iPad</span>
            <span>iPhone</span>
            <span>Watch</span>
            <span>Vision</span>
            <span>AirPods</span>
            <span>Support</span>
          </nav>

          {/* Sticky Local Product Bar */}
          <div className="h-12 bg-[#1D1D1F]/80 backdrop-blur-2xl border-b border-white/10 px-6 flex items-center justify-between max-w-5xl mx-auto">
            <span className="text-[17px] font-semibold tracking-tight">macOS Tahoe 27</span>
            <div className="flex items-center gap-4 text-[12px]">
              <button
                type="button"
                onClick={() => setAppleTab('overview')}
                className={appleTab === 'overview' ? 'text-white font-medium' : 'text-white/60 hover:text-white'}
              >
                Overview
              </button>
              <button
                type="button"
                onClick={() => setAppleTab('glass')}
                className={appleTab === 'glass' ? 'text-white font-medium' : 'text-white/60 hover:text-white'}
              >
                Liquid Glass
              </button>
              <button
                type="button"
                onClick={() => setAppleTab('silicon')}
                className={appleTab === 'silicon' ? 'text-white font-medium' : 'text-white/60 hover:text-white'}
              >
                Apple Silicon
              </button>
              <button
                type="button"
                onClick={() => navigateTo('https://webkit.org')}
                className="px-3 py-1 rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white font-medium transition"
              >
                Try WebKit Lab
              </button>
            </div>
          </div>

          {/* Hero Section */}
          <div
            className="px-6 py-14 text-center relative overflow-hidden"
            style={{
              background:
                'radial-gradient(circle at 50% 25%, rgba(56, 189, 248, 0.35), rgba(29, 78, 216, 0.16) 45%, #000000 80%)',
            }}
          >
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-white/20 bg-white/10 backdrop-blur-md text-[11px] font-medium text-sky-300 mb-4">
              <Sparkles size={12} /> macOS 27 • Release 26A340
            </div>
            <h1 className="text-[44px] sm:text-[52px] font-semibold tracking-tight leading-[1.06] max-w-2xl mx-auto bg-gradient-to-b from-white via-white to-sky-200 bg-clip-text text-transparent">
              Pure Liquid Glass. Effortlessly Mac.
            </h1>
            <p className="text-[16px] text-white/75 max-w-xl mx-auto mt-4 leading-relaxed">
              Crafted with real-time optical refraction, edge-to-edge frameless menu bar clarity, and fluid superellipse icons inspired by the crystal waters of Lake Tahoe.
            </p>

            {/* Interactive Liquid Glass Demo Card */}
            <div className="max-w-2xl mx-auto mt-10 rounded-[24px] p-7 relative overflow-hidden border border-white/20"
              style={{
                background:
                  'linear-gradient(135deg, #0ea5e9 0%, #2563eb 45%, #7c3aed 100%)',
              }}
            >
              <div
                className="rounded-[18px] p-6 text-left transition-all"
                style={{
                  background: `rgba(255, 255, 255, ${0.14 + appleGlassSpec / 450})`,
                  backdropFilter: `blur(${appleGlassBlur}px) saturate(195%)`,
                  WebkitBackdropFilter: `blur(${appleGlassBlur}px) saturate(195%)`,
                  border: `0.5px solid rgba(255, 255, 255, ${appleGlassSpec / 100})`,
                  boxShadow: `0 20px 50px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,${appleGlassSpec / 100})`,
                }}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[12px] uppercase tracking-wider font-semibold text-white/90">
                    Interactive Material Lens
                  </span>
                  <span className="text-[12px] font-mono text-white/80">
                    {appleGlassBlur}px Gaussian • {appleGlassSpec}% Specular
                  </span>
                </div>
                <p className="text-[14px] text-white/95 leading-relaxed mb-5">
                  Adjust the optical refraction sliders below to inspect how macOS Tahoe 27 dynamically bends light while keeping SF Pro typography razor-sharp.
                </p>
                <div className="grid grid-cols-2 gap-4 text-[12px]">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-white/80 font-medium">Refraction Blur ({appleGlassBlur}px)</span>
                    <input
                      type="range"
                      min={6}
                      max={48}
                      value={appleGlassBlur}
                      onChange={(e) => setAppleGlassBlur(Number(e.target.value))}
                      className="accent-white cursor-pointer"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-white/80 font-medium">Specular Rim ({appleGlassSpec}%)</span>
                    <input
                      type="range"
                      min={15}
                      max={95}
                      value={appleGlassSpec}
                      onChange={(e) => setAppleGlassSpec(Number(e.target.value))}
                      className="accent-white cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Bento Highlights */}
          <div className="max-w-4xl mx-auto px-6 pb-16 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-[20px] bg-[#161617] border border-white/10 p-5">
              <div className="text-[#2997FF] text-[12px] font-semibold mb-1">Unified Chrome</div>
              <h3 className="text-[17px] font-semibold mb-2">Floating Glass Sidebars</h3>
              <p className="text-[13px] text-white/65 leading-relaxed">
                Finder, Safari, Mail, Music, and Messages float above content with subtle 0.5px specular hairlines.
              </p>
            </div>
            <div className="rounded-[20px] bg-[#161617] border border-white/10 p-5">
              <div className="text-[#30D158] text-[12px] font-semibold mb-1">Privacy by Design</div>
              <h3 className="text-[17px] font-semibold mb-2">Safari 27 Protection</h3>
              <p className="text-[13px] text-white/65 leading-relaxed">
                Next-generation fingerprinting defense and isolated browsing sessions keep trackers at zero.
              </p>
            </div>
            <div className="rounded-[20px] bg-[#161617] border border-white/10 p-5">
              <div className="text-[#BF5AF2] text-[12px] font-semibold mb-1">M5 Max Architecture</div>
              <h3 className="text-[17px] font-semibold mb-2">120Hz Quartz Compositor</h3>
              <p className="text-[13px] text-white/65 leading-relaxed">
                Unified memory bandwidth powers desktop-wide multi-layer translucency with effortless battery life.
              </p>
            </div>
          </div>
        </div>
      );
    }

    // 3. WEBKIT.ORG LIQUID GLASS CSS DEMO
    if (url.includes('webkit.org')) {
      const cssSnippet = `.liquid-glass-surface {\n  background: rgba(255, 255, 255, ${
        wkTint === 'clear' ? '0.14' : '0.32'
      });\n  backdrop-filter: blur(${wkBlur}px) saturate(${wkSaturate}%);\n  -webkit-backdrop-filter: blur(${wkBlur}px) saturate(${wkSaturate}%);\n  border: 0.5px solid rgba(255, 255, 255, 0.42);\n  border-radius: 16px;\n  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.55), 0 18px 42px rgba(0, 0, 0, 0.24);\n}`;

      return (
        <div
          className={`h-full overflow-y-auto nova-selectable ${
            isLight ? 'bg-[#F5F7FA] text-[#1D1D1F]' : 'bg-[#0F141F] text-[#F5F5F7]'
          }`}
        >
          <header className="px-8 py-5 border-b border-current/10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[10px] bg-gradient-to-br from-[#32ADE6] to-[#007AFF] flex items-center justify-center text-white shadow">
                <Compass size={20} />
              </div>
              <div>
                <div className="font-semibold text-[16px] leading-tight">WebKit Open Source Project</div>
                <div className="text-[11.5px] opacity-60">Liquid Glass CSS Compositor Playground</div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-[12px]">
              <button
                type="button"
                onClick={() => setWkTint('clear')}
                className={`px-3 py-1 rounded-lg font-medium transition ${
                  wkTint === 'clear' ? 'bg-[#007AFF] text-white' : 'bg-current/10'
                }`}
              >
                Clear Glass
              </button>
              <button
                type="button"
                onClick={() => setWkTint('tinted')}
                className={`px-3 py-1 rounded-lg font-medium transition ${
                  wkTint === 'tinted' ? 'bg-[#007AFF] text-white' : 'bg-current/10'
                }`}
              >
                Tinted Glass
              </button>
            </div>
          </header>

          <div className="max-w-4xl mx-auto p-8 space-y-6">
            <div
              className="rounded-[22px] p-8 relative overflow-hidden shadow-lg"
              style={{
                background:
                  'radial-gradient(circle at 20% 20%, #38bdf8, transparent 45%), radial-gradient(circle at 80% 70%, #f43f5e, transparent 45%), linear-gradient(135deg, #1e3a8a, #312e81)',
              }}
            >
              <div
                className="max-w-md mx-auto p-6 text-white transition-all"
                style={{
                  background: wkTint === 'clear' ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.32)',
                  backdropFilter: `blur(${wkBlur}px) saturate(${wkSaturate}%)`,
                  WebkitBackdropFilter: `blur(${wkBlur}px) saturate(${wkSaturate}%)`,
                  border: '0.5px solid rgba(255,255,255,0.45)',
                  borderRadius: 16,
                  boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.55), 0 18px 42px rgba(0,0,0,0.28)',
                }}
              >
                <div className="text-[11px] uppercase tracking-wider font-semibold opacity-80 mb-1">
                  Live WebCore Layer
                </div>
                <div className="text-[20px] font-semibold mb-2">Backdrop Refraction Node</div>
                <p className="text-[13px] opacity-90 leading-relaxed">
                  Real-time multi-pass blur ({wkBlur}px) and vibrancy saturation ({wkSaturate}%) in{' '}
                  <strong>{wkTint === 'clear' ? 'Clear' : 'Tinted'}</strong> optical mode.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div
                className={`rounded-[16px] p-5 border space-y-4 ${
                  isLight ? 'bg-white border-black/10' : 'bg-white/[0.05] border-white/10'
                }`}
              >
                <h3 className="font-semibold text-[14px]">Optical Parameters</h3>
                <label className="block text-[12px] space-y-1">
                  <div className="flex justify-between">
                    <span>Blur Radius</span>
                    <span className="font-mono">{wkBlur}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    value={wkBlur}
                    onChange={(e) => setWkBlur(Number(e.target.value))}
                    className="w-full accent-[#007AFF]"
                  />
                </label>
                <label className="block text-[12px] space-y-1">
                  <div className="flex justify-between">
                    <span>Color Vibrancy Saturation</span>
                    <span className="font-mono">{wkSaturate}%</span>
                  </div>
                  <input
                    type="range"
                    min={100}
                    max={250}
                    value={wkSaturate}
                    onChange={(e) => setWkSaturate(Number(e.target.value))}
                    className="w-full accent-[#007AFF]"
                  />
                </label>
              </div>

              <div
                className={`rounded-[16px] p-5 border flex flex-col justify-between ${
                  isLight ? 'bg-[#1D1D1F] text-white border-black/10' : 'bg-black/40 border-white/10'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-mono opacity-65">liquid-glass.css</span>
                  <button
                    type="button"
                    onClick={() => {
                      copyToClipboard(cssSnippet, 'Safari WebKit Lab');
                      setCopiedCss(true);
                      window.setTimeout(() => setCopiedCss(false), 1600);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#007AFF] text-white text-[11px] font-medium"
                  >
                    {copiedCss ? <Check size={12} /> : <Copy size={12} />}
                    {copiedCss ? 'Copied' : 'Copy CSS'}
                  </button>
                </div>
                <pre className="text-[11.5px] font-mono leading-relaxed overflow-x-auto text-sky-300">
                  {cssSnippet}
                </pre>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // 4. HACKER NEWS READER
    if (url.includes('news.ycombinator.com')) {
      const visibleStories = hnStories.filter((s) => (hnFilter === 'top' ? true : s.category === hnFilter));
      return (
        <div
          className={`h-full overflow-y-auto nova-selectable ${
            isLight ? 'bg-[#F6F6EF] text-[#111111]' : 'bg-[#161618] text-[#E5E5EA]'
          }`}
        >
          <div className="max-w-4xl mx-auto my-3 rounded-[10px] overflow-hidden border border-current/10 shadow-sm">
            {/* Authentic #FF6600 Header */}
            <header className="bg-[#FF6600] text-black px-3.5 py-2 flex items-center justify-between text-[13px]">
              <div className="flex items-center gap-2.5">
                <span className="w-5 h-5 border border-white text-white font-bold flex items-center justify-center text-[12px]">
                  Y
                </span>
                <span className="font-bold">Hacker News</span>
                <div className="flex items-center gap-2 text-[12px] ml-1">
                  <button
                    type="button"
                    onClick={() => setHnFilter('top')}
                    className={hnFilter === 'top' ? 'font-bold underline' : 'hover:underline'}
                  >
                    top
                  </button>
                  <span>|</span>
                  <button
                    type="button"
                    onClick={() => setHnFilter('show')}
                    className={hnFilter === 'show' ? 'font-bold underline' : 'hover:underline'}
                  >
                    show
                  </button>
                  <span>|</span>
                  <button
                    type="button"
                    onClick={() => setHnFilter('ask')}
                    className={hnFilter === 'ask' ? 'font-bold underline' : 'hover:underline'}
                  >
                    ask
                  </button>
                </div>
              </div>
              <span className="text-[11.5px] font-medium">mac_user (1,420)</span>
            </header>

            <div className="divide-y divide-current/8">
              {visibleStories.map((story, index) => {
                const isExpanded = expandedStoryId === story.id;
                const upvoted = !!upvotedIds[story.id];
                return (
                  <div key={story.id} className="px-4 py-2.5 text-[13px]">
                    <div className="flex items-start gap-2.5">
                      <span className="w-5 text-right opacity-45 tabular-nums pt-0.5">{index + 1}.</span>
                      <button
                        type="button"
                        onClick={() => toggleUpvote(story.id)}
                        title="Upvote"
                        className={`pt-1 transition ${
                          upvoted ? 'text-[#FF6600]' : 'opacity-45 hover:opacity-90'
                        }`}
                      >
                        <Triangle size={10} fill={upvoted ? '#FF6600' : 'currentColor'} />
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="leading-snug">
                          <button
                            type="button"
                            onClick={() => {
                              if (story.url !== 'https://news.ycombinator.com') {
                                navigateTo(story.url);
                              } else {
                                setExpandedStoryId(isExpanded ? null : story.id);
                              }
                            }}
                            className="font-medium text-left hover:underline"
                          >
                            {story.title}
                          </button>{' '}
                          <span className="text-[11.5px] opacity-55">({story.domain})</span>
                        </div>
                        <div className="text-[11px] opacity-60 mt-0.5 flex items-center gap-2">
                          <span>{story.points} points</span>
                          <span>by {story.author}</span>
                          <span>{story.timeAgo}</span>
                          <span>|</span>
                          <button
                            type="button"
                            onClick={() => setExpandedStoryId(isExpanded ? null : story.id)}
                            className="hover:underline font-medium flex items-center gap-1"
                          >
                            <MessageSquare size={10} />
                            {story.comments.length} comments
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="mt-3 pl-3 border-l-2 border-[#FF6600]/60 space-y-2.5">
                            {story.comments.map((c) => (
                              <div key={c.id} className="text-[12px] leading-relaxed">
                                <div className="text-[11px] opacity-55 mb-0.5">
                                  <strong>{c.author}</strong> • {c.time}
                                </div>
                                <p className="opacity-90">{c.text}</p>
                              </div>
                            ))}
                            <div className="flex gap-2 pt-1">
                              <input
                                type="text"
                                value={hnCommentDraft}
                                onChange={(e) => setHnCommentDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') submitHnComment(story.id);
                                }}
                                placeholder="Add a comment…"
                                className="flex-1 px-2.5 py-1 rounded border border-current/20 bg-transparent text-[12px] outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => submitHnComment(story.id)}
                                className="px-3 py-1 rounded bg-[#FF6600] text-white text-[11.5px] font-medium"
                              >
                                Reply
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    // 5. GITHUB REPOSITORY VIEWER
    if (url.includes('github.com')) {
      const files = [
        { name: 'Sources/SwiftDriver', msg: 'Optimize arm64 incremental module builds', age: '2h ago' },
        { name: 'stdlib/public/Concurrency', msg: 'Refine MainActor isolation diagnostics', age: '5h ago' },
        { name: 'docs/macOS27-SDK.md', msg: 'Document Liquid Glass SwiftUI modifiers', age: 'Yesterday' },
        { name: 'CMakeLists.txt', msg: 'Bump Darwin 26.0 toolchain target', age: '2 days ago' },
        { name: 'README.md', msg: 'Update Swift 6.2 release badge', age: '3 days ago' },
      ];
      return (
        <div
          className={`h-full overflow-y-auto nova-selectable ${
            isLight ? 'bg-[#FFFFFF] text-[#1F2328]' : 'bg-[#0D1117] text-[#E6EDF3]'
          }`}
        >
          <header
            className={`px-6 py-4 border-b flex items-center justify-between ${
              isLight ? 'bg-[#F6F8FA] border-black/10' : 'bg-[#161B22] border-white/10'
            }`}
          >
            <div className="flex items-center gap-2 text-[15px]">
              <Globe size={17} className="opacity-70" />
              <span className="text-[#0969DA] dark:text-[#58A6FF] font-medium">apple</span>
              <span className="opacity-40">/</span>
              <span className="font-semibold">swift</span>
              <span className="ml-2 px-2 py-0.5 text-[11px] rounded-full border border-current/20 opacity-70">
                Public
              </span>
            </div>
            <div className="flex items-center gap-2 text-[12px]">
              <span className="px-2.5 py-1 rounded-md border border-current/15 flex items-center gap-1.5">
                <Star size={13} className="text-amber-400" /> Star <strong>68.4k</strong>
              </span>
              <span className="px-2.5 py-1 rounded-md border border-current/15 flex items-center gap-1.5">
                <GitFork size={13} /> Fork <strong>10.9k</strong>
              </span>
            </div>
          </header>

          <div className="max-w-4xl mx-auto p-6 space-y-5">
            <div className="rounded-[10px] border border-current/15 overflow-hidden text-[12.5px]">
              <div
                className={`px-4 py-2.5 border-b border-current/10 flex items-center justify-between ${
                  isLight ? 'bg-[#F6F8FA]' : 'bg-[#161B22]'
                }`}
              >
                <span className="font-medium">swift-ci • Merge pull request #78412 from apple/tahoe-sdk</span>
                <span className="font-mono text-[11px] opacity-60">9f4c21a • 2 hours ago</span>
              </div>
              <div className="divide-y divide-current/10">
                {files.map((f) => (
                  <div key={f.name} className="px-4 py-2 flex items-center justify-between gap-4">
                    <span className="font-medium text-[#0969DA] dark:text-[#58A6FF] w-52 truncate">
                      {f.name}
                    </span>
                    <span className="flex-1 opacity-70 truncate">{f.msg}</span>
                    <span className="opacity-50 text-[11.5px] shrink-0">{f.age}</span>
                  </div>
                ))}
              </div>
            </div>

            <article className="rounded-[10px] border border-current/15 p-6 space-y-3">
              <div className="text-[11px] font-mono uppercase opacity-55">README.md</div>
              <h1 className="text-[24px] font-semibold border-b border-current/10 pb-2">
                The Swift Programming Language
              </h1>
              <p className="text-[13.5px] leading-relaxed opacity-85">
                Swift is a high-performance system and application programming language powering native apps across macOS Tahoe 27, iOS, visionOS, and server deployments with compile-time memory and data-race safety.
              </p>
            </article>
          </div>
        </div>
      );
    }

    // 6. VFS:// LOCAL HTML PREVIEWER
    if (url.startsWith('vfs://')) {
      const currentPath = url.replace(/^vfs:\/\//, '') || '/Users/nova/Projects/nova-playground/index.html';
      return (
        <div className="h-full flex flex-col bg-[#111318]">
          <div
            className={`h-9 px-4 border-b flex items-center justify-between text-[12px] shrink-0 ${
              isLight
                ? 'bg-[#F3F4F6] text-[#1D1D1F] border-black/10'
                : 'bg-[#1C1C1E] text-[#E5E5EA] border-white/10'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <FileCode size={14} className="text-[#007AFF] shrink-0" />
              <span className="font-mono text-[11.5px] truncate">{currentPath}</span>
              <span className="px-2 py-0.5 rounded-full bg-[#34C759]/15 text-[#34C759] text-[10.5px] font-medium">
                Live VFS Preview
              </span>
            </div>
            {htmlVfsFiles.length > 1 && (
              <div className="flex items-center gap-1.5">
                {htmlVfsFiles.map((file) => (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => navigateTo(`vfs://${file.path}`)}
                    className={`px-2 py-0.5 rounded text-[11px] ${
                      currentPath === file.path ? 'bg-[#007AFF] text-white' : 'bg-current/10'
                    }`}
                  >
                    {file.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <iframe
            key={`${currentPath}-${reloadNonce}`}
            title="Safari Local VFS HTML Preview"
            sandbox="allow-scripts"
            srcDoc={activeVfsHtml}
            className="flex-1 w-full border-0 bg-white"
          />
        </div>
      );
    }

    // 7. WIKIPEDIA LIVE / OFFLINE READER (default for wikipedia & search queries)
    const quickTopics = ['macOS', 'WebKit', 'Lake Tahoe', 'Apple silicon'];
    return (
      <div
        className={`h-full overflow-y-auto nova-selectable ${
          isLight ? 'bg-[#FFFFFF] text-[#202122]' : 'bg-[#141518] text-[#EAECF0]'
        }`}
      >
        {/* Wikipedia Header */}
        <header
          className={`px-6 py-3 border-b flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10 backdrop-blur-xl ${
            isLight ? 'bg-white/90 border-black/10' : 'bg-[#141518]/90 border-white/10'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-current/10 flex items-center justify-center font-serif font-bold text-[18px]">
              W
            </div>
            <div>
              <div className="font-serif text-[15px] font-semibold tracking-tight leading-none">
                WIKIPEDIA
              </div>
              <div className="text-[10.5px] opacity-60">The Free Encyclopedia</div>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (wikiSearchInput.trim()) {
                navigateTo(`https://en.wikipedia.org/wiki/${encodeURIComponent(wikiSearchInput.trim())}`);
                setWikiSearchInput('');
              }
            }}
            className="flex items-center gap-1.5 flex-1 max-w-xs"
          >
            <div className="relative flex-1">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 opacity-45" />
              <input
                type="text"
                value={wikiSearchInput}
                onChange={(e) => setWikiSearchInput(e.target.value)}
                placeholder="Search Wikipedia…"
                className="w-full pl-8 pr-3 py-1 rounded-[7px] border border-current/20 bg-transparent text-[12px] outline-none focus:border-[#007AFF]"
              />
            </div>
          </form>

          <div className="flex items-center gap-1.5 text-[11.5px]">
            {quickTopics.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => navigateTo(`https://en.wikipedia.org/wiki/${encodeURIComponent(topic)}`)}
                className="px-2.5 py-1 rounded-full bg-current/8 hover:bg-current/15 transition"
              >
                {topic}
              </button>
            ))}
          </div>
        </header>

        <div className="max-w-4xl mx-auto px-7 py-6">
          <div className="flex items-center justify-between border-b border-current/15 pb-2 mb-4">
            <div>
              <h1 className="font-serif text-[28px] font-normal leading-tight">{wikiArticle.title}</h1>
              <p className="text-[12.5px] opacity-65 mt-0.5">{wikiArticle.subtitle}</p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-[#007AFF]/15 text-[#007AFF] font-medium">
              {wikiLoading ? 'Updating…' : wikiArticle.isLive ? 'Live REST Summary' : 'Reader Ready'}
            </span>
          </div>

          <div className="flex flex-col md:flex-row gap-6 items-start">
            <div className="flex-1 space-y-5 text-[14px] leading-[1.7]">
              <p>{wikiArticle.extract}</p>
              {wikiArticle.sections.map((sec) => (
                <section key={sec.heading}>
                  <h2 className="font-serif text-[20px] border-b border-current/12 pb-1 mb-2">
                    {sec.heading}
                  </h2>
                  <p className="text-[13.5px] leading-[1.7] opacity-90">{sec.body}</p>
                </section>
              ))}
            </div>

            {/* Wikipedia Infobox */}
            <aside
              className={`w-full md:w-64 rounded-[10px] border p-3.5 text-[12px] shrink-0 ${
                isLight ? 'bg-[#F8F9FA] border-black/12' : 'bg-white/[0.04] border-white/12'
              }`}
            >
              <div className="font-semibold text-center py-1.5 mb-2.5 rounded bg-[#007AFF]/15 text-[#007AFF]">
                {wikiArticle.title}
              </div>
              <div className="divide-y divide-current/10">
                {wikiArticle.infobox.map((row) => (
                  <div key={row.label} className="py-1.5 flex justify-between gap-3">
                    <span className="font-semibold opacity-75">{row.label}</span>
                    <span className="text-right">{row.value}</span>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </div>
    );
  };

  const canGoBack = activeTab.historyIndex > 0;
  const canGoForward = activeTab.historyIndex < activeTab.history.length - 1;

  return (
    <div
      className={`h-full w-full flex flex-col overflow-hidden text-[13px] ${
        isLight ? 'bg-[#F2F3F7] text-[#1C1C1E]' : 'bg-[#18191E] text-[#F5F5F7]'
      }`}
    >
      {/* Safari Unified Liquid Glass Toolbar */}
      <div
        className={`h-[42px] px-2.5 flex items-center gap-1.5 border-b shrink-0 relative z-30 backdrop-blur-2xl ${
          isLight
            ? 'bg-white/75 border-black/[0.08]'
            : 'bg-[#24252B]/80 border-white/[0.09]'
        }`}
      >
        {/* Left Controls: Sidebar + Back/Forward */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title="Toggle Sidebar"
            className={`p-1.5 rounded-[7px] transition ${
              sidebarOpen
                ? 'bg-[#007AFF]/18 text-[#007AFF]'
                : 'opacity-75 hover:opacity-100 hover:bg-current/8'
            }`}
          >
            <PanelLeft size={15} />
          </button>

          <div className="flex items-center ml-0.5">
            <button
              type="button"
              disabled={!canGoBack}
              onClick={goBack}
              title="Back"
              className="p-1.5 rounded-[7px] disabled:opacity-30 hover:enabled:bg-current/8 transition"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              disabled={!canGoForward}
              onClick={goForward}
              title="Forward"
              className="p-1.5 rounded-[7px] disabled:opacity-30 hover:enabled:bg-current/8 transition"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Privacy Shield Popover Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setPrivacyPopoverOpen((v) => !v);
                setSharePopoverOpen(false);
              }}
              title="Privacy Report"
              className={`p-1.5 rounded-[7px] transition ${
                privacyPopoverOpen
                  ? 'bg-[#007AFF]/18 text-[#007AFF]'
                  : 'opacity-75 hover:opacity-100 hover:bg-current/8'
              }`}
            >
              <Shield size={15} />
            </button>

            {privacyPopoverOpen && (
              <div
                className={`absolute left-0 top-9 w-72 rounded-[13px] p-3.5 border backdrop-blur-2xl shadow-2xl z-50 ${
                  isLight
                    ? 'bg-white/95 border-black/12 text-[#1C1C1E]'
                    : 'bg-[#282930]/95 border-white/16 text-[#F5F5F7]'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[12px] font-semibold">Privacy Report</span>
                  <button
                    type="button"
                    onClick={() => setPrivacyPopoverOpen(false)}
                    className="opacity-55 hover:opacity-100"
                  >
                    <X size={13} />
                  </button>
                </div>
                <div className="rounded-[10px] p-3 bg-[#34C759]/12 border border-[#34C759]/25 flex items-center gap-3 mb-2.5">
                  <Shield size={20} className="text-[#34C759] shrink-0" />
                  <div>
                    <div className="text-[14px] font-semibold">0 Trackers Prevented</div>
                    <div className="text-[11px] opacity-70">{getDisplayDomain(activeTab.url)}</div>
                  </div>
                </div>
                <p className="text-[11.5px] opacity-70 leading-relaxed">
                  Safari Intelligent Tracking Prevention blocked cross-site trackers and masked your IP address on this page.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Centered Smart Search / URL Field */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigateTo(addressInput || 'favorites://start');
          }}
          className="flex-1 max-w-[470px] mx-auto"
        >
          <div
            className={`h-[29px] px-2.5 rounded-[9px] flex items-center gap-2 border transition ${
              addressFocused
                ? 'border-[#007AFF] ring-2 ring-[#007AFF]/25 bg-current/[0.06]'
                : isLight
                  ? 'bg-black/[0.055] border-black/[0.07] hover:bg-black/[0.075]'
                  : 'bg-white/[0.08] border-white/[0.10] hover:bg-white/[0.11]'
            }`}
          >
            {activeTab.url === 'favorites://start' ? (
              <Search size={12.5} className="opacity-50 shrink-0" />
            ) : activeTab.url.startsWith('vfs://') ? (
              <FileCode size={12.5} className="text-[#007AFF] shrink-0" />
            ) : (
              <Lock size={12} className="opacity-55 shrink-0" />
            )}

            <input
              type="text"
              value={
                addressFocused
                  ? addressInput
                  : activeTab.url === 'favorites://start'
                    ? ''
                    : getDisplayDomain(activeTab.url)
              }
              onFocus={() => {
                setAddressFocused(true);
                setAddressInput(activeTab.url === 'favorites://start' ? '' : activeTab.url);
              }}
              onBlur={() => setAddressFocused(false)}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder="Search or enter website name"
              className={`flex-1 bg-transparent outline-none text-[12.5px] min-w-0 ${
                !addressFocused && activeTab.url !== 'favorites://start' ? 'text-center font-medium' : ''
              }`}
            />

            {activeTab.url !== 'favorites://start' && (
              <button
                type="button"
                onClick={handleReload}
                title="Reload Page"
                className="opacity-60 hover:opacity-100 p-0.5 rounded"
              >
                <RotateCw size={12} className={isReloading ? 'animate-spin' : ''} />
              </button>
            )}
          </div>
        </form>

        {/* Right Controls: Share & New Tab */}
        <div className="flex items-center gap-1 relative">
          <button
            type="button"
            onClick={() => {
              setSharePopoverOpen((v) => !v);
              setPrivacyPopoverOpen(false);
            }}
            title="Share"
            className={`p-1.5 rounded-[7px] transition ${
              sharePopoverOpen
                ? 'bg-[#007AFF]/18 text-[#007AFF]'
                : 'opacity-75 hover:opacity-100 hover:bg-current/8'
            }`}
          >
            <Share size={15} />
          </button>

          {sharePopoverOpen && (
            <div
              className={`absolute right-7 top-9 w-52 rounded-[12px] p-1.5 border backdrop-blur-2xl shadow-xl z-50 text-[12.5px] ${
                isLight
                  ? 'bg-white/95 border-black/12 text-[#1C1C1E]'
                  : 'bg-[#282930]/95 border-white/16 text-[#F5F5F7]'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  copyToClipboard(activeTab.url, 'Safari');
                  setSharePopoverOpen(false);
                }}
                className="w-full px-2.5 py-1.5 rounded-[7px] flex items-center gap-2 hover:bg-[#007AFF] hover:text-white transition text-left"
              >
                <Copy size={13} /> Copy Link
              </button>
              <button
                type="button"
                onClick={addCurrentToReadingList}
                className="w-full px-2.5 py-1.5 rounded-[7px] flex items-center gap-2 hover:bg-[#007AFF] hover:text-white transition text-left"
              >
                <BookOpen size={13} /> Add to Reading List
              </button>
              <button
                type="button"
                onClick={() => {
                  createNewTab(activeTab.url);
                  setSharePopoverOpen(false);
                }}
                className="w-full px-2.5 py-1.5 rounded-[7px] flex items-center gap-2 hover:bg-[#007AFF] hover:text-white transition text-left"
              >
                <ExternalLink size={13} /> Duplicate Tab
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => createNewTab('favorites://start')}
            title="New Tab"
            className="p-1.5 rounded-[7px] opacity-75 hover:opacity-100 hover:bg-current/8 transition"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {/* Compact Multi-Tab Strip */}
      <div
        className={`h-[31px] px-2 flex items-center gap-1 border-b overflow-x-auto shrink-0 ${
          isLight
            ? 'bg-[#E9EBF0]/90 border-black/[0.07]'
            : 'bg-[#1D1E24]/90 border-white/[0.07]'
        }`}
      >
        {tabs.map((tab) => {
          const active = tab.id === activeTab.id;
          return (
            <div
              key={tab.id}
              onClick={() => setActiveTabId(tab.id)}
              className={`group h-[23px] px-2.5 rounded-[7px] flex items-center gap-2 text-[11.5px] cursor-pointer transition min-w-[120px] max-w-[220px] flex-1 ${
                active
                  ? isLight
                    ? 'bg-white shadow-xs font-medium text-[#1C1C1E]'
                    : 'bg-white/[0.14] shadow-xs font-medium text-white'
                  : 'opacity-65 hover:opacity-95 hover:bg-current/[0.05]'
              }`}
            >
              <Compass size={12} className="text-[#007AFF] shrink-0" />
              <span className="truncate flex-1">{tab.title}</span>
              <button
                type="button"
                onClick={(e) => closeTabById(tab.id, e)}
                title="Close Tab"
                className="opacity-0 group-hover:opacity-75 hover:!opacity-100 p-0.5 rounded hover:bg-current/10"
              >
                <X size={11} />
              </button>
            </div>
          );
        })}
      </div>

      {/* Main Content Area with Collapsible Liquid Glass Sidebar */}
      <div className="flex-1 flex min-h-0 relative overflow-hidden">
        {sidebarOpen && (
          <aside
            className={`w-56 m-2 mr-0 rounded-[11px] border p-2.5 flex flex-col gap-2 shrink-0 backdrop-blur-2xl ${
              isLight
                ? 'bg-white/80 border-black/10'
                : 'bg-[#23242B]/85 border-white/12'
            }`}
          >
            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-[8px] bg-current/[0.07] text-[11.5px]">
              <button
                type="button"
                onClick={() => setSidebarSection('bookmarks')}
                className={`py-1 rounded-[6px] font-medium flex items-center justify-center gap-1 ${
                  sidebarSection === 'bookmarks'
                    ? isLight
                      ? 'bg-white shadow-xs'
                      : 'bg-white/15'
                    : 'opacity-65'
                }`}
              >
                <Bookmark size={11} /> Bookmarks
              </button>
              <button
                type="button"
                onClick={() => setSidebarSection('reading')}
                className={`py-1 rounded-[6px] font-medium flex items-center justify-center gap-1 ${
                  sidebarSection === 'reading'
                    ? isLight
                      ? 'bg-white shadow-xs'
                      : 'bg-white/15'
                    : 'opacity-65'
                }`}
              >
                <BookOpen size={11} /> Reading
              </button>
            </div>

            {sidebarSection === 'bookmarks' ? (
              <div className="flex-1 overflow-y-auto space-y-0.5 text-[12px]">
                <div className="text-[10.5px] font-semibold uppercase tracking-wider opacity-45 px-2 py-1">
                  Favorites
                </div>
                {[
                  { label: 'Start Page', url: 'favorites://start' },
                  { label: 'Apple — macOS Tahoe 27', url: 'https://www.apple.com/macos/macos-27' },
                  { label: 'WebKit Optical CSS Lab', url: 'https://webkit.org' },
                  { label: 'Hacker News', url: 'https://news.ycombinator.com' },
                  { label: 'Wikipedia — macOS', url: 'https://en.wikipedia.org/wiki/MacOS' },
                  { label: 'GitHub — apple/swift', url: 'https://github.com/apple/swift' },
                  {
                    label: 'Local VFS Playground',
                    url: 'vfs:///Users/nova/Projects/nova-playground/index.html',
                  },
                ].map((bm) => (
                  <button
                    key={bm.url}
                    type="button"
                    onClick={() => navigateTo(bm.url)}
                    className={`w-full px-2.5 py-1.5 rounded-[7px] text-left truncate transition ${
                      activeTab.url === bm.url
                        ? 'bg-[#007AFF] text-white font-medium'
                        : 'hover:bg-current/[0.07]'
                    }`}
                  >
                    {bm.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-1.5 text-[12px]">
                {readingList.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.url)}
                    className="w-full p-2 rounded-[8px] text-left hover:bg-current/[0.07] transition"
                  >
                    <div className="font-medium line-clamp-1">{item.title}</div>
                    <div className="text-[10.5px] opacity-55">{item.domain}</div>
                  </button>
                ))}
              </div>
            )}
          </aside>
        )}

        <div className="flex-1 min-w-0 h-full overflow-hidden">{renderPageBody()}</div>
      </div>
    </div>
  );
};
