# CLAIMS.md

**10 Dec 2026 (Felix):** imprint completed with details Felix supplied: representatives of AquaShield AI Inc. are Paul Beckers and Marguerite Benoist, representative of AquaShield AG is Paul Beckers, phone +41 76 689 70 43, UID CHE-388.780.232. The UID, the name and the seat Zurich match the public Swiss register (Zefix, checked 10 Dec 2026). Felix also confirmed the two responsible companies in the privacy policy and the governing law in the terms. Still open for a lawyer: the data agreements with Formspree, Calendly and GitHub, and the EU representative under Art. 27 GDPR. AquaShield AG does not fill that role, because Switzerland is not in the EU.

**10 Dec 2026 (Felix):** blog dates spread out at Felix's request so the list does not show many posts on one day. The posts written in early November now carry weekdays between 5 November and 7 December 2026, the nine posts written on 9 December carry 9 or 10 December. No post is dated earlier than the day it was first written, in either language. A script check confirms this against the git history.

**10 Dec 2026 (Felix):** privacy policy and terms rewritten in English and German, as drafts for legal review. They are now built from `content/legal/<lang>/privacy.md` and `terms.md` and keep the addresses `/privacy-policy.html` and `/terms.html`, which are registered with the SMS provider. The two SMS sections of the privacy policy and the SMS section of the terms keep their wording. The sentence in "Mobile information" is carrier wording and stays word for word, including its semicolon. The font is served from `assets/fonts`, so no page contacts another company when it loads (checked on 11 pages). Statements that the team has to make true or confirm before launch: (1) both companies are named as responsible, with AquaShield AG as contact for Switzerland, the UK and the EEA. (2) Data transfers to the US rest on the Data Privacy Framework or standard contractual clauses: needs data processing agreements with Formspree, Calendly and GitHub. (3) Whether an EU representative under Art. 27 GDPR is needed. None is named. (4) Governing law: Delaware for AquaShield AI Inc., Swiss law for AquaShield AG, courts at the company's seat. (5) New in the terms: no liability for indirect damages, a carve-out for intent and gross negligence, "figures are not a guarantee", "does not replace maintenance or insurance". (6) The imprint still lacks the legal representatives, the register numbers and a phone number.

**9 Dec 2026 (Felix):** nine new blog posts in both languages (apartment checklist, insurers and claims, leak cable or flow sensing, business case, signs and causes, alert response, management systems, shutoff valves, glossary). They use only figures that were already on the site, with the same sources. No new company claim. The integration is described only with the approved sentence that names RealPage. The business case post states no price, payback or saving beyond "$89k to $2k in our simulations", and says that the insurer sets the price of insurance. The shutoff valve post says that AquaShield does not shut off the water. A post on water data for ESG reporting was not written, because no approved statement covers it.

**9 Dec 2026 (Felix, with Marguerite's agreement as reported by Felix):** four changes that were waiting for her. (1) `_config.yml` keeps the internal notes and build inputs off the public site. (2) Every blog post shows the day it was written as its publish date and 9 Dec 2026 as its last update. The earlier dates, June to November 2026, were from before the posts existed. (3) The small label above the headline on Home, What we do, Real estate, Insurance and Data centers now names the search term, for example "Water leak detection for real estate". Headlines are unchanged. (4) The imprint no longer says the site uses cookieless analytics, because no analytics runs. Put the sentence back when a tool is switched on.

**9 Dec 2026 (Felix):** the FAQ on What we do and Real estate now says AquaShield integrates with the Building or Property Management System the customer already uses, "for example RealPage". RealPage as a named example comes from Felix. Confirmed: Felix reported on 9 Dec 2026 that Marguerite agrees. Home also carries the spoken text of the launch video (YouTube auto captions, read on 10 Dec 2026). Its wording ("every pipe in every building", "six-figure event", "test in 10 buildings") is the video's own.

**9 Dec 2026 (Felix):** new band "The risk in numbers" on Real estate and Insurance. No figure in it is invented. `data/sites.json` (customer names and counts from the old live counter) is deleted from the repository.

| Claim | Where | Basis |
| --- | --- | --- |
| "70%" of US apartment firms filed a water damage claim in a single year | English band | NMHC survey of 160 apartment firms (February 2023, claims in 2022), 70.2%, read in Multifamily Dive, 12 Jul 2023. The NMHC original is paid and was not read. "Water damage" includes weather events. |
| "61%" of apartment firms raised their deductibles | English band | Same NMHC survey, quoted in the NMHC and NAA joint testimony of 2 Nov 2023, footnote 5. |
| "$250k" highest deductible per occurrence that lenders allow | English band | Fannie Mae Multifamily Guide, Part II, Chapter 5, Section 501.02B: 250,000 USD for blanket limit policies (50,000 and 100,000 for single properties). A cap, not an observed deductible. |
| "68 %" chance of at least one tap-water claim per year in a portfolio of 20 buildings | German band | Own calculation: 1.07 m tap-water claims on 19.2 m residential building insurance contracts in 2025 (GDV) gives 5.6 % per contract and year. 1 - (1 - 0.056)^20 = 68 %. Assumes one contract per building and independent claims. Not every contract includes tap water, so the true rate is somewhat higher. |
| "1 von 18" insured residential buildings has a tap-water claim per year | German band | Same calculation: 1 / 0.056 = 17.9. |
| "49 %" of residential building claims cost is tap water | German band | GDV, 2005 to 2024. |
| "29 days" until an average leak is detected | Both bands, Home | Schultz et al., 2018, as given by Felix on 8 Dec 2026. |

**8 Dec 2026 (Felix and Marguerite):** the install time is "2 minutes per sensor" everywhere on the site (Home proof strip, What we do, Real estate, blog posts, llms.txt). It replaces "30 seconds per sensor". The Product page is now called "What we do".

**3 Dec 2026 (Felix), sensors:** the first cell of the home proof strip now reads "100+ Sensors installed, in Europe and the US" instead of "25+ Buildings live". Felix stated the figure in a preview comment. "25+ buildings" stays where it appears elsewhere.

**10 Dec 2026 (Felix), sensors:** the home proof strip now reads "200+" sensors installed instead of "100+", in English and German. Felix changed the figure in a preview comment. `llms.txt` follows the strip. Four blog posts still say "100+" until Felix says to update them.

**10 Dec 2026 (Felix), detection:** the second cell of the home proof strip now tells "we detect it weeks before the tenant does": "Weeks earlier, than the tenant notices it" (German: "Wochen früher, als der Mieter es bemerkt"). It replaces "Same day to localize a leak". Felix asked for this story in a preview comment. "Same day" stays where it appears elsewhere.

**10 Dec 2026 (Felix), Y Combinator line:** the Team story card for Y Combinator now opens with one line on what YC is: the startup program behind Airbnb, Stripe and Dropbox, which accepts only a small share of applicants. These are public facts about YC, not company claims. No acceptance rate is given on purpose, since published figures vary.

**14 Dec 2026 (Felix, "everyone agrees"), home video:** the YouTube player on Home now loads when a visitor scrolls near it and plays without sound while on screen (paused when it leaves, no autoplay for visitors who ask for reduced motion). Until then nothing loads from YouTube. The privacy policy (EN and DE) says so: summary bullet, Video section, legal basis now legitimate interest, Art. 6(1)(f) GDPR, and the provider table. No consent banner was added. Whether one is needed for EU and Swiss visitors is for Marguerite.

**14 Dec 2026 (Felix, after Paul), San Francisco:** AquaShield has no office of its own in San Francisco (the address is a friend's office the team can work from). San Francisco is named once, in the footer, with no street address. The Team office list, the "Zurich and San Francisco" lines, the structured data and llms.txt now name Zurich only. The registered address of AquaShield AI Inc. in the imprint, privacy policy and terms is unchanged: that is legal text and needs Marguerite.

**10 Dec 2026 (Felix), building types:** Real estate carries (Home had it too until Felix moved it off the same day) a new section "One system for every building type." with eight tiles: residential, commercial, hotels, hospitals, logistics, manufacturing, data centers, pharmaceuticals (hotels added the same day so the grid is two rows of four). Felix asked for the sectors "we could serve". The tiles name building types the system fits and say what a leak means there. They do not say AquaShield has customers or sites in each of them, and must not be reworded that way. The heading follows the launch video ("every building type, one solution").

**14 Dec 2026, legal-risk review of the blog (Felix asked, no lawyer involved):** all 20 public English posts were read against this file and every cited source was opened. Changes made in English and in the German twins:
- **$89k is a Chubb figure, not NAIOP's.** Chubb, "Preventing Water Damage", edition 1/20: "$89,000 USD - Mean loss of commercial water damage loss based (Chubb statistics)". NAIOP's magazine only quoted it. The site now says "mean commercial water damage loss in Chubb's claims data", source Chubb 2020, with a link. "US" and "2024" were not supported and are gone. This replaces every earlier NAIOP entry in this file.
- **29 days (Schultz et al., 2018)** is the average length of a household leak in a study of more than 85,000 residential customers of one US utility with smart meters (Journal AWWA, doi 10.1002/awwa.1124, abstract read; the full paper was not opened). It is not the time until a leak is detected. The site now says "In a US study of homes with smart meters, a leak lasted 29 days on average". The "Up to 5 site visits" figure is the company's own and no longer carries the Schultz source alone.
- **Insurers:** posts say AquaShield "offers" insurers ways to work together, not "works with". No insurer is a customer or partner yet.
- **Comparisons** with valves, meters, spot sensors and thresholds now say "typically", "as a rule" or "unit meter" where the old sentence was absolute, and the methods post lists what flow-based detection misses (pipes without a sensor).
- **How-to texts** point to the building's emergency procedures, electricity, trained staff, tenant notice and hazardous insulation in older buildings.
- **Booking page:** one line names Calendly and Formspree and links the privacy policy.

Kept as they are because they are the company's own wording, and the company must be able to back them up if a buyer or competitor asks: "localized to the pipe section" (this file's older rule says "riser or building section"), "the same day instead of weeks or months" (no measured figure on file), "the riser and the floors to check first", the RealPage sentence (needs a working integration, or the name comes out), "$89k to $2k in our simulations" (keep the simulation and its assumptions on file; German posts say "76.000 € auf 1.700 €"), and the bylines (each named author should read and approve the posts under their name).

**3 Dec 2026 (Felix):** the premium discount model and all pilot wording are off the site. The Insurance page and the insurer post list four ways to work together (insurer-subsidized hardware, bundled rider, risk data, claims response). Where the post said pilots are running, it now says AquaShield is live in 25+ buildings with owners in Europe and the US. Reason: no premium promise and no pilot language on the site.

**2 Dec 2026 (Felix):** market figures are now regional, taken from the public KPI files of 25 Nov 2026. The French site is removed.

| Claim | Where | Basis |
| --- | --- | --- |
| "+55%" rise in insurance cost per US apartment, 2021 to 2024 | English Home problem band, English Real estate | NAA national same store sample, 502 to 777 USD per unit per year (NAA Premium Pulse, 18 Mar 2026). Replaces the German €4.91bn on the English site. |
| "5,18 Mrd. €" tap-water claims in Germany 2025 | German Home problem band, German Real estate, German guide post | GDV chart 74a, residential building insurance, 2025. Replaces 4,91 Mrd. € (2024) on the German site. |
| "4.669 €" average tap-water claim in Germany 2025 | German Home problem band, German Real estate, German guide post | GDV chart 74a, Schadendurchschnitt 2025. Replaces the US $89k on the German site. |
| "$89k" average US commercial water claim (NAIOP) | English site only | Unchanged. Open: the KPI file of 25 Nov says this figure could only be read in secondary articles. Confirm the NAIOP source before the site goes live. |
| "Each alert ... goes into any technical tool you already use." | Product, "What data do I get?" (en, de) | Felix's wording from the 1 December comments. Confirmed by Marguerite, as reported by Felix on 2 December 2026. |

Still mixed: the figure "$89k to $2k, in our simulations" is a US dollar simulation and also appears on the German site (proof strip and guide post). Blog posts are regional since 2 Dec 2026: English posts quote NAIOP, German posts quote GDV 2025. The German claim-cost post was rebuilt around the GDV average and renamed to `was-kostet-ein-leitungswasserschaden`.

**5 Nov, evening (Felix):** no customer or pilot names on the site at all, not even in the draft. Real estate and data-centre pages describe sites anonymously (country, building type, numbers). Logos shown: Y Combinator, OpenAI, NVIDIA Inception (Felix: Inception programme closed on 5 Nov), MIT, Harvard, EPFL, RWTH Aachen, Tsinghua. The customer tables below stay as the internal record only.

**6 Nov (Felix):** the "What we do not promise yet" block and the "no accuracy figures yet" sentences are off the site. The site still states no accuracy, lead-time or savings figures, it just does not announce their absence.

**5 Nov, later:** at Felix's request the rendered site carries no `[TO CONFIRM]` chips any more, so it can be published in one step. The open items below are unchanged and still need a yes from the named person before merge. Two unsourced figures (the USD 100k deductible and "claims above USD 1M tripled") were taken off the page rather than shown without a source. Placeholder lines in the Imprint (registered address, register number, responsible person) were removed, the entities and the Zurich address stay.

**13 Nov 2026 (team review meeting), claims introduced in this round:**

| Claim | Where | Basis |
| --- | --- | --- |
| "25+ buildings" live, "in Europe and the US" | Home proof strip, Data centers, llms.txt | Team meeting, 13 Nov 2026: agreed as the safe figure. Replaces the live counter (buildings, measuring points, readings, "leaks found"), the 22 buildings and 32 measuring points, and "Germany and the US since March 2026". |
| "30 seconds per sensor" | Home proof strip, Product, Real estate, llms.txt | Stated in the same meeting. To be confirmed by the hardware lead. Replaces "under 15 minutes per sensor" (blog posts unchanged). |
| "Hours instead of weeks or months" to localize a leak | Home proof strip, llms.txt | Stated in the meeting. |
| "$89k to $2k per leak event, in simulations" | Home proof strip, llms.txt | Meeting notes say $89K to about $2K. The spoken figure was $100K to below $2K. Always shown with "in our simulations". |

Removed in the same round: the Real estate block "What the first eight months show" (data coverage, 3 reported damages, 5 anomalies), the measuring-point, sensor and riser counts in "Where it runs today", and the measurement interval and model count on the Product page.

Every claim on the current site (read from `main`, 5 Nov 2026) and every claim planned for the rebuild, with its status. Nothing marked **remove** survives into the new site. Nothing marked **confirm** goes live until the named person has confirmed it in writing. The source for every "safe" line is the master prompt, section 2 (Felix, 5 Nov 2026).

Status legend: **safe** = may go live as written. **confirm** = may appear in the draft, needs confirmation before merge. **remove** = must not appear.

## 1. Claims on the current site

| # | Where | Claim | Status | Reason, and who confirms |
| --- | --- | --- | --- | --- |
| 1 | Title tag | Make Hidden Water Networks Visible | remove | Replaced by the outcome headline. Not false, just weaker than the agreed line. |
| 2 | Meta description | "AquaShield helps large commercial & residential operators detect leaks early with water intelligence." | remove | "Water intelligence" is filler. Replaced by the canonical sentence. |
| 3 | Hero eyebrow | Water leak detection for real estate | remove | Replaced by "AI leak detection for buildings" per decision 9. |
| 4 | Hero H1 | Make hidden water networks visible | remove | Replaced by an outcome headline per section 4. |
| 5 | Hero subtitle | Detect leaks before they become disasters. | remove | Replaced by the tagline. |
| 6 | Hero | Backed by Y Combinator | safe | Y Combinator, spring 2026 (section 2). Logo use rights: confirm (Felix). |
| 7 | Hero | Backed by OpenAI | confirm | Basis of the OpenAI logo is [TO CONFIRM] (section 2). Felix. |
| 8 | Proof strip | Protect every building in your portfolio for a fraction of the cost of one major claim. | safe, reworded | Operator framing, already in use in one-pagers. "A fraction of the cost" becomes concrete next to the cited USD 89k claim figure on the Real estate page. No savings number is stated. |
| 9 | Proof strip | MIT logo | confirm | Wording changes to "developed in collaboration with MIT Facilities". Logo use rights: confirm (Felix with MIT contact). |
| 10 | Proof strip | EPFL logo | confirm | EPFL Startup Launchpad AI grant and research collaboration are facts. Logo use rights: confirm (Felix with EPFL contact). |
| 11 | Solution top | Full visibility. Zero disruption. | remove | "Zero disruption" is a superlative. Replaced by "No pipe cutting. Under 15 minutes per sensor." |
| 12 | Solution top | Non-invasive sensors install directly on existing pipes in minutes. No pipe cutting, no retrofits, no downtime. | safe, reworded | "In under 15 minutes each, no pipe cutting" is the confirmed form. "No downtime" dropped (not in section 2). |
| 13 | Solution top | Designed for simple deployment across portfolios. | remove | Filler. |
| 14 | Solution bottom | Learn. Detect. Prevent. | remove | "Prevent" overclaims. We detect and localise. |
| 15 | Solution bottom | AquaShield learns your building's normal flow patterns and flags anomalies the moment they happen. | safe, reworded | "The moment they happen" is a lead-time claim. Replaced by "flags deviations" with the 10-minute step stated. |
| 16 | Solution bottom | Prioritize inspections before damage escalates. | safe, reworded | Kept as "prioritised by severity, reviewed with your team". |
| 17 | Animation chart | "Consumption analysis, Riser B", Mon to Sun data, "Anomaly" badge | safe, labelled | It is an illustration, not customer data. The rebuild labels the sample alert as "sample" and bakes no text into canvas (strings move to locale files). |
| 18 | Contact | Book a demo / Schedule a Demo for Your Buildings / See AquaShield in action | remove | Replaced by the single CTA "Book a 30-min discovery call". |
| 19 | Contact | Calendly link calendly.com/tbaumeister-aquashieldai/aquashield-demo | confirm | Replaced by the founders' collective link once Felix creates it. The current link stays as the working fallback until then. |
| 20 | Footer | AquaShield © 2026 | safe | Legal line becomes "AquaShield AI Inc." per decision 14, address [TO CONFIRM]. |
| 21 | Footer | founders@aquashieldai.com, LinkedIn company page | safe | |
| 22 | Privacy policy | "Our website uses minimal cookies for functionality purposes only." | confirm | Must still be true after analytics is chosen. Cookieless analytics keeps it true. Lawyer's read [TO CONFIRM], Marguerite owns the legal pages. |
| 23 | Privacy policy | SMS alert clauses, data retention, data sharing | confirm | Not touched in this branch. Marguerite. |
| 24 | Terms | Whole page | confirm | Not touched in this branch. Marguerite. |

## 2. Claims planned for the new site

### Safe (section 2 of the master prompt)

| Claim | Where it is used |
| --- | --- |
| AquaShield detects and localises leaks in complex pipe networks using non-invasive sensors and AI. | Meta description, Home first paragraph, Team, JSON-LD, llms.txt |
| We started with buildings because they were the easiest system to begin with. | Team, Product |
| Clamp-on ultrasonic flow sensors plus pressure sensors, mounted on existing pipes in under 15 minutes each, no pipe cutting. | Home, Product, Real estate |
| A model per measuring point learns the building's normal flow in 10-minute steps and flags deviations. | Product |
| A digital twin of the plumbing narrows a leak to a riser or a building section. | Home, Product |
| Alerts are reviewed together with the maintenance team. Customers see a dashboard. | Home, Product, Real estate |
| Every rollout starts with a walkthrough with the maintenance team, on site, remote or from plumbing diagrams. No one-size-fits-all placement. Maintenance teams can self-install. | Product, Real estate |
| Riser-level localisation achieved at one site. Say riser or building section, never pipe segment. | Product (precision statement) |
| 22 buildings and 32 measuring points live at Vonovia since March 2026. Data coverage 91 to 100 percent per site. | Home counter, Real estate |
| Five live anomalies at Vonovia. | Real estate (worded as "under review", not as leaks) |
| Two leaks at Vonovia confirmed by a clear flow signature, found by retrospective matching. | Real estate, counter (as part of 3, see confirm) |
| Prime Residential, two sites, 59 sensors, live since September 2026. | Counter, Real estate |
| Panoramic Interests, new seven-storey building, 23 sensors on 10 risers, live. | Counter, Real estate |
| MIT Facilities R&D pilot in building NW23, where the system started. | Home proof, Team, Real estate |
| EPFL Facilities, R&D pilot on campus. | Real estate, Product |
| Founders: Paul Beckers (CEO, MIT, RWTH Aachen, Tsinghua), Marguerite Benoist (CTO, EPFL, Harvard), Tim Baumeister (co-founder, customers and operations, RWTH Aachen, Tsinghua), Neil Cecchi (founding engineer). | Team, author pages |
| Two robotics researchers who left robotics to fix plumbing. | Home, Team |
| Y Combinator, spring 2026. | Home proof, Team |
| EPFL Startup Launchpad AI grant. | Team |
| Offices: Zurich HQ, Technoparkstrasse 1, 8005 Zurich, and San Francisco. | Footer, Imprint, Team |
| Insurance: five ways to work with insurers. Lower claim severity through shorter loss duration and less secondary damage. Live building data for risk scoring. No insurer is a customer or partner yet. | Insurance |
| Data centres: flow and pressure sensing per rack for liquid cooling, versus floor leak cables. Nothing live yet. | Data centres |
| The problem in the buyer's words: leaks discovered not detected, up to five site visits, water is the one system without a live view, false alarms train teams to mute. | Home, Real estate |

### Confirm before merge

| Claim | Who confirms | Shown in draft as |
| --- | --- | --- |
| Customer names on the site: Vonovia, Prime Residential, Panoramic Interests, Life Time Fitness, Bedrock, Jamestown, MIT Facilities, VUB, EPFL | Tim, written permission per account | Names appear. Logos do not. |
| Status and wording per account (live, LOI, planned, site visit done) | Tim | As in section 2 |
| Leaks detected: 3 (third at Panoramic, alert data) | Tim | "3" in the counter with a [TO CONFIRM] note in the config, "two confirmed, one being verified" in body copy |
| Vonovia go-live date for the counter (March 2026, exact day) | Tim | 1 March 2026 in `data/sites.json` |
| Prime Residential go-live date (September 2026, exact day) | Tim | 1 September 2026 in `data/sites.json` |
| Panoramic go-live date | Tim | 1 October 2026 in `data/sites.json`, flagged |
| VUB status (three buildings) | Tim | "VUB, three buildings" without status |
| Life Time Fitness, battery-sensor install planned Q1 2027 | Tim | As stated |
| Logo use rights: Y Combinator, OpenAI, MIT, Harvard, EPFL | Felix | Logos shown in draft. Harvard has no file in the repo, shown as a wordmark until a file and permission arrive. |
| Basis of the OpenAI logo | Felix | "Backed by" line |
| Research collaboration wording for EPFL (no collaboration with ETH Zurich, do not claim one) | Felix | "Research collaboration with EPFL" |
| Dashboard screens from customer sites | Tim, customer | Not used. The site shows an anonymised sample alert built in HTML, not a screenshot. |
| Market numbers: USD 13bn US non-weather water damage a year, USD 89k average US commercial water claim (NAIOP), claims above USD 1M tripled since 2015, EUR 4.91bn German tap-water claims 2024 (GDV), USD 100k deductible per incident | Felix, against each primary source | Each cited inline with its source name |
| Legal address for AquaShield AI Inc. | Felix | "[TO CONFIRM: legal address]" in footer legal line and Imprint |
| Founders' meeting link | Felix | Current Calendly link as fallback |
| Contact form destination (Attio or email) | Felix | Existing Formspree endpoint |
| Open roles | Felix | Not shown |
| Advisors | Felix | Not shown |
| Tagline, if an alternative is chosen | Felix | Default "The smoke detector for your building's water system" |
| Brand name "AquaShield" (Monday poll) | Felix | AquaShield |
| LinkedIn as the main channel sending visits | Analytics, once live | Not stated on the site |

### Never (do not add, do not reintroduce)

False-positive rates. Detection lead times. Localisation accuracy. Verified savings. USD 20k saved. No false alarms. 97 percent detection or 3 percent false positives. MIT spin-out. Patents. ARR. Funding amounts. Investor names beyond Y Combinator and OpenAI. A customer logo without permission. "Trusted by". "Enterprise-grade", "leader", "best-in-class". "Pipe segment". "Detect/Localize" tiers. "Meter data loggers". "No construction". "AquaShield AI" outside the legal line.

## 3. Logo permission table

| Logo | File in repo | Permission | Shown in draft |
| --- | --- | --- | --- |
| Y Combinator | logos/Y_Combinator_logo.svg, Y_Combinator_logo_cutout.svg | confirm (Felix) | yes |
| OpenAI | logos/OpenAI_logo.svg | confirm (Felix, plus basis) | yes |
| MIT | logos/MIT_logo.svg | confirm (Felix) | yes |
| Harvard | none | confirm (Felix) | wordmark text only |
| EPFL | logos/EPGL_logo.svg | confirm (Felix) | yes |
| Vonovia | assets/img/logos/vonovia.png (from the LOI document on Drive) | confirm (Tim, written) | yes, at Felix's request on 5 Nov |
| Prime Residential, Panoramic Interests, Life Time, Bedrock, Jamestown, VUB | none in Drive, shown as wordmarks | confirm (Tim, written) and a logo file each | wordmark |

## 4. Photo and screenshot permission table

| Asset | File | Where it shows | Permission |
| --- | --- | --- | --- |
| Clamp-on sensor on a copper riser (Drive, "Clamp on Sensors & AquaShield Detect", MIT pilot folder, IMG_5712) | assets/img/clamp-on-sensor*.webp | Home step 1, Product install | confirm (Tim: site OK to show, no address visible) |
| Team photo, Paul and Marguerite at MIT (Drive, Application Kit) | assets/img/team*.webp | Team | confirm (Paul, Marguerite) |
| 3D building animation, 20 s (Drive, Website/Animations/house_hero.mp4) | assets/video/twin.webm, twin.mp4, twin-poster.webp | Product localisation | safe, AquaShield's own render |
| Pipe network render frame (Drive, Website/Animations/pipe_network.mp4) | assets/img/pipe-network*.webp | Home step 4, Data centres | safe, AquaShield's own render |
| Digital-twin dashboard view, "Normal operations" (Drive, building.webm) | assets/img/twin-ui.webp | Product machine learning | confirm (Marguerite: product screenshot approved for public use) |
| Logo mark and wordmark (Drive, AquaShield_logo_white_transparent.png) | assets/img/logo-*.webp, logo-mark.png | Header, footer, OG image | safe |
| Not used: any Vonovia or Prime Residential dashboard recording | none | none | would need written customer permission |
