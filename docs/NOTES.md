# NOTES — decisions that should not be re-opened

## Ads and the language isolation (25 December 2026)

The owner's rule is that no adult or sexual creative may appear anywhere on his sites, and it is a religious line, not a preference.

The Adsterra units we use cannot be told which language to serve and the account has no category blocking, so an "ads on every page" policy on that network would put whatever the network picks on Arabic and French pages, including adult creative. That is why the ads are currently isolated by language: one unit (728x90 with the 320x50 fallback) on the English pages only, and no ad at all on the other seven editions.

Decision taken by the owner's assistant on 25 December 2026: keep the isolation until we have a network that can exclude categories explicitly. The task is to find a free network that allows blocking Adult and Dating categories (AdSense, Monetag, Ezoic or any other), then put ads on every page in every language. Until then, do not widen the ads back onto the non-English editions, and do not raise the question again.

The native "side" unit was pulled the same day: it served "Watch free / Stream in HD" NBA streaming promos, which the owner treats as piracy, the same as betting.

## Publishing cadence (25 December 2026)

Builds stay on the 8-minute clock. One build takes about four minutes, so tightening the clock to five minutes only stacks runs in the queue. What refreshes every minute is the page itself (scores and fixtures); news items change when a new build lands.

## HilltopAds (25 December 2026)

Chosen as the candidate network because its own documentation says the "mainstream" category carries no 18+ or sexual ads, it accepts small news sites with no traffic minimum, and its help centre documents that a publisher can ask their manager to exclude whole offer categories.

Mainstream alone is not enough for the owner: mainstream still allows dating, betting, gambling and alcohol, and the owner's line covers all of them, not only adult. So no HilltopAds ad may go on the site until they confirm in writing that Adult/18+, Dating, iGaming/Gambling/Betting and Alcohol are excluded from our account.

Status: the account is not created. Creating an account in the owner's name is covered by his standing rule "do not create any account on his behalf beyond api-football, and none that wants a card", so it needs his explicit go-ahead first. The request text for the manager is drafted and ready to send the moment the account exists.

Sources:
- mainstream category, no 18+/sexual: https://hilltopads.com/publishers-help/en/articles/9030962-what-is-mainstream-and-non-mainstream-categories
- category exclusion via the personal manager: https://hilltopads.com/blog/why-hilltopads-is-a-safe-ad-network-for-publishers/
- no traffic minimum, ownership verification: https://hilltopads.com/publishers-help/en/articles/10851783-what-can-i-monetize-with-hilltopads and https://hilltopads.com/publishers-help/en/articles/6912013-how-to-verify-your-website

### Request to send to the HilltopAds manager (ready, not sent)

"Hello,
We run malaabnow (https://ayoub-bnmr.github.io/malaabnow/), a football news site in eight languages, and we are setting up our zones on the mainstream category.
Before we place any ad, we need your written confirmation that the following categories are excluded from our account entirely, on every zone and every format:
1. Adult / 18+ / sexual
2. Dating
3. iGaming / gambling / betting
4. Alcohol
These are hard requirements for the site owner, not preferences. If any of them cannot be excluded, please tell us which one, and we will not run ads until it can.
Please confirm in writing, and note it on our account so it stays in place.
Thank you."

Decision on 25 December 2026: wait on HilltopAds. The language isolation stays in place, and the owner will be asked for his go-ahead in one sentence once traffic makes ads worth the trouble. Priority in the meantime is traffic, news and Google visibility, not ads.

## Ads switched off (25 December 2026)

On the owner's instruction, every ad unit on MalaabNow is off: ads.json has "enabled": false. The slots are kept in the file, unrendered, for the day a network confirms in writing that adult, dating, gambling/betting and alcohol are excluded.

Why: Adsterra has no category blocking and no language targeting. In one day it served, on this site, the "Watch free / Stream in HD" NBA streaming promos (piracy) and the paid-gaming creative "This is the FUTURE of gaming? CLICK HERE". Its click target is hidden behind the network redirect: the creative's anchor points at digital-network-hub.com/blog, a generic lifestyle blog, and the real landing sits behind bauval.org. Nothing may be served until a clean network exists.

The workflow's ad gate skips itself when ads.json is disabled, so builds keep publishing normally.
