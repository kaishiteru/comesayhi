# App Store requirements, publishing process, tech stack and running costs for an elder-visit matching iPhone app (state as of 10 December 2026)

Research conditions to keep in mind when reading these notes:

- All Apple pages (developer.apple.com) were fetched live on 2026-12-10 and guideline wording below is quoted from the live page.
- The Claude API pricing page was fetched live on 2026-12-10.
- Vendor sites expo.dev and supabase.com could NOT be fetched directly from this research session (blocked by the session's network allowlist), and other vendor sites were not attempted after that. Vendor prices (Expo, Supabase, Firebase, Convex, Twilio, Stripe Identity, Persona, Checkr) therefore come from web-search summaries of the official pages plus third-party write-ups. They are marked "search-derived" and should be re-checked on the official pricing page before budgeting.

## 1. Apple Developer Program: cost, individual vs organization, nonprofit fee waiver, enrollment time, and minimum Xcode/SDK for late 2026 and 2027

### Takeaway
Membership is 99 USD per year. A solo founder can enroll as an individual in their own legal name (which becomes the public seller name), but this app handles sensitive data about seniors, so organization enrollment (legal entity + D-U-N-S + domain email + website) is the safer route and is required for the nonprofit fee waiver, which excludes individuals and single-person businesses. Today builds must use Xcode 26 or later with the iOS 26 SDK; from April 2027 they must use the iOS 27 SDK.

### Cited Findings
- Fee: "The Apple Developer Program is 99 USD per membership year. Prices may vary by region" — [Apple, Enroll](https://developer.apple.com/programs/enroll/)
- Individual enrollment: needs an Apple Account with two-factor authentication, legal age of majority, and the legal personal name. "Your name will be displayed as the seller name of your apps on the App Store." Aliases or company names in the name fields delay approval. P.O. boxes are not accepted — [Apple, Enroll](https://developer.apple.com/programs/enroll/)
- Organization enrollment: "Your organization must be a legal entity that can enter into contracts with Apple. We do not accept DBAs, fictitious business names, trade names, or branches. Your organization's name will be displayed as the seller name" — [Apple, Enroll](https://developer.apple.com/programs/enroll/)
- Organization enrollment also needs: a D-U-N-S Number ("so that we can verify your organization's identity, legal entity status, and address"), a work email on the organization's domain, a publicly available functional website on that domain (social media pages or placeholder sites are not accepted), and an enrolling person with legal authority to bind the organization (owner/founder qualifies) — [Apple, Enroll](https://developer.apple.com/programs/enroll/)
- Fee waiver eligibility: nonprofit organizations, accredited educational institutions and government entities. Requirements: "Be a legal entity with a status as a nonprofit organization..."; "Not be an individual, sole proprietor, or single-person business"; not have signed the Paid Applications Agreement "to offer paid apps or in-app purchases"; and "Not otherwise sell digital goods or services through any of your apps" — [Apple, Fee waivers](https://developer.apple.com/help/account/membership/fee-waivers/)
- Nonprofit status must be recognized by the relevant authority (the IRS in the U.S.). Request the waiver during enrollment, or later via the Account Holder before the membership expires. Eligibility is re-confirmed at each annual renewal; no refunds for fees already paid — [Apple, Fee waivers](https://developer.apple.com/help/account/membership/fee-waivers/)
- D-U-N-S timing: a D-U-N-S request can take up to 5 business days from Dun & Bradstreet, and Apple may need up to 2 further business days to receive the data — [Apple, D-U-N-S Number](https://developer.apple.com/support/D-U-N-S/)
- Organization enrollment in practice (2026 developer-forum reports, anecdotal): US LLC enrollments "in processing" for 10 to 14 days, and some pending for two months or more, sometimes with no contact from support — [Apple Developer Forums thread 839063](https://developer.apple.com/forums/thread/839063); [thread 858979](https://developer.apple.com/forums/thread/858979); [thread 843912](https://developer.apple.com/forums/thread/843912)
- Guideline 5.1.1(ix): "Apps that provide services in highly regulated fields (such as banking and financial services, healthcare, gambling, legal cannabis use, air travel and crypto exchanges) or that require sensitive user information should be submitted by a legal entity that provides the services, and not by an individual developer." — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- Current SDK minimum (since April 28, 2026): "Apps uploaded to App Store Connect must be built with Xcode 26 or later using an SDK for iOS 26, iPadOS 26, tvOS 26, visionOS 26, or watchOS 26." — [Apple, Upcoming requirements](https://developer.apple.com/news/upcoming-requirements/)
- Current deployment-target floor (since September 9, 2026): "iOS and iPadOS apps uploaded to App Store Connect must target iOS 13 or later." — [Apple, Upcoming requirements](https://developer.apple.com/news/upcoming-requirements/)
- Announced 2027 change (Apple news post dated September 9, 2026): "Starting April 2027, apps and games uploaded to App Store Connect need to meet the following minimum requirements: iOS and iPadOS apps must be built with the iOS 27 & iPadOS 27 SDK or later". The post gives no exact day in April — [Apple news, App Store submissions now open for the latest OS releases](https://developer.apple.com/news/?id=k1mtkt1k)
- Per a search summary of Apple's submissions page and press coverage, the minimum deployment target also rises to iOS 15 from April 2027 (not confirmed by a direct fetch of the Apple page in this session) — [Apple, Submit your apps](https://developer.apple.com/app-store/submissions/); [Mac Observer](https://www.macobserver.com/news/april-2027-sdk-requirement-five-platforms/)
- Apps built with the iOS 27 SDK must use the UIKit scene-based life cycle or they do not launch correctly on iOS 27 (reported in Expo's SDK 57 changelog) — [Expo SDK 57 changelog](https://expo.dev/changelog/sdk-57)

### Inferences
- Because the app collects seniors' home addresses, phone numbers and possibly health-adjacent mood data, and volunteers' identity and background-check data, guideline 5.1.1(ix) ("require sensitive user information") points to enrolling as an organization. It also avoids the founder's personal name appearing as the seller on the store page.
- Realistic lead time for organization enrollment: form the entity and get an EIN, stand up a domain, website and domain email, request D-U-N-S (about 1 to 2 weeks including propagation to Apple), then enrollment review. Budget 3 to 6 weeks, with a tail risk of 2 months or more based on forum reports. Start this before writing code.
- The fee waiver only helps if the founder forms or partners with an IRS-recognized nonprofit that is not a single-person entity. It saves only 99 USD per year, so it should not drive the entity decision. Charging for visits through an external processor is a real-world service, not a "digital good", so it probably does not break the waiver's conditions, but that reading is untested.
- A new app started now should be built on the iOS 27 SDK (Xcode 27) from the start so the April 2027 cutoff is a non-event.

### Gaps
- How long individual enrollment takes: no official figure found. Apple publishes no processing time for either enrollment type.
- Exact April 2027 cutoff day is not announced.
- The iOS 15 minimum deployment target from April 2027 was seen only via search snippets, not on a directly fetched Apple page.
- Whether partnering with an existing nonprofit (the nonprofit as account holder and seller) is practical for this founder was not researched.

## 2. App Review Guidelines that apply to this app (with current wording) and payment rules

### Takeaway
The guidelines that matter most are 1.2 (messaging and profiles are user-generated content, so filter, report, block and published contact info are mandatory), 2.1 (working demo accounts and a live backend), 5.1.1 (privacy policy, purpose strings, in-app account deletion), 5.1.2(i) (explicit permission before sending personal data to third-party AI) and the age-rating questionnaire. Nothing in the guidelines specifically addresses apps that arrange in-person meetings or background checks. Paid in-person visits and background-check fees fall outside In-App Purchase; in-app donations are allowed only for Apple-approved nonprofits using Apple Pay.

### Cited Findings

Safety and user-generated content
- 1.2: "Apps that enable users to create, generate, upload, share, or otherwise contribute content present particular challenges... This includes social media, user-generated content platforms, and AI content creation apps. To prevent abuse, such apps must include: A method for filtering objectionable material from being posted to the app; A mechanism to report offensive content and timely responses to concerns; The ability to block abusive users from the service; Published contact information so users can easily reach you" — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- 1.2 also says: "It is your responsibility to remove content that violates this guideline, your terms of service, or your community standards. Developers who fail to implement appropriate safeguards or fail to remediate identified violations after notice may be considered in violation of the Developer Code of Conduct." Apps used primarily for "random or anonymous chat" or "Chatroulette-style experiences" do not belong on the store — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- October 16, 2026 update: 1.2 now explicitly covers nonconsensual intimate imagery including AI-generated; new guideline 2.5.19 "clarifies our longstanding prohibition on apps misrepresenting what they do during the App Review process and then changing after approval — for example, adding features or functionality that weren't included in the version of the app that was submitted to App Review" — [Apple news, 16 Oct 2026](https://developer.apple.com/news/?id=vvzx6cul)
- 1.1 intro: "Apps should not include content that is offensive, insensitive, upsetting, intended to disgust, in exceptionally poor taste, or just plain creepy." 1.4 intro: "If your app behaves in a way that risks physical harm, we may reject it." 1.6: "Apps should implement appropriate security measures to ensure proper handling of user information... and prevent its unauthorized use, disclosure, or access by third parties." — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- A text search of the current guidelines found no occurrence of "in-person", "background check" or "age assurance"; "dating" appears only in 4.3(b) as a saturated category — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)

Health and medical claims
- 1.4.1: "Medical apps that could provide inaccurate data or information, or that could be used for diagnosing or treating patients may be reviewed with greater scrutiny... Apps should remind users to check with a doctor in addition to using the app and before making medical decisions." — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- 5.1.3(i): health, fitness and medical data may not be used or disclosed to third parties "for advertising, marketing, or other use-based data mining purposes other than improving health management, or for the purpose of health research, and then only with permission". 5.1.3(ii): apps "may not store personal health information in iCloud" — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- Privacy-label "Health" data type includes "any other user provided health or medical data" — [Apple, App privacy details](https://developer.apple.com/app-store/app-privacy-details/)

Completeness, functionality, login
- 2.1(a): submissions "should be final versions with all necessary metadata and fully functional URLs included; placeholder text, empty websites, and other temporary content should be scrubbed... include demo account info (and turn on your back-end service!) if your app includes a login. If you are unable to provide a demo account due to legal or security obligations, you may include a built-in demo mode in lieu of a demo account with prior approval by Apple." — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- 2.3.1(a): "All new features, functionality, and product changes must be described with specificity in the Notes for Review section of App Store Connect (generic descriptions will be rejected) and accessible for review." — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- 4.2: "Your app should include features, content, and UI that elevate it beyond a repackaged website. If your app is not particularly useful, unique, or 'app-like,' it doesn't belong on the App Store." — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- 4.8: apps that use a third-party or social login (Facebook, Google, etc.) for the primary account "must also offer as an equivalent option another login service" that limits data collection to name and email, lets users keep their email private, and does not collect interactions for advertising without consent. Not required if "Your app exclusively uses your company's own account setup and sign-in systems." — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)

Privacy
- 5.1.1(i): "All apps must include a link to their privacy policy in the App Store Connect metadata field and within the app in an easily accessible manner." The policy must identify data collected, how, and all uses; confirm third parties give equal protection; and explain retention/deletion and how to revoke consent — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- 5.1.1(ii): "Apps that collect user or usage data must secure user consent for the collection... Ensure your purpose strings clearly and completely describe your use of the data." 5.1.1(iii): only request data relevant to core functionality. 5.1.1(iv): "if a user declines to share Location, offer the ability to manually enter an address." — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- 5.1.1(v): "If your app supports account creation, you must also offer account deletion within the app." — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- 5.1.2(i): "You must clearly disclose where personal data will be shared with third parties, including with third-party AI, and obtain explicit permission before doing so... You must receive explicit permission from users via the App Tracking Transparency APIs to track their activity... Your app may not require users to enable system functionalities (such as push notifications, location services, tracking) in order to access functionality, content, use the app" — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- The third-party-AI wording in 5.1.2(i) was added in the November 13, 2025 guideline revision — [TechCrunch, 13 Nov 2025](https://techcrunch.com/2025/11/13/apples-new-app-review-guidelines-clamp-down-on-apps-sharing-personal-data-with-third-party-ai)
- 5.1.5: "Use Location Services in your app only when it is directly relevant to the features and services provided by the app... Ensure that you notify and obtain consent before collecting, transmitting, or using location data. If your app uses Location Services, be sure to explain the purpose in your app". Also: "Location-based APIs shouldn't be used to provide emergency services" — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- 2.5.14: "Apps must request explicit user consent and provide a clear visual and/or audible indication when recording, logging, or otherwise making a record of user activity. This includes any use of the device camera, microphone, screen recordings, or other user inputs." — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- Privacy "nutrition labels": the information "is required to submit new apps and app updates", and must include "the practices of third-party partners whose code you integrate into your app". "Collect" means transmitting data off the device so that you or partners can access it longer than needed to service the request in real time — [Apple, App privacy details](https://developer.apple.com/app-store/app-privacy-details/)
- Privacy-label location definitions: Precise Location is "the same or greater resolution as a latitude and longitude with three or more decimal places"; Coarse Location is lower resolution, "such as Approximate Location Services" — [Apple, App privacy details](https://developer.apple.com/app-store/app-privacy-details/)
- "Tracking" is defined as linking app data about a user or device "with Third-Party Data for targeted advertising or advertising measurement purposes, or sharing data... with a data broker" — [Apple, App privacy details](https://developer.apple.com/app-store/app-privacy-details/)

Age rating
- Tiers are 4+, 9+, 13+, 16+, 18+ (an Unrated app cannot be published). Questionnaire categories include In-App Controls (Parental Controls, Age Assurance), Capabilities (Unrestricted Web Access, User-Generated Content, Social Media, Messaging and Chat: "Users can directly communicate with one another through features within the app", Shared Location, Advertising), and Medical or Wellness (Medical or Treatment Information; Health or Wellness Topics: "Content that provides self-care or lifestyle recommendations") — [Apple, Age ratings values and definitions](https://developer.apple.com/help/app-store-connect/reference/age-ratings-values-and-definitions/)
- The new rating system took effect for all apps by January 31, 2026; developers had to answer the updated questions to keep submitting updates — [Apple, Upcoming requirements](https://developer.apple.com/news/upcoming-requirements/)
- From November 16, 2026, App Store Connect adds new content descriptors, including "Shared Location: Sharing of real-world location with another person or group" and Dating and Relationships (18+ minimum, which also covers AI companions that engage in sexual or romantic content) — [Apple news, 2 Nov 2026](https://developer.apple.com/news/?id=yxkh08us); [9to5Mac, 2 Nov 2026](https://9to5mac.com/2026/11/02/apple-to-require-18-age-ratings-for-dating-apps-and-ai-romantic-companions/)
- One secondary report says declarations for the new descriptors are due January 12, 2027 (single source, unverified) — [TechMyMoney](https://techmymoney.com/2026/11/04/app-store-age-rating-descriptors/)
- The Dating and Relationships definition covers a "persistent character, avatar, or conversational companion that engages the user in sexual or romantic exchanges, whether scripted or generated" — [Apple, Age ratings values and definitions](https://developer.apple.com/help/app-store-connect/reference/age-ratings-values-and-definitions/)

Chatbots and generated content
- 4.7 covers apps that "offer certain software that is not embedded in the binary, specifically HTML5 and JavaScript mini apps and mini games, streaming games, chatbots, and plug-ins. You are responsible for all such software offered in your app". 4.7.1 requires such software to follow the 5.1 privacy rules and "include a method for filtering objectionable material, a mechanism to report content and timely responses to concerns, and the ability to block abusive users". 4.7.5 requires a way to identify content exceeding the app's age rating and "an age restriction mechanism based on verified or declared age" — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)

Payments (3.1)
- 3.1.1: unlocking features or functionality within the app (subscriptions, premium content) must use in-app purchase — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- 3.1.3(d) Person-to-Person Services: "If your app enables the purchase of real-time person-to-person services between two individuals (for example tutoring students, medical consultations, real estate tours, or fitness training), you may use purchase methods other than in-app purchase to collect those payments. One-to-few and one-to-many real-time services must use in-app purchase." — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- 3.1.3(e) Goods and Services Outside of the App: "If your app enables people to purchase physical goods or services that will be consumed outside of the app, you must use purchase methods other than in-app purchase to collect those payments, such as Apple Pay or traditional credit card entry." — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- 3.1.3 intro: apps in this section cannot encourage users within the app to use other purchasing methods "except for apps on the United States storefront" — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- 3.2.1(vi): "Approved nonprofits may fundraise directly within their own apps or third-party apps, provided those fundraising campaigns adhere to all App Review Guidelines and offer Apple Pay support. These apps must disclose how the funds will be used, abide by all required local and federal laws, and ensure appropriate tax receipts are available to donors." — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- 3.2.2(iv) (unacceptable): "Unless you are an approved nonprofit or otherwise permitted under Section 3.2.1 (vi) above, collecting funds within the app for charities and fundraisers. Apps that seek to raise money for such causes must be free on the App Store and may only collect funds outside of the app, such as via Safari or SMS." — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- 3.2.1(vii): individual users may give a monetary gift to another individual without in-app purchase if "(a) the gift is a completely optional choice by the giver, and (b) 100% of the funds go to the receiver of the gift" — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- Becoming an "approved nonprofit" in the U.S.: obtain a Candid Seal of Transparency ("All seal holders are approved to accept donations through Apple Pay. Earning a Seal of Transparency is free"); non-U.S. nonprofits apply through Benevity. Also needs a payment provider, Developer Program membership, and Apple Pay implemented — [Apple Pay for nonprofits](https://developer.apple.com/apple-pay/nonprofits/)
- 4.9: apps using Apple Pay "must provide all material purchase information to the user prior to sale" and use Apple Pay branding correctly — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)

### Inferences
- What 1.2 means concretely for this app: (1) a profanity/abuse filter on chat messages, profile text and photos; (2) a "Report" action on every profile, message thread and visit; (3) a "Block" action that stops matching and messaging both ways; (4) a visible support email or phone in the app and on the store page; (5) terms of use with a no-tolerance clause accepted at sign-up; (6) an admin tool so the founder can act on reports quickly. A forum report (cited in section 3) shows reviewers asking for action on reports within 24 hours.
- Vetting (ID check, background check) is not required by Apple, but it is the app's main defense under 1.4 (physical harm) and should be described in the review notes. Do not market it as a guarantee of safety (2.3.1 misleading marketing).
- Health wording: describe the app as social connection. Avoid claims such as "treats loneliness", "reduces depression" or "monitors health", which invite 1.4.1 scrutiny. Mood check-ins are user-provided health data: declare "Health" in the privacy label, never use it for marketing, and consider leaving them out of the MVP.
- Login: phone-number OTP or email is the app's own sign-in system, so Sign in with Apple is not required. If Google or Facebook login is added later, an equivalent privacy-preserving option (Sign in with Apple satisfies it) must be offered.
- Account deletion: a "Delete account" control in settings that works for a senior, a family proxy, and a volunteer, including deletion or anonymization of messages and visit records, subject to any records the founder must keep for safety or legal reasons (state that in the privacy policy).
- Location: seniors can simply type an address (5.1.1(iv) explicitly endorses this). Ask volunteers for "When In Use" location only, with a purpose string such as "to show visit requests near you". Matching on a coarse location (ZIP code or rounded coordinates) lets the privacy label say "Coarse Location" instead of "Precise Location".
- Push notifications cannot be mandatory (5.1.2(i)), so the app needs an in-app inbox and ideally SMS fallback for visit requests.
- No ad or analytics SDK that links data with third-party data means no App Tracking Transparency prompt is needed, and the label can state that data is not used for tracking.
- Age rating: this app will have to answer "yes" to Messaging and Chat, probably to User-Generated Content (profiles), and plausibly to the new Shared Location descriptor (a volunteer sees where the senior lives), plus Health or Wellness Topics if mood features ship. The resulting rating is computed by App Store Connect. Limiting accounts to adults (18+) in the terms and at sign-up is sensible irrespective of the rating.
- Companion chatbot later: (a) before any chat text goes to an LLM provider, show a consent screen naming the provider and what is sent (5.1.2(i)); (b) keep the companion strictly non-romantic so it stays out of the 18+ Dating and Relationships descriptor; (c) add report/feedback on AI replies and output filtering (1.2 names "AI content creation apps"; 4.7.1 sets the same expectations for chatbots); (d) add the feature through a normal reviewed update with specific review notes, not a remote switch flipped after approval (new 2.5.19). Whether 4.7 formally applies to a single first-party chatbot feature inside the binary is unclear; following it costs little.
- Voice input: requires microphone and speech-recognition purpose strings and a visible recording indicator (2.5.14).
- Payments: an in-person visit is a service consumed outside the app, so 3.1.3(e) says to use Stripe/Apple Pay/credit card and not In-App Purchase; 3.1.3(d) also covers one-to-one real-time services. A background-check fee paid by a volunteer is likewise a real-world service. Apple takes no commission on these. Only digital extras (for example a premium chatbot subscription) would require In-App Purchase.
- Donations: unless the operating entity is a nonprofit with a Candid Seal of Transparency and implements Apple Pay, donations must be collected outside the app (link to a web page in Safari). A voluntary tip from a family to a volunteer is permitted under 3.2.1(vii) if 100% goes to the volunteer.

### Gaps
- The last ~14,000 characters of the guidelines page (after 5.2.5, including 5.3 to 5.6 and "After You Submit") were not read; they are unlikely to affect this app.
- The exact wording of Apple's November 2, 2026 news post was seen only via search results, and the January 12, 2027 deadline rests on one secondary source.
- What age rating App Store Connect would compute for this combination of answers could not be determined without filling in the questionnaire.
- State app-store age-verification laws (for example Texas, Utah) and Apple's Declared Age Range API were not researched; they may add obligations in 2026 to 2027.
- No Apple statement was found on how App Review treats volunteer-matching or in-person-meeting apps specifically; the reading above is by analogy to the general guidelines.
- A June 8, 2026 guideline revision (reported as adding stricter rules for low-quality apps and a developer responsibility to remove violating content) was seen only in secondary coverage ([MacRumors](https://macrumors.com/2026/06/09/app-store-guidelines-low-quality-apps/)); its details were not checked beyond the current live text quoted above.

## 3. Common rejection reasons for first-time community/social apps, review process, TestFlight and unlisted distribution

### Takeaway
Most first-submission failures are completeness problems (Apple says over 40% of unresolved issues relate to guideline 2.1): the reviewer cannot log in, the backend is off, or there is nothing to see. For this app the specific traps are OTP login the reviewer cannot complete, an empty neighborhood with no matches, and a moderation loop that exists on paper only. A pilot can run on TestFlight (up to 10,000 external testers, 90-day builds) or as an unlisted App Store app that has passed normal review.

### Cited Findings
- Review time: App Review typically reviews "at least 50% of submissions in less than 24 hours and 90% in less than 48 hours" (as summarized from Apple's page) — [Apple, App Review](https://developer.apple.com/distribute/app-review/)
- "Over 40% of unresolved issues relate to Guideline 2.1: App Completeness", covering crashes, placeholder content and incomplete information — [Apple, App Review](https://developer.apple.com/distribute/app-review/)
- Apple's list of common issues: crashes and bugs; broken links (a support link with current contact information and a privacy policy link are required for all apps); placeholder content; incomplete App Review information (demo accounts, special configuration); privacy policy issues; unclear purpose strings; inaccurate screenshots; substandard UI; web clippings (4.2); repeated similar apps (4.3); misleading users (2.3); not enough lasting value (4.2); submitted by the incorrect entity for regulated services — [Apple, App Review](https://developer.apple.com/distribute/app-review/)
- App Review Information should include a demo username and password if features need sign-in, any special configuration, and a demo video if features need hard-to-replicate environments — [Apple, App Review](https://developer.apple.com/distribute/app-review/)
- Appeals go to the App Review Board, one appeal per rejected submission; expedited review can be requested for critical bug fixes or time-bound events — [Apple, App Review](https://developer.apple.com/distribute/app-review/)
- Anecdotal 1.2 rejection pattern: a developer was repeatedly rejected until the app showed it would act on objectionable-content reports within 24 hours by removing the content and ejecting the offending user; having a zero-tolerance EULA alone was not enough — [Apple Developer Forums thread 807358](https://developer.apple.com/forums/thread/807358)
- TestFlight limits: internal testers are "up to 100 App Store Connect users with access to your content"; external testers "up to 10,000 people", invited by email or public link; "You can test a build for up to 90 days"; "If you invite external testers, your beta build may require review. A review is required only for the first build. Subsequent builds may not require a full review." Testers install the free TestFlight app — [Apple, TestFlight overview](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/)
- Unlisted app distribution: apps "discoverable only with a direct link" that "don't appear in any App Store categories, recommendations, charts, search results, or other listings". Suggested for limited audiences and research studies. "Before you request unlisted app distribution, your app must either already be on the App Store or be ready for final distribution and submitted to App Review." Requests are declined if the app "is in a beta or prerelease state". "Unlisted apps are available to anyone who has access to the link. Consider implementing a mechanism within your app to prevent unauthorized use." The change applies to future versions too — [Apple, Unlisted app distribution](https://developer.apple.com/support/unlisted-app-distribution/)

### Inferences
- Pre-submission checklist specific to this app:
  1. Two demo accounts (one senior/family, one approved volunteer) with credentials in the review notes. With phone-OTP login, give the reviewer a test phone number with a fixed code, or an email/password demo login; the reviewer cannot receive SMS on your number.
  2. Seed demo data so the reviewer, who is not in the pilot neighborhood, sees an open visit request, a match, a chat thread and a completed visit. Do not make location in the pilot area a hard gate for the demo accounts.
  3. Review notes that explain the vetting flow (which the reviewer cannot complete), that visits are real-world services, and how report/block/filter work, with the path to each.
  4. Working privacy-policy and support URLs on a real website; no "coming soon" pages or lorem ipsum.
  5. In-app account deletion reachable from settings.
  6. Purpose strings for location, microphone, speech recognition, camera/photos and notifications that state the concrete use.
  7. Backend left running and stable through review.
  8. Native-feeling UI with real functionality (push, location, messaging) to stay clear of 4.2.
- Pilot path comparison:
  - TestFlight external testing: fastest to start (one beta review), up to 10,000 testers, but every senior must install the separate TestFlight app and accept an invitation, builds expire after 90 days so a new build must be shipped at least quarterly, and the app is labelled as a beta. Reasonable for a volunteer-and-family pilot of 20 to 100 people; awkward for seniors with low digital confidence.
  - Unlisted App Store app: installs like a normal app from a link, no expiry, no TestFlight app, but it must pass full App Review and be a finished product. Anyone with the link can install it, so sign-up should be gated by invite code or approval. This suits a 100 to 500 user neighborhood pilot.
  - Suggested sequence: TestFlight internal (founder and helpers) → TestFlight external (first volunteers and a few families) → App Review submission requesting unlisted distribution → switch to public listing when ready.
- Plan for at least one rejection round on the first submission; each round typically costs 1 to 3 days.

### Gaps
- Whether Apple's terms permit running a real service (as opposed to testing) on TestFlight for an extended period was not checked against the TestFlight terms.
- No 2025-2026 developer write-up specifically about a volunteer-matching or elder-care app's App Review experience was found; rejection patterns above come from Apple's own list and one forum thread.
- How quickly Apple decides unlisted-distribution requests is not stated on the page.

## 4. Tech stack comparison: SwiftUI vs React Native with Expo vs Flutter vs PWA

### Takeaway
Recommendation: React Native with Expo (SDK 58, built for iOS 27) and EAS Build/Submit. It is the only native option where an AI coding assistant working in a Linux cloud environment can build, sign and upload iOS binaries to TestFlight without a Mac, and the same codebase later ships to Android. Native SwiftUI gives the simplest accessibility and direct access to Apple's newest APIs but requires a Mac and Xcode for every build and test. A PWA cannot be published on the App Store and has weak push and install flows on iOS.

### Cited Findings
- EAS Build compiles iOS apps on Expo's macOS cloud workers from any host OS; iOS builds can be uploaded to App Store Connect and TestFlight from Windows and Linux with `eas build --platform ios` then `eas submit --platform ios` (or `--auto-submit`); a production profile with store distribution is what TestFlight accepts; `EXPO_TOKEN` enables non-interactive CI runs (search-derived summary of Expo docs) — [Expo docs, Submit to the Apple App Store](https://docs.expo.dev/submit/ios); [Expo docs, EAS Submit](https://docs.expo.dev/eas/submit/introduction/); [Expo, Test an iOS app without a Mac](https://expo.dev/articles/testing-and-previewing/test-ios-app-without-mac)
- The iOS Simulator is a macOS app, so without a Mac testing happens on a physical iPhone via TestFlight or an internal/development build (search-derived) — [Expo, Test an iOS app without a Mac](https://expo.dev/articles/testing-and-previewing/test-ios-app-without-mac)
- Expo SDK 58 was released October 15, 2026, is "built for iOS 27", and includes React Native 0.88; it uses the UIKit scene-based life cycle by default. The `sdk-58` and `latest` EAS Build iOS image aliases point to an Xcode 27.1 image (search-derived) — [Expo SDK 58 changelog](https://expo.dev/changelog/sdk-58); [Expo, How to upgrade to SDK 58](https://expo.dev/blog/how-to-upgrade-to-sdk-58)
- Earlier 2026 releases for context: SDK 56 (May 21, 2026) shipped React Native 0.85 with Xcode 26.4+ and minimum iOS 16.4; SDK 57 moved to React Native 0.86 with opt-in scene support (search-derived) — [Expo SDK 56 changelog](https://expo.dev/changelog/sdk-56); [Expo SDK 57 changelog](https://expo.dev/changelog/sdk-57)
- EAS pricing (search-derived): Free plan 0 USD with 30 builds per month and EAS Update for 1,000 monthly active users, quota resets on the first of each month; Starter 19 USD per month with 45 USD of build credit and 3,000 MAUs; paid plans bill extra builds by usage — [Expo pricing](https://expo.dev/pricing); [Expo docs, Billing plans](https://docs.expo.dev/billing/plans/)
- Accessibility in React Native is expressed through accessibility props that map to the platform's native accessibility APIs; iOS and Android differ slightly — [React Native docs, Accessibility](https://reactnative.dev/docs/accessibility)
- A 2026 guide notes that in React Native "meaning comes entirely from accessibility props", so semantics must be built deliberately, and dynamic content is where accessibility most often breaks — [AccessibilityChecker, React Native accessibility 2026](https://www.accessibilitychecker.org/blog/react-native-accessibility/)
- SwiftUI reduces manual layout work for Dynamic Type and Xcode Previews can show Dynamic Type sizes live (2024 article) — [Medium, SwiftUI vs UIKit accessibility](https://medium.com/@ryan_willis/navigating-accessibility-a-swiftui-vs-uikit-comparison-40dfc94cfffa)
- Apple's newest on-device speech API, SpeechAnalyzer (with SpeechTranscriber, DictationTranscriber and SpeechDetector modules), was introduced with iOS 26 as a Swift API — [Apple WWDC25 session 277](https://developer.apple.com/videos/play/wwdc2025/277/); [Blake Crosley, SpeechAnalyzer vs SFSpeechRecognizer](https://blakecrosley.com/blog/speech-framework-vs-sfspeechrecognizer)
- PWA on iOS: web push works only for web apps added to the Home Screen (since iOS 16.4), not in Safari tabs; there is no automatic install prompt; Background Sync and Background Fetch are unsupported — [firt.dev, iOS PWA compatibility](https://firt.dev/notes/pwa-ios/); [MagicBell, PWA iOS limitations](https://www.magicbell.com/blog/pwa-ios-limitations-safari-support-complete-guide)
- Adding a web app to the Home Screen on iOS 26 takes at least five taps, per a developer-forum post — [Apple Developer Forums thread 801602](https://developer.apple.com/forums/thread/801602)
- Apple lists "web clippings" (websites wrapped in an app) as a common rejection reason under 4.2 — [Apple, App Review](https://developer.apple.com/distribute/app-review/)

### Inferences
Comparison for this founder:

| Criterion | Expo / React Native | Native SwiftUI | Flutter | PWA-first |
|---|---|---|---|---|
| Build and ship from Linux with an AI assistant | Yes: EAS Build and Submit run in the cloud | No: every build, run and upload needs Xcode on a Mac | Partly: code is written on Linux, but iOS builds need a Mac or a paid macOS CI service | Yes, but nothing ships to the App Store |
| Mac needed for | Optional (Simulator, deep native debugging) | Everything | iOS builds and debugging | Nothing |
| AI-assistant fit | Strong: TypeScript/React is very widely represented; the assistant can type-check, lint and run unit tests in Linux and trigger cloud builds | Weaker in this setup: the assistant cannot compile or run Swift UI code in Linux, so the founder becomes the build-and-paste loop | Medium: Dart tooling runs on Linux, iOS loop still needs a Mac | Strong for web, but wrong target |
| Dynamic Type / VoiceOver | Good but manual: text scales with system font size by default; labels, roles and focus order must be set and tested per screen | Best: most of it is automatic | Own rendering engine with a semantics layer; workable, needs testing | Depends on browser; weakest system integration |
| Push, location | Expo notifications and location modules cover the MVP | Full native access | Plugins available | Push only after Home Screen install; no reliable background location |
| Newest Apple APIs (SpeechAnalyzer) | Needs a native module or a community wrapper; system keyboard dictation works with no code | Direct | Needs a plugin | Not available |
| Later Android | Same codebase | Full rewrite | Same codebase | Same web app |
| App Store acceptance | Normal native app | Normal native app | Normal native app | Cannot be listed; a thin wrapper risks 4.2 rejection |

- Clear recommendation: Expo (React Native, TypeScript) on SDK 58, using development builds and EAS Build/Submit, with the UI built from the founder's Figma designs. This meets the April 2027 iOS 27 SDK requirement today and keeps Android open.
- The honest trade-off is accessibility effort: in SwiftUI large text and VoiceOver mostly work by default, while in React Native they must be designed and tested on a real iPhone at the largest text sizes. For an audience of seniors this testing is not optional. Budget explicit accessibility passes per screen.
- Even though EAS removes the hard need for a Mac, the founder still needs a physical iPhone for testing, and access to a Mac remains useful for the Simulator, for diagnosing native crashes, and as a fallback if a cloud build fails for native reasons.
- If the founder already owns a recent Mac, wants iOS only for the foreseeable future, and is willing to run every build in Xcode by hand, SwiftUI is a legitimate second choice. Flutter offers no advantage over Expo in this setup. A PWA is useful only as a companion (for example a web page for family members or donations), not as the product.
- Use the Expo Free plan to start (30 builds per month is enough for a solo founder) and over-the-air updates for JavaScript-only fixes between store releases, keeping within guideline 2.5.19 by not using updates to add unreviewed features.

### Gaps
- expo.dev could not be fetched directly; the Free-plan build count (one third-party site says 15 iOS + 15 Android), the Production plan price (search results show both 99 and 199 USD per month) and SDK 58 details are search-derived.
- Expo Go versus development builds: it was not verified in this session which features (remote push notifications in particular) do not work in Expo Go on current SDKs. From background knowledge, development builds are the expected path for push and any custom native module; confirm in current Expo docs.
- No 2026 source was found that directly evaluates how well AI coding assistants handle Expo versus SwiftUI; the fit assessment above is reasoning from where the assistant can and cannot run builds.
- Whether a maintained Expo module wraps Apple's SpeechAnalyzer was not checked.
- Android publishing requirements (Google Play fee, closed-testing requirement for new personal accounts) were not researched in this session.

## 5. Backend options and current pricing: Supabase vs Firebase vs Convex, SMS/voice, location matching, identity and background checks, speech, LLM companion

### Takeaway
Supabase (Postgres with row-level security, auth, realtime, storage) is the best fit for a relational, permission-heavy matching app and costs 0 to 25 USD per month at pilot scale. The costly items are not infrastructure but per-volunteer vetting: roughly 1.50 USD for ID verification and about 30 to 55 USD or more per background check. SMS needs U.S. A2P 10DLC registration, which takes about a week and should be started early. An LLM companion costs from tens to a few hundred dollars per month at pilot volume depending on the model.

### Cited Findings

Backend platforms (all search-derived; official pages not directly fetched)
- Supabase Free: no time limit, 0.5 GB database, 1 GB file storage, 5 GB egress, 50,000 MAUs, two active projects; free projects pause after a week of inactivity. Pro: 25 USD per month, includes 100,000 MAUs and removes the inactivity pause; overage cited at 0.125 USD per GB database and 0.09 USD per GB egress — [Supabase pricing](https://supabase.com/pricing); [SSD Nodes](https://www.ssdnodes.com/learn/is-supabase-free-cloud-vs-self-hosted); [Bytebase](https://www.bytebase.com/blog/supabase-vs-aws-pricing.md)
- Sources disagree on whether the Supabase 25 USD is per organization or per project — [axonbuild](https://axonbuild.com/blog/supabase-pricing/); contradicted by [CatDoes](https://catdoes.com/blog/supabase-pricing)
- Firebase: the pay-as-you-go Blaze plan includes the free Spark quotas (calculated daily); phone authentication is "Billed per SMS sent"; Firestore free quota figures seen were 50K reads and 20K writes per day and 1 GiB stored (snippets showed differing numbers by edition) — [Firebase pricing](https://firebase.google.com/pricing)
- Convex: free Starter tier with 1M function calls, 0.5 GB database storage and up to 6 developers; Professional 25 USD per developer per month with 25M function calls — [Convex pricing](https://www.convex.dev/pricing); [Convex, new Starter plan](https://news.convex.dev/introducing-the-new-convex-starter-plan-pay-for-only-what-you-need/); [Activepieces, Convex pricing 2026](https://www.activepieces.com/blog/how-to-choose-a-convex-pricing-plan-in-2026)

SMS and A2P 10DLC (Twilio)
- US SMS: 0.0083 USD per segment inbound and outbound on long codes, plus carrier fees of roughly 0.0035 to 0.005 USD per outbound segment (carrier figures from secondary sources) — [Twilio US SMS pricing](https://www.twilio.com/en-us/sms/pricing/us); [Message Central](https://www.messagecentral.com/blog/twilio-sms-pricing-2026-what-a-us-text-really-costs)
- Twilio Verify (OTP): 0.05 USD per successful verification plus the channel fee (0.0083 USD per SMS, charged per attempt) — [Twilio Verify pricing](https://twilio.com/verify/pricing)
- Phone numbers: about 1.15 USD per month for a local number and 2.15 USD for toll-free (secondary sources) — [Message Central](https://www.messagecentral.com/blog/twilio-sms-pricing-2026-what-a-us-text-really-costs)
- A2P 10DLC fees: sole-proprietor brand registration 4.50 USD one-time (raised from 4.00 on August 1, 2025); every campaign pays a non-refundable 15 USD vetting fee; sole-proprietor campaign 2 USD per month — [Twilio support, A2P 10DLC pricing](https://support.twilio.com/hc/en-us/articles/1260803965530); [Twilio, Campaign vetting FAQ](https://support.twilio.com/hc/en-us/articles/11587910480155-A2P-10DLC-Campaign-Vetting-FAQ)
- Timeline: Twilio says registration takes up to 5 business days for standard use cases; contact support if vetting is still in progress after 10 days — [Twilio, Campaign vetting FAQ](https://support.twilio.com/hc/en-us/articles/11587910480155-A2P-10DLC-Campaign-Vetting-FAQ)
- Sole-proprietor brands are limited to 1 campaign, 1 phone number and 1 message per second, and are only for people without a business tax ID: "do not register the business as a Sole Proprietor Brand if the business has an EIN" — [Twilio docs, Sole proprietor registration](https://www.twilio.com/docs/messaging/compliance/a2p-10dlc/direct-sole-proprietor-registration-overview-new%20experience)

Identity verification and background checks
- Stripe Identity: 1.50 USD per completed document-plus-selfie verification, 0.50 USD per US ID-number lookup, first 50 verifications free (search-derived; rate reported as current on Stripe's US page in October 2026) — [Stripe Identity](https://www.stripe.com/identity); [paymentproviders.io comparison](https://paymentproviders.io/compare/stripe-vs-persona-kyc)
- Persona publishes no per-verification rate; third-party estimates are 1 to 2 USD per standard verification, and there is a Startup Program for eligible small companies — [Persona pricing](https://withpersona.com/pricing); [paymentproviders.io comparison](https://paymentproviders.io/compare/stripe-vs-persona-kyc)
- Checkr: API access is free with an account and each report is paid for; standard self-serve pricing applies under 300 checks per year. Aggregators list packages at about 29.99 USD (Basic: SSN trace, sex-offender registry, global watchlist, national criminal search), 54.99 USD (Essential) and 89.99 USD (Complete), with county searches adding roughly 15 to 25 USD when triggered (figures conflict between aggregators) — [Checkr pricing](https://checkr.com/prices); [apis.io, Checkr plans](https://apis.io/plans/checkr/checkr-plans-pricing/)

Speech
- Apple's SpeechAnalyzer (iOS 26+) is the successor to SFSpeechRecognizer (iOS 10+), with SpeechTranscriber for long-form audio and DictationTranscriber for short utterances — [Apple WWDC25 session 277](https://developer.apple.com/videos/play/wwdc2025/277/); [Blake Crosley](https://blakecrosley.com/blog/speech-framework-vs-sfspeechrecognizer)
- Reported limitations: no equivalent of contextual strings (custom vocabulary) as of iOS 26.0, and apps supporting iOS 18 or earlier still need the legacy API — [DEV, SpeechAnalyzer on a live mic](https://dev.to/simple_memo/ios-26s-speechanalyzer-on-a-live-mic-the-5-things-the-docs-dont-tell-you-2ng5); [Blake Crosley](https://blakecrosley.com/blog/speech-framework-vs-sfspeechrecognizer)

LLM API (fetched live 2026-12-10)
- Claude API prices per million tokens (input / output): Claude Haiku 5.5 0.10 / 0.50 USD (prompts up to 100,000 tokens); Claude Sonnet 5.5 2 / 10 USD; Claude Opus 5.5 4 / 20 USD. Cache reads cost 0.01, 0.10 and 0.20 USD per million tokens respectively. The Batch API gives 50% off — [Claude API pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- "The Claude API has no free tier or self-serve trial"; minimum credit purchase is 5 USD — [Claude API pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- Current Claude models use a tokenizer that produces roughly 30% more tokens for the same text than pre-4.7 models — [Claude API pricing](https://platform.claude.com/docs/en/about-claude/pricing)

### Inferences
- Backend choice: Supabase.
  - The data model is relational (users, roles, proxies acting for seniors, visit requests, matches, messages, check-ins, reports), and row-level security lets the database itself enforce "a volunteer sees a senior's address only after accepting a visit". That is a strong safety property for a non-engineer relying on an AI assistant, because permissions live in one reviewable place.
  - Postgres plus the PostGIS extension handles "volunteers within N miles" queries (background knowledge; not re-verified this session).
  - Realtime subscriptions cover in-app chat; storage covers profile photos; server-side functions hold secrets (Twilio, Stripe, LLM keys) and send pushes.
  - Firebase is equally capable for auth and push but its document database and security rules are a poorer fit for relational matching and geo queries. Convex is pleasant for TypeScript developers but has fewer built-in pieces (auth, geo) for this use case.
- Auth: phone-number OTP suits seniors (no password). It requires an SMS provider behind the backend's auth; Twilio Verify is the simplest because it is priced per verification. Offer email as a fallback and allow a family member to manage a senior's account.
- Push: Expo's notification service to APNs for volunteers; SMS (and possibly a voice call) as fallback for seniors who do not have notifications enabled.
- A2P 10DLC: any application-to-person SMS from a US local number (visit confirmations, reminders) needs brand and campaign registration. With an LLC and EIN the founder must register as a standard or low-volume standard brand, not sole proprietor. Carriers expect a live website with a privacy policy and documented opt-in language, so this depends on the website from section 1. Start it at least 2 weeks before the pilot. Whether Twilio Verify OTP traffic is exempt from the developer's own 10DLC registration was not verified.
- Location privacy design: store a precise point only for the senior's visit address, encrypted and exposed only to the matched volunteer; match on a coarse cell (ZIP code or rounded coordinates); show volunteers only approximate distance until they accept.
- Vetting flow: Stripe Identity (document + selfie) first, then a Checkr package that includes the national criminal search and sex-offender registry; add a manual interview/reference step. Background checks in the U.S. are regulated (FCRA disclosure and consent, adverse-action process), which the provider's hosted flow handles in part. Decide who pays: at about 30 to 55 USD each, vetting 50 volunteers is the pilot's largest single expense.
- Speech: for the MVP, rely on the iOS keyboard's built-in dictation (works in any text field, no code, no extra permission). Later, add a "hold to talk" button using on-device recognition, which keeps audio on the phone and avoids a cloud transcription vendor in the privacy label. Cloud transcription is only worth it if on-device accuracy proves inadequate for older voices.
- LLM companion cost model (assumptions: 200 seniors using it, 20 sessions each per month, 10 turns per session, about 3,000 input tokens per turn including history and system prompt, 200 output tokens per turn; no caching): 40,000 turns = 120M input + 8M output tokens per month. That is about 16 USD on Claude Haiku 5.5, about 320 USD on Claude Sonnet 5.5, and about 640 USD on Claude Opus 5.5. Prompt caching of the system prompt and history lowers the larger figures substantially. For conversations with isolated older adults, response quality and safety behavior matter more than the price gap at this scale; the model choice is the founder's call.
- Companion guardrails to build: a system prompt that fixes a warm, non-romantic, non-clinical persona and states it is an AI; no medical, legal or financial advice; a crisis path (self-harm, abuse, medical emergency) that surfaces emergency contacts and notifies a human; input and output moderation; conversation logging with consent for review; rate limits; and an explicit consent screen naming the AI provider before first use (5.1.2(i)).
- Video calls later would add a real-time video vendor; not researched here.

### Gaps
- Official Supabase, Firebase, Convex, Twilio, Stripe, Persona and Checkr pricing pages were not fetched directly; numbers are search-derived and some conflict (Supabase per-org vs per-project; Firestore quotas; Checkr county fees).
- Firebase phone-auth per-SMS price, Twilio voice per-minute price, and Twilio standard/low-volume brand registration fees were not found.
- Whether Supabase's built-in phone auth is free of extra charges beyond the SMS provider, and current PostGIS support, were not re-verified this session.
- Checkr has no confirmed volunteer-specific package or nonprofit discount in the sources found; account approval/credentialing time is unknown.
- Persona's actual cost for a small pilot requires a quote.
- No source was found comparing on-device speech recognition accuracy for older adults' voices.

## 6. Estimated monthly cost at pilot scale (100 to 500 users) and accounts to set up, in order

### Takeaway
Fixed running costs for a 100 to 500 user pilot are roughly 35 to 110 USD per month before any chatbot, and about 50 to 750 USD per month with an LLM companion depending on the model. The one-time cost of vetting volunteers (about 30 to 60 USD each) will exceed a year of infrastructure. The critical-path registrations are the legal entity, D-U-N-S and Apple enrollment, and SMS A2P registration.

### Cited Findings
- Apple Developer Program: 99 USD per year — [Apple, Enroll](https://developer.apple.com/programs/enroll/)
- EAS: Free plan 0 USD (30 builds per month, 1,000 update MAUs); Starter 19 USD per month (search-derived) — [Expo pricing](https://expo.dev/pricing)
- Supabase: Free 0 USD (pauses after a week of inactivity); Pro 25 USD per month (search-derived) — [Supabase pricing](https://supabase.com/pricing)
- Twilio: 0.0083 USD per SMS segment plus carrier fees; Verify 0.05 USD per successful verification plus SMS; A2P campaign 2 USD per month for sole proprietors, 15 USD one-time vetting, 4.50 USD brand fee (search-derived) — [Twilio US SMS pricing](https://www.twilio.com/en-us/sms/pricing/us); [Twilio Verify pricing](https://twilio.com/verify/pricing); [Twilio support, A2P 10DLC pricing](https://support.twilio.com/hc/en-us/articles/1260803965530)
- Stripe Identity: 1.50 USD per verification, first 50 free (search-derived) — [Stripe Identity](https://www.stripe.com/identity)
- Checkr: about 29.99 to 89.99 USD per report depending on package (aggregator figures) — [apis.io, Checkr plans](https://apis.io/plans/checkr/checkr-plans-pricing/)
- Claude API: Haiku 5.5 0.10 / 0.50, Sonnet 5.5 2 / 10, Opus 5.5 4 / 20 USD per million input / output tokens — [Claude API pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- Apple review turnaround: at least 50% of submissions in under 24 hours, 90% in under 48 hours — [Apple, App Review](https://developer.apple.com/distribute/app-review/)

### Inferences
Monthly running cost estimate (my calculation from the prices above; usage assumptions stated):

| Item | Low (about 100 users) | High (about 500 users) | Assumption |
|---|---|---|---|
| Apple Developer Program | 8.25 | 8.25 | 99 USD per year spread monthly |
| Expo EAS | 0 | 19 | Free plan, or Starter |
| Supabase | 0 to 25 | 25 | Pro recommended once real users depend on it (no pausing) |
| Domain, website, email | 5 | 20 | Typical small-site costs; not researched |
| SMS OTP via Twilio Verify | 6 | 30 | 100 to 500 logins per month at about 0.058 USD |
| SMS notifications + number + campaign | 5 | 30 | 200 to 2,000 messages at about 0.012 USD all-in, plus about 3 to 12 USD fixed |
| Subtotal without chatbot | about 25 to 50 | about 110 to 130 | |
| LLM companion (later feature) | about 16 | about 320 to 640 | 40,000 turns per month; Haiku 5.5 at the low end, Sonnet 5.5 to Opus 5.5 at the high end, before caching |

One-time or per-volunteer costs:
- Identity verification: 0 USD for the first 50 volunteers, then 1.50 USD each (Stripe Identity).
- Background check: about 30 to 55 USD per volunteer for a basic to mid package; 50 volunteers is about 1,500 to 2,750 USD; 150 volunteers is about 4,500 to 8,250 USD. This dominates the pilot budget unless volunteers pay or a sponsor covers it.
- A2P 10DLC registration: about 20 USD one-time at the sole-proprietor tier; standard-brand fees not confirmed.
- Entity formation, legal review of terms/privacy policy/volunteer agreement, and insurance: not researched; likely larger than all software costs.

Accounts and registrations, in order:
1. Legal entity (LLC or nonprofit corporation), EIN, business bank account. Decide nonprofit versus for-profit first, since it drives the fee waiver, donation rules (3.2.1(vi)) and the seller name.
2. Domain, a real public website (home, privacy policy, terms, support/contact page) and an email address on that domain. Needed for Apple organization enrollment, App Review links and A2P registration.
3. D-U-N-S number from Dun & Bradstreet via Apple's lookup (free; up to 5 business days, plus up to 2 for Apple to see it).
4. Apple Account with two-factor authentication in the founder's legal name, then Apple Developer Program enrollment as an organization (99 USD, or request the fee waiver if an eligible nonprofit). Allow several weeks.
5. Code hosting (GitHub) and the cloud development environment for the AI coding assistant.
6. Expo account; connect it to the Apple team so EAS can manage certificates and provisioning profiles.
7. Supabase organization and two projects (development and production).
8. Twilio account; start A2P 10DLC brand and campaign registration immediately (needs the website from step 2); set up Verify for OTP.
9. App Store Connect: create the app record and bundle ID, set up TestFlight, and draft the privacy label and age-rating answers early because they shape design decisions.
10. Stripe account (Identity now; payments or donations later) and Checkr account for background checks.
11. Push credentials: an APNs key in the Apple developer account, added to Expo.
12. LLM provider account (for example the Claude Console) only when the companion feature is built.
13. Later: Candid Seal of Transparency (if a nonprofit wants in-app Apple Pay donations) and Google Play Console for Android.

Where a Mac is actually needed with the recommended stack: not for building or uploading (EAS does both from Linux) and not for App Store Connect (web). It is useful for the iOS Simulator, capturing some debugging information, and as a fallback. A physical iPhone is required for testing.

### Gaps
- Domain/website/email costs, legal and insurance costs, and entity formation fees were not researched and vary by state.
- SMS volume assumptions are guesses; real usage depends on whether seniors rely on SMS or push.
- LLM token assumptions are rough; a short prototype with token counting would give a real number.
- Whether a sponsor, grant, or volunteer-paid model covers background checks is a business decision outside this research.
- Vendor prices in the table are search-derived (see the note at the top) and should be re-checked on the official pages.
