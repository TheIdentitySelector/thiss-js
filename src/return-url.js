// Issue #319: the return URL of a discovery request against the SP's
// DiscoveryResponse Locations, as the OASIS discovery profile (section 2.5)
// wants it: the return URL's query string is ignored for the comparison.
// Both sides are parsed, so a lookalike path or host does not match. Used by
// the DS only; kept free of browser globals so it is unit-tested in node.

// scheme://host[:port]/path of an http(s) URL, or null when it is not one.
function endpoint(value) {
    let url;
    try {
        url = new URL(value);
    } catch (err) {
        return null;
    }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url.origin + url.pathname;
}

export function returnMatches(returnUrl, locations) {
    const ret = endpoint(returnUrl);
    if (ret === null || !Array.isArray(locations)) return false;
    return locations.some(loc => endpoint(loc) === ret);
}
