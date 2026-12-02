
export interface EventRow {
  id: string;
  dateLocal: string;     // “YYYY-MM-DD hh:mm” (string for display)
  imageUrl: string;      // best-fit image URL
  name: string;          // event name
  genre: string;         // segment/genre display text
  venue: string;         // venue name
  detailsUrl?: string;   // link for “details” new tab
}

export interface EventDetails {
  id: string;
  name: string;
  dateLocal: string;
  timeLocal?: string;
  artists?: { name: string; url?: string }[];
  venue?: string;
  address?: string;
  ticketStatus?: string;
  ticketStatusColor?: string;
  buyTicketAt?: string;
  priceRange?: string;
  seatmap?: string;
  genre?: string;
  googleMapsUrl?: string;
}