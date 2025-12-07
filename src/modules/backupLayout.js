import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get current directory (ES modules don't have __dirname)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Backs up a button layout to disk
 * 
 * ====== BUSINESS LOGIC: Layout Backup ======
 * 
 * Saves a user's button layout as a JSON file in the backups/ directory.
 * Filename format: {userId}_{timestamp}.json
 * Creates the backups directory if it doesn't exist.
 * 
 * @param {number|string} userId - User ID
 * @param {Object} layout - Button layout object from API
 * @returns {Promise<string>} - Path to the backup file
 */
export async function backupLayout(userId, layout) {
  // Validate inputs
  if (!userId) {
    throw new Error('backupLayout requires a userId');
  }
  
  if (!layout || typeof layout !== 'object') {
    throw new Error('backupLayout requires a valid layout object');
  }

  try {
    // ====== Determine backup directory path ======
    // Go up two levels from src/modules to project root
    const projectRoot = path.resolve(__dirname, '..', '..');
    const backupsDir = path.join(projectRoot, 'backups');

    // ====== Create backups directory if it doesn't exist ======
    if (!fs.existsSync(backupsDir)) {
      fs.mkdirSync(backupsDir, { recursive: true });
    }

    // ====== Generate filename with timestamp ======
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `${userId}_${timestamp}.json`;
    const filePath = path.join(backupsDir, filename);

    // ====== Write layout to file ======
    const jsonContent = JSON.stringify(layout, null, 2);
    fs.writeFileSync(filePath, jsonContent, 'utf8');

    return filePath;

  } catch (error) {
    // Handle file system errors
    if (error.code === 'EACCES') {
      throw new Error(
        `Permission denied: Cannot write to backups directory.\n` +
        `Please check file system permissions.`
      );
    } else if (error.code === 'ENOSPC') {
      throw new Error('Disk space error: Not enough space to save backup.');
    } else {
      throw new Error(`Failed to backup layout: ${error.message}`);
    }
  }
}

/**
 * ====== END BUSINESS LOGIC ======
 */

export default backupLayout;
