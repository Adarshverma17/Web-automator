import 'dotenv/config';
import inquirer from 'inquirer';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import {
  getCaptures,
  generateYAML,
  saveYAML
} from '../src/converter/yamlGenerator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

function displayCaptureList(captures) {
  captures.forEach((capture, index) => {
    console.log(`  ${index + 1}. ${capture}`);
  });
  console.log(`  ${captures.length + 1}. Exit\n`);
}

function buildCaptureChoices(captures) {
  const choices = captures.map((capture, index) => ({
    name: `${index + 1}. ${capture}`,
    value: capture
  }));
  
  choices.push({
    name: `${captures.length + 1}. Exit`,
    value: 'EXIT'
  });
  
  return choices;
}

async function promptCaptureSelection(captures) {
  const { selection } = await inquirer.prompt([
    {
      type: 'input',
      name: 'selection',
      message: 'Select a capture to convert (enter number):',
      validate: (input) => {
        const num = parseInt(input);
        if (isNaN(num) || num < 1 || num > captures.length + 1) {
          return `Please enter a number between 1 and ${captures.length + 1}`;
        }
        return true;
      }
    }
  ]);
  
  const index = parseInt(selection) - 1;
  
  if (index === captures.length) {
    return 'EXIT';
  }
  
  return captures[index];
}

async function promptAppName() {
  const { appName } = await inquirer.prompt([
    {
      type: 'input',
      name: 'appName',
      message: 'Enter the app name (e.g., workday, jira, knowbe4):',
      validate: (input) => {
        if (!input.trim()) {
          return 'App name is required';
        }
        if (!/^[a-zA-Z0-9_-]+$/.test(input.trim())) {
          return 'App name can only contain letters, numbers, hyphens, and underscores';
        }
        return true;
      }
    }
  ]);
  
  return appName.trim();
}

async function main() {
  console.log('\n╔════════════════════════════════════════════╗');
  console.log('║   Capture to YAML Converter v1.0         ║');
  console.log('╚════════════════════════════════════════════╝\n');
  
  const capturesDir = path.join(projectRoot, 'captures');
  const captures = getCaptures(capturesDir);
  
  if (captures.length === 0) {
    console.log('No captures found in the captures/ directory.');
    console.log('Run "npm run capture" first to create a capture.\n');
    process.exit(0);
  }
  
  console.log(`Found ${captures.length} capture(s):\n`);
  
  displayCaptureList(captures);
  
  const selectedCapture = await promptCaptureSelection(captures);
  
  if (selectedCapture === 'EXIT') {
    console.log('\nGoodbye!\n');
    process.exit(0);
  }
  
  const appName = await promptAppName();
  
  console.log('\nConverting capture to YAML...\n');
  
  try {
    const captureFolder = path.join(capturesDir, selectedCapture);
    const { content: yamlContent, captureId } = generateYAML(captureFolder, appName);
    
    const outputDir = path.join(projectRoot, 'config', 'playbooks');
    const outputFile = saveYAML(outputDir, captureId, yamlContent);
    
    console.log('YAML conversion complete!\n');
    console.log(`Output file: ${outputFile}\n`);
    console.log('Generated YAML:\n');
    console.log('-'.repeat(50));
    console.log(yamlContent);
    console.log('-'.repeat(50));
    console.log('\nGoodbye!\n');
    
  } catch (error) {
    console.error('\nError during conversion:', error.message);
    console.error('');
    process.exit(1);
  }
}

main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
