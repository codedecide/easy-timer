# Overview

A clean, lightweight countdown timer extension that helps you stay focused and finish tasks on time.

Features include:

- Fast countdown timer with multiple timers
- Start, pause, reset, and edit controls
- Works Offline

Use this simple countdown timer to keep your day organized. Set the time you want, and the extension takes care of the rest.


# Permission Justification

Storage (`storage`)
Used to save your timers and preferences locally so they persist across browser restarts. No data is sent off-device.

Active Tab (`activeTab`)
Used to read the active tab’s URL when you create a timer scoped to a tab or site. This lets the timer target the correct page after a user action.

Host permissions
This extension requires host permissions to inject the countdown widget's HTML and CSS into the web pages the user visits. This allows the countdown to remain visible as a persistent overlay, helping users track their goals in real-time. We do not access, read, or collect any private data or content from the user's browsing sessions

