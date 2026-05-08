import 'dotenv/config';
import inquirer from 'inquirer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { startCapture } from '../src/recorder/captureEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

async function main() {
  console.log('\n╔════════════════════════════════════════════╗');
  console.log('║   Playbook Action Recorder v1.0           ║');
  console.log('╚════════════════════════════════════════════╝\n');
  
  console.log('This tool will:');
  console.log('  1. Open a browser window');
  console.log('  2. Record all your actions (clicks, typing, navigation)');
  console.log('  3. Save the capture when you close the browser\n');
  
  const { captureName } = await inquirer.prompt([
    {
      type: 'input',
      name: 'captureName',
      message: 'Enter a name for this capture (e.g., jira-search-issues):',
      validate: (input) => {
        if (!input.trim()) {
          return 'Capture name is required';
        }
        if (!/^[a-zA-Z0-9_-]+$/.test(input.trim())) {
          return 'Name can only contain letters, numbers, hyphens, and underscores';
        }
        return true;
      }
    }
  ]);
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  const captureId = `${captureName.trim()}-${timestamp}`;
  
  const capturesDir = path.join(projectRoot, 'captures');
  const captureFolder = path.join(capturesDir, captureId);
  
  if (!fs.existsSync(capturesDir)) {
    fs.mkdirSync(capturesDir, { recursive: true });
  }
  
  fs.mkdirSync(captureFolder, { recursive: true });
  
  console.log(`\n[RECORDER] Capture folder created: ${captureFolder}`);
  console.log('[RECORDER] Launching browser...\n');
  console.log('═════════════════════════════════════════════');
  console.log('  Browser will open now');
  console.log('  Perform your actions manually');
  console.log('  Close browser when done');
  console.log('═════════════════════════════════════════════\n');
  
  try {
    const { steps, metadata } = await startCapture(captureName, captureId);
    const actionsPath = path.join(captureFolder, 'actions.json');
    fs.writeFileSync(actionsPath, JSON.stringify({
      captureId,
      captureName: captureName.trim(),
      timestamp: metadata.startTime,
      steps
    }, null, 2));
    
    const metadataPath = path.join(captureFolder, 'metadata.json');
    fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));
    
    console.log('\n╔════════════════════════════════════════════╗');
    console.log('║   CAPTURE COMPLETED SUCCESSFULLY          ║');
    console.log('╚════════════════════════════════════════════╝\n');
    
    console.log(`Capture saved to: ${captureFolder}`);
    console.log(`Total steps recorded: ${steps.length}`);
    console.log(`Duration: ${Math.round(metadata.duration / 1000)}s\n`);
    
    console.log('Next steps you can take:');
    console.log('  1. Review the capture files:');
    console.log(`     - ${actionsPath}`);
    console.log(`     - ${metadataPath}`);
    console.log('  2. Capture again and delete saved folder if you think the flow has unnecessary steps or bad flow');
    console.log('  3. Give the folder to shazam agent to create yaml');
    console.log(`     Command: "Use capture: ${captureId}"\n`);
    
    process.exit(0);
    
  } catch (error) {
    console.error('\n[ERROR] Recording failed:', error.message);
    console.error('\nTroubleshooting:');
    console.error('  - Ensure browser can launch properly');
    console.error('  - Check network connectivity if navigating to external sites');
    console.error('  - Try running again with simpler actions\n');
    process.exit(1);
  }
}

main();
