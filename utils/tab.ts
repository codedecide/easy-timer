export function loadTabIdentifier(tab?: Browser.tabs.Tab) {
    if (!tab) {
        throw new Error('Tab is required');
    }
    if (tab.id) {
        return tab.id.toString();
    } else {
        if (!tab.url) {
            throw new Error('Tab URL is required');
        }
        const url = new URL(tab.url);
        return url.hostname;
    }
}

export function loadTarget(tab: Browser.tabs.Tab, scope: 'tab' | 'site') {
    if (scope === 'tab') {
        return loadTabIdentifier(tab);
    } else {
        if (!tab.url) {
            throw new Error('Tab URL is required');
        }
        const url = new URL(tab.url);
        return url.hostname;
    }
}