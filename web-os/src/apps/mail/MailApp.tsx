import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  Archive,
  Bell,
  CornerUpLeft,
  CornerUpRight,
  FileEdit,
  Flag,
  Inbox,
  Mail,
  MailOpen,
  Paperclip,
  Receipt,
  Search,
  Send,
  Sparkles,
  SquarePen,
  Star,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useSettingsStore } from '../../core/theme/settingsStore';
import { useOsStore } from '../../core/os/osStore';

type MailboxId =
  | 'all-inboxes'
  | 'vip'
  | 'flagged'
  | 'inbox'
  | 'drafts'
  | 'sent'
  | 'junk'
  | 'trash';

type MailCategory = 'primary' | 'transactions' | 'updates' | 'all';

interface EmailItem {
  id: string;
  mailbox: 'inbox' | 'drafts' | 'sent' | 'junk' | 'trash' | 'archive';
  category: 'primary' | 'transactions' | 'updates';
  senderName: string;
  senderEmail: string;
  recipient: string;
  avatarColor: string;
  initials: string;
  subject: string;
  preview: string;
  body: string[];
  timestamp: string;
  unread: boolean;
  flagged: boolean;
  vip: boolean;
  attachments?: Array<{ name: string; size: string }>;
}

const INITIAL_EMAILS: EmailItem[] = [
  {
    id: 'mail-1',
    mailbox: 'inbox',
    category: 'primary',
    senderName: 'Craig Federighi',
    senderEmail: 'federighi@apple.com',
    recipient: 'Mac User <macuser@icloud.com>',
    avatarColor: 'linear-gradient(145deg, #38BDF8, #007AFF)',
    initials: 'CF',
    subject: 'macOS Tahoe 27 Golden Master — Final Polish Notes',
    preview:
      'Team, phenomenal work bringing Liquid Glass across the entire desktop chrome, Dock, and core apps.',
    body: [
      'Hi Team,',
      'Phenomenal work bringing Liquid Glass across the entire desktop chrome, 26pt frameless Menu Bar, and all core applications in macOS Tahoe 27.',
      'Please take a final pass through Finder Miller Columns, Safari Start Page privacy cards, and Mail Category filtering before our 2:00 PM studio walkthrough at Apple Park.',
      'Best,\nCraig',
    ],
    timestamp: '10:18 AM',
    unread: true,
    flagged: true,
    vip: true,
    attachments: [{ name: 'macOS-27-Release-Checklist.pdf', size: '1.4 MB' }],
  },
  {
    id: 'mail-2',
    mailbox: 'inbox',
    category: 'primary',
    senderName: 'Alan Dye',
    senderEmail: 'adye@apple.com',
    recipient: 'Mac User <macuser@icloud.com>',
    avatarColor: 'linear-gradient(145deg, #A855F7, #6366F1)',
    initials: 'AD',
    subject: 'Human Interface Review: Squircle Icon Specular Curves',
    preview:
      'Attached are the updated optical elevation tokens and superellipse icon grid alignment specs.',
    body: [
      'Hey,',
      'Attached are the updated optical elevation tokens and superellipse icon grid alignment guidelines for both Light and Dark appearances.',
      'Notice how the 0.5px inner rim catches ambient alpine blue tones from the Lake Tahoe wallpaper without washing out 13pt SF Pro legibility.',
      '— Alan',
    ],
    timestamp: '9:42 AM',
    unread: true,
    flagged: false,
    vip: true,
    attachments: [{ name: 'Liquid-Glass-Tokens-v4.sketch', size: '8.2 MB' }],
  },
  {
    id: 'mail-3',
    mailbox: 'inbox',
    category: 'transactions',
    senderName: 'Apple Store',
    senderEmail: 'no_reply@email.apple.com',
    recipient: 'Mac User <macuser@icloud.com>',
    avatarColor: 'linear-gradient(145deg, #34C759, #059669)',
    initials: 'AP',
    subject: 'Your receipt from Apple — MacBook Pro 16-inch (M5 Max)',
    preview:
      'Thank you for your order. Your MacBook Pro 16" with Apple M5 Max and 64GB Unified Memory has been delivered.',
    body: [
      ' Apple Store Receipt',
      'Order Number: W1294085720 • Delivered to Cupertino, CA',
      '• MacBook Pro 16-inch — Space Black\n• Apple M5 Max chip with 16-core CPU, 40-core GPU, 16-core Neural Engine\n• 64GB unified memory • 2TB SSD storage\n• Preinstalled with macOS Tahoe 27.0',
      'Total Paid via Apple Pay: $3,999.00',
    ],
    timestamp: 'Yesterday',
    unread: false,
    flagged: true,
    vip: false,
    attachments: [{ name: 'Apple-Receipt-W1294085720.pdf', size: '312 KB' }],
  },
  {
    id: 'mail-4',
    mailbox: 'inbox',
    category: 'updates',
    senderName: 'Apple Developer',
    senderEmail: 'developer@insideapple.apple.com',
    recipient: 'Mac User <macuser@icloud.com>',
    avatarColor: 'linear-gradient(145deg, #0A84FF, #1D4ED8)',
    initials: 'AD',
    subject: 'What’s new in Xcode 18 & Swift 6.2 SDK for macOS 27',
    preview:
      'Build expressive Liquid Glass sidebars, interactive desktop widgets, and hardware-accelerated Metal shaders.',
    body: [
      'Hello Developer,',
      'The macOS Tahoe 27 SDK is now available. Adopt the new .glassBackgroundEffect() APIs in SwiftUI to give toolbars and sidebars automatic specular refraction and adaptive contrast.',
      'Explore sample code and WWDC session videos in the Developer app.',
    ],
    timestamp: 'Yesterday',
    unread: true,
    flagged: false,
    vip: false,
  },
  {
    id: 'mail-5',
    mailbox: 'inbox',
    category: 'transactions',
    senderName: 'iCloud+',
    senderEmail: 'icloud@apple.com',
    recipient: 'Mac User <macuser@icloud.com>',
    avatarColor: 'linear-gradient(145deg, #5AC8FA, #007AFF)',
    initials: 'iC',
    subject: 'Your monthly iCloud+ 2TB storage plan renewal',
    preview:
      'iCloud Private Relay, Hide My Email, and Desktop & Documents sync are active across all your devices.',
    body: [
      'Hi Mac User,',
      'Your iCloud+ with 2 TB storage plan ($9.99/month) has renewed automatically. Safari Private Relay and Custom Email Domain remain active.',
    ],
    timestamp: 'Monday',
    unread: false,
    flagged: false,
    vip: false,
  },
  {
    id: 'mail-6',
    mailbox: 'inbox',
    category: 'updates',
    senderName: 'Tahoe Conservancy',
    senderEmail: 'dispatch@tahoe.org',
    recipient: 'Mac User <macuser@icloud.com>',
    avatarColor: 'linear-gradient(145deg, #14B8A6, #0F766E)',
    initials: 'TC',
    subject: 'Weekly Sierra Snowpack & Lake Clarity Report',
    preview:
      'Clear skies and 72° highs in Cupertino while Emerald Bay alpine visibility exceeds 74 feet.',
    body: [
      'Greetings from the Sierra Nevada,',
      'Lake Tahoe alpine clarity readings reached 74.2 feet this week under crisp high-altitude skies. Trail conditions around Rubicon Point and Emerald Bay are open.',
    ],
    timestamp: 'Sunday',
    unread: false,
    flagged: false,
    vip: false,
  },
  {
    id: 'mail-7',
    mailbox: 'sent',
    category: 'primary',
    senderName: 'Mac User',
    senderEmail: 'macuser@icloud.com',
    recipient: 'Design Team <hi-design@apple.com>',
    avatarColor: 'linear-gradient(145deg, #6366F1, #4F46E5)',
    initials: 'MU',
    subject: 'Updated Safari Start Page & Weather Bento Metrics',
    preview:
      'Shared the latest screenshots for Cupertino 72° sky gradients and 10-day temperature range bars.',
    body: [
      'Hi everyone,',
      'Just pushed the updated Safari Start Page and Weather 10-Day temperature range bars. Let me know if you spot anything before our 2 PM review!',
      '— Mac User',
    ],
    timestamp: 'Yesterday',
    unread: false,
    flagged: false,
    vip: false,
  },
  {
    id: 'mail-8',
    mailbox: 'drafts',
    category: 'primary',
    senderName: 'Mac User',
    senderEmail: 'macuser@icloud.com',
    recipient: 'katie.skinner@apple.com',
    avatarColor: 'linear-gradient(145deg, #F59E0B, #D97706)',
    initials: 'MU',
    subject: 'Notes from WebKit Compositor Benchmark',
    preview: 'Draft: Frame pacing stayed locked at 120fps across all three Spaces...',
    body: [
      'Hi Katie,',
      'Frame pacing stayed locked at 120fps across all three Spaces during our stress test this morning.',
    ],
    timestamp: '9:10 AM',
    unread: false,
    flagged: false,
    vip: false,
  },
];

export const MailApp: React.FC = () => {
  const theme = useSettingsStore((s) => s.theme);
  const userName = useSettingsStore((s) => s.userName);
  const pushNotification = useOsStore((s) => s.pushNotification);
  const isLight = theme === 'light';

  const [emails, setEmails] = useState<EmailItem[]>(INITIAL_EMAILS);
  const [activeMailbox, setActiveMailbox] = useState<MailboxId>('all-inboxes');
  const [activeCategory, setActiveCategory] = useState<MailCategory>('all');
  const [selectedEmailId, setSelectedEmailId] = useState<string>('mail-1');
  const [searchQuery, setSearchQuery] = useState('');

  // Compose Floating Sheet State
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeTo, setComposeTo] = useState('');
  const [composeCc, setComposeCc] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');

  const showCategories = activeMailbox === 'all-inboxes' || activeMailbox === 'inbox';

  const mailboxEmails = useMemo(() => {
    return emails.filter((e) => {
      if (activeMailbox === 'all-inboxes' || activeMailbox === 'inbox') {
        if (e.mailbox !== 'inbox') return false;
        if (activeCategory !== 'all' && e.category !== activeCategory) return false;
      } else if (activeMailbox === 'vip') {
        if (!e.vip || e.mailbox === 'trash') return false;
      } else if (activeMailbox === 'flagged') {
        if (!e.flagged || e.mailbox === 'trash') return false;
      } else {
        if (e.mailbox !== activeMailbox) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          e.senderName.toLowerCase().includes(q) ||
          e.subject.toLowerCase().includes(q) ||
          e.preview.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [emails, activeMailbox, activeCategory, searchQuery]);

  const selectedEmail = useMemo(
    () => mailboxEmails.find((e) => e.id === selectedEmailId) ?? mailboxEmails[0] ?? null,
    [mailboxEmails, selectedEmailId]
  );

  const counts = useMemo(() => {
    const inboxUnread = emails.filter((e) => e.mailbox === 'inbox' && e.unread).length;
    const vipCount = emails.filter((e) => e.vip && e.mailbox !== 'trash').length;
    const flaggedCount = emails.filter((e) => e.flagged && e.mailbox !== 'trash').length;
    const draftsCount = emails.filter((e) => e.mailbox === 'drafts').length;
    return { inboxUnread, vipCount, flaggedCount, draftsCount };
  }, [emails]);

  const selectEmail = (email: EmailItem) => {
    setSelectedEmailId(email.id);
    if (email.unread) {
      setEmails((prev) => prev.map((e) => (e.id === email.id ? { ...e, unread: false } : e)));
    }
  };

  const toggleFlag = (id: string) => {
    setEmails((prev) => prev.map((e) => (e.id === id ? { ...e, flagged: !e.flagged } : e)));
  };

  const toggleUnread = (id: string) => {
    setEmails((prev) => prev.map((e) => (e.id === id ? { ...e, unread: !e.unread } : e)));
  };

  const moveEmail = (id: string, target: EmailItem['mailbox']) => {
    setEmails((prev) => prev.map((e) => (e.id === id ? { ...e, mailbox: target } : e)));
  };

  const openCompose = (opts?: { to?: string; subject?: string; body?: string }) => {
    setComposeTo(opts?.to ?? '');
    setComposeCc('');
    setComposeSubject(opts?.subject ?? '');
    setComposeBody(opts?.body ?? '');
    setComposeOpen(true);
  };

  const handleSendMail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!composeTo.trim() && !composeSubject.trim()) return;
    const nowTime = new Date().toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
    const newSent: EmailItem = {
      id: `mail-sent-${Date.now()}`,
      mailbox: 'sent',
      category: 'primary',
      senderName: userName || 'Mac User',
      senderEmail: 'macuser@icloud.com',
      recipient: composeTo.trim() || 'recipient@icloud.com',
      avatarColor: 'linear-gradient(145deg, #007AFF, #5856D6)',
      initials: (userName || 'MU').slice(0, 2).toUpperCase(),
      subject: composeSubject.trim() || '(No Subject)',
      preview: composeBody.trim().slice(0, 110) || 'Sent from Mail on macOS 27',
      body: composeBody.trim() ? composeBody.trim().split('\n\n') : ['Sent from Mail on macOS 27.'],
      timestamp: nowTime,
      unread: false,
      flagged: false,
      vip: false,
    };
    setEmails((prev) => [newSent, ...prev]);
    setComposeOpen(false);
    pushNotification({
      appId: 'mail',
      title: 'Message Sent',
      body: `Delivered "${newSent.subject}" to ${newSent.recipient}`,
    });
  };

  const handleSaveDraft = () => {
    if (composeTo.trim() || composeSubject.trim() || composeBody.trim()) {
      const draftItem: EmailItem = {
        id: `mail-draft-${Date.now()}`,
        mailbox: 'drafts',
        category: 'primary',
        senderName: userName || 'Mac User',
        senderEmail: 'macuser@icloud.com',
        recipient: composeTo.trim() || '(No Recipient)',
        avatarColor: 'linear-gradient(145deg, #F59E0B, #D97706)',
        initials: 'DR',
        subject: composeSubject.trim() || '(Draft)',
        preview: composeBody.trim().slice(0, 100) || 'Saved draft message',
        body: composeBody.trim() ? composeBody.trim().split('\n\n') : [''],
        timestamp: 'Just now',
        unread: false,
        flagged: false,
        vip: false,
      };
      setEmails((prev) => [draftItem, ...prev]);
    }
    setComposeOpen(false);
  };

  const mailboxTitleMap: Record<MailboxId, string> = {
    'all-inboxes': 'All Inboxes',
    vip: 'VIP',
    flagged: 'Flagged',
    inbox: 'Inbox',
    drafts: 'Drafts',
    sent: 'Sent',
    junk: 'Junk',
    trash: 'Trash',
  };

  const categoryPills: Array<{
    id: MailCategory;
    label: string;
    activeClass: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'primary',
      label: 'Primary',
      activeClass: 'bg-[#007AFF] text-white',
      icon: <User size={11} />,
    },
    {
      id: 'transactions',
      label: 'Transactions',
      activeClass: 'bg-[#34C759] text-white',
      icon: <Receipt size={11} />,
    },
    {
      id: 'updates',
      label: 'Updates',
      activeClass: 'bg-[#AF52DE] text-white',
      icon: <Bell size={11} />,
    },
    {
      id: 'all',
      label: 'All Mail',
      activeClass: isLight ? 'bg-[#1C1C1E] text-white' : 'bg-white/20 text-white',
      icon: <Sparkles size={11} />,
    },
  ];

  return (
    <div
      className={`h-full w-full flex overflow-hidden text-[13px] relative ${
        isLight ? 'bg-[#FFFFFF] text-[#1C1C1E]' : 'bg-[#16171B] text-[#F5F5F7]'
      }`}
    >
      {/* 1. Left Floating Liquid Glass Mailboxes Sidebar */}
      <aside
        className={`w-[204px] m-2 mr-0 rounded-[12px] border p-2.5 flex flex-col gap-3 shrink-0 backdrop-blur-2xl ${
          isLight
            ? 'bg-[#F3F4F8]/90 border-black/[0.08]'
            : 'bg-[#212228]/90 border-white/[0.10]'
        }`}
      >
        {/* Favorites Group */}
        <div>
          <div className="px-2 pb-1 text-[11px] font-semibold opacity-45 tracking-wide">
            Favorites
          </div>
          <div className="space-y-0.5">
            {[
              {
                id: 'all-inboxes' as MailboxId,
                label: 'All Inboxes',
                icon: <Inbox size={15} className="text-[#007AFF]" />,
                badge: counts.inboxUnread,
              },
              {
                id: 'vip' as MailboxId,
                label: 'VIP',
                icon: <Star size={15} className="text-[#FF9F0A]" />,
                badge: counts.vipCount,
              },
              {
                id: 'flagged' as MailboxId,
                label: 'Flagged',
                icon: <Flag size={15} className="text-[#FF9500]" />,
                badge: counts.flaggedCount,
              },
            ].map((item) => {
              const active = activeMailbox === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveMailbox(item.id)}
                  className={`w-full px-2.5 py-1.5 rounded-[8px] flex items-center justify-between text-[12.5px] transition ${
                    active
                      ? 'bg-[#007AFF] text-white font-medium shadow-xs'
                      : 'hover:bg-current/[0.06]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className={active ? '[&>*]:!text-white' : ''}>{item.icon}</span>
                    <span>{item.label}</span>
                  </span>
                  {item.badge > 0 && (
                    <span
                      className={`text-[11px] tabular-nums font-semibold ${
                        active ? 'text-white/90' : 'opacity-50'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* iCloud Group */}
        <div>
          <div className="px-2 pb-1 text-[11px] font-semibold opacity-45 tracking-wide">
            iCloud
          </div>
          <div className="space-y-0.5">
            {[
              {
                id: 'inbox' as MailboxId,
                label: 'Inbox',
                icon: <Inbox size={15} className="text-[#007AFF]" />,
                badge: counts.inboxUnread,
              },
              {
                id: 'drafts' as MailboxId,
                label: 'Drafts',
                icon: <FileEdit size={15} className="text-[#007AFF]" />,
                badge: counts.draftsCount,
              },
              {
                id: 'sent' as MailboxId,
                label: 'Sent',
                icon: <Send size={15} className="text-[#007AFF]" />,
                badge: 0,
              },
              {
                id: 'junk' as MailboxId,
                label: 'Junk',
                icon: <AlertOctagon size={15} className="text-[#FF9500]" />,
                badge: 0,
              },
              {
                id: 'trash' as MailboxId,
                label: 'Trash',
                icon: <Trash2 size={15} className="opacity-65" />,
                badge: 0,
              },
            ].map((item) => {
              const active = activeMailbox === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveMailbox(item.id)}
                  className={`w-full px-2.5 py-1.5 rounded-[8px] flex items-center justify-between text-[12.5px] transition ${
                    active
                      ? 'bg-[#007AFF] text-white font-medium shadow-xs'
                      : 'hover:bg-current/[0.06]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className={active ? '[&>*]:!text-white' : ''}>{item.icon}</span>
                    <span>{item.label}</span>
                  </span>
                  {item.badge > 0 && (
                    <span
                      className={`text-[11px] tabular-nums font-semibold ${
                        active ? 'text-white/90' : 'opacity-50'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* 2. Middle Message List with macOS 26/27 Category Pills */}
      <div
        className={`w-[332px] border-r flex flex-col shrink-0 ${
          isLight ? 'border-black/[0.08]' : 'border-white/[0.08]'
        }`}
      >
        {/* Mailbox Header & Search */}
        <div className="p-3 pb-2 space-y-2 border-b border-current/[0.07]">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[16px] font-bold tracking-tight">
              {mailboxTitleMap[activeMailbox]}
            </h2>
            <span className="text-[11px] opacity-50">
              {mailboxEmails.length} {mailboxEmails.length === 1 ? 'message' : 'messages'}
            </span>
          </div>

          <div
            className={`h-[28px] px-2.5 rounded-[8px] flex items-center gap-1.5 border ${
              isLight
                ? 'bg-black/[0.045] border-black/[0.06]'
                : 'bg-white/[0.07] border-white/[0.08]'
            }`}
          >
            <Search size={13} className="opacity-45 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Mail"
              className="flex-1 bg-transparent outline-none text-[12px] min-w-0"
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

          {/* macOS 26/27 Category Pills */}
          {showCategories && (
            <div className="flex items-center gap-1 pt-0.5">
              {categoryPills.map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`px-2 py-0.5 rounded-full text-[10.5px] font-medium flex items-center gap-1 shrink-0 transition ${
                      active
                        ? `${cat.activeClass} shadow-xs`
                        : isLight
                          ? 'bg-black/[0.055] hover:bg-black/[0.09] text-[#1C1C1E]/80'
                          : 'bg-white/[0.08] hover:bg-white/[0.13] text-white/75'
                    }`}
                  >
                    {cat.icon}
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Email List Rows */}
        <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
          {mailboxEmails.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center opacity-45 text-[12.5px] p-6 text-center">
              <Mail size={26} className="mb-2 opacity-50" />
              No Messages in {mailboxTitleMap[activeMailbox]}
            </div>
          ) : (
            mailboxEmails.map((email) => {
              const selected = selectedEmail?.id === email.id;
              return (
                <button
                  key={email.id}
                  type="button"
                  onClick={() => selectEmail(email)}
                  className={`w-full pl-2 pr-3 py-2.5 rounded-[9px] text-left flex items-start gap-2 transition ${
                    selected
                      ? 'bg-[#007AFF] text-white shadow-xs'
                      : 'hover:bg-current/[0.05]'
                  }`}
                >
                  {/* Unread Blue Dot + VIP/Flag */}
                  <div className="w-3 pt-1 flex flex-col items-center gap-1 shrink-0">
                    {email.unread && (
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          selected ? 'bg-white' : 'bg-[#007AFF]'
                        }`}
                      />
                    )}
                    {email.vip && (
                      <Star
                        size={10}
                        fill={selected ? '#FFFFFF' : '#FF9F0A'}
                        className={selected ? 'text-white' : 'text-[#FF9F0A]'}
                      />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-[13px] truncate">{email.senderName}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        {email.flagged && (
                          <Flag
                            size={11}
                            fill={selected ? '#FFFFFF' : '#FF9500'}
                            className={selected ? 'text-white' : 'text-[#FF9500]'}
                          />
                        )}
                        <span
                          className={`text-[11px] tabular-nums ${
                            selected ? 'text-white/85' : 'opacity-50'
                          }`}
                        >
                          {email.timestamp}
                        </span>
                      </div>
                    </div>
                    <div
                      className={`text-[12px] font-medium truncate mt-0.5 ${
                        selected ? 'text-white' : 'opacity-90'
                      }`}
                    >
                      {email.subject}
                    </div>
                    <p
                      className={`text-[11.5px] line-clamp-2 leading-snug mt-0.5 ${
                        selected ? 'text-white/85' : 'opacity-55'
                      }`}
                    >
                      {email.preview}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* 3. Right Rich Email Reader */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mail Reader Action Toolbar */}
        <header
          className={`h-[44px] px-4 border-b flex items-center justify-between shrink-0 backdrop-blur-xl ${
            isLight
              ? 'bg-white/80 border-black/[0.07]'
              : 'bg-[#1D1E24]/80 border-white/[0.08]'
          }`}
        >
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => openCompose()}
              title="Compose New Message"
              className="px-2.5 py-1.5 rounded-[7px] hover:bg-current/[0.08] flex items-center gap-1.5 text-[12px] font-medium text-[#007AFF] transition"
            >
              <SquarePen size={15} />
              <span>Compose</span>
            </button>
          </div>

          {selectedEmail && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  openCompose({
                    to: selectedEmail.senderEmail,
                    subject: selectedEmail.subject.startsWith('Re:')
                      ? selectedEmail.subject
                      : `Re: ${selectedEmail.subject}`,
                    body: `\n\n— On ${selectedEmail.timestamp}, ${selectedEmail.senderName} wrote:\n> ${selectedEmail.preview}`,
                  })
                }
                title="Reply"
                className="p-1.5 rounded-[7px] opacity-75 hover:opacity-100 hover:bg-current/[0.08] transition"
              >
                <CornerUpLeft size={15} />
              </button>
              <button
                type="button"
                onClick={() =>
                  openCompose({
                    to: '',
                    subject: `Fwd: ${selectedEmail.subject}`,
                    body: `\n\nBegin forwarded message:\nFrom: ${selectedEmail.senderName} <${selectedEmail.senderEmail}>\nSubject: ${selectedEmail.subject}\n\n${selectedEmail.body.join('\n\n')}`,
                  })
                }
                title="Forward"
                className="p-1.5 rounded-[7px] opacity-75 hover:opacity-100 hover:bg-current/[0.08] transition"
              >
                <CornerUpRight size={15} />
              </button>

              <span className="h-4 w-[1px] bg-current opacity-15 mx-1" />

              <button
                type="button"
                onClick={() => moveEmail(selectedEmail.id, 'archive')}
                title="Archive"
                className="p-1.5 rounded-[7px] opacity-75 hover:opacity-100 hover:bg-current/[0.08] transition"
              >
                <Archive size={15} />
              </button>
              <button
                type="button"
                onClick={() => moveEmail(selectedEmail.id, 'trash')}
                title="Delete"
                className="p-1.5 rounded-[7px] opacity-75 hover:opacity-100 hover:bg-[#FF3B30]/15 hover:text-[#FF3B30] transition"
              >
                <Trash2 size={15} />
              </button>

              <span className="h-4 w-[1px] bg-current opacity-15 mx-1" />

              <button
                type="button"
                onClick={() => toggleFlag(selectedEmail.id)}
                title="Flag"
                className={`p-1.5 rounded-[7px] transition ${
                  selectedEmail.flagged
                    ? 'text-[#FF9500] bg-[#FF9500]/15'
                    : 'opacity-75 hover:opacity-100 hover:bg-current/[0.08]'
                }`}
              >
                <Flag size={15} fill={selectedEmail.flagged ? '#FF9500' : 'none'} />
              </button>
              <button
                type="button"
                onClick={() => toggleUnread(selectedEmail.id)}
                title={selectedEmail.unread ? 'Mark as Read' : 'Mark as Unread'}
                className="p-1.5 rounded-[7px] opacity-75 hover:opacity-100 hover:bg-current/[0.08] transition"
              >
                {selectedEmail.unread ? <MailOpen size={15} /> : <Mail size={15} />}
              </button>
            </div>
          )}
        </header>

        {/* Email Reader Content */}
        {selectedEmail ? (
          <article className="flex-1 overflow-y-auto px-7 py-6 nova-selectable">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-current/[0.08]">
              <div className="space-y-3 min-w-0">
                <h1 className="text-[20px] font-semibold leading-snug tracking-tight">
                  {selectedEmail.subject}
                </h1>
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-[14px] shrink-0 shadow-xs"
                    style={{ background: selectedEmail.avatarColor }}
                  >
                    {selectedEmail.initials}
                  </div>
                  <div className="min-w-0 text-[12.5px]">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[13.5px]">{selectedEmail.senderName}</span>
                      <span className="opacity-50 truncate">&lt;{selectedEmail.senderEmail}&gt;</span>
                    </div>
                    <div className="opacity-60 text-[12px]">To: {selectedEmail.recipient}</div>
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0 space-y-1">
                <div className="text-[12px] opacity-55 tabular-nums">{selectedEmail.timestamp}</div>
                {selectedEmail.flagged && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-[#FF9500]/15 text-[#FF9500]">
                    <Flag size={10} fill="#FF9500" /> Flagged
                  </span>
                )}
              </div>
            </div>

            {/* Attachments Strip */}
            {selectedEmail.attachments && selectedEmail.attachments.length > 0 && (
              <div className="py-3 border-b border-current/[0.08] flex flex-wrap gap-2">
                {selectedEmail.attachments.map((att) => (
                  <div
                    key={att.name}
                    className={`px-3 py-2 rounded-[10px] border flex items-center gap-2.5 text-[12px] ${
                      isLight
                        ? 'bg-[#F6F7FA] border-black/10'
                        : 'bg-white/[0.05] border-white/10'
                    }`}
                  >
                    <Paperclip size={14} className="text-[#007AFF]" />
                    <div>
                      <div className="font-medium">{att.name}</div>
                      <div className="text-[10.5px] opacity-50">{att.size}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Body Paragraphs */}
            <div className="py-6 space-y-4 text-[14px] leading-[1.68] max-w-2xl">
              {selectedEmail.body.map((para, i) => (
                <p key={i} className="whitespace-pre-line opacity-92">
                  {para}
                </p>
              ))}
            </div>
          </article>
        ) : (
          <div className="flex-1 flex items-center justify-center opacity-40 text-[14px]">
            No Message Selected
          </div>
        )}
      </div>

      {/* 4. Floating Compose New Message Sheet */}
      {composeOpen && (
        <div className="absolute inset-0 z-40 bg-black/30 backdrop-blur-[2px] flex items-center justify-center p-6">
          <form
            onSubmit={handleSendMail}
            className={`w-full max-w-[540px] rounded-[14px] border shadow-2xl flex flex-col overflow-hidden backdrop-blur-2xl ${
              isLight
                ? 'bg-white/96 border-black/12 text-[#1C1C1E]'
                : 'bg-[#24252C]/96 border-white/16 text-[#F5F5F7]'
            }`}
          >
            {/* Sheet Header */}
            <div className="h-11 px-4 border-b border-current/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="px-2.5 py-1 rounded-[7px] text-[12px] opacity-75 hover:opacity-100 hover:bg-current/8"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={() => setComposeOpen(false)}
                  className="p-1 rounded-[7px] opacity-55 hover:opacity-100"
                >
                  <X size={14} />
                </button>
              </div>
              <span className="text-[13px] font-semibold">New Message</span>
              <button
                type="submit"
                className="px-3 py-1 rounded-full bg-[#007AFF] hover:brightness-110 text-white text-[12px] font-medium flex items-center gap-1.5 shadow-xs"
              >
                <Send size={12} />
                Send
              </button>
            </div>

            {/* Recipient & Subject Fields */}
            <div className="px-4 divide-y divide-current/[0.08] text-[12.5px]">
              <div className="py-2 flex items-center gap-2">
                <span className="opacity-50 w-14">To:</span>
                <input
                  type="text"
                  autoFocus
                  value={composeTo}
                  onChange={(e) => setComposeTo(e.target.value)}
                  placeholder="recipient@apple.com"
                  className="flex-1 bg-transparent outline-none"
                />
              </div>
              <div className="py-2 flex items-center gap-2">
                <span className="opacity-50 w-14">Cc:</span>
                <input
                  type="text"
                  value={composeCc}
                  onChange={(e) => setComposeCc(e.target.value)}
                  placeholder="Optional"
                  className="flex-1 bg-transparent outline-none"
                />
              </div>
              <div className="py-2 flex items-center gap-2">
                <span className="opacity-50 w-14">Subject:</span>
                <input
                  type="text"
                  value={composeSubject}
                  onChange={(e) => setComposeSubject(e.target.value)}
                  placeholder="Subject"
                  className="flex-1 bg-transparent outline-none font-medium"
                />
              </div>
              <div className="py-1.5 flex items-center gap-2 text-[11.5px] opacity-60">
                <span className="w-14">From:</span>
                <span>{userName || 'Mac User'} &lt;macuser@icloud.com&gt;</span>
              </div>
            </div>

            {/* Compose Body */}
            <textarea
              value={composeBody}
              onChange={(e) => setComposeBody(e.target.value)}
              placeholder="Write your message…"
              rows={8}
              className="w-full p-4 bg-transparent outline-none resize-none text-[13.5px] leading-relaxed border-t border-current/[0.08]"
            />
          </form>
        </div>
      )}
    </div>
  );
};
