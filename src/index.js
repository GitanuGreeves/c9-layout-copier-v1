import readlineSync from 'readline-sync';
import { validateCredentials } from './utils/auth.js';
import { parseUsernameInput } from './utils/parseUsernameInput.js';
import { parseGroupIdInput } from './utils/parseGroupIdInput.js';
import { getUserIds } from './modules/getUserIds.js';
import { getGroupUsers } from './modules/getGroupUsers.js';
import { getButtonLayout } from './modules/getButtonLayout.js';
import { detectBroadcastButtons } from './utils/detectBroadcastButtons.js';
import { removeBroadcastButtons } from './utils/removeBroadcastButtons.js';
import { analyzeLayout } from './utils/analyzeLayout.js';
import { formatBroadcastTable } from './utils/formatBroadcastTable.js';
import { backupLayout } from './modules/backupLayout.js';
import { updateLayout } from './modules/updateLayout.js';

console.log('=================================');
console.log('C9 Layout Copier');
console.log('=================================\n');
console.log('This tool copies button layouts from one user to multiple users.\n');

// Validate credentials before proceeding
try {
  validateCredentials();
} catch (error) {
  console.error('❌ Configuration Error:\n');
  console.error(error.message);
  console.error('\nExiting.\n');
  process.exit(1);
}

async function main() {
  try {
    // ====== STEP 1: SOURCE USER INPUT AND ANALYSIS ======
    console.log('====== Step 1: Source User ======\n');
    
    let sourceUserId = null;
    let sourceUsername = null;
    let sourceLayout = null;
    let removedBroadcastButtons = [];
    
    // Prompt for source username with validation
    while (!sourceUserId) {
      const input = readlineSync.question('Enter source username: ');
      
      const parsed = parseUsernameInput(input);
      
      if (parsed.invalid.length > 0) {
        console.log(`\n⚠️  Invalid username: ${parsed.invalid.join(', ')}`);
        console.log('Username must be lowercase alphanumeric and start with a letter.\n');
        continue;
      }
      
      if (parsed.valid.length === 0) {
        console.log('No username entered. Please try again.\n');
        continue;
      }
      
      if (parsed.valid.length > 1) {
        console.log('\n⚠️  Please enter only ONE source username.\n');
        continue;
      }
      
      const username = parsed.valid[0];
      console.log(`\nFetching user ID for: ${username}\n`);
      
      try {
        const userIdsResult = await getUserIds([username]);
        
        if (userIdsResult.invalidUsers.length > 0) {
          console.log(`✗ User not found: ${username}`);
          console.log('Please check the username and try again.\n');
          continue;
        }
        
        sourceUserId = userIdsResult.validUsers[0].userId;
        sourceUsername = username;
        console.log(`✓ Found user: ${username} (ID: ${sourceUserId})\n`);
        
      } catch (error) {
        console.error(`✗ Error fetching user ID: ${error.message}\n`);
        continue;
      }
    }
    
    // Fetch source user's layout
    console.log('Fetching source user\'s button layout...');
    
    try {
      sourceLayout = await getButtonLayout(sourceUserId);
      console.log('✓ Layout fetched successfully\n');
    } catch (error) {
      console.error(`✗ Error fetching layout: ${error.message}`);
      console.error('\nExiting.\n');
      process.exit(1);
    }
    
    // Detect broadcast buttons immediately
    const broadcastButtons = detectBroadcastButtons(sourceLayout);
    
    if (broadcastButtons.length > 0) {
      // Broadcast buttons found - warn and give option
      console.log('⚠️  WARNING: Group Broadcast Buttons Detected\n');
      console.log(`The source user's layout contains ${broadcastButtons.length} Group Broadcast button(s).`);
      console.log('Due to an API limitation, these buttons cannot be copied via the Management API.\n');
      
      console.log('Options:');
      console.log('  1. Abort (exit the program)');
      console.log('  2. Continue (copy layout WITHOUT broadcast buttons)\n');
      
      const choice = readlineSync.question('Enter choice (1 or 2): ').trim();
      
      if (choice === '1') {
        console.log('\nOperation aborted. Exiting.\n');
        process.exit(0);
      } else if (choice === '2') {
        console.log('\nRemoving broadcast buttons from layout...');
        const result = removeBroadcastButtons(sourceLayout);
        sourceLayout = result.modifiedLayout;
        removedBroadcastButtons = result.removedButtons;
        console.log(`✓ Removed ${removedBroadcastButtons.length} broadcast button(s)\n`);
      } else {
        console.log('\n✗ Invalid choice. Exiting.\n');
        process.exit(1);
      }
    }
    
    // Analyze the layout (after broadcast removal if applicable)
    const analysis = analyzeLayout(sourceLayout);
    
    console.log('Source Layout Summary:\n');
    console.log('| Metric        | Value |');
    console.log('|---------------|-------|');
    console.log(`| Total Buttons | ${analysis.totalButtons.toString().padEnd(5)} |`);
    console.log(`| Total Pages   | ${analysis.totalPages.toString().padEnd(5)} |`);
    console.log(`| Blank Pages   | ${analysis.blankPages.toString().padEnd(5)} |`);
    
    if (removedBroadcastButtons.length > 0) {
      console.log('\nNote: Button count shown above is AFTER removing broadcast buttons.\n');
    } else {
      console.log('');
    }
    
    console.log('✓ Source user analysis complete.\n');
    
    // ====== STEP 2: TARGET USERS INPUT ======
    console.log('====== Step 2: Target Users ======\n');
    
    let validTargetUsers = [];
    
    // Prompt for input method
    console.log('Choose input method:');
    console.log('  1. Enter usernames');
    console.log('  2. Enter group IDs\n');
    
    const inputChoice = readlineSync.question('Enter choice (1 or 2): ').trim();
    
    if (inputChoice !== '1' && inputChoice !== '2') {
      console.log('\n✗ Invalid choice. Exiting.\n');
      process.exit(1);
    }
    
    console.log('');
    
    if (inputChoice === '1') {
      // ====== Option 1: Username input ======
      while (validTargetUsers.length === 0) {
        const input = readlineSync.question('Enter comma-separated target usernames: ');
        
        const parsed = parseUsernameInput(input);
        
        if (parsed.invalid.length > 0) {
          console.log(`\n⚠️  Invalid usernames detected: ${parsed.invalid.join(', ')}`);
          console.log('Usernames must be lowercase alphanumeric and start with a letter.\n');
        }
        
        if (parsed.valid.length === 0) {
          console.log('No valid usernames entered. Please try again.\n');
          continue;
        }
        
        const usernames = parsed.valid;
        console.log(`\nProcessing ${usernames.length} username(s): ${usernames.join(', ')}\n`);
        
        // Get user IDs from usernames
        console.log('Fetching user IDs...');
        const userIdsResult = await getUserIds(usernames);
        
        console.log(`✓ Found ${userIdsResult.validUsers.length} valid user(s)`);
        
        if (userIdsResult.invalidUsers.length > 0) {
          console.log(`✗ Invalid usernames: ${userIdsResult.invalidUsers.join(', ')}\n`);
          
          if (userIdsResult.validUsers.length === 0) {
            console.log('No valid users found. Please try again.\n');
            continue;
          }
          
          const continueWithValid = readlineSync.keyInYN('Continue with valid users only?');
          if (!continueWithValid) {
            console.log('');
            continue;
          }
        }
        
        validTargetUsers = userIdsResult.validUsers;
      }
    } else {
      // ====== Option 2: Group ID input ======
      while (validTargetUsers.length === 0) {
        const input = readlineSync.question('Enter comma-separated group IDs: ');
        
        const parsed = parseGroupIdInput(input);
        
        if (parsed.invalid.length > 0) {
          console.log(`\n⚠️  Invalid group IDs detected: ${parsed.invalid.join(', ')}`);
          console.log('Group IDs must be positive integers.\n');
        }
        
        if (parsed.valid.length === 0) {
          console.log('No valid group IDs entered. Please try again.\n');
          continue;
        }
        
        const groupIds = parsed.valid;
        console.log(`\nProcessing ${groupIds.length} group ID(s): ${groupIds.join(', ')}\n`);
        
        // Get user IDs from groups
        console.log('Fetching group members...');
        const groupResult = await getGroupUsers(groupIds);
        
        // Display group information
        console.log(`✓ Found ${groupResult.groups.length} group(s):\n`);
        for (const group of groupResult.groups) {
          console.log(`  - ${group.groupName} (ID: ${group.groupId}): ${group.userCount} user(s)`);
        }
        
        if (groupResult.invalidGroupIds.length > 0) {
          console.log(`\n✗ Invalid group IDs: ${groupResult.invalidGroupIds.join(', ')}`);
        }
        
        console.log(`\n✓ Total unique users: ${groupResult.userIds.length}`);
        
        if (groupResult.userIds.length === 0) {
          console.log('\nNo users found in specified group(s). Please try again.\n');
          continue;
        }
        
        // Convert userIds to validTargetUsers format (without usernames)
        validTargetUsers = groupResult.userIds.map(userId => ({
          userId,
          username: null // No username available from group lookup
        }));
      }
    }
    
    console.log('');
    console.log('✓ Target users identified.\n');
    
    // ====== STEP 3: BACKUP OPTION ======
    console.log('====== Step 3: Backup & Copy ======\n');
    
    // Display prominent warning about permissions
    console.log('⚠️  IMPORTANT: Connection Permissions Required\n');
    console.log('Before copying layouts, ensure that ALL target users have been granted');
    console.log('permission to access every connection referenced in the source layout.');
    console.log('If a user lacks permission to a connection, the copy will FAIL for that user.\n');
    
    console.log('Choose an option:');
    console.log('  1. Copy layout to all target users (no backup)');
    console.log('  2. Backup target layouts first, then copy\n');
    
    const backupChoice = readlineSync.question('Enter choice (1 or 2): ').trim();
    
    if (backupChoice !== '1' && backupChoice !== '2') {
      console.log('\n✗ Invalid choice. Exiting.\n');
      process.exit(1);
    }
    
    console.log('');
    
    let backupsCreated = false;
    const backupPaths = [];
    
    if (backupChoice === '2') {
      console.log('Creating backups of target user layouts...\n');
      
      for (const targetUser of validTargetUsers) {
        const displayName = targetUser.username || `userId ${targetUser.userId}`;
        process.stdout.write(`  ${displayName}... `);
        
        try {
          // Fetch current layout
          const currentLayout = await getButtonLayout(targetUser.userId);
          
          // Backup to disk
          const backupPath = await backupLayout(targetUser.userId, currentLayout);
          backupPaths.push(backupPath);
          
          console.log('✓');
        } catch (error) {
          console.log(`✗ (${error.message})`);
        }
      }
      
      backupsCreated = true;
      console.log(`\n✓ Created ${backupPaths.length} backup(s)\n`);
    }
    
    // ====== STEP 4: EXECUTE COPY ======
    console.log('Copying layout to target users...\n');
    
    const successResults = [];
    const failureResults = [];
    
    for (let i = 0; i < validTargetUsers.length; i++) {
      const targetUser = validTargetUsers[i];
      const displayName = targetUser.username || `userId ${targetUser.userId}`;
      
      process.stdout.write(`  ${displayName}... `);
      
      const result = await updateLayout(targetUser.userId, sourceLayout);
      
      if (result.success) {
        successResults.push(displayName);
        console.log('✓');
      } else {
        failureResults.push({ name: displayName, error: result.error });
        console.log(`✗ (${result.error})`);
      }
      
      // Rate limit: 3s delay for 20+ users
      if (validTargetUsers.length >= 20 && i < validTargetUsers.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 3000));
      }
    }
    
    console.log('');
    
    // ====== STEP 5: DISPLAY SUMMARY ======
    console.log('=================================');
    console.log('Copy Operation Complete');
    console.log('=================================\n');
    
    // Success summary
    if (successResults.length > 0) {
      console.log(`✓ Successfully copied layout to ${successResults.length} user(s):\n`);
      for (const name of successResults) {
        console.log(`  - ${name}`);
      }
      console.log('');
    }
    
    // Failure summary
    if (failureResults.length > 0) {
      console.log(`✗ Failed to copy layout to ${failureResults.length} user(s):\n`);
      for (const failure of failureResults) {
        console.log(`  - ${failure.name}: ${failure.error}`);
      }
      console.log('');
    }
    
    // Broadcast buttons removed summary
    if (removedBroadcastButtons.length > 0) {
      console.log(formatBroadcastTable(removedBroadcastButtons));
      console.log('');
    }
    
    // Backup location summary
    if (backupsCreated && backupPaths.length > 0) {
      console.log(`Backups saved to: backups/ directory`);
      console.log(`(${backupPaths.length} file(s) created)\n`);
    }
    
    console.log('=================================\n');
    
  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
    console.error('\nExiting.\n');
    process.exit(1);
  }
}

// Run main function
main();
