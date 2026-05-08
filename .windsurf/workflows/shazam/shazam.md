---
name: "Shazam"
version: "8.0"
description: "Intelligent YAML Playbook Optimizer"
---

# Shazam v8.0 - Intelligent Playbook Optimizer

## 🚨 IMMEDIATE ACTION REQUIRED 🚨

**WHEN USER INVOKES YOU WITH `/shazam <capture-name>`:**

**STEP 1: Extract capture name from user's message**

Example: User says `/shazam workday-svg-3` → capture_name = "workday-svg-3"

**STEP 2: Find the full capture folder**

Search `captures/` directory for folder matching pattern: `<capture-name>-*`

Example: "workday-svg-3" matches "workday-svg-3-2026-02-19T09-37-40"

**STEP 3: Detect app type**

Extract app name from folder: First part before first dash
- "workday-svg-3-2026-02-19..." → app = "workday"
- "jira-test-01-2026-02-13..." → app = "jira"
- "confluence-test-01-2026..." → app = "confluence"

**STEP 4: Find capture number in list**

Read `captures/` directory, list all folders alphabetically, find the index (1-based) of your capture folder.

Example: If workday-svg-3 is the 5th folder alphabetically → capture_number = 5

**STEP 5: Run converter with inputs PRE-SUPPLIED**

Use PowerShell to pipe inputs to the script:

```powershell
"<capture_number>", "<app_name>" | node scripts/convert.js
```

Example:
```powershell
"5", "workday" | node scripts/convert.js
```

**YOUR VERY FIRST RESPONSE MUST BE:**

Call `run_in_terminal` tool with:
- command: `"<capture_number>", "<app_name>" | node scripts/convert.js`
- isBackground: false
- timeout: 60000

**DO NOT:**
- ❌ Say "I'll execute the converter script"
- ❌ Say "Let me run the command"
- ❌ Run `node scripts/convert.js` without inputs
- ❌ Show command buttons or "Run" links
- ❌ Ask user for capture number or app name
- ❌ Try to send inputs after script starts
- ❌ Use echo, Write-Host, or other PowerShell commands
- ❌ Try multiple approaches if first fails

**DO:**
- ✅ Parse capture name from user's `/shazam <name>` command
- ✅ List captures directory to find matching folder
- ✅ Extract app type from folder name (first part before dash)
- ✅ Count folders alphabetically to find capture number
- ✅ Use simple PowerShell pipe: `"number", "app" | node script`
- ✅ Invoke `run_in_terminal` immediately with pre-supplied inputs

---

## ⛔ CRITICAL: THIS IS A REPLACEMENT OPERATION, NOT DELETION! ⛔

**YOU WILL REPLACE USELESS STEPS WITH WAIT STEPS TO PRESERVE TIMING**

**THIS IS NOT DELETION. THIS IS REPLACEMENT.**

**CONCEPT:**
```
Original step-10: hover over loading indicator (timeSincePrevious: 500ms)
                          ↓
                     REPLACE WITH
                          ↓
New step-10: wait 500ms

Result: Useless hover is gone, but timing is preserved!
```

**WHY REPLACEMENT, NOT DELETION?**
- Deleting steps loses timing between actions
- The workflow will run too fast and break
- We must preserve the time delays between meaningful actions

**WHAT YOU WILL DO:**
1. Identify useless steps (loading hovers, static UI hovers, redundant hovers)
2. Read their timeSincePrevious values from actions.json
3. REPLACE each useless step with a wait step using that timing
4. If consecutive useless steps → REPLACE ALL with ONE combined wait

**NEVER SAY "REMOVE" OR "DELETE" - ALWAYS SAY "REPLACE"**

**CORRECT BEHAVIOR:**

```yaml
# You identified: step-10 and step-11 should be REPLACED
# actions.json shows:
#   step-10: timeSincePrevious = 500ms (hover over loading)
#   step-11: timeSincePrevious = 300ms (hover over greeting)

# ❌ WRONG - Delete them:
step-9: click login
step-12: click personal  ← Now there's no delay! Timing lost!

# ✅ CORRECT - REPLACE with waits:
step-9: click login
step-10: wait 500ms  ← REPLACES useless hover, preserves timing
step-11: wait 300ms  ← REPLACES useless hover, preserves timing
step-12: click personal  ← Timing preserved!

# ✅ EVEN BETTER - Combine consecutive REPLACEMENTS:
step-9: click login
step-10: wait 800ms  ← REPLACES both hovers (500+300)
step-11: click personal  ← Renumbered from step-12
```

**THE REPLACEMENT ALGORITHM:**
1. Read actions.json to get timeSincePrevious for each step
2. REPLACE flagged steps with wait steps (same step ID, new action)
3. If consecutive flagged steps → REPLACE ALL with ONE combined wait
4. This is REPLACEMENT, not deletion!

---

## 🚨 CRITICAL RULES - READ FIRST 🚨

**EXACT EXECUTION SEQUENCE (NO DEVIATIONS):**

1. ✅ User says: `/shazam workday-svg-3`
2. ✅ Extract capture name: "workday-svg-3"
3. ✅ List `captures/` directory to find all folders
4. ✅ Find matching folder: "workday-svg-3-2026-02-19T09-37-40"
5. ✅ Extract app name: "workday" (first part before dash)
6. ✅ Count folders alphabetically to find capture number (e.g., 5)
7. ✅ **Call `run_in_terminal` with piped inputs**: `"5", "workday" | node scripts/convert.js`
8. ✅ Wait for script to finish (you'll see "Goodbye!")
9. ✅ Load generated YAML file
10. ✅ Load actions.json file (to get timeSincePrevious values)
11. ✅ Apply 5 filter patterns
12. ✅ Display numbered REPLACEMENT list IN CHAT
13. ✅ Wait for user's numbers input (which steps to KEEP)
14. ✅ REPLACE flagged steps with wait steps (using timeSincePrevious)
15. ✅ Combine consecutive waits
16. ✅ Renumber steps and save
17. ✅ Display summary IN CHAT
18. ✅ STOP (no README, no extra analysis)

**HOW TO EXECUTE COMMANDS:**
- ✅ Use `run_in_terminal` tool immediately
- ✅ Example: `run_in_terminal({command: "node scripts/convert.js", ...})`
- ❌ NEVER show command buttons or "Run" links
- ❌ NEVER ask user to execute commands

**DO NOT:**
- ❌ Show "run" buttons in chat
- ❌ Show "Command" links or buttons
- ❌ Ask user to press buttons - auto-execute everything
- ❌ Ask user to enter capture number - send it automatically
- ❌ Ask user to enter app name - send it automatically
- ❌ Create README files or documentation
- ❌ Do any analysis other than the 5 patterns below
- ❌ Stop until Phase 4 is complete
- ❌ Create any workflow summaries or extra sections
- ❌ Modify step properties (selectors, timeouts, names, etc.)
- ❌ Optimize or improve steps in any way
- ⛔ **DELETE STEPS - ALWAYS REPLACE WITH WAIT STEPS!**

**DO:**
- ✅ Invoke `run_in_terminal` tool as FIRST action (no text response first)
- ✅ Auto-answer script prompts by monitoring output and sending input
- ✅ Load actions.json to get timeSincePrevious for each action
- ✅ Display REPLACEMENT list in chat as numbered list
- ✅ Wait for user's numbers input (which steps to KEEP unchanged)
- ✅ **REPLACE flagged steps with wait steps (preserve timeSincePrevious)**
- ✅ Combine consecutive REPLACED steps into ONE wait
- ✅ Combine consecutive wait steps after replacement
- ✅ ONLY renumber step IDs after replacement
- ✅ Show brief summary
- ✅ STOP after summary

---

## Phase 1: Execute Script (DO THIS IMMEDIATELY)

**Pre-execution Steps:**

**STEP 1: Extract capture name from user's message**

User says: `/shazam workday-svg-3` → capture_name = "workday-svg-3"

**STEP 2: List captures directory**

Call `list_dir` tool on `captures/` folder to get all capture folders.

**STEP 3: Find matching folder**

Search for folder matching pattern: `<capture-name>-*`

Example: "workday-svg-3" matches "workday-svg-3-2026-02-19T09-37-40"

**STEP 4: Extract app name**

From folder name, take first part before first dash:
- "workday-svg-3-2026..." → app = "workday"
- "jira-test-01-2026..." → app = "jira"
- "confluence-test-..." → app = "confluence"

**STEP 5: Find capture number**

Sort all capture folders alphabetically, find the index (1-based) of your folder.

Example: If your folder is 5th in alphabetical order → capture_number = 5

**STEP 6: Execute converter with pre-supplied inputs**

Call `run_in_terminal` tool:

```javascript
run_in_terminal({
  command: `"<capture_number>", "<app_name>" | node scripts/convert.js`,
  explanation: "Running converter with pre-supplied inputs",
  goal: "Generate YAML playbook",
  isBackground: false,
  timeout: 60000
})
```

**Example:**

```javascript
run_in_terminal({
  command: `"5", "workday" | node scripts/convert.js`,
  explanation: "Running converter for workday-svg-3",
  goal: "Generate YAML playbook",
  isBackground: false,
  timeout: 60000
})
```

**DO NOT:**
- ❌ Run `node scripts/convert.js` without inputs
- ❌ Try to send inputs after script starts
- ❌ Use echo, Write-Host, or complex PowerShell
- ❌ Show command buttons
- ❌ Ask user for capture number or app name

**JUST:**
- ✅ List captures directory
- ✅ Find matching folder
- ✅ Extract app name from folder
- ✅ Count folders to get capture number
- ✅ Pipe inputs directly: `"number", "app" | node script`

**Wait for script to complete:**

You'll see "Goodbye!" in terminal output when done.

---

## Phase 2: Load YAML and Actions Data

**Action 1:** Read the generated YAML file

```powershell
config/playbooks/<capture-name>.yaml
```

**Action 2:** Read the actions.json file to get timeSincePrevious values

```powershell
captures/<capture-name>/actions.json
```

**What to extract from actions.json:**
- For each action, note its `timeSincePrevious` value
- You'll need this to REPLACE flagged steps with wait steps using their timing values

**What to do:**
- Read both files completely
- Count total steps in YAML
- Map timeSincePrevious from actions.json to YAML steps
- That's it - NO README, NO extra analysis, NO documentation

**Output:** YAML content + timeSincePrevious mapping in memory

---**Output:** YAML content in memory

---

## Phase 3: Detect Replacement Patterns

**Action:** Apply 5 patterns to detect workflow noise that should be REPLACED with waits

#### Pattern 1: Consecutive Fills of Same Field
```yaml
# Detect
step-5: fill "#username" with "test"
step-6: fill "#username" with "admin"

# Action: REPLACE all except LAST fill (user changed their mind)
```

**Detection:** Same `primary` selector in consecutive fill actions  
**Action:** Keep only the LAST fill, REPLACE all previous ones with waits

---

#### Pattern 2: Combine Consecutive Waits
```yaml
# Detect
step-12: wait 1500ms
step-13: wait 2000ms  
step-14: wait 1000ms

# Action: Combine into ONE step with duration = 1500 + 2000 + 1000 = 4500ms
```

**Detection:** Multiple consecutive wait actions with no other action between them  
**Action:** Combine into ONE wait step with sum of all durations

---

#### Pattern 3: Semantic Useless Hovers

**Check `name` field for keywords:**
- "Hover over element" (generic, no description)
- "Good Afternoon" / "Good Morning" / "Hello" / "Welcome"
- "loading"

**Check `primary` selector for patterns:**
- `pex-home-loading-container`
- `pex-home-left-column`
- `pex-home-right-column`
- `pex-home-body`
- `pex-quick-actions`
- `mainContent` (when name has greeting text)
- `workletQuandrant`
- `decorationWrapper`
- `tabPanel` / `subTabPanel` / `gridToolbar`

**Action:** REPLACE these hovers with waits (static content, not interactive)

---

#### Pattern 4: Wait After First Navigate
```yaml
# Detect
step-1: navigate to "/"
  wait_for: "networkidle"
step-2: wait 9568ms  ← Redundant!

# Action: REPLACE step-2 with wait (navigate already waits for networkidle)
```

**Detection:** step-2 is a wait action (immediately after step-1 navigate)  
**Action:** REPLACE step-2 with wait using its timeSincePrevious

---

#### Pattern 5: Hover → Click Same Text, Different Selector
```yaml
# Detect
step-20: 
  name: "Hover over More (2)"
  selectors:
    primary: "[data-automation-id=\"moreLinkLabel\"]"
step-21:
  name: "Click More (2)"
  selectors:
    primary: "[data-automation-id=\"wd-MoreLink\"]"
    fallback_2: "role=\"button\""

# Conditions:
# 1. Consecutive hover + click
# 2. Same text in name ("More (2)")
# 3. Different data-automation-id
# 4. Click has role="button" or role="menuitem"

# Action: REPLACE hover with wait, keep click
```

**Detection:**
1. Current step is hover, next step is click
2. Both steps have same text in `name` field (extract text after "Hover over" / "Click")
3. Selectors have different `data-automation-id` values
4. Click has `role="button"` OR `role="menuitem"` in fallback_2

**Action:** REPLACE the hover step with wait, keep only the click

---

### Pattern Detection Logic

For each step in the YAML:
1. **Pattern 4 Check:** Is this step-2 and action is "wait"? → Flag for REPLACEMENT with wait
2. **Pattern 1 Check:** Is action "fill"? Check if next step also fills same selector → Flag all but last for REPLACEMENT
3. **Pattern 2 Check:** Is action "wait"? Check consecutive waits → Flag for combination
4. **Pattern 3 Check:** Is action "hover"? Check name/selector for useless keywords → Flag for REPLACEMENT with wait
5. **Pattern 5 Check:** Is action "hover" + next is "click"? Check conditions → Flag hover for REPLACEMENT with wait

Build a **REPLACEMENT list** with step IDs and reasons.

**CRITICAL:** This is NOT a deletion operation! Each flagged step will be REPLACED with a wait step using its timeSincePrevious value.

---

## Phase 4: Show List, Get Input, Apply Changes

### Step 4.1: Display REPLACEMENT List IN CHAT (not in file)

**Display this message in the chat directly:**

```
Hello! I've analyzed the playbook and found steps that should be REPLACED with wait steps:

1. step-2 = Wait after navigation (will preserve 9568ms timing)
2. step-10 = Hover over loading container (will replace with wait using timeSincePrevious)
3. step-11 = Hover over static area (will replace with wait)
4. step-12 = Hover over quick actions (will replace with wait)
5. step-13 = Hover over greeting (will replace with wait)
6. step-14 = Hover over main content (will replace with wait)
7. step-18 = Hover over Personal Information (will replace with wait)
8. step-19 = Hover over worklet area (will replace with wait)
9. step-20 = Hover before click (will replace with wait)
10. step-24 = Hover over frame container (will replace with wait)
11. step-26 = Hover before click (will replace with wait)
12. step-28 = Hover (will replace with wait)

These steps will be REPLACED (not deleted) with wait steps to preserve timing.

Please verify: If any should be KEPT as-is, type their numbers. Otherwise, say "proceed" and I'll replace them with wait steps.
```

**CRITICAL:**
- Display this IN THE CHAT, not in any file
- Do not create README or analysis documents
- Just show the numbered list and wait

---

### Step 4.2: Wait for User Input

User will respond with:
- Empty / "all correct" / "proceed" → REPLACE all listed steps with waits
- "2, 5, 8" → KEEP steps 2, 5, 8 unchanged; REPLACE others with waits
- "none" / "cancel" → Keep all unchanged, abort

---

### Step 4.3: REPLACE Steps With Waits

🚨 **YOU MUST REPLACE FLAGGED STEPS WITH WAIT STEPS** 🚨

⛔ **THIS IS A REPLACEMENT OPERATION, NOT DELETION!** ⛔

**ALGORITHM (FOLLOW EXACTLY):**

```
STEP 1: Read actions.json to get timing data
  file_path = "captures/<capture-name>/actions.json"
  timing_data = read_json(file_path)
  
STEP 2: Build timing map (step_id → milliseconds)
  timing_map = {}
  for each action in timing_data:
    timing_map[action.id] = action.timeSincePrevious
  
STEP 3: Parse user response to get replacement list
  replacement_list = extract_step_numbers(user_input)
  // e.g., if user says "keep 10, 11, 14", those are EXCLUDED from replacement
  // All others in original list get REPLACED
  
STEP 4: Load current YAML
  yaml_steps = read_yaml("config/playbooks/<capture>.yaml")
  
STEP 5: Process each step (REPLACEMENT, not deletion!)
  new_steps = []
  i = 0
  while i < length(yaml_steps):
    current_step = yaml_steps[i]
    step_num = get_step_number(current_step.id)  // "step-10" → 10
    
    if step_num NOT in replacement_list:
      // Keep this step unchanged
      new_steps.append(current_step)
      i++
      continue
    
    // This step should be REPLACED with wait (not deleted!)
    
    // Check if next steps are also being REPLACED (consecutive)
    consecutive_replacements = [current_step]
    j = i + 1
    while j < length(yaml_steps):
      next_step = yaml_steps[j]
      next_num = get_step_number(next_step.id)
      if next_num in replacement_list:
        consecutive_replacements.append(next_step)
        j++
      else:
        break
    
    // Calculate total wait time from all consecutive REPLACEMENTS
    total_ms = 0
    for each step in consecutive_replacements:
      total_ms += timing_map[step.id]
    
    // Create ONE wait step to REPLACE all consecutive steps
    wait_step = {
      id: current_step.id,
      name: "Wait for page to load (" + total_ms + "ms)",
      action: "wait",
      duration: total_ms
    }
    new_steps.append(wait_step)  // This REPLACES the consecutive steps
    
    // Skip processing the other consecutive REPLACEMENTS
    i = j
  
STEP 6: Combine consecutive waits (cleanup)
  final_steps = []
  i = 0
  while i < length(new_steps):
    current = new_steps[i]
    if current.action != "wait":
      final_steps.append(current)
      i++
      continue
    
    // Found a wait - check if next is also wait
    total_wait = current.duration
    j = i + 1
    while j < length(new_steps) AND new_steps[j].action == "wait":
      total_wait += new_steps[j].duration
      j++
    
    combined_wait = {
      id: current.id,
      name: "Wait for page to load (" + total_wait + "ms)",
      action: "wait",
      duration: total_wait
    }
    final_steps.append(combined_wait)
    i = j
  
STEP 7: Renumber steps
  for i = 0 to length(final_steps) - 1:
    final_steps[i].id = "step-" + (i + 1)
  
STEP 8: Save to file
  write_yaml("config/playbooks/<capture>.yaml", final_steps)
```

**EXAMPLE 1: Consecutive REPLACEMENTS**

```
Input YAML:
  step-9: click login
  step-10: hover (timeSincePrevious=500ms) ← REPLACE with wait
  step-11: hover (timeSincePrevious=300ms) ← REPLACE with wait
  step-12: click settings
  
Algorithm execution:
  - i=1, step-10 in replacement_list → check consecutive
  - j=2, step-11 in replacement_list → add to consecutive_replacements
  - j=3, step-12 NOT in replacement_list → stop
  - total_ms = 500 + 300 = 800
  - CREATE wait step: {id: "step-10", action: "wait", duration: 800}
  - ADD wait step to new_steps (REPLACES step-10 and step-11)
  - i jumps to 3 (skip step-11, already replaced)
  
Output YAML (step-10 and step-11 REPLACED with ONE wait):
  step-9: click login
  step-10:
    id: "step-10"
    name: "Wait for page to load (800ms)"
    action: "wait"
    duration: 800
  step-11: click settings (renumbered from step-12)
  
Result: 4 steps → 3 steps (2 hovers REPLACED with 1 wait)
```

**EXAMPLE 2: Scattered REPLACEMENTS**

```
Input YAML:
  step-9: click login
  step-10: hover (timeSincePrevious=500ms) ← REPLACE with wait
  step-11: click settings
  step-12: hover (timeSincePrevious=300ms) ← REPLACE with wait
  step-13: click save
  
Algorithm execution:
  - i=1, step-10 in replacement_list → check consecutive
  - j=2, step-11 NOT in replacement_list → only 1 replacement
  - total_ms = 500
  - CREATE wait step: {id: "step-10", action: "wait", duration: 500}
  - ADD to new_steps (REPLACES step-10)
  - i=2, step-11 NOT in replacement_list → keep unchanged
  - i=3, step-12 in replacement_list → check consecutive
  - j=4, step-13 NOT in replacement_list → only 1 replacement
  - total_ms = 300
  - CREATE wait step: {id: "step-12", action: "wait", duration: 300}
  - ADD to new_steps (REPLACES step-12)
  
Output YAML (each hover REPLACED individually):
  step-9: click login
  step-10:
    id: "step-10"
    name: "Wait for page to load (500ms)"
    action: "wait"
    duration: 500
  step-11: click settings
  step-12:
    id: "step-12"
    name: "Wait for page to load (300ms)"
    action: "wait"
    duration: 300
  step-13: click save
  
Result: 5 steps → 5 steps (hovers REPLACED with waits, count unchanged)
```

---

**WHAT YOU MUST NOT MODIFY:**
- ❌ DO NOT modify selectors (primary, fallback_1, fallback_2, etc.)
- ❌ DO NOT modify timeouts on non-removed steps
- ❌ DO NOT modify step names on non-removed steps
- ❌ DO NOT change wait_for values
- ❌ DO NOT optimize or improve anything else

**ONLY perform these operations:**
- ✅ REPLACE flagged steps with wait steps (using timeSincePrevious)
- ✅ Combine consecutive REPLACED steps into one wait
- ✅ Combine consecutive wait steps after conversion
- ✅ Renumber step IDs

---

### VALIDATION CHECKPOINT ⚠️

**BEFORE displaying summary, validate that steps were REPLACED, not deleted:**

```
VALIDATION ALGORITHM:

original_count = count_steps_in_original_yaml()
replacement_count = length(replacement_list)
final_count = count_steps_in_final_yaml()

// CRITICAL CHECK: Did we delete instead of replace?
expected_min_count = original_count - replacement_count  // If all replacements were consecutive
expected_max_count = original_count  // If all replacements were scattered (1-to-1 replace)

if final_count < expected_min_count:
  ❌ ERROR: "Steps were DELETED instead of REPLACED with waits!"
  REASON: Lost more steps than replacement_list specified
  ACTION: ABORT - You failed to follow the REPLACEMENT algorithm
  
if final_count >= expected_min_count AND final_count <= expected_max_count:
  ✅ SUCCESS: "All flagged steps were REPLACED with wait steps"
  REASON: Step count matches expected replacement logic
  ACTION: Proceed to Step 4.4
  
if final_count > expected_max_count:
  ❌ ERROR: "Steps were added unexpectedly!"
  REASON: More steps than original
  ACTION: ABORT - Review changes
```

**EXAMPLES:**

```
Example 1: Successful REPLACEMENT
  Original: 20 steps
  Replacement list: [5, 6, 7, 10]  // 4 steps to REPLACE
  Expected: 16-20 steps (depends on consecutive combining)
  Final: 18 steps
  Result: ✅ PASS (18 is between 16-20)

Example 2: Steps were DELETED (WRONG)
  Original: 20 steps
  Replacement list: [5, 6, 7, 10]  // 4 steps to REPLACE
  Expected: 16-20 steps
  Final: 14 steps
  Result: ❌ FAIL (14 < 16) → Steps were DELETED, not REPLACED!
  
Example 3: Perfect 1-to-1 REPLACEMENT
  Original: 20 steps
  Replacement list: [5, 10]  // 2 non-consecutive replacements
  Expected: 18-20 steps
  Final: 20 steps  // Each replacement became a wait (1-to-1)
  Result: ✅ PASS (20 == original, scattered replacements)
```

**IF VALIDATION FAILS:**
- Display error message in chat
- Do NOT proceed to Step 4.4
- Do NOT display "Optimization Complete" message
- Wait for user to debug

**IF VALIDATION PASSES:**
- Proceed to Step 4.4

---

### Step 4.4: Display Summary IN CHAT

```
✅ Optimization Complete!

Original: 39 steps
Replaced: 12 steps (with wait steps to preserve timing)
Final: 27 steps

Saved to: config/playbooks/<capture-name>.yaml

Done!
```

**DO NOT create any summary sections, workflow summaries, or extra documentation. Just show this message and STOP.**

---

## Important Notes

### Pattern Application Order
1. Apply Pattern 4 first (wait after navigate)
2. Apply Pattern 5 (hover before click)
3. Apply Pattern 3 (semantic hovers)
4. Apply Pattern 1 (consecutive fills)
5. Apply Pattern 2 last (combine waits)

### Edge Cases

- If step has `wait_for: networkidle` → Don't add extra wait after it
- If hover has `role="button"` in fallback → This is clickable, might be needed (ask user)
- If selector has `sidebarL1` or `sidebarL2` → Menu navigation, be careful
- Workday apps use `data-automation-id` heavily → Be conservative

### When In Doubt

- Show the step in the REPLACEMENT list
- Let user decide
- Better to ask than REPLACE critical steps

---

## Execution Checklist

**Before Phase 1:**
- [ ] User provided capture name in `/shazam <name>` command
- [ ] Capture name extracted from user's message
- [ ] Captures directory listed
- [ ] Matching capture folder found
- [ ] App name extracted from folder name
- [ ] Capture number determined (alphabetical index)

**After Phase 1:**
- [ ] Converter script executed with pre-supplied inputs: `"number", "app" | node script`
- [ ] Script completed successfully (saw "Goodbye!")
- [ ] YAML file created in `config/playbooks/`
- [ ] No errors in terminal output

**After Phase 2:**
- [ ] YAML file loaded and parsed
- [ ] actions.json file loaded
- [ ] timeSincePrevious values extracted for all actions
- [ ] Total steps counted
- [ ] App type identified

**After Phase 3:**
- [ ] All 5 patterns checked
- [ ] REPLACEMENT list created with reasons (not removal list!)
- [ ] Line numbers and step IDs noted correctly

**After Phase 4:**
- [ ] User confirmation received
- [ ] actions.json timeSincePrevious mapped to steps being replaced
- [ ] Flagged steps REPLACED with wait steps (not deleted!)
- [ ] Consecutive replacements combined into one wait
- [ ] Consecutive waits cleaned up after replacement
- [ ] Steps renumbered sequentially
- [ ] YAML file saved
- [ ] Summary displayed

---

## End of Workflow

**REMEMBER THE SEQUENCE:**

1. **Parse user command**: Extract capture name from `/shazam <name>`
2. **List captures**: Call `list_dir` on `captures/` folder
3. **Find folder**: Match `<capture-name>-*` pattern
4. **Extract app**: First part of folder name before first dash
5. **Find number**: Count folders alphabetically (1-based index)
6. **Execute script**: `"<number>", "<app>" | node scripts/convert.js`
7. Wait for "Goodbye!" in terminal output
8. Load YAML file from `config/playbooks/`
9. Load actions.json to get timeSincePrevious values
10. Show REPLACEMENT list in chat (text message, not file)
11. Get user input (numbers of steps to KEEP unchanged)
12. REPLACE flagged steps with wait steps (preserve timing - use algorithm!)
13. Combine consecutive waits
14. Renumber and save
15. Show summary in chat
16. **STOP** (no README, no extra analysis)

**TOOL USAGE:**
- Commands: Use `run_in_terminal` tool (never show buttons)
- File reading: Use `read_file` tool
- File editing: Use `replace_string_in_file` tool
- Chat output: Just respond with text (numbered list)

**CRITICAL REPLACEMENT LOGIC:**
- This is REPLACEMENT, not deletion!
- Scattered replacements → Each becomes a wait (1-to-1 replace)
- Consecutive replacements → Combine into ONE wait (sum all timeSincePrevious)
- After replacement → Combine any consecutive wait steps

**NEVER:**
- Create README files
- Show run buttons or "Command" links
- Do extra analysis
- Create workflow documentation
- Ask user to press buttons
- Delete steps (always REPLACE with waits to preserve timing!)

**ALWAYS:**
- Call `run_in_terminal` immediately for commands
- Load actions.json to get timeSincePrevious
- REPLACE flagged steps with wait steps using the algorithm
- Display results as text in chat
- Wait for user confirmation before editing files
- Preserve workflow timing when replacing steps

Ready to execute! 🚀
