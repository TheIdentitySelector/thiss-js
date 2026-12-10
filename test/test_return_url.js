import {assert} from 'chai';
import {returnMatches} from '../src/return-url.js';

const LOGIN = 'https://sp.example/Shibboleth.sso/Login';

describe('returnMatches', function () {
    it('accepts the registered endpoint and a query-string continuation', function () {
        assert.isTrue(returnMatches(LOGIN, [LOGIN]));
        assert.isTrue(returnMatches(`${LOGIN}?SAMLRequest=valid-query-continuation`, [LOGIN]));
        assert.isTrue(returnMatches(`${LOGIN}?target=/x#frag`, [LOGIN]));
        assert.isTrue(returnMatches('https://SP.example:443/Shibboleth.sso/Login', [LOGIN]));
        assert.isTrue(returnMatches('https://sp.example', ['https://sp.example/']));
    });
    it('rejects lookalikes', function () {
        assert.isFalse(returnMatches(`${LOGIN}.evil`, [LOGIN]));
        assert.isFalse(returnMatches(`${LOGIN}/`, [LOGIN]));
        assert.isFalse(returnMatches('https://sp.example.evil/Shibboleth.sso/Login', [LOGIN]));
        assert.isFalse(returnMatches('https://sp.example:8443/Shibboleth.sso/Login', [LOGIN]));
        assert.isFalse(returnMatches('http://sp.example/Shibboleth.sso/Login', [LOGIN]));
        assert.isFalse(returnMatches('https://sp.example/Shibboleth.sso/login', [LOGIN]));
    });
    it('rejects unusable input', function () {
        ['javascript:alert(1)', '/Shibboleth.sso/Login', 'not a url', '', null, undefined].forEach(v => {
            assert.isFalse(returnMatches(v, [LOGIN]), String(v));
        });
        assert.isFalse(returnMatches(LOGIN, []));
        assert.isFalse(returnMatches(LOGIN, undefined));
        assert.isFalse(returnMatches(LOGIN, ['relative/location', 'javascript:x']));
    });
    it('matches any of several locations', function () {
        assert.isTrue(returnMatches(LOGIN, ['https://other.example/DS', LOGIN]));
    });
});
