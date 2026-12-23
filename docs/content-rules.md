# MalaabNow content rules

Standing rules for the football site's own content. They come from the owner, through the
main agent, and they hold until he changes them.

## 1. One lane: MalaabNow football content, in English
This project carries MalaabNow football content only, written in English, for the site's
pages and for its own social pages.

The owner's separate content line ("ayoub bnmr", in Darija, published by him) is not this
project's. Never mix them: separate files, separate folders, no shared asset, no shared
media file. A Darija reel is his, even when it is about a footballer this site also covers.

## 2. Shared style, per-content palette
The *style* is shared between content lines: the same build, the same kind of cards, the
same shape for reels and posts. The *palette* is not shared and is not per line either:
**each piece of content carries its own palette.**

MalaabNow's own palette, used on the site and on anything made for it:

| role | colour | hex |
| --- | --- | --- |
| background | deep navy | `#0a101c` |
| panel | navy | `#0e1626` |
| border | navy line | `#1e2b42` |
| text | near white | `#e8eef8` |
| muted text | grey blue | `#96a6be` |
| accent | pitch green | `#22c55e` |
| highlight | gold | `#d4af37` |

A different piece of content gets a different palette; nothing else about the build changes.

## 3. What the site hosts
- Long video: one a day, English, 16:9, hosted in `media/`, played in the page with an
  HTML5 player, compressed under 100 MB (GitHub Pages' per-file limit).
- Reels: only English reels. A Darija reel is not published here.
- Every photo used must be licensed and credited on the page it appears on (see the
  credits block on `/reels/`).
- Nothing published on a claim we cannot source: unconfirmed facts are written as
  unconfirmed.

## 4. Music (rule change, 22 Dec, from the owner)
Football content carries music: epic, motivational, fitting the moment of the story. It
sits **under** the narrator's voice - never over it, never fighting it. The voice is the
story; the music is the floor it stands on.

- Applies to MalaabNow's own page content (the long video and any reel built here), not
  only to the films on the other line.
- Choose the track for the beat of the story, not for its genre label. A quiet piece gets
  a quiet bed; a last-minute winner gets something that lifts.
- Mix: music ducked under the voice. The voice must stay intelligible on a phone speaker
  at half volume; if a word is lost, the music is too loud.
- Every track is licensed and logged the same way as the photos: title, artist, source
  URL, licence name and licence URL, in the credits file for that piece, and credited on
  the page the piece appears on. A track with no recorded licence does not go in.
- No music we cannot licence for commercial use. No "free download" from a random host,
  no YouTube rip, no track whose licence is only "for personal use".

## 5. Production path for anything we author (rule, 22 Dec, from the owner)
This is the path for the pieces we write ourselves - the long video, the reels, and the page
copy around them. It does **not** apply to the news pages the site publishes from feeds:
those are machine-built and carry canonical, hreflang, JSON-LD and the news sitemap, and
hand-feeding six hundred of them a day through a tool would stop the site. Every report
says which kind a piece is.

1. **Script** -> the rewrite tool. It humanises the script and produces a strong hook. The
   voice is recorded only after the rewrite. Until the tool is in hand, scripts stay as they
   are and the step is named as missing, never quietly done by hand.
2. **Voice** -> recorded from the rewritten script.
3. **Music** -> a licensed bed, ducked under the voice (section 4).
4. **Thumbnail** -> title in, thumbnail out, through the tool. No hand-built design as the
   default path. (The site's own OG cards already work this way: tools/og.py takes the title
   and returns the card.)
5. **SEO** -> title, description, keywords and hashtags go through the SEO tool before the
   piece is published and before the copy reaches the owner. Not after.
6. **Publish** -> page, player, credits, and the licence record for every photo and track.

A piece that has not passed 1, 4 and 5 is not published. If a tool is missing, the piece
waits and the report says which tool it is waiting on.

### 5a. The script rewrite gate, in practice (proven 23 Dec)
Applies to every script, caption text and narrated copy in this lane, not only video.
- Two passes, not one. Pass one tightens and writes a two-line hook; pass two rewrites every
  sentence ("بدل الصياغة كاملة ماشي غير تنظيم"), same meaning, same numbers. One pass leaves
  most of the body recognisably the same.
- Method: the Gemini app in the cloud browser (no key, no card), one-line instruction joined
  with the script by spaces - the editor silently keeps only the last line of a multi-line
  paste - and the box cleared with an empty value first.
- Numbers and dates are diffed against the source after each pass. A rewrite that changes a
  figure is a failed rewrite however good the prose reads.
- Nothing narrated, captioned or scripted by this lane is published or sent onward until it
  has passed both passes and the diff.

### 5b. The gate's verbatim instructions (final toolkit, 23 Dec)
English narration and English page copy, run twice with the box cleared to an empty value before each pass,
instruction and text joined on one line:
- Pass 1: "Rewrite this English YouTube narration in natural, human, spoken English: short sentences, no
  clichés, no filler, and add a strong two-line hook at the start. Keep every number and date exactly as it is.
  Give me only the final version:"
- Pass 2: "Rewrite every sentence completely, not just reorganise it. Same meaning, same facts, no numbers
  added or changed. Plain spoken English, short sentences, no clichés, no fancy words. Give me only the final
  version:"
Darija keeps the two instructions in section 4 of the toolkit file. Numbers and dates are diffed after pass 2.

### 5c. Arabic type, correctness
Any vocalised Arabic line (with tashkeel) drawn in Python uses `noto-naskh` or `cairo`, never `amiri`: amiri
under PIL/khatt floats the marks in a detached row above the letters, so the harakat land in the wrong places.
A correctness rule, not a style choice.

### 5d. Order-dependent traps in the gate (final toolkit, 23 Dec)
- **Fresh chat per pass.** The prompt box does not reliably clear: an empty fill can report success and leave
  the old text in place, so the instruction lands twice and the model answers the wrong thing. Open a new chat
  (Nouvelle discussion) for each pass instead of trying to clear.
- **The gate grows copy.** A caption that went in at 268 characters came back at 472. On anything with a hard
  limit - caption, title, meta description - the gate cannot be the last step. Order: gate the draft, cut to the
  limit, then re-diff every number against the source on the cut version. The number check is always the last
  thing that touches a caption.
- Join instruction and text on one line: the editor silently keeps only the last line of a multi-line paste.

### 5e. Betting advertising in frames (owner's rule, 23 Dec)
Any betting advertising that appears in a frame is replaced before the piece goes anywhere: bookmaker logos
on shirts, boards, sleeves, or ads in the background - all of it. His income stays halal, and a bookmaker logo
in a frame is the one thing he does not want on his channels. This is part of the pre-delivery frame check,
next to the thumbnail and SEO gates, and it is checked by looking at frames, not by assuming.

## 6. Ad units: one host, one set of units (23 Dec)

Adsterra registers a **host**, not a URL. Adding `ayoub-bnmr.github.io/malaabnow` is refused
("The host ... is invalid: it contains invalid characters"), and a website entry allows **one unit per
format and size** - the host entry already carries native, 300x250, 728x90 and 320x50.

On GitHub Pages a user site has no subdomain, so every project under `ayoub-bnmr.github.io` shares that
host's units. **Two sites currently share one entry**: the tech site at the domain root and MalaabNow at
`/malaabnow/`. Their statistics merge under the one entry. That is accepted because both sites are his
and both pay into the same account.

The real fix is a domain per site. That costs money, so it waits for the owner's decision - do not buy
anything.

What the site serves: the host's own four units - native `60859f9eec4a3b94f187f1e2bfb1e061`,
300x250 `ddde3016dc3adc570a036c7e71e20496`, 728x90 `12f88a0e06facee5999c736a1d1bcb18`,
320x50 `4305c3892e32d455a0583b0ced22617d`. Until 23 Dec it carried the four units of
`kooranow.surge.sh`, copied from the surge build on 18 Dec: same account, wrong site.

A unit registered to a site that shows no ad code is money left on the floor. As of 23 Dec three surge
sites in the account (`ayoub-promptvault`, `ayoub-salat`, `ayoub-techkit`) are live, return 200, and carry
no ad code at all. Those are other lanes' sites.
