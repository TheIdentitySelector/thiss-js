Components
==========

The thiss-js includes the following components:

* A persistence service accessible via the `thiss-ds-js <https://github.com/TheIdentitySelector/thiss-ds-js>`_ PersitenceService API in the ``/ps/`` URI context.
* A SAML discovery service in the ``/ds/`` URI context
* A login button component available via ``/thiss.js``

Each service requires some form of integration to be used by a relying party. A good introduction to the various forms of integration is `the integration guide over at thiss.io <https://thiss.io/integration>`_.

By order of complexity the alternatives are:

OASIS Identity Provider Discovery
---------------------------------

Using the SAML discovery service requires a SAML SP implementation supporting the `SAML identity provider discovery protocol <http://docs.oasis-open.org/security/saml/Post2.0/sstc-saml-idp-discovery.pdf>`_, eg `Shibboleth <https://shibboleth.net>`_, `SimpleSAMLphp <https://simplesamlphp.org/>`_ or `pysaml2 <https://github.com/IdentityPython/pysaml2>`_. In this case you simply configure the SP to use https://your.thiss-js.instance/ds/ as the discovery service URL eg https://use.thiss.io/ds or https://service.seamlessaccess.org/ds.

Login Button Component
----------------------

If your SP supports SAML discovery *or something similar* you can deploy the login button component to your SP to simplify the discovery process for your users if they typically only use a single IdP. In this case the user only has to find their identity provider once for each device/browser. On each following visit to your relying party the user can simply click on the login button componet and be taken directly to their preferred identity provider.

The login button component is instantiated like this:

.. code-block:: html

    <script src="https://your.service/thiss.js"/>
    <div id="login"> </div>
    <script>
        window.onload = function() {
           thiss.DiscoveryComponent({
               // other parameters - cf below
               loginInitiatorURL: 'https://sp.example.com/Shibboleth.sso/Login?target=https://sp.example.com/loginhandler',
           }).render('#login');
        };
    </script>


This example assumes the client uses the shibboleth SP but all SPs provides a mechanism to initiate a login flow. This is typically triggered by sending the user to a URL that triggers the SAML authentication request.

The login button component accepts the following configuration parameters in the call to DiscoveryComponent.

* loginInitiatorURL: <string|callable> a URL compatible with the Shibboleth login initiator protocol - can act as both discoveryRequest and discoveryResponse.
* discoveryRequest:  <string|callable> a URL or callable that initiates a discovery flow.
* discoveryResponse: <string|callable> a URL or callable that handles a discovery response.
* persistenceURL: <string> the URL of the persistence service. Note that when the hostname in this URL is different from that in the URL for the source of the thiss-js code, global persistence will be disabled.

* entityID: <string> The entityID of the SP.
* trustProfile: <string> The name of a trust profile published by the SP.
* extraMDEndpoint: <string> The https URL of a discojson endpoint published by the SP with institutions that are not in the federation metadata. See "Adding institutions from your own metadata" below.

* showLogo: <string true|false> Whether to display the SP logo side by side with the SeamlessAccess logo on the left of the header.

* MDQ: <string|callable> a callback (either function or MDQ service URL) used to lookup metadata. By default the MDQ service configured will be used.
* backgroundColor: <string> (default '#FFFFFF') the background color of the iframe where the button is rendered.
* color: <string> (default '#0079ff') the color of the button.

The login button is rendered in an iframe with a fixed size.

When you initiate the button for use with the Shibboleth SP you typically only provide the loginInitiatorURL parameter (and possibly the color and backgroundColor parameters). The loginInitiatorURL should map to a Shibboleth SessionInitiator configuration which is configured for discovery. In theory you can use any SAML discovery service but the intent is of course to use the thiss-js discovery service.

A typical Shibboleth configuration matching the above call to the login button might look something like this:

.. code-block:: xml

    <SessionInitiator type="Chaining" Location="/Login" id="ds" relayState="cookie">
       <SessionInitiator type="SAML2" defaultACSIndex="1" acsByIndex="false" template="bindingTemplate.html"/>
       <SessionInitiator type="Shib1" defaultACSIndex="5"/>
       <SessionInitiator type="SAMLDS" URL="https://your.service/ds"/>
    </SessionInitiator>


You typically provide a target parameter with the loginInitiatorURL which in Shibboleth has the effect of sending the user to a secondary URL after successful authentication. The target URL is typically used to create the user session in your application.

To configure the button with discoveryRequest & discoveryResponse, using the discovery service URL as discoveryRequest, you will need to add your entityID to the DS URL, like so:

.. code-block:: html

    <script src="https://your.service/thiss.js"/>
    <div id="login"> </div>
    <script>
        window.onload = function() {
           thiss.DiscoveryComponent({
               discoveryRequest: 'https://your.service/ds/?entityID=https://your.entity/ID',
               discoveryResponse: 'https://sp.example.com/Shibboleth.sso/Login?target=/some-resource/',
           }).render('#login');
        };
    </script>

Using a trust profile
.....................

To use a trust profile to pre-filter the results returned by the DS you have to add a `trustProfile` parameter to the URL of the discovery service configured into the SP software, so something like this for Shibboleth SP:

.. code-block:: xml

    <SessionInitiator type="Chaining" Location="/DS/some-profile-name" id="some-profile-name">
       <SessionInitiator type="SAML2" acsIndex="1" template="bindingTemplate.html"/>
       <SessionInitiator type="SAMLDS" URL="https://your.discovery.service/ds/?trustProfile=some-profile-name"/>
    </SessionInitiator>

Then, you would construct the `DiscoveryComponent` as follows:

.. code-block:: html

    <script src="https://your.service/thiss.js"/>
    <div id="login"> </div>
    <script>
        window.onload = function() {
           thiss.DiscoveryComponent({
               loginInitiatorURL: 'https://sp.example.com/Shibboleth.sso/DS/some-profile-name?target=/some-resource/',
               entityID: 'https://your.entity/ID',
               trustProfile: 'some-profile-name'
           }).render('#login');
        };
    </script>

Alternatively, without needing to use shibboleth or modify its configuration, it is possible to use a trust profile setting `discoveryRequest` pointing to an instance of the Discovery Service provided by this package, and `discoveryResponse` to a different URL or callable to handle the discovery response.

.. code-block:: html

    <script src="https://your.service/thiss.js"/>
    <div id="login"> </div>
    <script>
        window.onload = function() {
           thiss.DiscoveryComponent({
               discoveryRequest: 'https://your.service/ds/',
               discoveryResponse: 'https://sp.example.com/Shibboleth.sso/Login?target=/some-resource/',
               entityID: 'https://your.entity/ID',
               trustProfile: 'some-profile-name'
           }).render('#login');
        };
    </script>

NOTE: If using Shibboleth SP and setting more than one parameter,
you will need to use the 2nd alternative (setting them as parameters in the constructor for `DiscoveryComponent`),
since Shibboleth does not allow an `&` in the entity reference.

Adding suggested institutions
.............................

SP's can set up to 5 suggested IdP's, that will be offered to the end user in the DS UI, below the search box.

To add suggested institutions to the DS you have to add a `suggested` parameter to the URL of the discovery service configured into the SP software, with a comma-separated, URI encoded list of IdP entityID's. The suggested IdP's must be known to the MDQ service configured, so they must belong to at least one of the federations aggregated by the MDQ service. So something like this for Shibboleth SP:

.. code-block:: xml

    <SessionInitiator type="Chaining" Location="/DS/some-profile-name" id="some-profile-name">
       <SessionInitiator type="SAML2" acsIndex="1" template="bindingTemplate.html"/>
       <SessionInitiator type="SAMLDS" URL="https://your.discovery.service/ds/?suggested=https%3A%2F%2Fexample.org%2Fshibboleth%2Chttps%3A%2F%2Fexample.net%2Fshibboleth"/>
    </SessionInitiator>

Then, you would construct the `DiscoveryComponent` as follows:

.. code-block:: html

    <script src="https://your.service/thiss.js"/>
    <div id="login"> </div>
    <script>
        window.onload = function() {
           thiss.DiscoveryComponent({
               loginInitiatorURL: 'https://sp.example.com/Shibboleth.sso/DS/some-profile-name?target=/some-resource/',
           }).render('#login');
        };
    </script>

Alternatively, without needing to use shibboleth or modify its configuration, it is possible to add suggested institutions in the constructor of the `DiscovertyComponent`, setting `discoveryRequest` to point to an instance of the Discovery Service provided by this package, `discoveryResponse` to a different URL or callable to handle the discovery response, and `suggested` to the comma separated, URL encoded list of entityID's of the IdP's to be suggested.

.. code-block:: html

    <script src="https://your.service/thiss.js"/>
    <div id="login"> </div>
    <script>
        window.onload = function() {
           thiss.DiscoveryComponent({
               discoveryRequest: 'https://your.service/ds/',
               discoveryResponse: 'https://sp.example.com/Shibboleth.sso/Login?target=/some-resource/',
               entityID: 'https://your.entity/ID',
               suggested: 'https%3A%2F%2Fexample.org%2Fshibboleth%2Chttps%3A%2F%2Fexample.net%2Fshibboleth'
           }).render('#login');
        };
    </script>

NOTE: If using Shibboleth SP and setting more than one parameter,
you will need to use the 2nd alternative (setting them as parameters in the constructor for `DiscoveryComponent`),
since Shibboleth does not allow an `&` in the entity reference.

Adding institutions from your own metadata
..........................................

An SP can offer institutions that are not in the metadata aggregated by the MDQ service. The SP publishes their metadata itself as a JSON object whose `filter-in` key holds the institutions in the discojson format produced by pyFF (an array of entity objects with at least `entityID` and `title`; `domain`, `title_langs` and `entity_icon_url` are used when present; other keys of the object are reserved), at an https URL that

* returns `Content-Type: application/json`, and
* allows cross-origin reads from the discovery service and from the site hosting the button, with an `Access-Control-Allow-Origin` header (`*` is enough; no credentials are sent).

.. code-block:: json

    {
      "filter-in": [
        {"entityID": "https://idp.example.org/idp", "title": "Example IdP", "domain": "example.org"}
      ]
    }

The URL is passed as `extraMDEndpoint`. In the DS the institutions appear under the search box in a section headed "Institutions added by <your SP>", with an info icon opening the Help Center article explaining them, both at first use and after "Add another
institution". Searching replaces the section; they are not part of the search results. Of a chosen institution only the identifier is remembered, with a mark saying it came from extra metadata; everything else is read from the endpoint each time it is shown. Later, the button and the DS only offer it when the page they run for passes an `extraMDEndpoint` that still lists it; otherwise it is left out, so the institutions one SP adds are never offered on another SP. When the button finds both federated and extra remembered institutions, it shows the most recently used federated one.

With Shibboleth SP the parameter goes in the discovery URL. The value is percent-encoded and, being inside an XML attribute, any `&` in the resulting URL is written as `&amp;`:

.. code-block:: xml

    <SessionInitiator type="Chaining" Location="/DS/extra-md" id="extramd">
       <SessionInitiator type="SAML2" acsIndex="1" template="bindingTemplate.html"/>
       <SessionInitiator type="SAMLDS" URL="https://your.discovery.service/ds/?extraMDEndpoint=https%3A%2F%2Fsp.example.com%2Fextra-md.json"/>
    </SessionInitiator>

.. code-block:: html

    <script src="https://your.service/thiss.js"/>
    <div id="login"> </div>
    <script>
        window.onload = function() {
           thiss.DiscoveryComponent({
               loginInitiatorURL: 'https://sp.example.com/Shibboleth.sso/DS/extra-md?target=/some-resource/',
               extraMDEndpoint: 'https://sp.example.com/extra-md.json'
           }).render('#login');
        };
    </script>

Alternatively, without modifying the Shibboleth configuration, set `discoveryRequest` to the DS and let the button add the parameter:

.. code-block:: html

    <script src="https://your.service/thiss.js"/>
    <div id="login"> </div>
    <script>
        window.onload = function() {
           thiss.DiscoveryComponent({
               discoveryRequest: 'https://your.service/ds/',
               discoveryResponse: 'https://sp.example.com/Shibboleth.sso/Login?target=/some-resource/',
               entityID: 'https://your.entity/ID',
               extraMDEndpoint: 'https://sp.example.com/extra-md.json'
           }).render('#login');
        };
    </script>

In the `loginInitiatorURL` form the button does not add parameters to the discovery URL, which is why the parameter must be in the Shibboleth configuration; the `extraMDEndpoint` given to the button is then used only to refresh remembered institutions. A value that is not an absolute https URL is ignored.

Showing the SP logo
...................

SP's can choose to display their logo in the DS page, to the right of the SeamlessAccess logo in the top left corner. For this, their metadata must reference a logo.

To display the SP logo in the DS page you have to add a `showLogo=true` parameter to the URL of the discovery service configured into the SP software. So something like this for Shibboleth SP:

.. code-block:: xml

    <SessionInitiator type="Chaining" Location="/DS/some-profile-name" id="some-profile-name">
       <SessionInitiator type="SAML2" acsIndex="1" template="bindingTemplate.html"/>
       <SessionInitiator type="SAMLDS" URL="https://your.discovery.service/ds/?showLogo=true"/>
    </SessionInitiator>

Then, you would construct the `DiscoveryComponent` as follows:

.. code-block:: html

    <script src="https://your.service/thiss.js"/>
    <div id="login"> </div>
    <script>
        window.onload = function() {
           thiss.DiscoveryComponent({
               loginInitiatorURL: 'https://sp.example.com/Shibboleth.sso/DS/some-profile-name?target=/some-resource/',
           }).render('#login');
        };
    </script>

Alternatively, without needing to use shibboleth or modify its configuration, it is possible to configure showing the logo in the constructor for the `DiscoveryComponent`, by setting `discoveryRequest` to point to an instance of the Discovery Service provided by this package, and `discoveryResponse` to a different URL or callable to handle the discovery response, and `showLogo` to `true`.

.. code-block:: html

    <script src="https://your.service/thiss.js"/>
    <div id="login"> </div>
    <script>
        window.onload = function() {
           thiss.DiscoveryComponent({
               discoveryRequest: 'https://your.service/ds/',
               discoveryResponse: 'https://sp.example.com/Shibboleth.sso/Login?target=/some-resource/',
               entityID: 'https://your.entity/ID',
               showLogo: 'true'
           }).render('#login');
        };
    </script>

NOTE: If using Shibboleth SP and setting both suggested institutions and showLogo,
you will need to use the 2nd alternative (setting them as parameters in the constructor for `DiscoveryComponent`),
since Shibboleth does not allow an `&` in the entity reference.

Showing Discovery Response warnings
...................................

SP's can publish a list of allowed DiscoveryResponse in their metadata,
indicating which endpoints can be used to send the discovery response.
The intention of this is that a discovery service such as SeamlessAccess can
show a warning to the end users in case the discovery response
is configured to be sent to an endpoint not in the metadata.

At this point in time, not many SP's are publishing DiscoveryResponse elements
in their metadata. The warning will be shown when the flag is enabled, the SP's
metadata contains at least one DiscoveryResponse element, and the discovery
response is not among them. The discovery response URL matches a
DiscoveryResponse element when scheme, host, port and path are equal; its
query string is ignored, as the SAML Identity Provider Discovery profile
requires.

The flag adds no security. The check runs only when the flag is present in
the DS URL, and whoever forges a DS URL leaves it out. It exists so that the
warning can be tested and shown. It will go away when the warning is shown by
default.

To display the warning in the DS page you have to add a `warnDR=true` parameter
to the URL of the discovery service configured into the SP software.
So something like this for Shibboleth SP:

.. code-block:: xml

    <SessionInitiator type="Chaining" Location="/DS/some-profile-name" id="some-profile-name">
       <SessionInitiator type="SAML2" acsIndex="1" template="bindingTemplate.html"/>
       <SessionInitiator type="SAMLDS" URL="https://your.discovery.service/ds/?warnDR=true"/>
    </SessionInitiator>

Then, you would construct the `DiscoveryComponent` as follows:

.. code-block:: html

    <script src="https://your.service/thiss.js"/>
    <div id="login"> </div>
    <script>
        window.onload = function() {
           thiss.DiscoveryComponent({
               loginInitiatorURL: 'https://sp.example.com/Shibboleth.sso/DS/some-profile-name?target=/some-resource/',
           }).render('#login');
        };
    </script>

Alternatively, without needing to use shibboleth or modify its configuration, it is possible to configure showing the warning in the constructor for the `DiscoveryComponent`, by setting `discoveryRequest` to point to an instance of the Discovery Service provided by this package, and `discoveryResponse` to a different URL or callable to handle the discovery response, and `warnDR` to `true`.

.. code-block:: html

    <script src="https://your.service/thiss.js"/>
    <div id="login"> </div>
    <script>
        window.onload = function() {
           thiss.DiscoveryComponent({
               discoveryRequest: 'https://your.service/ds/',
               discoveryResponse: 'https://sp.example.com/Shibboleth.sso/Login?target=/some-resource/',
               entityID: 'https://your.entity/ID',
               warnDR: 'true'
           }).render('#login');
        };
    </script>

NOTE: If using Shibboleth SP and setting more than one parameter,
you will need to use the 2nd alternative (setting them as parameters in the constructor for `DiscoveryComponent`),
since Shibboleth does not allow an `&` in the entity reference.

Embedding the discovery service in your own page
................................................

Advanced integrations can show the discovery service inside their own page, for example in an iframe or a modal,
instead of sending the user to it. Add `embedded=true` to the discovery service URL: the page then renders only the
functional box, without the SeamlessAccess header and footer, and the surrounding page supplies the chrome.
Everything else, including the other parameters above, works as usual.

.. code-block:: html

    <iframe src="https://your.service/ds/?entityID=https%3A%2F%2Fyour.entity%2FID&embedded=true"></iframe>

The discovery service also accepts a `psUrl` parameter. It is for the upgrade-test page shipped with this package,
which uses it to pair a discovery service with a specific persistence service generation during an upgrade; it only
accepts targets on the service's own origin and is not meant for integrations.

Help center
...........

The discovery service contains a Help Center: six articles answering the questions end users ask most (institution
not found, no access after login, suggested institutions, institutions added by the relying party, "remember me",
remembering across sites). It is a panel inside the page, reached from the "Help center" footer link, from the
"Learn more" links next to the inline hints and from the info icon in the headers of the suggested and added
institutions sections, and a Back button returns to where the user was; no navigation happens, so it also works in
embedded mode. The article about institutions added by the relying party names the relying party,
using the same metadata lookup as the "Access to" header. The articles are in `src/ds/templates/help.ejs`, the copy in
the translation files (English, Swedish and Spanish; other locales fall back to English until translated).

Persistence Service
-------------------

In order to directly interact with the persistence service and low-level discovery components you need to implement your own components using the low-level APIs in `thiss-ds-js <https://github.com/TheIdentitySelector/thiss-ds-js>`_.

The persistence service supports ACLs based on whitelisting (currently). Turn on by providing a comma-separated list of domains in the env variable WHITELIST. Only ORIGINs that end with any of the items in the list (remember that port-numbers are part of the ORIGIN if present!) are allowed to call the API when this feature is turned on. This is only meant for small scale deployments.

Browser support and persistence
...............................

The remembered institution is stored in the browser's local storage for the persistence service's origin, inside an
iframe on the relying party's page. Browsers treat such third-party storage differently, so the "remember this choice"
feature does not behave the same everywhere:

* Chromium-based browsers (Chrome, Edge, Vivaldi; the list is ``SAA_COMPLIANT_BROWSERS``) support the Storage Access
  API. There the choice is shared across every site that uses the same persistence service, after the user has granted
  storage access when asked.
* Firefox, Safari and Brave partition third-party storage per site. The button and the discovery service work, but a
  choice made on one site is not seen on another; each site remembers its own. Brave rejects the Storage Access API
  outright, which the service handles.
* Private or incognito windows start with empty storage and discard it when closed, so nothing is remembered between
  sessions there.

This is a property of the browsers, not of the deployment. An integrator who sees "the button does not remember my
institution" should first check which browser and mode the report comes from.
