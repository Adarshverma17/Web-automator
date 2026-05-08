# Error Memory - Learned Patterns

This file contains learned patterns from playbook execution errors and capture analysis. The shazam agent reads these patterns during generation to avoid repeating known issues.

## Jira (jira.intranet.qualys.com)

- Issues button: text=Issues matches 2 elements → Always add use_first: true for text selectors
- Projects dropdown: Add wait_after: 2000 minimum (learned from captures)
- Search field: Multiple inputs exist → use input[placeholder*="Search"] with use_first: true
- Done filter: text=Done matches 3+ → prefer [data-id] attributes from capture
- Status filters: Enhance with element type from capture
  * Original: [data-id='status']
  * Enhanced: button[data-id='status'] (uses element.tagName from capture)
  * If tagName available: Use enhanced selector (more specific)
  * If tagName unavailable: Add use_first: true as fallback
- Data-attribute selectors: ENHANCE with element type when available
  * Check element.tagName from capture (BUTTON, LABEL, INPUT, etc.)
  * Reconstruct: element.tagName.toLowerCase() + original selector
  * Example: [data-descriptor-title='Closed'] + tagName LABEL = label[data-descriptor-title='Closed']
  * Fallback: Keep original [data-*] with use_first: true
- Checkbox actions: Convert fill to click during filtering phase
- CRITICAL: Automatic navigation after clicks → REMOVE navigation step completely
  * Example: Click "All issues" button → Browser navigates to /issues/?filter=-4
  * Capture shows 2 steps (click + navigate 3ms later)
  * YAML should only have click step (handles navigation with wait_for: networkidle)
  * Navigation step causes "Invalid url" or wrong page errors
- Form fields: Captures show click before fill → remove focus clicks automatically
- Clicks that navigate: Add wait_for: "networkidle" to click, don't generate separate navigate
- Filter button clicks: These trigger page reloads, captured as navigations → filter them

## Confluence (qwiki.intranet.qualys.com)

- CRITICAL: Same Atlassian UI framework as Jira → Apply Jira selector patterns

- FORBIDDEN SELECTORS (BLOCKING - must not be generated):
  * ❌ text=Qwiki (ALWAYS FORBIDDEN - matches 3+ elements)
  * ❌ a.aui-dropdown2-checkbox without :has-text() (matches 4+ elements)
  * ❌ rect, path, circle, svg (bare SVG elements)
  * Validation: Phase 5a CHECK 5 must block these patterns

- Text selector ambiguity (KNOWN BAD PATTERN):
  * Error: text=Qwiki matches 3 elements (nav-link-label, header-logo-device, etc.)
  * Root cause: Text appears in multiple locations (navigation, header, breadcrumbs)
  * BLOCKING: Phase 5a validation MUST catch and block text=Qwiki
  * Fix: Enhance with element type and role
    - ❌ FORBIDDEN: text=Qwiki
    - ✅ REQUIRED: a:has-text("Qwiki") with use_first: true
    - ✅ BEST: a[title*="home"]:has-text("Qwiki")
    - ✅ ALTERNATIVE: Use aria-label or title attribute if available
  * Prevention: 
    - Phase 5a CHECK 1: Block bare text= for logo/branding elements
    - Phase 5a CHECK 5: Cross-reference app + text content against known bad
    - If app=Confluence AND textContent=Qwiki → BLOCK and apply fix

- Dropdown checkbox filters (SAME AS JIRA):
  * Error: a.aui-dropdown2-checkbox matches 4+ elements (Pages, Blogs, Comments, etc.)
  * Root cause: Generic class-only selector for all dropdown items
  * BLOCKING: Phase 5a validation MUST enhance with text
  * Fix: Use text-based selector with element type
    - ❌ FORBIDDEN: a.aui-dropdown2-checkbox (class-only)
    - ✅ REQUIRED: a.aui-dropdown2-checkbox:has-text("Pages")
    - ✅ BEST: a:has-text("Pages") with use_first: true
  * ALWAYS add use_first: true even with text (multiple dropdowns may exist)

- SVG element selectors (Analytics charts):
  * Error: rect selector not found (trying to click chart area)
  * Root cause: Bare element selector without context
  * BLOCKING: Phase 1 Rule #7 filters these out completely
  * Fix: NEVER generate bare SVG element selectors (rect, path, circle, svg)
    - Charts are not interactive elements
    - If user clicked chart, likely captured wrong element
    - Look for parent button/link with proper selector
  * Prevention: Filter out bare SVG selectors during Phase 1 (action removed)
  * If chart interaction needed: Use parent container with role/aria attributes

- Auth: Increase timeout to 20000ms
- People directory: Use a#people-directory-link (ID selector from capture)
- User search: input#queryString is reliable
- Wait times: Add 1000ms minimum for all actions

## Workday (wd5.myworkday.com/qualys)

- CRITICAL: EXTREMELY slow loading - elements appear 3-5s after ANY action
- CRITICAL: Add 1000ms wait_after to EVERY action (minimum)
- CRITICAL: Always add explicit wait BEFORE actions (not just wait_after)

- FORBIDDEN: DO NOT MERGE HOVER ACTIONS (CSS hover menus)
  * Workday uses CSS hover menus that require keeping hover step
  * Pattern: hover on menu → submenu appears via CSS → click submenu item
  * WRONG: Merge hover+click into single action
  * CORRECT: Keep hover step separate, add wait_for_selector, then click
  * Detection: If hover action followed by click within 2s = CSS MENU (keep both)
  * Prevention: Phase 1 filtering should NOT merge Workday hover actions

- Invalid ID selectors (TWO patterns):
  
  Pattern 1: ID starting with digit
  * Error: #34e7b03be3e041f99632294c45059e75 (ID starts with digit)
  * Invalid CSS: Document.querySelectorAll fails
  * Fix: Use text selector - text=More (2) or span:has-text("More (2)")
  * Validation: if ID starts with [0-9], use text/data-attribute instead
  
  Pattern 2: ID containing $ character
  * Error: #2998$2741 (contains $ special character)
  * Invalid CSS: "Unexpected token $ while parsing css selector"
  * Root cause: Workday generates IDs with $ delimiter
  * Fix: ALWAYS use text selector for list items
    - Primary: text=Phone Numbers
    - Fallback: a[title="Phone Numbers"]
  * Prevention: Validate ID with regex /[$]/ = INVALID, use text selector
  * NEVER attempt to escape $ in CSS - just use text selector

- Non-unique data-automation-id selectors:
  * Error: a[data-automation-id="sidebarL2"] matches 3 elements
  * Root cause: data-automation-id is reused for all submenu items
  * Examples:
    - sidebarL2 matches: Personal Information, Learning, Benefits
    - groupedListItem matches: 13 different list items
  * Fix: Use unique data-uxi-element-id attribute
    - WRONG: a[data-automation-id="sidebarL2"]
    - CORRECT: a[data-uxi-element-id="globalnav-section-1-item-0"]
  * Or: Use text selector as primary
    - PRIMARY: text=Personal Information with use_first: true
    - FALLBACK: a[data-uxi-element-id="globalnav-section-1-item-0"]
  * Prevention: Check if data-automation-id is in known-ambiguous-list
    - sidebarL2, groupedListItem, categorizedAppitem = AMBIGUOUS

- CSS Hover Menu Pattern (CRITICAL - Timing Requirements):
  * Error: text=Personal Information not found after hover
  * Root cause: Submenu needs time to appear after hover action
  * Sequence: hover → submenu appears (300-500ms) → click submenu item
  * MANDATORY Pattern:
    ```yaml
    - id: "step-4"
      name: "Hover over Personal menu to reveal submenu"
      action: "hover"
      selectors:
        primary: "#l1-personal-button"
      timeout: 30000
      wait_after: 1000  # MANDATORY wait for submenu to appear
    
    - id: "step-5"
      name: "Wait for submenu item to appear"
      action: "wait_for_selector"
      selector: "a[data-uxi-element-id=\"globalnav-section-1-item-0\"]"  # Unique ID
      timeout: 10000
    
    - id: "step-6"
      name: "Click Personal Information link"
      action: "click"
      selectors:
        primary: "text=Personal Information"  # TEXT-FIRST
        fallback_css: "a[data-uxi-element-id=\"globalnav-section-1-item-0\"]"
        fallback_xpath: "//a[contains(text(), 'Personal Information')]"
      use_first: true  # Multiple text matches possible
      wait_after: 1000
    ```
  * KEY RULES:
    1. Keep hover action separate (DO NOT merge)
    2. Add 1000ms wait_after to hover step
    3. Insert wait_for_selector for submenu item
    4. Use text-based primary selector for submenu item
    5. Add use_first: true to all text selectors

- Text-First Selector Priority (MANDATORY for Workday):
  * PRIMARY: Always use text selector for interactive elements
    - text=Personal Information
    - text=Phone Numbers
    - text=Contact Information
  * FALLBACK_CSS: Use unique data-uxi-element-id or title attribute
    - a[data-uxi-element-id="globalnav-section-1-item-0"]
    - a[title="Phone Numbers"]
  * FALLBACK_XPATH: Text-based XPath
    - //a[contains(text(), 'Personal Information')]
  * ALWAYS add use_first: true (text matches can be ambiguous)
  * NEVER use: data-automation-id alone (too generic)
  * AVOID: IDs with digits or $ character (invalid CSS)

- Timing Requirements (STRICT):
  * MANDATORY: 1000ms wait_after on EVERY action (minimum)
  * After hover: 1000ms wait_after + wait_for_selector for submenu
  * After auth: 5000ms explicit wait step
  * After navigate: wait_for: "networkidle" + 2000ms wait_after
  

- More (N) buttons: Use text selectors, not IDs
  * Primary: text=More (2)
  * Fallback: span[data-automation-id*="moreLink"]
  * Always use_first: true (multiple More buttons exist)

- Photo upload: Requires file input handling
- Navigation: Always wait_for: "networkidle" with 60000ms timeout

- Known Ambiguous Selectors (FORBIDDEN):
  * ❌ a[data-automation-id="sidebarL2"] → matches 3+ items
  * ❌ a[data-automation-id="groupedListItem"] → matches 13+ items
  * ❌ a[data-automation-id="categorizedAppitem"] → matches multiple
  * ✅ Use data-uxi-element-id or text selectors instead

## KnowBe4 (knowbe4.com)

- Element not found timing issues:
  * Error: #nav-item-badges not found after login
  * Root cause: Element loads 1-2s after page renders (similar to Workday but faster)
  * Fix Pattern 1: wait_for_selector before action (RECOMMENDED)
    ```yaml
    - id: "step-3a"
      name: "Wait for navigation menu to load"
      action: "wait_for_selector"
      selector: "#nav-item-badges"  # Singular: simple string selector
      timeout: 10000
    
    - id: "step-3b"
      name: "Click Badges link"
      action: "click"
      selectors:  # Plural: full selector object for action
        primary: "#nav-item-badges"
    ```
  * Fix Pattern 2: Explicit wait after auth completes
    ```yaml
    - id: "step-2"
      name: "Wait for dashboard to load"
      action: "wait"
      duration: 2000  # KnowBe4 loads faster than Workday
    
    - id: "step-3"
      name: "Click Badges link"
      action: "click"
      selectors:
        primary: "#nav-item-badges"
        fallback_css: "a[id='nav-item-badges']"
      timeout: 10000
    ```
  * Prevention: ALWAYS add wait after authentication (2000ms for KnowBe4)
  * wait_for_selector format: Uses singular "selector" field (not "selectors")

- Login button: button#LOGIN-SUBMIT-BTN reliable
- Email field: input#REGISTRATION-EMAIL reliable
- Fast loading: Use captured timing with 1000ms min waits
- Post-auth navigation: Requires 2s wait before first action

## General Capture Intelligence Patterns

- Text selector ambiguity:
  * Text-based selectors: ALWAYS add use_first: true (prevents 80% of errors)
  * Bare text= selectors: Enhance with element type (text=Link → a:has-text("Link"))
  * Navigation/branding text: High chance of duplication → use role/title attributes
  * Logo clicks: text=CompanyName matches header, footer, nav → use a[title*="home"]

- Class-only selectors: ALWAYS add use_first: true
- Selector reliability < 85: ALWAYS add use_first: true (raised from 80)

- SVG/Generic element selectors: NEVER generate bare element selectors
  * Invalid: rect, path, circle, svg, div, span (without attributes)
  * These are never unique, always match multiple elements
  * If captured: Filter out during Phase 5, look for parent with proper selector

- Data-attribute selectors: ENHANCE with element type from capture.element.tagName
  * Original: [data-id='status']
  * Check tagName: "BUTTON"
  * Enhanced: button[data-id='status'] (primary selector)
  * Fallback: [data-id='status'] with use_first: true
  * If tagName unavailable: Use original + use_first: true
  * Enhancement makes selector specific, often eliminates ambiguity
  * Algorithm:
    1. Detect data-attribute selector without tag prefix: /^\[data-/
    2. Extract element.tagName from capture (uppercase)
    3. Convert to lowercase: tagName.toLowerCase()
    4. Prepend to selector: `${tag}${selector}`
    5. Use as primary, original as fallback with use_first

- CRITICAL: Automatic navigations <100ms after clicks: REMOVE completely from YAML
  * User only clicked, browser automatically navigated
  * Click step already handles navigation (wait_for: networkidle)
  * Separate navigate step causes errors (wrong page, invalid URL)

- Focus clicks on form fields: REMOVE during filtering (keep only fill)
- Hover + Click same element <2s: MERGE to single click
- Checkbox fill actions: CONVERT to click during filtering
- Sequential duplicate navigations: DEDUPLICATE keeping last
- Clicks that cause navigation: Add wait_for: "networkidle" to click, don't add separate navigate
- Action consequence SUBMITS_FORM: Add wait_for: "networkidle", wait_after: 3000
- Action consequence OPENS_DROPDOWN: Add wait_after: 1000
- Generic class selectors (.filter-link, .aui-button): Add use_first: true
- ID selectors (#element-id): Highly reliable, never need use_first (unless known duplicates)
- Conservative approach: When in doubt, add use_first: true (better safe than error)
- Smart approach: Enhance selectors with element type when available (better than use_first)
