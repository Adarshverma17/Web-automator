# Old Implementation Archive (JAWCO)

This folder contains the complete original hard-coded implementation that has been replaced by the dynamic YAML-based playbook system.

## Archived Files:
- `index.js` - Original main application with hard-coded menu
- `src/jira/collectEvidence.js` - Original Jira evidence collection implementation
- `src/confluence/searchUser.js` - Original Confluence user search implementation

## How the old system worked:
- Hard-coded menu options (1. Jira, 2. Confluence, 3. Exit)
- Separate functions for each use case
- Direct imports of specific automation modules
- Required code changes to add new use cases

## The new dynamic implementation:
- Uses dynamic playbook executor in `../src/core/`
- YAML configuration files in `../config/playbooks/`
- Automatically discovers and loads all playbooks
- No code changes needed to add new use cases - just add YAML files

These files are kept for reference and can be removed if no longer needed.
