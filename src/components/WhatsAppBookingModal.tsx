import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { CheckCircle2, ExternalLink, MessageCircle, X } from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { PlaceItem } from '../types';

interface WhatsAppBookingModalProps {
  place: PlaceItem | null;
  onClose: () => void;
}

export const WhatsAppBookingModal: React.FC<WhatsAppBookingModalProps> = ({ place, onClose }) => {
  const [guestName, setGuestName] = useState('');
  const [partySize, setPartySize] = useState(2);
  const [visitDate, setVisitDate] = useState('2026-12-25');
  const [notes, setNotes] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  if (!place) return null;

  const cleanDigits = (place.phone || '+256701220087').replace(/[^\d]/g, '');
  const messageText = `Hello ${place.name}, I found you on the Fort Portal Top 15 Christmas Places 2026 guide (DAK Digital). I would like to book for ${partySize} guest(s) on ${visitDate}${
    guestName ? ` under ${guestName}` : ''
  }. ${notes ? `Notes: ${notes}.` : ''} Please confirm availability for "${place.christmasOffer}".`;
  const whatsappUrl = `https://wa.me/${cleanDigits}?text=${encodeURIComponent(messageText)}`;

  const handleConfirmInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    const safeGuestName = (guestName.trim() || 'Visitor').slice(0, 80);
    const safePartySize = Math.max(1, Math.min(50, Math.round(partySize) || 2));
    const safeDate = (visitDate.trim() || '2026-12-25').slice(0, 20);

    try {
      await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          placeName: place.name,
          guestName: safeGuestName,
          partySize: safePartySize,
          visitDate: safeDate,
          channel: 'whatsapp',
        }),
      });
    } catch {
      // Non-blocking Express log
    }

    const currentUser = auth.currentUser;
    if (currentUser && currentUser.emailVerified) {
      const inquiryId = `inq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      try {
        await setDoc(doc(db, 'inquiries', inquiryId), {
          ownerUid: currentUser.uid,
          placeId: place.id.slice(0, 128),
          placeName: place.name.slice(0, 140),
          guestName: safeGuestName,
          partySize: safePartySize,
          visitDate: safeDate,
          channel: 'whatsapp',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `inquiries/${inquiryId}`);
      }
    }

    setConfirmed(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] text-[#112219] dark:text-emerald-50 shadow-2xl">
        <div className="flex items-center justify-between bg-[#123524] px-5 py-4 text-white">
          <div>
            <h2 id="booking-modal-title" className="font-display text-lg font-semibold">
              Reserve via WhatsApp
            </h2>
            <p className="text-xs text-emerald-100/80 truncate">{place.name}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmed(false);
              onClose();
            }}
            aria-label="Close booking dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/10 text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {confirmed ? (
          <div className="p-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[#15803D] dark:text-[#E4B65B]" />
            <h3 className="font-display mt-3 text-xl font-semibold">
              Reservation Message Ready
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-emerald-950/75 dark:text-emerald-100/75">
              Your inquiry for <strong>{place.name}</strong> ({partySize} guests on {visitDate}) is
              prepared. Open WhatsApp below to send it directly to the venue.
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#166534]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Open WhatsApp Chat</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={() => {
                  setConfirmed(false);
                  onClose();
                }}
                className="rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 px-4 py-2 text-xs font-medium hover:bg-emerald-950/5 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleConfirmInquiry(e)} className="space-y-4 p-5">
            <div className="rounded-lg border border-[#C8922B]/35 bg-[#C8922B]/10 px-3.5 py-2.5 text-xs">
              <span className="font-semibold text-[#A16D10] dark:text-[#E4B65B]">Offer: </span>
              <span>{place.christmasOffer}</span>
            </div>

            <div>
              <label htmlFor="guest-name" className="block text-xs font-semibold mb-1">
                Your Name
              </label>
              <input
                id="guest-name"
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="e.g. Grace A."
                className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-white dark:bg-[#13221B] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="visit-date" className="block text-xs font-semibold mb-1">
                  Visit Date
                </label>
                <input
                  id="visit-date"
                  type="date"
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-white dark:bg-[#13221B] px-3 py-2 text-sm font-mono-nums focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>

              <div>
                <label htmlFor="party-size" className="block text-xs font-semibold mb-1">
                  Guests
                </label>
                <input
                  id="party-size"
                  type="number"
                  min={1}
                  max={50}
                  value={partySize}
                  onChange={(e) => setPartySize(Number(e.target.value) || 1)}
                  className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-white dark:bg-[#13221B] px-3 py-2 text-sm font-mono-nums focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="booking-notes" className="block text-xs font-semibold mb-1">
                Special Requests (Optional)
              </label>
              <input
                id="booking-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Garden table, MoMo deposit, family room"
                className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-white dark:bg-[#13221B] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]"
              />
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] cursor-pointer"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Prepare WhatsApp Booking</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
