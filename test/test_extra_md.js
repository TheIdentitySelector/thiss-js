import {assert} from 'chai';
import {extraMDEndpointFrom, normalizeExtraMD, fetchExtraMD, findExtra, persistedExtra} from '../src/extra-md.js';

describe('extraMDEndpointFrom', function () {
    it('accepts absolute https URLs', function () {
        assert.equal(extraMDEndpointFrom('https://sp.example.com/extra-md'), 'https://sp.example.com/extra-md');
    });
    it('accepts http only on an http page', function () {
        assert.isNull(extraMDEndpointFrom('http://sp.example.com/extra-md'));
        assert.equal(extraMDEndpointFrom('http://sp.example.com/extra-md', 'http:'), 'http://sp.example.com/extra-md');
    });
    it('rejects everything else', function () {
        ['/extra-md', 'javascript:alert(1)', 'data:application/json,[]', '', null, undefined, 42].forEach(v => {
            assert.isNull(extraMDEndpointFrom(v), String(v));
        });
    });
});

describe('normalizeExtraMD', function () {
    it('flags entities and fills both id fields', function () {
        const out = normalizeExtraMD({'filter-in': [{entityID: 'https://idp.example.org/idp', title: 'IdP'}]});
        assert.deepEqual(out, [{entityID: 'https://idp.example.org/idp', entity_id: 'https://idp.example.org/idp', title: 'IdP', extra_md: true}]);
        assert.equal(normalizeExtraMD({'filter-in': [{entity_id: 'https://a'}]})[0].entityID, 'https://a');
    });
    it('drops unusable entries', function () {
        const out = normalizeExtraMD({'filter-in': [
            null, 'x', {title: 'no id'}, {entityID: ''},
            {entityID: 'https://h', hidden: true}, {entityID: 'https://h2', hidden: 'true'},
            {entityID: 'https://a&b'}, {entityID: 'https://a#b'}, {entityID: 'https://a b'},
            {entityID: 'https://kept', hidden: 'false'},
        ]});
        assert.deepEqual(out.map(e => e.entityID), ['https://kept']);
    });
    it('joins an array of domains', function () {
        assert.equal(normalizeExtraMD({'filter-in': [{entityID: 'https://a', domains: ['a.org', 'b.org']}]})[0].domains, 'a.org;b.org');
    });
    it('treats anything but an object with a filter-in array as empty', function () {
        [null, undefined, {}, 'x', 1, [], [{entityID: 'https://a'}], {'filter-in': {}}, {'filter-in': 'x'}, {other: []}]
            .forEach(v => assert.deepEqual(normalizeExtraMD(v), []));
    });
    it('ignores other keys', function () {
        assert.deepEqual(normalizeExtraMD({'filter-in': [{entityID: 'https://a'}], other: [1]}).map(e => e.entityID), ['https://a']);
    });
});

describe('fetchExtraMD', function () {
    const reply = (ok, status, contentType, body) => () => Promise.resolve({
        ok, status, headers: {get: () => contentType}, json: () => Promise.resolve(body)});
    const original = global.fetch;
    afterEach(() => { global.fetch = original; });

    it('resolves to the normalized list', async function () {
        global.fetch = reply(true, 200, 'application/json; charset=utf-8', {'filter-in': [{entityID: 'https://a'}, {title: 'no id'}]});
        assert.deepEqual((await fetchExtraMD('https://x')).map(e => e.entityID), ['https://a']);
    });
    it('resolves to an empty list on a non-JSON reply, an error status or a network error', async function () {
        global.fetch = reply(true, 200, 'text/html', {'filter-in': []});
        assert.deepEqual(await fetchExtraMD('https://x'), []);
        global.fetch = reply(false, 500, 'application/json', {'filter-in': [{entityID: 'https://a'}]});
        assert.deepEqual(await fetchExtraMD('https://x'), []);
        global.fetch = () => Promise.reject(new TypeError('Failed to fetch'));
        assert.deepEqual(await fetchExtraMD('https://x'), []);
    });
});

describe('findExtra', function () {
    it('looks up by entityID', function () {
        const list = normalizeExtraMD({'filter-in': [{entityID: 'https://a'}, {entityID: 'https://b'}]});
        assert.equal(findExtra(list, 'https://b').entityID, 'https://b');
        assert.isUndefined(findExtra(list, 'https://c'));
        assert.isUndefined(findExtra([], 'https://a'));
    });
});

describe('persistedExtra', function () {
    it('keeps only the id and the flag', function () {
        const [entity] = normalizeExtraMD({'filter-in': [{entityID: 'https://a', title: 'A', domain: 'a.org', title_langs: {sv: 'A'}}]});
        assert.deepEqual(persistedExtra(entity), {entityID: 'https://a', extra_md: true});
    });
});
