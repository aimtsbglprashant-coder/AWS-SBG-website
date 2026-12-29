export function formatEventSource(event) {
  const lines = [
    `Event: ${event.title || ''}`,
    event.date ? `Date: ${event.date}` : '',
    event.time ? `Time: ${event.time}` : '',
    event.mode ? `Mode: ${event.mode}` : '',
    event.venue ? `Venue: ${event.venue}` : '',
    event.speakerName ? `Speaker: ${event.speakerName}` : '',
    event.registrationStatus ? `Registration: ${event.registrationStatus}` : '',
    event.description ? `Details: ${event.description}` : '',
  ].filter(Boolean);

  return {
    sourceKey: `event:${event._id}`,
    sourceType: 'event',
    title: event.title || 'Event',
    url: event.slug ? `/events/${event.slug}` : '/events',
    text: lines.join('\n'),
  };
}
