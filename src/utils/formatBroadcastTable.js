/**
 * Formats removed broadcast buttons as an ASCII table
 * 
 * ====== BUSINESS LOGIC: Broadcast Button Table Formatting ======
 * 
 * Creates a formatted ASCII table showing broadcast buttons that were removed
 * from the source layout before copying. Useful for transparency and auditing.
 * 
 * @param {Array<Object>} broadcastButtons - Array of broadcast button objects
 * @returns {string} - Formatted ASCII table string
 */
export function formatBroadcastTable(broadcastButtons) {
  // Handle empty case
  if (!broadcastButtons || broadcastButtons.length === 0) {
    return 'No broadcast buttons were removed.';
  }

  // ====== Build table rows ======
  const rows = [];
  
  // Add header
  rows.push('Broadcast Buttons Removed from Source Layout:\n');
  rows.push('| Page # | Position | Button ID | Button Label |');
  rows.push('|--------|----------|-----------|--------------|');

  // Add data rows
  for (const button of broadcastButtons) {
    const page = button.page === 0 ? 'p0' : `p${button.page}`;
    const position = button.position !== null ? button.position : 'N/A';
    const buttonId = button.buttonId || 'N/A';
    const buttonLabel = button.buttonLabel || 'N/A';

    // Truncate label if too long
    const truncatedLabel = buttonLabel.length > 30 
      ? buttonLabel.substring(0, 27) + '...' 
      : buttonLabel;

    rows.push(
      `| ${page.padEnd(6)} | ${String(position).padEnd(8)} | ${buttonId.padEnd(9)} | ${truncatedLabel.padEnd(12)} |`
    );
  }

  return rows.join('\n');
}

/**
 * ====== END BUSINESS LOGIC ======
 */

export default formatBroadcastTable;
