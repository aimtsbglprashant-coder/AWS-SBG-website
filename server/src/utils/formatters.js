/**
 * Cleans and formats participant names into clean Title Case.
 * Example: "  rOhIt   kUmAr " -> "Rohit Kumar"
 */
export const formatParticipantName = (name) => {
  if (!name || typeof name !== 'string') return '';
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
};
