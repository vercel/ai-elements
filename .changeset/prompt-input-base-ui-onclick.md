---
"ai-elements": patch
---

Fix PromptInputActionAddAttachments and PromptInputActionAddScreenshot not working with Base UI menus by handling `onClick` instead of the Radix-only `onSelect`, and type the handlers from the DropdownMenuItem props so they compile with both Radix and Base UI
