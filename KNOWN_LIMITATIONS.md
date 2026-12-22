# Known Limitations

## Actions the API cannot complete

These ask for a verification code, but the API has nothing registered to apply the change once the code is accepted. The screens show that nothing was saved.

| Who | Actions |
|-----|---------|
| Members | Create, pause, resume or cancel a recurring gift; set a default payment method or remove one |
| Church admins | Create or edit an event, add event dates, record attendance or check a registration in |
| Church admins | Update a visitor follow-up |
| Church admins | Activate, suspend, unlock or delete a user; force a password reset; reset a user's MFA; end a user's sessions |
| Church admins | Activate or archive branding, delete a brand asset, pay a subscription invoice |
| System admins | Activate or suspend a platform user; delete a tenant |

## Default two-step verification method

The API does not include a person's default method in the sign-in response. The code screen applies it on a browser where that account has signed in before; elsewhere it opens on the authenticator app, and the person can switch.

## Passkeys

The option is offered on every address, but the API accepts passkeys only from the web addresses listed in its `PASSKEY_ORIGINS` setting. On any other address, saving or using a passkey is expected to fail. Passkeys have not been tried with a physical authenticator.

## Sermon recordings

The API's file storage refuses every audio and video file, so a sermon cannot be given a recording and therefore cannot be published. Sermon details, series, cover images and PDF notes save.

## Features with no API endpoint

The screens say the feature is not available, or the control is not shown.

| Portal | Feature |
|--------|---------|
| Public website | A list of plans: no public endpoint returns them, so template links to `/plans` are not shown |
| Members | Groups |
| Members | Giving without signing in: a gift needs a fund and a campus, and no public endpoint lists them. Church checkout links (`/c/{token}`) are not routed by this client |
| Members | Downloading gift receipts, deactivating an account, upgrading a guest account |
| Members | A stored profile photo shows only when `avatarPath` is a loadable address; no endpoint serves it |
| Church admin | Groups, password policy, listing uploaded media |
| Church admin | Creating, editing or deleting roles. Roles can be added to a user but not removed |
| Church admin | Deleting a notification campaign; listing or removing checkout links |
| Church admin | Drafts, channel choice and scheduling for messages and announcements (timed sends use notification campaigns) |
| Church admin | Trend charts on analytics tabs other than finance |
| Sermon admin | Sermon tags; listing or deleting uploaded files (files are attached to each sermon) |
| System admin | Editing a tenant |
| System admin | Choosing a plan while creating a tenant |
| System admin | A platform transaction list and receipts (only total giving is shown); billing totals on the plans page |
| System admin | Support tickets, settlements, email and SMS provider settings, system health |
| System admin | Platform MFA settings and password policy |

## Church web addresses

The API finds an account only within the church or the platform it is asked about, and offers no way to look a church up from an email address. On a church's address the client takes the church from the address, so church administrators, members and staff sign in and reset passwords there. The platform's address signs in the Go Worship team only; a church administrator is let in there for the first sign-in that replaces a temporary password and for a sign-in that arrives from a custom domain setup link, and is refused otherwise. The rule is applied by the website's sign-in; requests sent to the API directly are not covered by it.

The HTTPS certificate for `*.go-worship.com` names each church rather than covering every subdomain, so a newly created church shows a certificate warning until the web server's certificate is extended to include its address.

## Not offered by this client

| Feature | Notes |
|---------|-------|
| Guest sign-in | The API confirms a guest's email with a code but gives no sign-in, and then refuses that email at member registration. "Continue as guest" on a church's address opens its public pages instead, without asking for an email |
| Cancelling an event registration | The API supports it; the member screens do not offer it |
| Registration lists in the ministry admin portal | Available under Events in the church admin portal |
| Sermons and events for church staff | The API lets only the Tenant Administrator role, or a role holding `PERM_TENANT_SETTINGS_UPDATE`, manage sermons and events. Staff (Tenant Manager, Tenant Support, Tenant Auditor) get messages, notifications and their own account, and Managers and Support also get event sign-ups and visitor follow-ups; the API gives staff no dashboard figures. The ministry admin portal is built for the role code `MINISTRY_ADMIN`, which the API does not provide, and a new role holds no permissions because the API cannot save them |
| Full audit log and its CSV export | The API stores each answer to these requests as a new audit record, so loading them runs it out of memory. The sensitive-action, role, payment-gateway and security lists are offered instead |
| Member and billing screens for church staff | The API lets a Tenant Manager list and add members and read some billing records; the staff menu does not include these screens |
| Border, success, warning and error brand colors | Saved with the brand on both Branding screens; no page of this website uses them |
| Mobile apps | None are published |

## Depends on configuration or content

| Area | Notes |
|------|-------|
| Online payments | The API deployment has LeadRemit Pay, Stripe and PayPal switched off (`PAYMENT_GATEWAY_*_ENABLED=false`) |
| Terms and privacy pages | Show the text built into the client until a page is published under Website information in the system portal |
| Support, documentation and downloads pages | Show only what is published under Website information |
| Tenant payment keys | If the API asks for verification while staging credentials and does not return a secret reference, the public key is not saved |
| Invoices, receipts and exports | Open only when the API returns a file address |
| Sign-in on a church's own web address | The API reports per address whether the security check applies (`GET /auth/captcha/site-key` with `X-Tenant-Domain`). Sign-in, sign-up and password reset skip the check where it reports `captchaRequired: false`. Where it reports the check as required, the reCAPTCHA key must list that address in Google reCAPTCHA, or the page stops at "The security check could not run" |
| Held actions the API cannot run | After a correct verification code, assigning permissions to a role is refused by the API ("Failed to execute action") and nothing is saved. The API has no handler for the brand Activate endpoint ("No executor registered for action: TENANT_BRAND_ACTIVATE"), so the church Activate button saves the brand with status ACTIVE instead; that route has not been run to the end with a verification code |
| Profile photo on another browser | The API stores the photo but offers no way to read it back, so only the browser that uploaded it shows it |
| Reply size on custom domains | The web server generated for a church's own domain accepts about 4 KB of reply headers, less than the platform's addresses. When the two session cookies would exceed that, the sign-in reply carries the access cookie and the refresh cookie follows on the browser's next request (`lib/deferred-refresh.ts`). The server setting itself is managed by the ingress agent and is not set from this repository |
