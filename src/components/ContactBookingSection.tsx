import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Send,
} from 'lucide-react';
import { ARTIST_PROFILE } from '../data/catalog';
import { MorphPiece, useSectionMorph } from './ScrollMorphSection';

export type InquiryKind = 'event' | 'collab' | 'sync' | 'press';

interface ContactBookingSectionProps {
  selectedKind: InquiryKind;
  onChangeKind: (kind: InquiryKind) => void;
}

const INQUIRY_LABELS: Record<InquiryKind, string> = {
  event: 'Live Show / Event',
  collab: 'Feature / Studio Collab',
  sync: 'Sync / Licensing',
  press: 'Press / Interview',
};

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MANAGEMENT_EMAIL = 'kerlscgy@gmail.com';
const MESSENGER_URL = 'https://www.facebook.com/messages/t/kerlsssss';
const WEB3FORMS_ACCESS_KEY = '42a86fce-0b17-4651-ab2b-396567fad980';
const LOCATION_CACHE = new Map<string, LocationSuggestion[]>();

interface LocationSuggestion {
  id: string;
  primary: string;
  secondary: string;
  fullLabel: string;
}

const QUICK_LOCATIONS: LocationSuggestion[] = [
  {
    id: 'quick-cdo',
    primary: 'Cagayan de Oro',
    secondary: 'Northern Mindanao, Philippines',
    fullLabel: 'Cagayan de Oro, Philippines',
  },
  {
    id: 'quick-mnl',
    primary: 'Manila',
    secondary: 'Metro Manila, Philippines',
    fullLabel: 'Manila, Metro Manila, Philippines',
  },
  {
    id: 'quick-bgc',
    primary: 'Bonifacio Global City (BGC)',
    secondary: 'Taguig, Metro Manila',
    fullLabel: 'BGC, Taguig, Metro Manila',
  },
  {
    id: 'quick-ceb',
    primary: 'Cebu City',
    secondary: 'Central Visayas, Philippines',
    fullLabel: 'Cebu City, Philippines',
  },
  {
    id: 'quick-dvo',
    primary: 'Davao City',
    secondary: 'Davao Region, Philippines',
    fullLabel: 'Davao City, Philippines',
  },
];

function dedupeSuggestions(items: Omit<LocationSuggestion, 'id'>[], prefix: string): LocationSuggestion[] {
  const seen = new Set<string>();
  const unique: LocationSuggestion[] = [];
  for (const item of items) {
    if (!item.primary || seen.has(item.fullLabel.toLowerCase())) continue;
    seen.add(item.fullLabel.toLowerCase());
    unique.push({ ...item, id: `${prefix}-${unique.length}` });
  }
  return unique;
}

async function fetchFromPhoton(query: string, signal: AbortSignal): Promise<LocationSuggestion[]> {
  const res = await fetch(
    `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=6&lang=en`,
    { signal },
  );
  if (!res.ok) throw new Error('Photon API error');
  const data = (await res.json()) as {
    features?: Array<{
      properties?: {
        name?: string;
        city?: string;
        town?: string;
        state?: string;
        country?: string;
      };
    }>;
  };
  const raw = (data.features ?? []).map((feat) => {
    const p = feat.properties ?? {};
    const primary = p.name || p.city || p.town || p.state || '';
    const locality = p.city && p.city !== primary ? p.city : p.town && p.town !== primary ? p.town : '';
    const secondary = [locality, p.state, p.country].filter(Boolean).join(', ');
    return { primary, secondary, fullLabel: secondary ? `${primary}, ${secondary}` : primary };
  });
  return dedupeSuggestions(raw, 'photon');
}

async function fetchFromOpenMeteo(query: string, signal: AbortSignal): Promise<LocationSuggestion[]> {
  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=6&language=en&format=json`,
    { signal },
  );
  if (!res.ok) throw new Error('Open-Meteo API error');
  const data = (await res.json()) as {
    results?: Array<{ name?: string; admin1?: string; country?: string }>;
  };
  const raw = (data.results ?? []).map((r) => {
    const primary = r.name ?? '';
    const secondary = [r.admin1, r.country].filter(Boolean).join(', ');
    return { primary, secondary, fullLabel: secondary ? `${primary}, ${secondary}` : primary };
  });
  return dedupeSuggestions(raw, 'openmeteo');
}

async function fetchFromNominatim(query: string, signal: AbortSignal): Promise<LocationSuggestion[]> {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=jsonv2&addressdetails=1&limit=6&accept-language=en`,
    { signal },
  );
  if (!res.ok) throw new Error('Nominatim API error');
  const data = (await res.json()) as Array<{
    name?: string;
    display_name?: string;
    address?: { city?: string; town?: string; state?: string; country?: string };
  }>;
  const raw = data.map((item) => {
    const fallbackName = item.display_name?.split(',')[0]?.trim() ?? '';
    const primary = item.name || fallbackName;
    const addr = item.address ?? {};
    const locality = addr.city && addr.city !== primary ? addr.city : addr.town && addr.town !== primary ? addr.town : '';
    const secondary = [locality, addr.state, addr.country].filter(Boolean).join(', ');
    return { primary, secondary, fullLabel: secondary ? `${primary}, ${secondary}` : primary };
  });
  return dedupeSuggestions(raw, 'nominatim');
}

function withTimeoutSignal(parentSignal: AbortSignal, timeoutMs: number): {
  signal: AbortSignal;
  cleanup: () => void;
} {
  const controller = new AbortController();
  const onParentAbort = () => controller.abort();
  if (parentSignal.aborted) {
    controller.abort();
  } else {
    parentSignal.addEventListener('abort', onParentAbort, { once: true });
  }
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  return {
    signal: controller.signal,
    cleanup: () => {
      window.clearTimeout(timer);
      parentSignal.removeEventListener('abort', onParentAbort);
    },
  };
}

async function runProviderWithTimeout(
  provider: (q: string, s: AbortSignal) => Promise<LocationSuggestion[]>,
  query: string,
  parentSignal: AbortSignal,
  timeoutMs = 2000,
): Promise<LocationSuggestion[]> {
  const { signal, cleanup } = withTimeoutSignal(parentSignal, timeoutMs);
  try {
    const results = await provider(query, signal);
    if (results.length === 0) throw new Error('Empty results');
    return results;
  } finally {
    cleanup();
  }
}

async function fetchLocationsWithFallback(
  query: string,
  signal: AbortSignal,
): Promise<LocationSuggestion[]> {
  const cacheKey = query.toLowerCase();
  const cached = LOCATION_CACHE.get(cacheKey);
  if (cached) return cached;

  try {
    // Race Open-Meteo (fast CDN) + Photon (venues) in parallel so whichever responds first wins
    const fastResults = await Promise.any([
      runProviderWithTimeout(fetchFromOpenMeteo, query, signal, 2000),
      runProviderWithTimeout(fetchFromPhoton, query, signal, 2000),
    ]);
    LOCATION_CACHE.set(cacheKey, fastResults);
    return fastResults;
  } catch (err) {
    if (signal.aborted) throw err;
  }

  try {
    const nominatimResults = await runProviderWithTimeout(fetchFromNominatim, query, signal, 2500);
    LOCATION_CACHE.set(cacheKey, nominatimResults);
    return nominatimResults;
  } catch (err) {
    if (signal.aborted) throw err;
  }

  return QUICK_LOCATIONS.filter((loc) => loc.fullLabel.toLowerCase().includes(cacheKey));
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatReadableDate(iso: string): string {
  if (!iso) return 'Flexible / TBD';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ContactBookingSection({
  selectedKind,
  onChangeKind,
}: ContactBookingSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const morphProgress = useSectionMorph(sectionRef);
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);
  const todayIso = useMemo(() => toIsoDate(today), [today]);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [dateFlexible, setDateFlexible] = useState(false);

  const [replyMethod, setReplyMethod] = useState<'email' | 'phone' | 'messenger'>('email');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [messengerHandle, setMessengerHandle] = useState('');
  const [callWindow, setCallWindow] = useState('Afternoon (1 PM – 5 PM)');
  const [contextField, setContextField] = useState('');
  const [scopeOption, setScopeOption] = useState('Solo Set (30–45 min)');
  const [budgetRange, setBudgetRange] = useState('To Be Discussed');
  const [message, setMessage] = useState('');

  const [copied, setCopied] = useState(false);
  const [briefCopied, setBriefCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendStatus, setSendStatus] = useState<'idle' | 'sent' | 'fallback'>('idle');

  // Dynamic API location autocomplete for Live Show / Event ("City & Venue")
  const locationBoxRef = useRef<HTMLDivElement | null>(null);
  const [locationOpen, setLocationOpen] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationResults, setLocationResults] = useState<LocationSuggestion[]>(QUICK_LOCATIONS);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);

  useEffect(() => {
    if (selectedKind !== 'event' || !locationOpen) return;

    const query = contextField.trim();
    if (query.length < 2) {
      setLocationResults(QUICK_LOCATIONS);
      setLocationLoading(false);
      setHighlightedIdx(-1);
      return;
    }

    const cached = LOCATION_CACHE.get(query.toLowerCase());
    if (cached) {
      setLocationResults(cached);
      setLocationLoading(false);
      setHighlightedIdx(cached.length > 0 ? 0 : -1);
      return;
    }

    const instantMatches = QUICK_LOCATIONS.filter((loc) =>
      loc.fullLabel.toLowerCase().includes(query.toLowerCase()),
    );
    if (instantMatches.length > 0) {
      setLocationResults(instantMatches);
      setHighlightedIdx(0);
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLocationLoading(true);
      try {
        const mapped = await fetchLocationsWithFallback(query, controller.signal);
        setLocationResults(mapped);
        setHighlightedIdx(mapped.length > 0 ? 0 : -1);
      } catch (err) {
        if ((err as Error).name !== 'AbortError' && !controller.signal.aborted) {
          setLocationResults(instantMatches);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLocationLoading(false);
        }
      }
    }, 120);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [contextField, locationOpen, selectedKind]);

  useEffect(() => {
    if (!locationOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (locationBoxRef.current && !locationBoxRef.current.contains(e.target as Node)) {
        setLocationOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [locationOpen]);

  const handleSelectLocation = (item: LocationSuggestion) => {
    setContextField(item.fullLabel);
    setLocationOpen(false);
    setHighlightedIdx(-1);
  };

  useEffect(() => {
    setSubmitted(false);
    if (selectedKind === 'event') {
      setScopeOption('Solo Set (30–45 min)');
    } else if (selectedKind === 'collab') {
      setScopeOption('Guest Verse / Vocal Feature');
    } else if (selectedKind === 'sync') {
      setScopeOption('Brand / Commercial Campaign');
    } else {
      setScopeOption('Interview / Podcast');
    }
  }, [selectedKind]);

  const calendarDays = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startOffset = firstOfMonth.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: Array<{ day: number | null; iso: string | null; isPast: boolean }> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ day: null, iso: null, isPast: true });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const cellDate = new Date(viewYear, viewMonth, d);
      cells.push({
        day: d,
        iso: toIsoDate(cellDate),
        isPast: cellDate < today,
      });
    }
    return cells;
  }, [viewYear, viewMonth, today]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const canGoPrevMonth =
    viewYear > today.getFullYear() ||
    (viewYear === today.getFullYear() && viewMonth > today.getMonth());

  const stepMonth = (delta: -1 | 1) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    if (
      next.getFullYear() < today.getFullYear() ||
      (next.getFullYear() === today.getFullYear() && next.getMonth() < today.getMonth())
    ) {
      return;
    }
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const handleSelectCalendarDate = (iso: string) => {
    setSelectedDate(iso);
    setDateFlexible(false);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(MANAGEMENT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const buildBriefText = () => {
    const label = INQUIRY_LABELS[selectedKind];
    const contactSummary =
      replyMethod === 'phone'
        ? `Phone Call (${phone})`
        : replyMethod === 'messenger'
          ? `Messenger (${messengerHandle})`
          : `Email (${email})`;
    return [
      `Inquiry: ${label}`,
      `From: ${name}`,
      `Preferred Contact: ${contactSummary}`,
      replyMethod === 'phone' ? `Best Time to Call: ${callWindow}` : null,
      contextField
        ? `${selectedKind === 'event' ? 'City / Venue' : 'Organization / Link'}: ${contextField}`
        : null,
      `Date: ${dateFlexible ? 'Flexible / TBD' : formatReadableDate(selectedDate)}`,
      `Format / Scope: ${scopeOption}`,
      selectedKind === 'event' || selectedKind === 'sync' ? `Budget: ${budgetRange}` : null,
      '',
      message,
    ]
      .filter((line): line is string => line !== null)
      .join('\n');
  };

  const buildMailtoHref = () => {
    const label = INQUIRY_LABELS[selectedKind];
    const subject = `[${label}] ${name}${contextField ? ` · ${contextField}` : ''}`;
    return `mailto:${MANAGEMENT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
      buildBriefText()
    )}`;
  };

  const handleCopyBrief = async () => {
    try {
      await navigator.clipboard.writeText(buildBriefText());
      setBriefCopied(true);
      window.setTimeout(() => setBriefCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const hasContact =
      replyMethod === 'phone'
        ? Boolean(phone.trim())
        : replyMethod === 'messenger'
          ? Boolean(messengerHandle.trim())
          : Boolean(email.trim());
    if (!name.trim() || !hasContact || !message.trim() || sending) return;

    setSending(true);
    setSendStatus('idle');
    const label = INQUIRY_LABELS[selectedKind];
    const cleanName = name.trim();
    const subject = `New ${label} Inquiry from ${cleanName}${contextField.trim() ? ` (${contextField.trim()})` : ''}`;
    const preferredContact =
      replyMethod === 'phone'
        ? `Phone Call — ${phone.trim()}`
        : replyMethod === 'messenger'
          ? `Messenger — ${messengerHandle.trim()}`
          : `Email — ${email.trim()}`;

    const locationLabel =
      selectedKind === 'event'
        ? 'City & Venue'
        : selectedKind === 'collab'
          ? 'Demo or Social Link'
          : 'Brand or Publication';

    const scopeLabel =
      selectedKind === 'event'
        ? 'Event Format & Setup'
        : selectedKind === 'collab'
          ? 'Collaboration Type'
          : selectedKind === 'sync'
            ? 'Usage Scope'
            : 'Interview Format';

    const formattedFields: Record<string, string> = {
      Name: cleanName,
      'Inquiry Type': label,
      'Preferred Contact': preferredContact,
      ...(replyMethod === 'phone' ? { 'Best Time to Call': callWindow } : {}),
      ...(contextField.trim() ? { [locationLabel]: contextField.trim() } : {}),
      'Preferred Date': dateFlexible ? 'Flexible Date' : formatReadableDate(selectedDate),
      [scopeLabel]: scopeOption,
      ...(selectedKind === 'event' || selectedKind === 'sync' ? { 'Estimated Budget': budgetRange } : {}),
      Notes: message.trim(),
    };

    try {
      let delivered = false;

      // Primary: Web3Forms
      try {
        const web3Res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            access_key: WEB3FORMS_ACCESS_KEY,
            subject,
            from_name: `${cleanName} via Kerls Booking`,
            ...(replyMethod === 'email' ? { email: email.trim(), replyto: email.trim() } : {}),
            ...formattedFields,
          }),
        });
        if (web3Res.ok) {
          const web3Data = (await web3Res.json()) as { success?: boolean };
          if (web3Data.success !== false) delivered = true;
        }
      } catch {
        // Fall through to FormSubmit secondary fallback
      }

      // Secondary fallback: FormSubmit
      if (!delivered) {
        const formSubmitRes = await fetch(`https://formsubmit.co/ajax/${MANAGEMENT_EMAIL}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            _subject: subject,
            ...(replyMethod === 'email' ? { _replyto: email.trim() } : {}),
            _template: 'table',
            ...formattedFields,
          }),
        });
        if (!formSubmitRes.ok) throw new Error('Email dispatch failed');
      }

      setSendStatus('sent');
    } catch {
      setSendStatus('fallback');
    } finally {
      setSending(false);
      setSubmitted(true);
    }
  };

  const dateDisplay = dateFlexible
    ? 'Flexible Date'
    : selectedDate
      ? formatReadableDate(selectedDate)
      : 'Select on calendar';

  return (
    <section
      ref={sectionRef}
      id="booking"
      className="relative mx-auto w-full max-w-7xl px-6 py-24 lg:px-10"
    >
      <MorphPiece
        progress={morphProgress}
        preset="heading"
        range={[0, 0.58]}
        className="flex flex-col justify-between gap-4 border-b border-white/12 pb-8 md:flex-row md:items-end"
      >
        <h2 className="font-serif text-4xl font-normal tracking-tight text-[#F3F5F7] sm:text-6xl">
          Booking &amp; <span className="italic text-[#E86D7A]">Inquiries</span>
        </h2>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.14em] text-[#97AED6] uppercase">
            <MapPin className="h-3.5 w-3.5 text-[#E86D7A]" />
            {ARTIST_PROFILE.origin}
          </span>
          <span className="text-white/20">·</span>
          <button
            type="button"
            onClick={handleCopyEmail}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 font-mono text-[11px] text-[#F3F5F7] transition-colors hover:border-white/35"
          >
            {copied ? <Check className="h-3 w-3 text-[#3D7EFF]" /> : <Copy className="h-3 w-3 text-[#97AED6]" />}
            {copied ? 'Copied' : MANAGEMENT_EMAIL}
          </button>
        </div>
      </MorphPiece>

      {/* Balanced 5/7 vertically aligned booking grid */}
      <div className="mt-12 grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        {/* Left: Compact Monthly Date Picker */}
        <MorphPiece
          progress={morphProgress}
          preset="left"
          range={[0.1, 0.92]}
          className="lg:col-span-5"
        >
          <div className="flex h-full flex-col justify-between rounded-3xl border border-white/12 bg-gradient-to-br from-[#0A1838]/85 via-[#060E20]/95 to-[#030814] p-6 shadow-2xl sm:p-7">
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5 text-[#F3F5F7]">
                  <CalendarIcon className="h-4 w-4 text-[#E86D7A]" />
                  <span className="font-serif text-2xl italic sm:text-[1.75rem]">
                    {monthLabel}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => stepMonth(-1)}
                    disabled={!canGoPrevMonth}
                    aria-label="Previous month"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#F3F5F7] transition-colors hover:border-white/35 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepMonth(1)}
                    aria-label="Next month"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#F3F5F7] transition-colors hover:border-white/35"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-7 gap-1.5 text-center font-mono text-[11px] tracking-[0.16em] text-[#97AED6]/75 uppercase">
                {WEEKDAYS.map((day) => (
                  <div key={day} className="py-2">
                    {day}
                  </div>
                ))}
              </div>

              <div
                className="mt-1 grid grid-cols-7 gap-x-1.5 gap-y-2.5"
                role="grid"
                aria-label={`Calendar for ${monthLabel}`}
              >
                {calendarDays.map((cell, index) => {
                  if (!cell.day || !cell.iso) {
                    return <div key={`empty-${index}`} className="mx-auto h-11 w-11 sm:h-12 sm:w-12" />;
                  }

                  const isSelected = !dateFlexible && selectedDate === cell.iso;
                  const isToday = cell.iso === todayIso;

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      disabled={cell.isPast}
                      onClick={() => handleSelectCalendarDate(cell.iso!)}
                      aria-pressed={isSelected}
                      aria-label={formatReadableDate(cell.iso)}
                      className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full font-mono text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7EFF] sm:h-12 sm:w-12 ${
                        cell.isPast
                          ? 'cursor-not-allowed text-white/15'
                          : isSelected
                            ? 'bg-[#C83E4D] font-semibold text-white shadow-md'
                            : isToday
                              ? 'border border-[#3D7EFF]/70 font-medium text-[#F3F5F7] hover:bg-white/10'
                              : 'text-[#97AED6] hover:bg-white/10 hover:text-[#F3F5F7]'
                      }`}
                    >
                      {cell.day}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/10 pt-5">
              <span className="font-mono text-sm text-[#F3F5F7]">{dateDisplay}</span>

              <button
                type="button"
                onClick={() => {
                  setDateFlexible((prev) => !prev);
                  if (!dateFlexible) setSelectedDate('');
                }}
                aria-pressed={dateFlexible}
                className={`rounded-full border px-4 py-2 font-mono text-[11px] tracking-[0.14em] uppercase transition-colors ${
                  dateFlexible
                    ? 'border-[#3D7EFF] bg-[#3D7EFF]/20 text-[#F3F5F7]'
                    : 'border-white/15 bg-white/5 text-[#97AED6] hover:border-white/30 hover:text-white'
                }`}
              >
                Flexible Date
              </button>
            </div>
          </div>
        </MorphPiece>

        {/* Right: Lean Form with Modern Animated Select Dropdowns */}
        <MorphPiece
          progress={morphProgress}
          preset="right"
          range={[0.16, 0.96]}
          className="lg:col-span-7"
        >
          <div className="flex h-full flex-col justify-center rounded-3xl border border-white/12 bg-gradient-to-br from-[#0A1838]/80 via-[#060E20]/95 to-[#030814] p-6 shadow-2xl sm:p-8">
            {submitted ? (
              <div className="rounded-2xl border border-[#3D7EFF]/35 bg-[#10244E]/75 p-6">
                <p className="font-serif text-3xl italic text-[#F3F5F7]">
                  {sendStatus === 'sent'
                    ? `Inquiry sent for ${name}`
                    : replyMethod === 'phone'
                      ? `Callback request ready for ${name}`
                      : `Inquiry ready for ${name}`}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#97AED6]">
                  {INQUIRY_LABELS[selectedKind]} · {dateDisplay}
                  {replyMethod === 'phone' ? ` · Call ${phone} (${callWindow})` : ''}
                  {replyMethod === 'messenger' ? ` · Messenger ${messengerHandle}` : ''}
                  {contextField ? ` · ${contextField}` : ''}
                </p>
                {sendStatus === 'sent' ? (
                  <p className="mt-2 text-xs text-[#97AED6]/85">
                    Delivered to <span className="text-[#F3F5F7]">{MANAGEMENT_EMAIL}</span>. You can also send via your email app or copy a copy below.
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-[#E86D7A]/90">
                    Direct web delivery was unavailable—use your email app or copy the inquiry details below to send to {MANAGEMENT_EMAIL}.
                  </p>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href={buildMailtoHref()}
                    className="inline-flex items-center gap-2 rounded-full bg-[#C83E4D] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-white uppercase transition-colors hover:bg-[#d84c5b]"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send via Email App
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyBrief}
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-xs font-medium text-[#F3F5F7] transition-colors hover:border-white/35"
                  >
                    {briefCopied ? <Check className="h-3.5 w-3.5 text-[#3D7EFF]" /> : <Copy className="h-3.5 w-3.5" />}
                    {briefCopied ? 'Copied' : 'Copy Details'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-3 text-xs font-medium text-[#97AED6] transition-colors hover:border-white/35 hover:text-[#F3F5F7]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Edit
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
                  <span className="font-mono text-[10px] tracking-[0.18em] text-[#97AED6]/80 uppercase">
                    Preferred Contact
                  </span>
                  <div
                    role="group"
                    aria-label="Preferred contact method"
                    className="inline-flex rounded-full border border-white/15 bg-[#030814]/80 p-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => setReplyMethod('email')}
                      aria-pressed={replyMethod === 'email'}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase transition-colors ${
                        replyMethod === 'email'
                          ? 'bg-[#F3F5F7] text-[#060E20]'
                          : 'text-[#97AED6] hover:text-white'
                      }`}
                    >
                      <Mail className="h-3 w-3" />
                      Email
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplyMethod('phone')}
                      aria-pressed={replyMethod === 'phone'}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase transition-colors ${
                        replyMethod === 'phone'
                          ? 'bg-[#C83E4D] text-white'
                          : 'text-[#97AED6] hover:text-white'
                      }`}
                    >
                      <Phone className="h-3 w-3" />
                      Phone Call
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplyMethod('messenger')}
                      aria-pressed={replyMethod === 'messenger'}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase transition-colors ${
                        replyMethod === 'messenger'
                          ? 'bg-[#3D7EFF] text-white'
                          : 'text-[#97AED6] hover:text-white'
                      }`}
                    >
                      <MessageCircle className="h-3 w-3" />
                      Messenger
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="booking-name" className="block text-xs font-medium text-[#97AED6]">
                      Name *
                    </label>
                    <input
                      id="booking-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#030814]/80 px-3.5 py-2.5 text-sm text-[#F3F5F7] placeholder:text-[#97AED6]/40 focus:border-[#3D7EFF] focus:outline-none"
                    />
                  </div>

                  {replyMethod === 'phone' ? (
                    <div>
                      <label htmlFor="booking-phone" className="block text-xs font-medium text-[#97AED6]">
                        Phone / Viber / WhatsApp *
                      </label>
                      <input
                        id="booking-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+63 9XX XXX XXXX"
                        className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#030814]/80 px-3.5 py-2.5 text-sm text-[#F3F5F7] placeholder:text-[#97AED6]/40 focus:border-[#3D7EFF] focus:outline-none"
                      />
                    </div>
                  ) : replyMethod === 'messenger' ? (
                    <div>
                      <label htmlFor="booking-messenger" className="block text-xs font-medium text-[#97AED6]">
                        Your FB / Messenger *
                      </label>
                      <input
                        id="booking-messenger"
                        type="text"
                        required
                        value={messengerHandle}
                        onChange={(e) => setMessengerHandle(e.target.value)}
                        placeholder="FB name or m.me/username"
                        className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#030814]/80 px-3.5 py-2.5 text-sm text-[#F3F5F7] placeholder:text-[#97AED6]/40 focus:border-[#3D7EFF] focus:outline-none"
                      />
                    </div>
                  ) : (
                    <div>
                      <label htmlFor="booking-email" className="block text-xs font-medium text-[#97AED6]">
                        Email *
                      </label>
                      <input
                        id="booking-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@domain.com"
                        className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#030814]/80 px-3.5 py-2.5 text-sm text-[#F3F5F7] placeholder:text-[#97AED6]/40 focus:border-[#3D7EFF] focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="booking-kind" className="block text-xs font-medium text-[#97AED6]">
                      Inquiry Type
                    </label>
                    <select
                      id="booking-kind"
                      name="inquiryType"
                      value={selectedKind}
                      onChange={(e) => onChangeKind(e.target.value as InquiryKind)}
                      className="kerls-select mt-1.5"
                    >
                      <option value="event">Live Show / Event</option>
                      <option value="collab">Feature / Studio Collab</option>
                      <option value="sync">Sync / Licensing</option>
                      <option value="press">Press / Interview</option>
                    </select>
                  </div>

                  <div ref={locationBoxRef} className="relative">
                    <label htmlFor="booking-context" className="block text-xs font-medium text-[#97AED6]">
                      {selectedKind === 'event'
                        ? 'City & Venue'
                        : selectedKind === 'collab'
                          ? 'Demo or Social Link'
                          : 'Brand / Publication'}
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="booking-context"
                        type={selectedKind === 'collab' ? 'url' : 'text'}
                        value={contextField}
                        autoComplete="off"
                        role={selectedKind === 'event' ? 'combobox' : undefined}
                        aria-expanded={selectedKind === 'event' ? locationOpen : undefined}
                        aria-controls={selectedKind === 'event' ? 'booking-location-listbox' : undefined}
                        aria-autocomplete={selectedKind === 'event' ? 'list' : undefined}
                        onFocus={() => {
                          if (selectedKind === 'event') setLocationOpen(true);
                        }}
                        onChange={(e) => {
                          setContextField(e.target.value);
                          if (selectedKind === 'event') setLocationOpen(true);
                        }}
                        onKeyDown={(e) => {
                          if (selectedKind !== 'event' || !locationOpen) return;
                          if (e.key === 'ArrowDown') {
                            e.preventDefault();
                            setHighlightedIdx((prev) =>
                              locationResults.length === 0 ? -1 : (prev + 1) % locationResults.length,
                            );
                          } else if (e.key === 'ArrowUp') {
                            e.preventDefault();
                            setHighlightedIdx((prev) =>
                              locationResults.length === 0
                                ? -1
                                : (prev - 1 + locationResults.length) % locationResults.length,
                            );
                          } else if (e.key === 'Enter' && highlightedIdx >= 0 && locationResults[highlightedIdx]) {
                            e.preventDefault();
                            handleSelectLocation(locationResults[highlightedIdx]);
                          } else if (e.key === 'Escape') {
                            setLocationOpen(false);
                          }
                        }}
                        placeholder={
                          selectedKind === 'event'
                            ? 'Search city or venue...'
                            : selectedKind === 'collab'
                              ? 'https://...'
                              : 'e.g. Publication or Brand'
                        }
                        className={`w-full rounded-xl border border-white/12 bg-[#030814]/80 py-2.5 pl-3.5 text-sm text-[#F3F5F7] placeholder:text-[#97AED6]/40 focus:border-[#3D7EFF] focus:outline-none ${
                          selectedKind === 'event' ? 'pr-9' : 'pr-3.5'
                        }`}
                      />
                      {selectedKind === 'event' && (
                        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#97AED6]/60">
                          {locationLoading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#3D7EFF]" />
                          ) : (
                            <MapPin className="h-3.5 w-3.5" />
                          )}
                        </span>
                      )}
                    </div>

                    {selectedKind === 'event' && locationOpen && (
                      <ul
                        id="booking-location-listbox"
                        role="listbox"
                        aria-label="Location suggestions"
                        className="absolute right-0 left-0 z-30 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-white/15 bg-[#060E20]/98 p-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.75)] backdrop-blur-md"
                      >
                        {locationResults.length === 0 ? (
                          <li className="px-3 py-2 text-xs text-[#97AED6]/70">
                            {locationLoading ? 'Searching locations...' : 'No matching places — keep typing your venue.'}
                          </li>
                        ) : (
                          locationResults.map((item, idx) => {
                            const isHighlighted = idx === highlightedIdx;
                            return (
                              <li
                                key={item.id}
                                role="option"
                                aria-selected={isHighlighted}
                              >
                                <button
                                  type="button"
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    handleSelectLocation(item);
                                  }}
                                  onMouseEnter={() => setHighlightedIdx(idx)}
                                  className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                                    isHighlighted
                                      ? 'bg-[#10244E] text-white'
                                      : 'text-[#F3F5F7] hover:bg-white/5'
                                  }`}
                                >
                                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3D7EFF]" />
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-xs font-medium">
                                      {item.primary}
                                    </span>
                                    {item.secondary && (
                                      <span className="block truncate text-[11px] text-[#97AED6]/75">
                                        {item.secondary}
                                      </span>
                                    )}
                                  </span>
                                </button>
                              </li>
                            );
                          })
                        )}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="booking-scope" className="block text-xs font-medium text-[#97AED6]">
                      {selectedKind === 'event'
                        ? 'Event Format & Setup'
                        : selectedKind === 'collab'
                          ? 'Collaboration Type'
                          : selectedKind === 'sync'
                            ? 'Usage Scope'
                            : 'Interview Format'}
                    </label>
                    <select
                      id="booking-scope"
                      name="scope"
                      value={scopeOption}
                      onChange={(e) => setScopeOption(e.target.value)}
                      className="kerls-select mt-1.5"
                    >
                      {selectedKind === 'event' && (
                        <>
                          <option>Solo Set (30–45 min)</option>
                          <option>Acoustic / Intimate Set</option>
                          <option>Festival / Concert Showcase</option>
                          <option>Private / Corporate Event</option>
                        </>
                      )}
                      {selectedKind === 'collab' && (
                        <>
                          <option>Guest Verse / Vocal Feature</option>
                          <option>Songwriting / Topline</option>
                          <option>Full Co-Production</option>
                        </>
                      )}
                      {selectedKind === 'sync' && (
                        <>
                          <option>Brand / Commercial Campaign</option>
                          <option>Film / Documentary</option>
                          <option>Social / Editorial Video</option>
                        </>
                      )}
                      {selectedKind === 'press' && (
                        <>
                          <option>Interview / Podcast</option>
                          <option>Feature Story / Review</option>
                          <option>Live Acoustic Session</option>
                        </>
                      )}
                    </select>
                  </div>

                  {replyMethod === 'phone' ? (
                    <div>
                      <label htmlFor="booking-call-time" className="block text-xs font-medium text-[#97AED6]">
                        Best Time to Call
                      </label>
                      <select
                        id="booking-call-time"
                        name="callWindow"
                        value={callWindow}
                        onChange={(e) => setCallWindow(e.target.value)}
                        className="kerls-select mt-1.5"
                      >
                        <option>Morning (9 AM – 12 PM)</option>
                        <option>Afternoon (1 PM – 5 PM)</option>
                        <option>Evening (6 PM – 9 PM)</option>
                        <option>Flexible / Anytime</option>
                      </select>
                    </div>
                  ) : (
                    (selectedKind === 'event' || selectedKind === 'sync') && (
                      <div>
                        <label htmlFor="booking-budget" className="block text-xs font-medium text-[#97AED6]">
                          Estimated Budget
                        </label>
                        <select
                          id="booking-budget"
                          name="budget"
                          value={budgetRange}
                          onChange={(e) => setBudgetRange(e.target.value)}
                          className="kerls-select mt-1.5"
                        >
                          <option>To Be Discussed</option>
                          <option>Under ₱15,000</option>
                          <option>₱15,000 – ₱35,000</option>
                          <option>₱35,000 – ₱75,000</option>
                          <option>₱75,000+</option>
                        </select>
                      </div>
                    )
                  )}
                </div>

                <div>
                  <label htmlFor="booking-message" className="block text-xs font-medium text-[#97AED6]">
                    Notes *
                  </label>
                  <textarea
                    id="booking-message"
                    required
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share timing, sound setup, or project details..."
                    className="mt-1.5 w-full resize-none rounded-xl border border-white/12 bg-[#030814]/80 px-3.5 py-2.5 text-sm text-[#F3F5F7] placeholder:text-[#97AED6]/40 focus:border-[#3D7EFF] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-[11px] text-[#97AED6]">
                      Direct: <span className="text-[#F3F5F7]">{MANAGEMENT_EMAIL}</span>
                    </span>
                    <a
                      href={MESSENGER_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#3D7EFF]/45 bg-[#3D7EFF]/12 px-3.5 py-1.5 font-mono text-[11px] text-[#97AED6] transition-colors hover:border-[#3D7EFF] hover:bg-[#3D7EFF]/25 hover:text-white"
                    >
                      <MessageCircle className="h-3.5 w-3.5 text-[#3D7EFF]" />
                      Direct Messenger
                    </a>
                  </div>
                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex items-center gap-2 rounded-full bg-[#C83E4D] px-6 py-2.5 text-xs font-semibold tracking-[0.14em] text-white uppercase transition-colors hover:bg-[#d84c5b] disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83E4D]"
                  >
                    {sending ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" />
                        Send Inquiry
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </MorphPiece>
      </div>
    </section>
  );
}
