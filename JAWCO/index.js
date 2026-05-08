import 'dotenv/config';
import inquirer from 'inquirer';
import { collectEvidence } from './src/jira/collectEvidence.js';
import { searchUser } from './src/confluence/searchUser.js';

async function showMenu() {
  console.log('\nSelect an automation to run:');
  console.log('1. Jira - Collect Evidence');
  console.log('2. Confluence - Search User Profile');
  console.log('3. Exit\n');

  const { action } = await inquirer.prompt([
    {
      type: 'input',
      name: 'action',
      message: 'Enter your choice (1-3):',
      validate: (input) => {
        const num = parseInt(input);
        if (num >= 1 && num <= 3) return true;
        return 'Please enter 1, 2, or 3';
      }
    }
  ]);

  const choice = parseInt(action);
  if (choice === 1) return 'jira';
  if (choice === 2) return 'confluence';
  return 'exit';
}

async function runJiraAutomation() {
  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'projectName',
      message: 'Enter project name (e.g., Accuracy - Policy Compliance):',
      validate: (input) => input.trim() !== '' || 'Project name is required'
    },
    {
      type: 'input',
      name: 'projectKey',
      message: 'Enter project key (e.g., ACPC):',
      validate: (input) => input.trim() !== '' || 'Project key is required'
    }
  ]);

  const username = process.env.USERNAME || 'subkumar';
  const password = process.env.PASSWORD || '#Opusforge1978skrqsbi';

  await collectEvidence(answers.projectName, answers.projectKey, username, password);
}

async function runConfluenceAutomation() {
  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'username',
      message: 'Enter username to search:',
      default: process.env.USERNAME || 'subkumar',
      validate: (input) => input.trim() !== '' || 'Username is required'
    }
  ]);

  const credentials = {
    username: process.env.USERNAME || 'subkumar',
    password: process.env.PASSWORD || '#Opusforge1978skrqsbi'
  };

  await searchUser(answers.username, credentials);
}

async function main() {
  console.log('\n=== Automation Tool ===\n');

  while (true) {
    const action = await showMenu();

    if (action === 'exit') {
      console.log('Process completed');
      process.exit(0);
    }

    try {
      if (action === 'jira') {
        await runJiraAutomation();
      } else if (action === 'confluence') {
        await runConfluenceAutomation();
      }
    } catch (error) {
      console.error('Automation failed:', error.message);
    }

    console.log('\n');
  }
}

main();
