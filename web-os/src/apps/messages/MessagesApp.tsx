import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  BellOff,
  Check,
  ChevronRight,
  Image as ImageIcon,
  Info,
  MapPin,
  Phone,
  Plus,
  Search,
  Smile,
  Sparkles,
  SquarePen,
  Video,
  X,
} from 'lucide-react';
import { useSettingsStore } from '../../core/theme/settingsStore';

type TapbackSymbol = '❤️' | '👍' | '👎' | '😂' | '!!' | '?';

interface ChatMessage {
  id: string;
  sender: 'me' | 'them';
  authorName?: string;
  text: string;
  timestamp: string;
  tapback?: TapbackSymbol;
  status?: 'Delivered' | 'Read';
}

interface ThreadContact {
  id: string;
  name: string;
  shortName: string;
  handle: string;
  role: string;
  initials: string;
  avatarGradient: string;
  pinned: boolean;
  isGroup?: boolean;
  unread: boolean;
  lastTime: string;
  muted?: boolean;
  messages: ChatMessage[];
}

const TAPBACK_OPTIONS: TapbackSymbol[] = ['❤️', '👍', '👎', '😂', '!!', '?'];

const QUICK_EMOJIS = ['👋', '🔥', '✨', '🚀', '🍎', '🎉', '🙌', '💯', '☕️', '🏔️', '💎', '⚡️'];

const INITIAL_THREADS: ThreadContact[] = [
  {
    id: 'craig',
    name: 'Craig Federighi',
    shortName: 'Craig',
    handle: 'federighi@apple.com',
    role: 'SVP, Software Engineering',
    initials: 'CF',
    avatarGradient: 'linear-gradient(145deg, #38BDF8 0%, #007AFF 100%)',
    pinned: true,
    unread: false,
    lastTime: '9:42 AM',
    messages: [
      {
        id: 'm-c1',
        sender: 'them',
        text: 'Morning! Did you try the new window tiling hover menu on macOS Tahoe 27 yet?',
        timestamp: '9:38 AM',
      },
      {
        id: 'm-c2',
        sender: 'me',
        text: 'Just tested it with Safari and Finder side-by-side — the 6pt Liquid Glass margins feel super crisp.',
        timestamp: '9:40 AM',
        tapback: '❤️',
      },
      {
        id: 'm-c3',
        sender: 'them',
        text: 'Wait until you see how low the GPU frame time stays on M5 Max even with five translucent sidebars stacked.',
        timestamp: '9:42 AM',
      },
    ],
  },
  {
    id: 'alan',
    name: 'Alan Dye',
    shortName: 'Alan',
    handle: 'adye@apple.com',
    role: 'VP, Human Interface Design',
    initials: 'AD',
    avatarGradient: 'linear-gradient(145deg, #A855F7 0%, #6366F1 100%)',
    pinned: true,
    unread: true,
    lastTime: '9:15 AM',
    messages: [
      {
        id: 'm-a1',
        sender: 'them',
        text: 'We tuned the 0.5px specular rim highlight on the Dock and Menu Bar so alpine wallpapers refract naturally.',
        timestamp: '9:12 AM',
      },
      {
        id: 'm-a2',
        sender: 'them',
        text: 'Let me know how both Clear and Tinted glass variants feel in Daylight vs Dark mode!',
        timestamp: '9:15 AM',
        tapback: '👍',
      },
    ],
  },
  {
    id: 'design-team',
    name: 'Design Team',
    shortName: 'Design Team',
    handle: '4 People • Human Interface',
    role: 'Craig, Alan, Katie, Hiro',
    initials: 'HI',
    avatarGradient: 'linear-gradient(145deg, #FF9F0A 0%, #FF375F 100%)',
    pinned: true,
    isGroup: true,
    unread: true,
    lastTime: 'Yesterday',
    messages: [
      {
        id: 'm-d1',
        sender: 'them',
        authorName: 'Katie',
        text: 'Uploaded the updated squircle icon grid for Weather, Mail, and Safari Start Page.',
        timestamp: 'Yesterday 4:20 PM',
        tapback: '!!',
      },
      {
        id: 'm-d2',
        sender: 'me',
        text: 'Looks awesome. The cerulean compass ticks on Safari really pop at 48pt.',
        timestamp: 'Yesterday 4:24 PM',
      },
      {
        id: 'm-d3',
        sender: 'them',
        authorName: 'Hiro',
        text: 'Design review is on the Calendar for 2:00 PM in Steve Jobs Theater Studio B.',
        timestamp: 'Yesterday 4:29 PM',
      },
    ],
  },
  {
    id: 'katie',
    name: 'Katie Skinner',
    shortName: 'Katie',
    handle: 'kskinner@icloud.com',
    role: 'Safari & WebKit Engineering',
    initials: 'KS',
    avatarGradient: 'linear-gradient(145deg, #34C759 0%, #0D9488 100%)',
    pinned: false,
    unread: false,
    lastTime: 'Yesterday',
    messages: [
      {
        id: 'm-k1',
        sender: 'them',
        text: 'Zero cross-site trackers got past Intelligent Tracking Prevention in this morning’s test suite.',
        timestamp: 'Yesterday 11:05 AM',
      },
      {
        id: 'm-k2',
        sender: 'me',
        text: 'Ship it! Privacy Report card on Start Page looks super clean too.',
        timestamp: 'Yesterday 11:12 AM',
        status: 'Read',
      },
    ],
  },
  {
    id: 'marcus',
    name: 'Marcus Chen',
    shortName: 'Marcus',
    handle: 'mchen@icloud.com',
    role: 'Core Audio & Apple Music',
    initials: 'MC',
    avatarGradient: 'linear-gradient(145deg, #FA2D48 0%, #E11D48 100%)',
    pinned: false,
    unread: false,
    lastTime: 'Monday',
    messages: [
      {
        id: 'm-mc1',
        sender: 'them',
        text: 'Are we still hiking around Emerald Bay in Tahoe this weekend? Forecast says 72° and sunny.',
        timestamp: 'Monday 6:18 PM',
      },
      {
        id: 'm-mc2',
        sender: 'me',
        text: 'Definitely in! Checking Weather right now.',
        timestamp: 'Monday 6:22 PM',
        status: 'Delivered',
      },
    ],
  },
];

function generateContextualReply(threadId: string, userText: string): { authorName?: string; text: string } {
  const lower = userText.toLowerCase();

  if (lower.includes('glass') || lower.includes('tahoe') || lower.includes('ui') || lower.includes('icon')) {
    if (threadId === 'alan') {
      return {
        text: 'Exactly what we aimed for — optical depth that recedes behind your content until you interact with it.',
      };
    }
    if (threadId === 'design-team') {
      return {
        authorName: 'Katie',
        text: 'Love hearing that! We just locked the final specular curves in Figma & Xcode.',
      };
    }
    return {
      text: 'The Liquid Glass shader pipeline really shines at native retina scale.',
    };
  }

  if (lower.includes('hello') || lower.includes('hey') || lower.includes('hi')) {
    if (threadId === 'craig') {
      return { text: 'Hey there! Ready for our macOS 27 demo run-through?' };
    }
    if (threadId === 'design-team') {
      return { authorName: 'Hiro', text: 'Hey! Everyone’s in the studio reviewing the latest build.' };
    }
    return { text: 'Hey! Hope your day at Apple Park is going great.' };
  }

  if (lower.includes('?') || lower.includes('when') || lower.includes('time') || lower.includes('meet')) {
    if (threadId === 'design-team') {
      return {
        authorName: 'Hiro',
        text: '2:00 PM PT works for everyone — invite is already on the iCloud Design Review calendar!',
      };
    }
    return {
      text: '2:30 PM works great for me! Want to hop on FaceTime Audio or meet at Caffè Macs?',
    };
  }

  const perContactDefaults: Record<string, { authorName?: string; text: string }> = {
    craig: {
      text: 'Totally agree. Hair-raisingly fast performance and zero visual clutter — let’s keep pushing!',
    },
    alan: {
      text: 'Spot on. Every 0.5pt hairline and shadow curve makes the whole system feel cohesive.',
    },
    'design-team': {
      authorName: 'Katie',
      text: 'Noted! Adding that to our macOS 27 polish checklist before afternoon sign-off.',
    },
    katie: {
      text: 'Awesome — WebKit build stayed green across all tests too!',
    },
    marcus: {
      text: 'Sounds like a plan! Catch you later today.',
    },
  };

  return (
    perContactDefaults[threadId] ?? {
      text: 'Got your iMessage! Sounds great — talk soon.',
    }
  );
}

function formatCurrentShortTime(): string {
  const now = new Date();
  return now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export const MessagesApp: React.FC = () => {
  const theme = useSettingsStore((s) => s.theme);
  const isLight = theme === 'light';

  const [threads, setThreads] = useState<ThreadContact[]>(INITIAL_THREADS);
  const [selectedThreadId, setSelectedThreadId] = useState<string>('craig');
  const [searchQuery, setSearchQuery] = useState('');
  const [draftText, setDraftText] = useState('');
  const [activeTapbackMsgId, setActiveTapbackMsgId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [infoDrawerOpen, setInfoDrawerOpen] = useState(false);
  const [callBanner, setCallBanner] = useState<'video' | 'audio' | null>(null);
  const [typingThreadId, setTypingThreadId] = useState<string | null>(null);
  const [composingNew, setComposingNew] = useState(false);
  const [newRecipient, setNewRecipient] = useState('');

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const selectedThread = useMemo(
    () => threads.find((t) => t.id === selectedThreadId) ?? threads[0],
    [threads, selectedThreadId]
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedThread.messages.length, typingThreadId, selectedThread.id]);

  const selectThread = (id: string) => {
    setSelectedThreadId(id);
    setComposingNew(false);
    setActiveTapbackMsgId(null);
    setPickerOpen(false);
    setThreads((prev) => prev.map((t) => (t.id === id ? { ...t, unread: false } : t)));
  };

  const pinnedThreads = useMemo(() => threads.filter((t) => t.pinned), [threads]);

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.messages.some((m) => m.text.toLowerCase().includes(q))
    );
  }, [threads, searchQuery]);

  const sendMessage = (overrideText?: string) => {
    const text = (overrideText ?? draftText).trim();
    if (!text) return;

    let targetId = selectedThread.id;

    // Handle starting a brand-new conversation if Compose New mode is active
    if (composingNew && newRecipient.trim()) {
      const cleanName = newRecipient.trim();
      const existing = threads.find((t) => t.name.toLowerCase() === cleanName.toLowerCase());
      if (existing) {
        targetId = existing.id;
      } else {
        const createdId = `contact-${Date.now()}`;
        const initials = cleanName
          .split(' ')
          .map((p) => p[0])
          .join('')
          .toUpperCase()
          .slice(0, 2);
        const createdThread: ThreadContact = {
          id: createdId,
          name: cleanName,
          shortName: cleanName.split(' ')[0],
          handle: `${cleanName.toLowerCase().replace(/\s+/g, '.')}@icloud.com`,
          role: 'iMessage Contact',
          initials: initials || 'IM',
          avatarGradient: 'linear-gradient(145deg, #007AFF 0%, #5856D6 100%)',
          pinned: false,
          unread: false,
          lastTime: 'Just now',
          messages: [],
        };
        setThreads((prev) => [createdThread, ...prev]);
        targetId = createdId;
      }
      setSelectedThreadId(targetId);
      setComposingNew(false);
      setNewRecipient('');
    }

    const nowLabel = formatCurrentShortTime();
    const outgoing: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'me',
      text,
      timestamp: nowLabel,
      status: 'Delivered',
    };

    setThreads((prev) => {
      const updated = prev.map((t) =>
        t.id === targetId
          ? {
              ...t,
              lastTime: nowLabel,
              unread: false,
              messages: [...t.messages, outgoing],
            }
          : t
      );
      const activeItem = updated.find((t) => t.id === targetId);
      const rest = updated.filter((t) => t.id !== targetId);
      return activeItem ? [activeItem, ...rest] : updated;
    });

    if (!overrideText) setDraftText('');
    setPickerOpen(false);

    // Trigger contextual realistic auto-reply
    setTypingThreadId(targetId);
    const replyPayload = generateContextualReply(targetId, text);
    window.setTimeout(() => {
      const replyTime = formatCurrentShortTime();
      setTypingThreadId((curr) => (curr === targetId ? null : curr));
      setThreads((prev) =>
        prev.map((t) => {
          if (t.id !== targetId) return t;
          const markedRead = t.messages.map((m) =>
            m.id === outgoing.id ? { ...m, status: 'Read' as const } : m
          );
          return {
            ...t,
            lastTime: replyTime,
            messages: [
              ...markedRead,
              {
                id: `msg-reply-${Date.now()}`,
                sender: 'them',
                authorName: replyPayload.authorName,
                text: replyPayload.text,
                timestamp: replyTime,
              },
            ],
          };
        })
      );
    }, 950);
  };

  const toggleTapback = (msgId: string, symbol: TapbackSymbol) => {
    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== selectedThread.id) return t;
        return {
          ...t,
          messages: t.messages.map((m) =>
            m.id === msgId ? { ...m, tapback: m.tapback === symbol ? undefined : symbol } : m
          ),
        };
      })
    );
    setActiveTapbackMsgId(null);
  };

  const lastOutgoingId = useMemo(() => {
    for (let i = selectedThread.messages.length - 1; i >= 0; i--) {
      if (selectedThread.messages[i].sender === 'me') return selectedThread.messages[i].id;
    }
    return null;
  }, [selectedThread.messages]);

  return (
    <div
      onClick={() => setActiveTapbackMsgId(null)}
      className={`h-full w-full flex overflow-hidden text-[13px] ${
        isLight ? 'bg-[#FFFFFF] text-[#1C1C1E]' : 'bg-[#161618] text-[#F5F5F7]'
      }`}
    >
      {/* Left Floating Liquid Glass Sidebar */}
      <aside
        className={`w-[272px] m-2 mr-0 rounded-[12px] border flex flex-col shrink-0 backdrop-blur-2xl ${
          isLight
            ? 'bg-[#F4F5F8]/88 border-black/[0.08]'
            : 'bg-[#222227]/88 border-white/[0.10]'
        }`}
      >
        {/* Top Sidebar Toolbar & Search */}
        <div className="p-2.5 pb-2 space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[13px] font-semibold tracking-tight opacity-85">Messages</span>
            <button
              type="button"
              onClick={() => setComposingNew(true)}
              title="Compose New Message"
              className="p-1.5 rounded-[7px] text-[#007AFF] hover:bg-[#007AFF]/12 transition"
            >
              <SquarePen size={15} />
            </button>
          </div>

          <div
            className={`h-[28px] px-2.5 rounded-[8px] flex items-center gap-1.5 border ${
              isLight
                ? 'bg-black/[0.05] border-black/[0.06]'
                : 'bg-white/[0.07] border-white/[0.08]'
            }`}
          >
            <Search size={13} className="opacity-45 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search"
              className="flex-1 bg-transparent outline-none text-[12.5px] min-w-0"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="opacity-50 hover:opacity-100"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Pinned Circular Contact Avatars */}
        {!searchQuery && (
          <div className="px-3 py-2.5 grid grid-cols-3 gap-2 border-b border-current/[0.07]">
            {pinnedThreads.map((pin) => {
              const isSelected = !composingNew && selectedThread.id === pin.id;
              const lastMsg = pin.messages[pin.messages.length - 1];
              return (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => selectThread(pin.id)}
                  className="group flex flex-col items-center gap-1.5 relative"
                >
                  <div className="relative">
                    <div
                      className={`w-[54px] h-[54px] rounded-full flex items-center justify-center text-white font-semibold text-[16px] shadow-md transition-transform group-hover:scale-[1.04] ${
                        isSelected ? 'ring-2 ring-[#007AFF] ring-offset-2 ring-offset-transparent' : ''
                      }`}
                      style={{ background: pin.avatarGradient }}
                    >
                      {pin.initials}
                    </div>
                    {lastMsg?.tapback && (
                      <span
                        className={`absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold shadow border ${
                          isLight ? 'bg-white border-black/10' : 'bg-[#2C2C2E] border-white/15'
                        }`}
                      >
                        {lastMsg.tapback}
                      </span>
                    )}
                    {pin.unread && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#007AFF] ring-2 ring-white dark:ring-[#222227]" />
                    )}
                  </div>
                  <span
                    className={`text-[11px] truncate max-w-[76px] leading-tight ${
                      isSelected ? 'font-semibold text-[#007AFF]' : 'opacity-80 font-medium'
                    }`}
                  >
                    {pin.shortName}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Chronological Message Threads */}
        <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
          {filteredThreads.map((thread) => {
            const active = !composingNew && thread.id === selectedThread.id;
            const previewMsg = thread.messages[thread.messages.length - 1];
            return (
              <button
                key={thread.id}
                type="button"
                onClick={() => selectThread(thread.id)}
                className={`w-full pl-2 pr-2.5 py-2 rounded-[10px] flex items-center gap-2.5 text-left transition ${
                  active
                    ? 'bg-[#007AFF] text-white shadow-xs'
                    : 'hover:bg-current/[0.06]'
                }`}
              >
                {/* Unread Blue Dot */}
                <div className="w-2.5 flex items-center justify-center shrink-0">
                  {thread.unread && (
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        active ? 'bg-white' : 'bg-[#007AFF]'
                      }`}
                    />
                  )}
                </div>

                {/* Contact Avatar */}
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-[13px] shrink-0 shadow-xs"
                  style={{ background: thread.avatarGradient }}
                >
                  {thread.initials}
                </div>

                {/* Sender & Snippet */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="font-semibold text-[13px] truncate">{thread.name}</span>
                    <span
                      className={`text-[11px] shrink-0 ${
                        active ? 'text-white/85' : 'opacity-50'
                      }`}
                    >
                      {thread.lastTime}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1 mt-0.5">
                    <p
                      className={`text-[12px] line-clamp-2 leading-snug ${
                        active ? 'text-white/90' : 'opacity-65'
                      }`}
                    >
                      {previewMsg ? previewMsg.text : 'New iMessage'}
                    </p>
                    {thread.muted && (
                      <BellOff size={11} className={active ? 'text-white/75' : 'opacity-45'} />
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Conversation View */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        {/* Frosted Glass Header */}
        <header
          className={`h-[54px] px-4 border-b flex items-center justify-between shrink-0 backdrop-blur-2xl z-20 ${
            isLight
              ? 'bg-white/80 border-black/[0.07]'
              : 'bg-[#1C1C1F]/80 border-white/[0.08]'
          }`}
        >
          {composingNew ? (
            <div className="flex items-center gap-2 flex-1">
              <span className="text-[13px] opacity-60 font-medium">To:</span>
              <input
                type="text"
                autoFocus
                value={newRecipient}
                onChange={(e) => setNewRecipient(e.target.value)}
                placeholder="Enter name, email, or Apple Account…"
                className="flex-1 bg-transparent outline-none text-[13px] font-medium"
              />
              <button
                type="button"
                onClick={() => setComposingNew(false)}
                className="text-[12px] text-[#007AFF] font-medium px-2 py-1"
              >
                Cancel
              </button>
            </div>
          ) : (
            <>
              <div className="w-16" />
              {/* Centered macOS Contact Pill */}
              <button
                type="button"
                onClick={() => setInfoDrawerOpen((v) => !v)}
                className="flex flex-col items-center group"
              >
                <div className="flex items-center gap-1.5">
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[11px] font-semibold shadow-xs"
                    style={{ background: selectedThread.avatarGradient }}
                  >
                    {selectedThread.initials}
                  </div>
                  <span className="text-[13px] font-semibold group-hover:text-[#007AFF] transition flex items-center gap-0.5">
                    {selectedThread.name}
                    <ChevronRight size={13} className="opacity-45" />
                  </span>
                </div>
                <span className="text-[10px] opacity-50 leading-none mt-0.5">iMessage</span>
              </button>

              {/* FaceTime & Info Icons */}
              <div className="flex items-center gap-1.5 w-16 justify-end">
                <button
                  type="button"
                  onClick={() => setCallBanner(callBanner === 'video' ? null : 'video')}
                  title="FaceTime Video"
                  className={`p-1.5 rounded-[8px] transition ${
                    callBanner === 'video'
                      ? 'bg-[#34C759] text-white'
                      : 'text-[#007AFF] hover:bg-[#007AFF]/12'
                  }`}
                >
                  <Video size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setInfoDrawerOpen((v) => !v)}
                  title="Conversation Details"
                  className={`p-1.5 rounded-[8px] transition ${
                    infoDrawerOpen
                      ? 'bg-[#007AFF]/15 text-[#007AFF]'
                      : 'text-[#007AFF] hover:bg-[#007AFF]/12'
                  }`}
                >
                  <Info size={16} />
                </button>
              </div>
            </>
          )}
        </header>

        {/* Optional Active FaceTime Call Banner */}
        {callBanner && (
          <div className="mx-4 mt-2.5 px-4 py-2.5 rounded-[12px] bg-[#34C759]/15 border border-[#34C759]/35 flex items-center justify-between text-[12.5px]">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#34C759] animate-pulse" />
              <span className="font-medium">
                FaceTime {callBanner === 'video' ? 'Video' : 'Audio'} ready with{' '}
                <strong>{selectedThread.name}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCallBanner(null)}
                className="px-2.5 py-1 rounded-full bg-[#FF3B30] text-white text-[11px] font-semibold"
              >
                End
              </button>
            </div>
          </div>
        )}

        {/* Conversation Body + Optional Info Drawer */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <div className="flex-1 flex flex-col min-w-0">
            {/* Scrollable iMessage Bubble Stream */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5 nova-selectable">
              <div className="text-center text-[11px] opacity-45 font-medium my-1">
                iMessage • Today
              </div>

              {!composingNew &&
                selectedThread.messages.map((msg, idx) => {
                  const isMe = msg.sender === 'me';
                  const nextMsg = selectedThread.messages[idx + 1];
                  const isTail = !nextMsg || nextMsg.sender !== msg.sender;
                  const showTapbackMenu = activeTapbackMsgId === msg.id;

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      {!isMe && selectedThread.isGroup && msg.authorName && (
                        <span className="text-[11px] opacity-55 ml-3 mb-0.5 font-medium">
                          {msg.authorName}
                        </span>
                      )}

                      <div className="relative group max-w-[74%]">
                        {/* Existing Tapback Badge */}
                        {msg.tapback && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveTapbackMsgId(showTapbackMenu ? null : msg.id);
                            }}
                            className={`absolute -top-2.5 ${
                              isMe ? '-left-2.5' : '-right-2.5'
                            } z-10 px-1.5 py-0.5 rounded-full text-[11px] font-bold shadow-md border transition transform hover:scale-110 ${
                              isMe
                                ? 'bg-[#007AFF] text-white border-white/30'
                                : isLight
                                  ? 'bg-white text-[#1C1C1E] border-black/10'
                                  : 'bg-[#3A3A3C] text-white border-white/15'
                            }`}
                          >
                            {msg.tapback}
                          </button>
                        )}

                        {/* Hover Quick Tapback Trigger + Popover */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveTapbackMsgId(showTapbackMenu ? null : msg.id);
                          }}
                          title="Tapback Reaction"
                          className={`opacity-0 group-hover:opacity-80 hover:!opacity-100 transition absolute top-1/2 -translate-y-1/2 ${
                            isMe ? '-left-7' : '-right-7'
                          } p-1 rounded-full hover:bg-current/10`}
                        >
                          <Smile size={13} />
                        </button>

                        {showTapbackMenu && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className={`absolute -top-11 ${
                              isMe ? 'right-0' : 'left-0'
                            } z-30 flex items-center gap-1 px-2 py-1 rounded-full border shadow-xl backdrop-blur-2xl ${
                              isLight
                                ? 'bg-white/95 border-black/10'
                                : 'bg-[#2C2C30]/95 border-white/15'
                            }`}
                          >
                            {TAPBACK_OPTIONS.map((sym) => {
                              const selected = msg.tapback === sym;
                              return (
                                <button
                                  key={sym}
                                  type="button"
                                  onClick={() => toggleTapback(msg.id, sym)}
                                  className={`w-7 h-7 rounded-full text-[13px] font-bold flex items-center justify-center transition hover:scale-115 ${
                                    selected ? 'bg-[#007AFF] text-white' : 'hover:bg-current/10'
                                  }`}
                                >
                                  {sym}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {/* Authentic iMessage Bubble with Tail */}
                        <div
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            setActiveTapbackMsgId(showTapbackMenu ? null : msg.id);
                          }}
                          className={`relative px-3.5 py-2 text-[13.5px] leading-[1.42] cursor-pointer ${
                            isMe
                              ? `bg-[#007AFF] text-white ${
                                  isTail
                                    ? 'rounded-[18px] rounded-br-[4px]'
                                    : 'rounded-[18px]'
                                }`
                              : `${
                                  isLight
                                    ? 'bg-[#E9E9EB] text-[#1C1C1E]'
                                    : 'bg-[#26262A] text-[#F5F5F7]'
                                } ${
                                  isTail
                                    ? 'rounded-[18px] rounded-bl-[4px]'
                                    : 'rounded-[18px]'
                                }`
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>

                      {/* Timestamp & Read Receipt on Last Outgoing */}
                      {isMe && msg.id === lastOutgoingId && (
                        <div className="text-[10.5px] opacity-50 mt-1 mr-1 font-medium flex items-center gap-1">
                          <span>{msg.status ?? 'Delivered'}</span>
                          <span>•</span>
                          <span>{msg.timestamp}</span>
                        </div>
                      )}
                    </div>
                  );
                })}

              {/* Typing Indicator */}
              {typingThreadId === selectedThread.id && (
                <div className="flex items-start">
                  <div
                    className={`px-4 py-2.5 rounded-[18px] rounded-bl-[4px] flex items-center gap-1 ${
                      isLight ? 'bg-[#E9E9EB]' : 'bg-[#26262A]'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current opacity-45 animate-bounce" />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-current opacity-45 animate-bounce"
                      style={{ animationDelay: '120ms' }}
                    />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-current opacity-45 animate-bounce"
                      style={{ animationDelay: '240ms' }}
                    />
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Bottom iMessage Input Bar */}
            <div className="px-4 pb-3.5 pt-2 relative">
              {/* + App / Emoji Picker Popover */}
              {pickerOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className={`absolute left-4 bottom-14 w-72 rounded-[16px] p-3 border shadow-2xl backdrop-blur-2xl z-30 ${
                    isLight
                      ? 'bg-white/95 border-black/10'
                      : 'bg-[#26262B]/95 border-white/15'
                  }`}
                >
                  <div className="text-[11px] font-semibold opacity-55 uppercase tracking-wider mb-2">
                    iMessage Apps & Stickers
                  </div>
                  <div className="grid grid-cols-6 gap-1.5 mb-3">
                    {QUICK_EMOJIS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setDraftText((d) => d + em)}
                        className="h-8 rounded-lg hover:bg-current/10 text-[17px] flex items-center justify-center transition"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-1 text-[12px] border-t border-current/10 pt-2">
                    <button
                      type="button"
                      onClick={() => sendMessage('📍 Shared Pin: Apple Park Visitor Center, Cupertino')}
                      className="w-full px-2.5 py-1.5 rounded-lg hover:bg-current/8 flex items-center gap-2 text-left"
                    >
                      <MapPin size={14} className="text-[#34C759]" /> Share Current Location
                    </button>
                    <button
                      type="button"
                      onClick={() => sendMessage('🖼️ Lake Tahoe Sunrise — Shot on Mac Studio Display')}
                      className="w-full px-2.5 py-1.5 rounded-lg hover:bg-current/8 flex items-center gap-2 text-left"
                    >
                      <ImageIcon size={14} className="text-[#007AFF]" /> Send Photo from Library
                    </button>
                    <button
                      type="button"
                      onClick={() => sendMessage('✨ Sent with Echo Effect — macOS Tahoe 27!')}
                      className="w-full px-2.5 py-1.5 rounded-lg hover:bg-current/8 flex items-center gap-2 text-left"
                    >
                      <Sparkles size={14} className="text-[#AF52DE]" /> Send with Screen Effect
                    </button>
                  </div>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="flex items-center gap-2.5"
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPickerOpen((v) => !v);
                  }}
                  title="iMessage Apps & Emoji"
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition ${
                    pickerOpen
                      ? 'bg-[#007AFF] text-white rotate-45'
                      : isLight
                        ? 'bg-black/[0.07] hover:bg-black/[0.12] text-[#1C1C1E]'
                        : 'bg-white/[0.12] hover:bg-white/[0.18] text-white'
                  }`}
                >
                  <Plus size={15} />
                </button>

                <div
                  className={`flex-1 h-[34px] pl-3.5 pr-1.5 rounded-full border flex items-center gap-2 transition ${
                    isLight
                      ? 'bg-white border-black/15 focus-within:border-[#007AFF]'
                      : 'bg-[#1E1E22] border-white/16 focus-within:border-[#0A84FF]'
                  }`}
                >
                  <input
                    type="text"
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    placeholder="iMessage"
                    className="flex-1 bg-transparent outline-none text-[13px] min-w-0"
                  />
                  <button
                    type="submit"
                    disabled={!draftText.trim()}
                    title="Send iMessage"
                    className={`w-6 h-6 rounded-full flex items-center justify-center transition ${
                      draftText.trim()
                        ? 'bg-[#007AFF] text-white shadow-xs hover:brightness-110'
                        : 'opacity-25 cursor-default'
                    }`}
                  >
                    <ArrowUp size={14} strokeWidth={2.75} />
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Collapsible Contact Info Drawer */}
          {infoDrawerOpen && (
            <aside
              className={`w-64 border-l p-4 flex flex-col gap-4 overflow-y-auto shrink-0 ${
                isLight
                  ? 'bg-[#F8F9FB] border-black/[0.08]'
                  : 'bg-[#1D1D22] border-white/[0.08]'
              }`}
            >
              <div className="flex flex-col items-center text-center pt-2">
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center text-white font-semibold text-[22px] shadow-md mb-2.5"
                  style={{ background: selectedThread.avatarGradient }}
                >
                  {selectedThread.initials}
                </div>
                <div className="font-semibold text-[15px]">{selectedThread.name}</div>
                <div className="text-[11.5px] opacity-60">{selectedThread.role}</div>
                <div className="text-[11px] text-[#007AFF] mt-0.5">{selectedThread.handle}</div>

                <div className="grid grid-cols-2 gap-2 w-full mt-4">
                  <button
                    type="button"
                    onClick={() => setCallBanner('audio')}
                    className="py-2 rounded-[10px] bg-current/[0.06] hover:bg-current/[0.11] flex flex-col items-center gap-1 text-[11px] font-medium"
                  >
                    <Phone size={15} className="text-[#007AFF]" /> Audio
                  </button>
                  <button
                    type="button"
                    onClick={() => setCallBanner('video')}
                    className="py-2 rounded-[10px] bg-current/[0.06] hover:bg-current/[0.11] flex flex-col items-center gap-1 text-[11px] font-medium"
                  >
                    <Video size={15} className="text-[#007AFF]" /> Video
                  </button>
                </div>
              </div>

              <div className="rounded-[10px] border border-current/10 p-3 space-y-2.5 text-[12px]">
                <div className="flex items-center justify-between">
                  <span>Hide Alerts</span>
                  <button
                    type="button"
                    onClick={() =>
                      setThreads((prev) =>
                        prev.map((t) =>
                          t.id === selectedThread.id ? { ...t, muted: !t.muted } : t
                        )
                      )
                    }
                    className={`w-9 h-5 rounded-full p-0.5 transition flex items-center ${
                      selectedThread.muted ? 'bg-[#34C759] justify-end' : 'bg-current/20 justify-start'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-white shadow" />
                  </button>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-current/10">
                  <span>Send Read Receipts</span>
                  <Check size={14} className="text-[#007AFF]" />
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
};
