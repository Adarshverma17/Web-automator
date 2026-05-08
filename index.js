import 'dotenv/config';
import inquirer from 'inquirer';
import fs from 'fs';
import path from 'path';
import { loadPlaybook, executePlaybook } from './src/core/playbookExecutor.js';

// Discover all available playbooks
function discoverPlaybooks() {
  const playbooksDir = './config/playbooks';
  const playbooks = [];

  try {
    const files = fs.readdirSync(playbooksDir); // scans files in this dir(playbooksDir)
    
    for (const file of files) {
      if (file.endsWith('.yaml') || file.endsWith('.yml')) {
        const fullPath = path.join(playbooksDir, file);
        // console.log("[LOGGER] ",fullPath); relative full path
        
        try {
          const playbook = loadPlaybook(fullPath); // we get the playbook as JS object from loadPlaybook() function
          playbooks.push({
            path: fullPath,
            config: playbook // the actual playbook object
          }); // storing path and config(playbook object) in playbooks ARRAY
        } catch (error) {
          console.error(`[DISCOVERY] Error loading ${file}: ${error.message}`);
        }
      }
    }
  } catch (error) {
    console.error(`[DISCOVERY] Error reading playbooks directory: ${error.message}`);
  }

  return playbooks;
}

async function showMenu(playbooks) {
  console.log('\nSelect an automation to run:');
  
  playbooks.forEach((pb, index) => {
    console.log(`${index + 1}. ${pb.config.playbook.name} (${pb.config.playbook.app})`);
  });
  
  console.log(`${playbooks.length + 1}. Exit\n`);

  const { action } = await inquirer.prompt([
    {
      type: 'input',
      name: 'action',
      message: `Enter your choice (1-${playbooks.length + 1}):`,
      validate: (input) => {
        const num = parseInt(input);
        if (num >= 1 && num <= playbooks.length + 1) return true;
        return `Please enter a number between 1 and ${playbooks.length + 1}`;
      }
    }
  ]);

  const choice = parseInt(action);
  
  if (choice === playbooks.length + 1) {
    return null; // Exit
  }
  
  return playbooks[choice - 1];
}

async function runPlaybook(playbookData) {
  const playbook = playbookData.config;
  
  console.log(`\n${playbook.playbook.name}`);
  if (playbook.playbook.description) {
    console.log(`${playbook.playbook.description}`);
  }
  console.log('');

  // Collect inputs based on playbook definition
  const inputs = {};
  
  if (playbook.inputs && playbook.inputs.length > 0) {
    const questions = playbook.inputs.map(input => ({
      type: 'input',
      name: input.name,
      message: input.prompt,
      default: input.default,
      validate: (value) => {
        if (input.required && !value.trim()) {
          return `${input.name} is required`;
        }
        if (input.validation?.min_length && value.length < input.validation.min_length) {
          return `Minimum length is ${input.validation.min_length}`;
        }
        return true;
      }
    }));

    const answers = await inquirer.prompt(questions);
    Object.assign(inputs, answers); // merging answers into inputs object
    // console.log("[LOGGER] ",inputs); // inputs object with user-provided values
  }

  // Get credentials
  const credentials = {
    username: process.env.USERNAME ,
    password: process.env.PASSWORD,
    email: process.env.EMAIL
  };

  // Execute the playbook
  await executePlaybook(playbook, inputs, credentials);
}

async function main() {
  console.log('\n=== Dynamic Automation Tool ===\n');
  console.log('[DISCOVERY] Scanning for available playbooks...\n');

  const playbooks = discoverPlaybooks();
  // console.log("[LOGGER] ",playbooks); // array of playbooks
  

  if (playbooks.length === 0) {
    console.error('[ERROR] No playbooks found in config/playbooks/');
    console.error('[ERROR] Please add YAML playbook files to get started.');
    process.exit(1);
  }

  console.log(`[DISCOVERY] Found ${playbooks.length} playbook(s)\n`);

  while (true) {
    const selectedPlaybook = await showMenu(playbooks); // the showMenu fnc. shows the menu and allows user to make a selection, and returns the selected playbook data

    if (!selectedPlaybook) {
      console.log('Process completed');
      process.exit(0);
    }

    try {
      await runPlaybook(selectedPlaybook);
    } catch (error) {
      console.error(`[ERROR] Automation failed: ${error.message}`);
    }

    console.log('\n');
  }
}

main();
