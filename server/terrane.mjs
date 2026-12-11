#!/usr/bin/env node
/*
 * ============================================================================
 * ✒ Metadata
 *     - Title: Terrane Service (Terrane Edition - v1.8)
 *     - File Name: terrane.mjs
 *     - Relative Path: server/terrane.mjs
 *     - Artifact Type: CLI
 *     - Version: 1.8.1
 *     - Date: 12/10/2026
 *     - Update: Thursday, December 10, 2026
 *     - Author: Dennis 'dendogg' Smaltz
 *     - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
 *     - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!
 *
 * ✒ Changelog:
 *     - 1.8.1 (12/10/2026) [dendogg + Anthropic - Claude Opus 5.5] — The
 *       usage example takes a generic folder.
 *     - 1.8.0 (11/14/2026) [dendogg + Anthropic - Claude Opus 5.5] —
 *       --flavor <id> names the flavor every page that opens this service
 *       takes once (web/js/flavors.js's ids); GET /api/info reports it as
 *       flavor, null without the option, and the banner says it. An id
 *       that names no flavor is a usage error that lists the ids.
 *     - 1.7.0 (11/14/2026) [dendogg + Anthropic - Claude Opus 5.5] — The
 *       service keeps the tree and answers regions (server/regions.mjs,
 *       over web/js/columns.js). GET /api/tree[?build=1] says the tree's
 *       state, generation, counts, root record, progress, load time and
 *       the process's memory, and with build=1 walks the root again (live)
 *       or reads the newest snapshot again; GET /api/region answers a
 *       folder's children by ids, the chain to a path, or a fresh read of
 *       folders from disk (live mode, through guard.resolve and
 *       assertDirInside; snapshot mode reads nothing). Both have the token
 *       and Host checks, are answered in read-only and snapshot mode, and
 *       are no-store. GET /api/info carries regions: { threshold, entries,
 *       v, state }, entries from the snapshot's meta or the warm cache's.
 *       --region-threshold <n> (else TERRANE_REGION_THRESHOLD, else
 *       100,000; 0 for every tree) must be a whole number, or the usage is
 *       printed; a snapshot above it is read into the tree once the service
 *       listens. Ctrl+C stops a build that is running. The questions that
 *       walk the whole tree are answered from it too (GET /api/find,
 *       /api/marks, /api/survey, /api/sessions and /api/places, through
 *       regions.handleAsk), with the same checks, in every mode. GET
 *       /api/check checks the kept tree by folder modification times and
 *       answers as NDJSON as it goes (ESNAPSHOT in snapshot mode, ENOWARM
 *       without a cache), writes the cache from the checked tree and
 *       sweeps for files rewritten in place, sending change events and
 *       { type: 'swept' }; a live directory whose kept tree is above the
 *       threshold is read from it at startup and checked in place
 *       (TERRANE_CHECK_GATE, for checks, holds that check). The watcher's
 *       changes are read into the kept tree whether or not a page listens
 *       and announced as change events marked kept; while the disk is not
 *       watched, a page that connects has the kept tree checked by folder
 *       times (regions.recheck), at most once in ten seconds. Reports
 *       version 1.5.0 in GET /api/info: Wave 4 is merged.
 *     - 1.6.0 (11/13/2026) [dendogg + Anthropic - Claude Opus 5.5] —
 *       Reports version 1.4.0 in GET /api/info: Wave 3 is merged.
 *     - 1.5.0 (11/13/2026) [dendogg + Anthropic - Claude Opus 5.5] — GET
 *       /api/raw answers one byte range, so Quick look's audio and video
 *       elements can play and seek: bytes=a-b, a- or -n gets 206 with
 *       Content-Range and Content-Length, at most 8 MiB at a time (the
 *       browser asks again for the rest); a range that starts at or past
 *       the end gets 416, whose Content-Range gives the size after an
 *       asterisk; several ranges or a malformed header get the whole-file
 *       answer as before. Every answer carries
 *       Accept-Ranges; X-Terrane-Truncated stays on the 200 only. Media
 *       files carry their own types (mp4, m4v, webm, mov, ogv, mp3, m4a,
 *       aac, wav, flac, ogg, oga, opus). Every check before the bytes is
 *       unchanged and comes first, and snapshot mode still refuses. The
 *       bytes are streamed through pipeline(), so a reader the page drops
 *       is closed rather than left open. A preferred port that Windows
 *       refuses with EACCES, because another program holds it
 *       exclusively, is passed over for the next one, as a port in use
 *       always was, instead of stopping the service. POST /api/terminal
 *       { path } opens a terminal in a folder (ops.terminal): the token,
 *       the Host check and the JSON rule as for every POST, refused in
 *       read-only mode, and in snapshot mode with a sentence of its own.
 *       A warm start (server/warm.mjs): a whole survey of the root (GET
 *       /api/scan with path '' and no depth) is copied into a gzipped
 *       cache in the dataset home as it streams, and the copy is made the
 *       cache only when the survey ran to its end with the page still
 *       there; a dropped survey leaves nothing. GET /api/info carries
 *       warm: { takenAt, folders, files, bytes }, or null. GET /api/warm
 *       answers the cache as the scan's NDJSON (no-store, nosniff): the
 *       file as it is with Content-Encoding gzip when the page accepts
 *       it, decompressed otherwise, through pipeline() so it ends when
 *       the page goes away; ENOWARM 404 when there is none or with
 *       --no-warm, and ESNAPSHOT in snapshot mode, where no cache is
 *       kept. --no-warm turns it off. Read-only mode keeps the cache
 *       too, since it is written in the dataset home and never inside
 *       the root: a dataset home whose real location is inside the root
 *       (warmInside: TERRANE_DATA there, or a home folder or a whole
 *       drive as the root) turns the warm start off, said once at
 *       startup and in ENOWARM's sentence, so nothing is written inside
 *       the directory and no survey records the cache's own files. The
 *       --help text says what --read-only still writes. Error bodies
 *       carry moved, the paths an Undo that stopped part way carried
 *       back; an error marked worded keeps its own sentence instead of
 *       the stock explanation of its code.
 *     - 1.4.0 (11/13/2026) [dendogg + Anthropic - Claude Opus 5.5] — POST
 *       /api/hash reads a file only once its real location is proved
 *       inside the root and outside the holding area, as /api/raw and
 *       /api/inside do (guard.realInside), so a link no longer hands out
 *       the hash of a file outside. The scan routes write through
 *       pump(), which waits for 'drain' or 'close': a survey the page
 *       drops while the socket is full no longer leaves its scan, or in
 *       snapshot mode its open database, suspended for good. The
 *       thumbnail cookie is named for the port and holds a secret of its
 *       own that opens /api/thumbs and /api/thumb only, never the session
 *       token. The service reports itself as Terrane 1.3.0, the
 *       package version.
 *     - 1.3.0 (11/13/2026) [dendogg + Anthropic - Claude Opus 5.5] — The
 *       interface's files are revalidated instead of fetched again on
 *       every use: each carries a weak ETag from its size and change time
 *       and Cache-Control no-cache, and an unchanged file answers 304. The
 *       page itself, which holds the session token, is still never stored.
 *       A malformed or null-byte static path is a 404 rather than an
 *       error. /api/raw and /api/inside check containment with the
 *       guard's own test, so a drive root such as C:\ works as the root.
 *     - 1.2.0 (11/13/2026) [dendogg + Anthropic - Claude Opus 5.5] — GET
 *       /api/inside lists what a zip archive holds, as scanner records,
 *       through the same checks as /api/raw (the file's own real location
 *       must be inside the root) and stops reading when the page goes
 *       away. Other formats are refused with 415 naming the format found
 *       or the one the name suggests; a damaged zip gets 422 with a
 *       sentence. Snapshot mode refuses it with ESNAPSHOT. Error bodies
 *       carry format and claimed when an archive is refused, and results
 *       (the paths finished) when a change stopped part way.
 *     - 1.1.0 (11/11/2026) [dendogg + Anthropic - Claude Opus 5.5] — Job
 *       progress is broadcast on the change stream and replayed to a page
 *       that connects mid-job; POST /api/cancel stops a job; Ctrl+C
 *       cancels running jobs and waits for their cleanup before exiting.
 *       Snapshot mode (--snapshot) serves a recorded structure and touches
 *       no real file. /api/thumbs and /api/thumb serve the thumbnail
 *       dataset with versioned, immutable caching. Requires Node 22.5.
 *     - 1.0.0 (11/09/2026) [dendogg + Anthropic - Claude Fable 5.2] —
 *       Initial release.
 *
 * ✒ Description:
 *     The local service behind Terrane. It is given exactly one directory on
 *     the command line, serves the interface on the loopback address, and
 *     exposes that directory (and nothing else) to the browser: progressive
 *     scanning, the last complete survey kept for a warm start, metadata,
 *     previews, archive contents, guarded file operations, undo, a
 *     terminal in a folder, and live change notifications.
 *
 * ✒ Key Features:
 *     - Explicit authorization: no directory argument, no service
 *     - Loopback only (127.0.0.1), Host-header check against DNS rebinding,
 *       and a per-session token required on every API call
 *     - NDJSON scan stream with backpressure, cancelled when the tab closes
 *     - Server-sent change events from a recursive watcher, debounced and
 *       reduced to the set of folders that need re-reading
 *     - Progress for copy, move and remove on the same event stream, with
 *       cancellation through POST /api/cancel
 *     - Ctrl+C cancels running jobs and lets them remove their partial
 *       output before the process exits
 *     - Duplicate verification by content hash (full SHA-1 up to 16 MB,
 *       three sampled megabytes plus size beyond that, reported as such),
 *       of files whose real location is inside the root
 *     - Sandboxed raw-file endpoint for previews: capped length, nosniff,
 *       and a CSP sandbox so a previewed HTML or SVG file cannot run; one
 *       byte range at a time (206, 416) for audio and video, at most 8 MiB
 *       per answer
 *     - Archive interiors: a zip's central directory read without
 *       unpacking (server/archive.mjs), bounded in entries, directory
 *       size and time, with anything left out stated in a sentence
 *     - Snapshot mode: the same scan, stat and event contract served from
 *       a structure database; every change, open, reveal, content read and
 *       archive listing is refused; a newer snapshot landing beside it is
 *       announced
 *     - Thumbnails from the thumbnail dataset, in both modes: one gzipped
 *       index, and versioned images cached as immutable; image URLs carry
 *       no token and authenticate with a SameSite=Strict cookie named for
 *       the port, whose secret opens thumbnails and nothing else
 *     - Interface files revalidated by a weak ETag (no-cache, 304 when
 *       unchanged); the page, which holds the token, is never stored
 *     - POST /api/terminal { path }: a terminal whose working directory
 *       is that folder, never an argument; refused in read-only and
 *       snapshot mode, since a terminal can change anything
 *     - A warm start: the last complete survey of the root is kept in the
 *       dataset home (names, sizes, dates and flags, never contents) and
 *       served by GET /api/warm, so the next launch draws at once while
 *       the page surveys the directory again; --no-warm turns it off,
 *       and it is off while the dataset home is inside the directory
 *     - Regions: the whole tree kept in typed columns, from a snapshot or a
 *       walk of the root, and served a folder at a time (GET /api/tree,
 *       GET /api/region) to a page that holds only what is near it; the
 *       questions that walk the whole tree (find, marks, survey, sessions,
 *       places) answered from the same tree
 *     - GET /api/check: the warm cache checked by folder modification
 *       times, then swept for files rewritten in place
 *     - Zero npm dependencies; three.js and the fonts are vendored in web/
 *
 * ✒ Usage Instructions:
 *     node server/terrane.mjs <directory> [options]
 *     node server/terrane.mjs --snapshot <dataset folder or .db> [options]
 *     The service prints its address and opens it in the default browser.
 *     Stop it with Ctrl+C. For development, npm run dev wraps snapshot mode.
 *
 * ✒ Examples:
 *     node server/terrane.mjs "C:\work\projects"
 *     node server/terrane.mjs ~/Music --read-only
 *     node server/terrane.mjs /srv/share --port 5050 --no-open
 *     node server/terrane.mjs . --no-watch
 *     node server/terrane.mjs . --no-warm
 *     node server/terrane.mjs --snapshot "%LOCALAPPDATA%\terrane\datasets\projects"
 *     node --max-old-space-size=4096 server/terrane.mjs --snapshot <synthetic> --no-open
 *     node server/terrane.mjs . --region-threshold 0
 *
 * ✒ Command-Line Arguments:
 *     Input:
 *         <directory>     The one directory Terrane may read and change.
 *         --snapshot <p>  Instead of a directory: a dataset folder (newest
 *                         snapshot in it) or one structure .db file.
 *         --thumbs <db>   Thumbnail dataset to serve (default: thumbs.db in
 *                         the dataset folder for the root).
 *     Safety:
 *         --read-only     Refuse every operation that changes the directory.
 *                         The tree of the last survey is still written to
 *                         the dataset home outside it (never inside it);
 *                         add --no-warm to write nothing at all.
 *     Processing:
 *         --no-watch      Do not watch for outside changes (manual refresh).
 *         --no-warm       Keep no tree of the last survey and serve none: every
 *                         launch surveys the directory before it draws.
 *         --region-threshold <n>
 *                         Above n entries (folders and files) the tree is
 *                         kept here and served in regions (default 100000;
 *                         0 for every tree; or TERRANE_REGION_THRESHOLD).
 *     Output:
 *         --port <n>      Preferred port (default 4173; next free is used).
 *         --no-open       Do not open the browser automatically.
 *
 * ✒ Other Important Information:
 *     - Dependencies: Node.js built-ins only (node:sqlite for datasets);
 *       web/js/columns.js, model.js and timeline.js, which hold no DOM
 *     - Compatible platforms: Node.js 22.5+ on Windows, macOS, Linux
 *     - Security: the token defends against other web pages, not against
 *       other programs running as the same user, which already have the
 *       same filesystem access the service has. The token never leaves the
 *       page's meta tag and the X-Terrane-Token header; the cookie, which
 *       the browser sends to every port on this host, carries only the
 *       thumbnail secret
 *     - Privacy: the warm cache holds real file names, as a snapshot does;
 *       it is kept in the dataset home, outside the project, and only
 *       while that home's real location is outside the authorized
 *       directory; otherwise none is kept
 *     - Limitations: on Linux the recursive watcher is skipped above 15,000
 *       folders, where its setup cost stops being reasonable; the interface
 *       then offers manual refresh
 * ----------------------------------------------------------------------------
 */

import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import zlib from 'node:zlib';
import { pipeline } from 'node:stream';
import { makeGuard, GuardError, HOLD_DIR, relParts } from './guard.mjs';
import { scan, pump } from './scan.mjs';
import { makeOps } from './ops.mjs';
import { openSnapshots, listSnapshots, datasetHome, slugOf } from './snapshot.mjs';
import { openThumbs } from './thumbs.mjs';
import { inspect } from './archive.mjs';
import { warmWriter, readWarm, warmPaths, warmInside, readWarmTree, checkWarm, sweepWarm, writeWarmTree } from './warm.mjs';
import { makeRegions } from './regions.mjs';
import { REGION_THRESHOLD } from '../web/js/columns.js';
import { FLAVORS, flavorById, isFlavor } from '../web/js/flavors.js';

const VERSION = '1.5.0';
const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'web');

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const VALUED = ['--port', '--snapshot', '--thumbs', '--region-threshold', '--flavor'];
const positional = args.filter((a, i) => !a.startsWith('--') && !VALUED.includes(args[i - 1]));
const snapshotArg = option('--snapshot', null);
// Above this many entries (folders and files, the root counted) the tree
// is kept here and the page asks for regions of it: --region-threshold,
// else TERRANE_REGION_THRESHOLD, else REGION_THRESHOLD; 0 means always.
const thresholdText = String(args.includes('--region-threshold')
  ? option('--region-threshold', '')
  : process.env.TERRANE_REGION_THRESHOLD || REGION_THRESHOLD).trim();
const thresholdOk = /^\d{1,10}$/.test(thresholdText);
const regionThreshold = thresholdOk ? Number(thresholdText) : REGION_THRESHOLD;
// The flavor every page that opens this service takes once (--flavor).
const flavorArg = option('--flavor', null);
const flavorOk = flavorArg === null || isFlavor(flavorArg);
const usageOk = (snapshotArg ? positional.length === 0 : positional.length === 1) && thresholdOk && flavorOk;

if (!usageOk || flag('--help')) {
  console.error([
    '',
    '  Terrane ' + VERSION,
    '  Usage: node server/terrane.mjs <directory> [--read-only] [--port n] [--no-open] [--no-watch] [--no-warm]',
    '                                 [--region-threshold n] [--flavor id]',
    '         node server/terrane.mjs --snapshot <folder or .db> [--port n] [--no-open] [--region-threshold n] [--flavor id]',
    '',
    '  Terrane only works inside the directory you name here. With --snapshot it',
    '  shows a recorded structure instead and touches no real files at all.',
    '  --read-only refuses every change to the directory. The tree of the last',
    '  survey is still kept in the dataset home outside it (TERRANE_DATA moves it;',
    '  --no-warm keeps none), and never when that home is inside the directory.',
    '  --region-threshold n: above n entries the service keeps the tree and serves',
    `  it a folder at a time (default ${REGION_THRESHOLD.toLocaleString('en-US')}; 0 for every tree; also`,
    '  TERRANE_REGION_THRESHOLD).',
    '  --flavor id: every page that opens the service starts in that flavor once',
    `  (${FLAVORS.map((p) => p.id).join(', ')}); a flavor chosen in the guide since holds.`,
    ...(thresholdOk ? [] : ['', `  The region threshold "${thresholdText}" is not a whole number of entries, 0 or more.`]),
    ...(flavorOk ? [] : ['', `  "${flavorArg}" is not a flavor. The flavors: ${FLAVORS.map((p) => p.id).join(', ')}.`]),
    '',
  ].join('\n'));
  process.exit(usageOk ? 0 : 1);
}

let guard = null;
let snap = null;
let snapMeta = null;
if (snapshotArg) {
  try {
    snap = openSnapshots(path.resolve(snapshotArg));
    snapMeta = snap.meta();
  } catch (err) {
    console.error(`\n  Cannot use snapshot "${snapshotArg}": ${err.message}\n`);
    process.exit(1);
  }
} else {
  try {
    guard = await makeGuard(positional[0]);
  } catch (err) {
    console.error(`\n  Cannot use "${positional[0]}": ${err.message}\n`);
    process.exit(1);
  }
}
const readOnly = flag('--read-only') || !!snap;
// The tree of the last complete survey, kept in the dataset home so the
// next launch can draw at once; read-only mode keeps it too, since it is
// never written inside the root. Off in snapshot mode, which is a
// recorded tree already, and with --no-warm. Off as well when the dataset
// home's real location is inside the root (TERRANE_DATA there, or a home
// folder or a whole drive as the root): the cache would be a write inside
// the directory, recorded by the survey it records, and seen by the
// watcher. Said once at startup.
const warmWanted = !snap && !flag('--no-warm');
const warmBlocked = warmWanted && await warmInside(guard.root);
const warmOn = warmWanted && !warmBlocked;

// The thumbnail dataset sits beside the structure snapshots. It is opened
// lazily so one built after the service started is still picked up.
const thumbsFile = option('--thumbs', null)
  || (snap ? path.join(path.dirname(snap.file()), 'thumbs.db') : path.join(datasetHome(slugOf(guard.root)), 'thumbs.db'));
let thumbs = null;
const getThumbs = () => thumbs || (thumbs = openThumbs(thumbsFile, { root: snap ? snapMeta.root : guard.root }));
const token = crypto.randomBytes(24).toString('base64url');
// The thumbnail cookie's own secret, good for nothing but thumbnails: a
// cookie reaches every service on this host whatever its port, so it
// must never be the session token.
const thumbKey = crypto.randomBytes(24).toString('base64url');
let port = Number(option('--port', 4173));

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
};
const IMAGE_MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.bmp': 'image/bmp', '.avif': 'image/avif', '.ico': 'image/x-icon',
};
// What Quick look plays: an <audio> or <video> element asks for these in ranges.
const MEDIA_MIME = {
  '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.ogv': 'video/ogg',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.wav': 'audio/wav', '.flac': 'audio/flac',
  '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.opus': 'audio/ogg',
};
/** The most bytes one ranged answer of /api/raw carries; the browser asks again for the rest. */
const RANGE_MAX = 8 * 1024 * 1024;

/**
 * The one byte range a Range header asks of a file of `size` bytes:
 * { start, end } (end inclusive, at most RANGE_MAX bytes and never past
 * the end), 'unsatisfiable' when it starts at or past the end (a suffix
 * of 0 included), or null when there is no header, it names several
 * ranges, another unit, or is malformed: the whole-file answer serves
 * those as before.
 */
function byteRange(header, size) {
  if (typeof header !== 'string') return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (m[1] === '' && m[2] === '')) return null;
  if (m[1] === '') {
    const suffix = Number(m[2]);
    if (suffix === 0 || size === 0) return 'unsatisfiable';
    const start = Math.max(0, size - suffix);
    return { start, end: Math.min(size - 1, start + RANGE_MAX - 1) };
  }
  const start = Number(m[1]);
  const end = m[2] === '' ? Infinity : Number(m[2]);
  if (end < start) return null;
  if (start >= size) return 'unsatisfiable';
  return { start, end: Math.min(end, size - 1, start + RANGE_MAX - 1) };
}

/** Streams bytes start to end (inclusive) of a file; a failure or a closed socket ends both sides. */
const sendBytes = (real, start, end, res) => pipeline(fs.createReadStream(real, { start, end }), res, () => {});

const json = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
};

const fail = (res, err) => {
  const status = err instanceof GuardError ? err.status : 500;
  // A system error's own message names absolute paths and codes, so its
  // code is explained instead; an error marked worded already says why
  // in words (a rename or an Undo that stopped part way), and is kept.
  const explain = err.worded ? null : {
    EACCES: 'Permission denied by the operating system.',
    EPERM: 'The operating system did not permit this.',
    EBUSY: 'The item is in use by another program.',
    ENOSPC: 'The disk is full.',
    ENOTEMPTY: 'The folder is not empty.',
  }[err.code];
  if (!res.headersSent) {
    json(res, status, {
      ok: false, code: err.code || 'EIO', message: explain || err.message, affected: err.affected || [],
      // An archive refusal names the format found and the one the name suggests.
      ...(err.format !== undefined ? { format: err.format } : {}), ...(err.claimed ? { claimed: err.claimed } : {}),
      // A change that stopped part way names what it finished; an Undo
      // that stopped part way, what it carried back.
      ...(Array.isArray(err.results) ? { results: err.results } : {}),
      ...(Array.isArray(err.moved) ? { moved: err.moved } : {}),
    });
  } else res.end();
};

const readBody = (req) => new Promise((resolve, reject) => {
  let size = 0;
  const chunks = [];
  req.on('data', (c) => {
    size += c.length;
    if (size > 8 * 1024 * 1024) {
      reject(new GuardError('E2BIG', 'Request too large.', 413));
      req.destroy();
    } else chunks.push(c);
  });
  req.on('end', () => {
    try {
      resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
    } catch {
      reject(new GuardError('EJSON', 'Malformed request.'));
    }
  });
  req.on('error', reject);
});

/* ---------- change watching ---------- */

const listeners = new Set();
let watcher = null;
let watchState = snap ? 'snapshot' : flag('--no-watch') ? 'off' : 'idle';
let pendingDirs = new Set();
let pendingTimer = null;

const broadcast = (obj) => {
  const line = `data: ${JSON.stringify(obj)}\n\n`;
  for (const res of listeners) res.write(line);
};

const ops = snap ? null : makeOps(guard, { readOnly, onJob: (job) => broadcast({ type: 'job', ...job }) });

// The tree kept here for a page that draws in regions (server/regions.mjs).
// It takes the watcher's changes itself, listening page or not, and says
// which folders it read as kept change events.
const regions = makeRegions({
  guard, snap, meta: () => snapMeta, threshold: regionThreshold, warmOn, version: VERSION, warmWriter,
  onApplied: (dirs) => broadcast({ type: 'change', dirs, kept: true }),
});

/* ---------- snapshot mode ---------- */

const SNAP_REFUSAL = 'Snapshot mode: Terrane is showing a recorded copy of the directory structure, so nothing on disk is read or changed. Start Terrane on the real directory to do this.';

// A newer snapshot landing in the folder is announced to open pages.
if (snap && !snapshotArg.endsWith('.db')) {
  let newest = snap.file();
  setInterval(() => {
    const now = listSnapshots(path.resolve(snapshotArg))[0];
    if (!now || now === newest) return;
    newest = now;
    try {
      snapMeta = snap.meta();
      broadcast({ type: 'snapshot', takenAt: snapMeta.takenAt, folders: snapMeta.folders, files: snapMeta.files });
    } catch { /* still being renamed into place */ }
  }, 5000).unref();
}

const snapInfo = () => ({
  version: VERSION, root: snapMeta.root, name: snapMeta.name, sep: snapMeta.sep, platform: snapMeta.platform,
  readOnly: true, watch: 'snapshot', flavor: flavorArg,
  snapshot: { takenAt: snapMeta.takenAt, folders: snapMeta.folders, files: snapMeta.files, bytes: snapMeta.bytes },
  warm: null,
  regions: regions.info(),
});

async function snapshotApi(req, res, route, q) {
  if (req.method !== 'GET') {
    if (route === 'terminal') throw new GuardError('ESNAPSHOT', 'Snapshot mode: Terrane is showing a recorded copy of the directory structure, so it opens no terminal, which would work on the real directory. Start Terrane on the real directory to do this.', 403);
    throw new GuardError('ESNAPSHOT', SNAP_REFUSAL, 403);
  }
  if (route === 'info') return json(res, 200, snapInfo());
  // The tree and its regions come from the snapshot, never the disk.
  if (route === 'tree') return regions.handleTree(req, res, q);
  if (route === 'region') return regions.handleRegion(req, res, q);
  if (regions.asks.includes(route)) return regions.handleAsk(req, res, q, route);
  if (route === 'scan') {
    const rel = relParts(q.get('path') || '').join('/');
    const depth = q.get('depth') ? Math.max(1, Number(q.get('depth'))) : Infinity;
    const ac = new AbortController();
    res.on('close', () => ac.abort());
    const it = snap.scan(rel, { depth, signal: ac.signal });
    let first;
    try {
      first = await it.next();
    } catch (err) {
      throw new GuardError(err.code || 'ENOENT', err.message, 404);
    }
    res.writeHead(200, { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store' });
    // The first batch was read to tell a missing folder from an empty
    // one; the rest follow it. Returning this generator returns the
    // snapshot's, whose finally closes the database.
    const rest = async function* () {
      try {
        for (let step = first; !step.done; step = await it.next()) yield step.value;
      } finally {
        await it.return();
      }
    };
    return pump(res, rest(), ac.signal);
  }
  if (route === 'stat') {
    const parts = relParts(q.get('path') || '');
    const s = snap.stat(parts.join('/'));
    if (!s) throw new GuardError('ENOENT', 'That item is not in the snapshot.', 404);
    return json(res, 200, {
      abs: [snapMeta.root, ...parts].join(snapMeta.sep), size: s.size, mtime: s.mtime,
      birthtime: null, atime: null, mode: null, dir: s.dir, link: null, snapshot: true,
    });
  }
  if (route === 'events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    res.write(`data: ${JSON.stringify({ type: 'watch', state: 'snapshot' })}\n\n`);
    listeners.add(res);
    const beat = setInterval(() => res.write(': keep-alive\n\n'), 25000);
    res.on('close', () => {
      clearInterval(beat);
      listeners.delete(res);
    });
    return undefined;
  }
  if (route === 'journal') return json(res, 200, { journal: [], holding: [], snapshot: true });
  if (route === 'raw') throw new GuardError('ESNAPSHOT', 'Previews of the original file are not available in snapshot mode: a snapshot holds names, sizes and dates, not contents.', 403);
  if (route === 'inside') throw new GuardError('ESNAPSHOT', 'Looking inside an archive is not available in snapshot mode: a snapshot holds names, sizes and dates, not what a file contains. Start Terrane on the real directory to do this.', 403);
  if (route === 'warm' || route === 'check') throw new GuardError('ESNAPSHOT', 'Snapshot mode keeps no tree from an earlier session: the snapshot is itself a recorded tree.', 403);
  throw new GuardError('EROUTE', 'No such endpoint.', 404);
}

/* ---------- warm start ---------- */

/** What the page is told of the kept tree: when it was taken and what it holds. */
const warmInfo = (m) => (m ? { takenAt: m.takenAt, folders: m.folders, files: m.files, bytes: m.bytes } : null);

/**
 * The survey's batches, passed on as they come and copied into the cache.
 * The copy becomes the cache only when the survey ran to its end with the
 * page still there; a survey the page dropped part way leaves nothing.
 */
async function* teeWarm(source, signal) {
  const w = warmWriter(guard.root, { version: VERSION });
  let finished = false;
  try {
    for await (const batch of source) {
      w.push(batch);
      yield batch;
    }
    finished = !signal.aborted;
  } finally {
    if (finished) w.commit();
    else w.abort();
  }
}

/**
 * GET /api/warm: the kept tree as the scan's NDJSON, the file itself when
 * the page accepts gzip, decompressed otherwise. The file is opened and
 * its size checked against the meta before anything is answered.
 */
/** Why there is no kept tree: none kept yet, the dataset home inside the directory, or --no-warm. */
const noWarm = () => new GuardError('ENOWARM', warmOn
  ? 'No tree from an earlier session is kept for this directory.'
  : warmBlocked
    ? 'Terrane keeps no tree from an earlier session here: its dataset home is inside this directory, where the cache would change the tree it records. Set TERRANE_DATA to a folder outside it.'
    : 'Terrane was started with --no-warm, so it keeps no tree from an earlier session.', 404);

async function warmApi(req, res) {
  const m = warmOn ? await readWarm(guard.root) : null;
  const none = noWarm;
  if (!m) throw none();
  let fh;
  try {
    fh = await fsp.open(warmPaths(guard.root).data, 'r');
    if ((await fh.stat()).size !== m.size) throw none();
  } catch (err) {
    await fh?.close().catch(() => {});
    throw err instanceof GuardError ? err : none();
  }
  const gz = /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
  res.writeHead(200, {
    'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Accept-Encoding',
    ...(gz ? { 'Content-Encoding': 'gzip' } : {}),
  });
  // pipeline ends every stream when one fails or the page goes away.
  const src = fh.createReadStream();
  if (gz) pipeline(src, res, () => {});
  else pipeline(src, zlib.createGunzip(), res, () => {});
  return undefined;
}

/** The sweep that follows a check, while it runs; a new check stops it. */
let sweeping = null;
/** Whether a change Terrane makes is running: the sweep waits for it. */
const changing = () => (ops?.jobs().length ?? 0) > 0;

/**
 * GET /api/check: the kept tree checked against the disk by folder
 * modification times (warm.mjs checkWarm), answered as NDJSON as it goes,
 * parents first: { dir, records } for a folder listed again, { dir, deep }
 * for a new one, then { done, folders, read, added, removed, changed, ms }.
 * A check that fails once it has begun ends with { error, code }. The
 * cache is then written from the checked tree, and the sweep looks for
 * files rewritten in place, sending what it finds as change events (100
 * folders at a time, never bulk) and { type: 'swept' } at its end.
 */
async function checkApi(req, res) {
  const m = warmOn ? await readWarm(guard.root) : null;
  if (!m) throw noWarm();
  sweeping?.abort();
  const ac = new AbortController();
  res.on('close', () => { if (!res.writableFinished) ac.abort(); });
  const tree = await readWarmTree(guard.root, { signal: ac.signal });
  if (!tree) throw noWarm();
  res.writeHead(200, { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  let r;
  try {
    r = await checkWarm(guard, tree, (msg) => res.write(`${JSON.stringify(msg)}\n`), { signal: ac.signal });
  } catch (err) {
    if (!ac.signal.aborted) res.write(`${JSON.stringify({ error: err.message, code: err.code || 'EIO' })}\n`);
    res.end();
    return undefined;
  }
  res.end();
  await writeWarmTree(guard.root, tree, { version: VERSION });
  const sw = new AbortController();
  sweeping = sw;
  sweepWarm(guard, tree, { skip: r.listed, signal: sw.signal, busy: changing, onChange: (dirs) => broadcast({ type: 'change', dirs }) })
    .then(async (s) => {
      if (sw.signal.aborted) return;
      if (s.read) await writeWarmTree(guard.root, tree, { version: VERSION });
      broadcast({ type: 'swept', folders: s.folders, files: s.files, changed: s.changed });
    })
    .catch(() => {})
    .finally(() => { if (sweeping === sw) sweeping = null; });
  return undefined;
}

function startWatch(dirCount) {
  if (watchState !== 'idle') return;
  if (process.platform === 'linux' && dirCount > 15000) {
    watchState = 'manual';
    return;
  }
  try {
    watcher = fs.watch(guard.root, { recursive: true }, (_event, filename) => {
      if (!filename) return;
      const rel = String(filename).split(path.sep).join('/');
      if (rel === HOLD_DIR || rel.startsWith(HOLD_DIR + '/')) return;
      const dir = rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : '';
      pendingDirs.add(dir);
      if (!pendingTimer) {
        pendingTimer = setTimeout(() => {
          const dirs = [...pendingDirs];
          pendingDirs = new Set();
          pendingTimer = null;
          // A tree kept here reads them in itself and announces them;
          // otherwise the page reads them.
          if (regions.applyChanges(dirs)) return;
          broadcast(dirs.length > 300 ? { type: 'bulk', count: dirs.length } : { type: 'change', dirs });
        }, 450);
      }
    });
    watcher.on('error', () => {
      watchState = 'manual';
      broadcast({ type: 'watch', state: 'manual' });
    });
    watchState = 'live';
  } catch {
    watchState = 'manual';
  }
}

/* ---------- duplicate hashing ---------- */

async function hashFile(abs) {
  const st = await fsp.stat(abs);
  const h = crypto.createHash('sha1');
  const FULL = 16 * 1024 * 1024;
  if (st.size <= FULL) {
    await new Promise((resolve, reject) => {
      fs.createReadStream(abs).on('data', (c) => h.update(c)).on('end', resolve).on('error', reject);
    });
    return { hash: h.digest('hex'), mode: 'full' };
  }
  const fd = await fsp.open(abs, 'r');
  try {
    const buf = Buffer.alloc(1024 * 1024);
    for (const pos of [0, Math.floor(st.size / 2), st.size - buf.length]) {
      const { bytesRead } = await fd.read(buf, 0, buf.length, pos);
      h.update(buf.subarray(0, bytesRead));
    }
    h.update(String(st.size));
  } finally {
    await fd.close();
  }
  return { hash: h.digest('hex'), mode: 'sampled' };
}

/* ---------- thumbnails ---------- */

function thumbApi(req, res, route, q) {
  const t = getThumbs();
  if (route === 'thumbs') {
    if (!t) return json(res, 200, { available: false, fields: [], rows: [] });
    const idx = t.index();
    const gz = /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
    res.writeHead(200, {
      'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Accept-Encoding',
      ...(gz ? { 'Content-Encoding': 'gzip' } : {}),
    });
    return res.end(gz ? idx.gzip : idx.body);
  }
  const rel = relParts(q.get('path') || '').join('/');
  const hit = t?.get(rel, q.get('w') || '160');
  if (!hit) throw new GuardError('ENOTHUMB', 'There is no thumbnail for that item yet.', 404);
  if (req.headers['if-none-match'] === hit.etag) {
    res.writeHead(304, { ETag: hit.etag });
    return res.end();
  }
  res.writeHead(200, {
    'Content-Type': hit.type, 'Content-Length': hit.body.length, ETag: hit.etag,
    // A URL naming the current version never changes meaning.
    'Cache-Control': q.get('v') === hit.version ? 'private, max-age=31536000, immutable' : 'private, no-cache',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "sandbox; default-src 'none'; style-src 'unsafe-inline'",
    ...(hit.gzip ? { 'Content-Encoding': 'gzip' } : {}),
  });
  return res.end(hit.body);
}

/* ---------- routes ---------- */

/** This service's thumbnail cookie from a request, or undefined. Other ports' cookies are ignored. */
const cookieOf = (req) => {
  const name = `terrane-${port}=`;
  for (const part of String(req.headers.cookie || '').split(';')) {
    const p = part.trim();
    if (p.startsWith(name)) return p.slice(name.length);
  }
  return undefined;
};

async function api(req, res, url) {
  const route = url.pathname.slice(5);
  const q = url.searchParams;
  const isThumb = req.method === 'GET' && (route === 'thumb' || route === 'thumbs');
  // Thumbnail URLs carry no token so they stay identical across restarts
  // and the browser cache survives; a SameSite=Strict cookie stands in,
  // named for this port and holding a secret that opens thumbnails only.
  const cookie = isThumb ? cookieOf(req) : undefined;
  const supplied = req.headers['x-terrane-token'] || q.get('t');
  if (supplied !== token && !(isThumb && !supplied && cookie === thumbKey)) throw new GuardError('ETOKEN', 'Missing or wrong session token. Reload the page from the address Terrane printed.', 401);
  if (isThumb) return thumbApi(req, res, route, q);
  if (snap) return snapshotApi(req, res, route, q);

  if (req.method === 'GET') {
    if (route === 'info') {
      const kept = warmOn ? await readWarm(guard.root) : null;
      return json(res, 200, {
        version: VERSION, root: guard.root, name: path.basename(guard.root) || guard.root, sep: path.sep,
        platform: process.platform, readOnly, watch: watchState, flavor: flavorArg,
        warm: warmInfo(kept),
        regions: regions.info({ warm: kept }),
      });
    }
    // Answered in read-only mode too: both read the service's tree, and a
    // fresh read lists folders through the guard as a scan does.
    if (route === 'tree') return regions.handleTree(req, res, q);
    if (route === 'region') return regions.handleRegion(req, res, q);
    if (regions.asks.includes(route)) return regions.handleAsk(req, res, q, route);
    if (route === 'scan') {
      const rel = q.get('path') || '';
      const abs = guard.resolve(rel);
      await guard.assertDirInside(abs);
      const depth = q.get('depth') ? Math.max(1, Number(q.get('depth'))) : Infinity;
      const ac = new AbortController();
      res.on('close', () => ac.abort());
      res.writeHead(200, { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store' });
      const source = scan(abs, { depth, signal: ac.signal, isRoot: rel === '' });
      // Only a whole survey of the root is kept for the next launch.
      const whole = rel === '' && !q.get('depth');
      return pump(res, whole && warmOn ? teeWarm(source, ac.signal) : source, ac.signal);
    }
    if (route === 'warm') return warmApi(req, res);
    if (route === 'check') return checkApi(req, res);
    if (route === 'stat') {
      const abs = guard.resolve(q.get('path') || '');
      await guard.assertParentInside(abs);
      const st = await fsp.lstat(abs);
      let link = null;
      if (st.isSymbolicLink()) {
        try {
          link = await fsp.readlink(abs);
        } catch { /* unreadable link */ }
      }
      return json(res, 200, {
        abs, size: st.size, mtime: st.mtimeMs, birthtime: st.birthtimeMs, atime: st.atimeMs, mode: st.mode & 0o777,
        dir: st.isDirectory(), link,
      });
    }
    if (route === 'raw') {
      const abs = guard.resolve(q.get('path') || '', { allowRoot: false });
      await guard.assertParentInside(abs);
      const real = await guard.realInside(abs);
      const st = await fsp.stat(real);
      if (!st.isFile()) throw new GuardError('ENOTFILE', 'Not a regular file.');
      const ext = path.extname(abs).toLowerCase();
      const headers = {
        'Content-Type': IMAGE_MIME[ext] || MEDIA_MIME[ext] || 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store',
        'Content-Security-Policy': "sandbox; default-src 'none'; style-src 'unsafe-inline'",
        'Accept-Ranges': 'bytes',
      };
      // One range (a media element's, or anyone's): 206 with at most
      // RANGE_MAX bytes, 416 past the end; several ranges or a malformed
      // header get the whole-file answer below, capped by max.
      const range = byteRange(req.headers.range, st.size);
      if (range === 'unsatisfiable') {
        res.writeHead(416, { ...headers, 'Content-Range': `bytes */${st.size}`, 'Content-Length': 0 });
        return res.end();
      }
      if (range) {
        res.writeHead(206, { ...headers, 'Content-Range': `bytes ${range.start}-${range.end}/${st.size}`, 'Content-Length': range.end - range.start + 1 });
        return sendBytes(real, range.start, range.end, res);
      }
      const max = Math.min(Number(q.get('max')) || 262144, 32 * 1024 * 1024);
      res.writeHead(200, { ...headers, 'X-Terrane-Truncated': st.size > max ? '1' : '0' });
      if (st.size === 0) return res.end();
      return sendBytes(real, 0, Math.min(st.size, max) - 1, res);
    }
    if (route === 'inside') {
      // The /raw sequence: lexical check, parent's real location, the
      // file's own real location, then a regular file. Entry names that
      // come back are data and are never joined to a path on disk.
      const rel = q.get('path') || '';
      const abs = guard.resolve(rel, { allowRoot: false });
      await guard.assertParentInside(abs);
      const name = path.basename(abs);
      let st;
      const real = await guard.realInside(abs, { gone: `${name} is no longer there.` });
      if (real === guard.root) throw new GuardError('EOUTSIDE', 'This link points outside the authorized directory.', 403);
      try {
        st = await fsp.stat(real);
      } catch (err) {
        throw new GuardError(err.code || 'ENOENT', `${name} is no longer there.`, 404);
      }
      if (!st.isFile()) throw new GuardError('ENOTFILE', st.isDirectory() ? `${name} is a folder, not an archive file.` : `${name} is not a regular file.`);
      const ac = new AbortController();
      res.on('close', () => ac.abort());
      try {
        return json(res, 200, await inspect(real, { name, signal: ac.signal }));
      } catch (err) {
        if (ac.signal.aborted) return undefined;
        throw err;
      }
    }
    if (route === 'events') {
      startWatch(Number(q.get('dirs')) || 0);
      // Unwatched, a tree kept here is checked by folder times when a page
      // arrives, as a page that surveys the whole tree reads it again.
      if (watchState !== 'live') regions.recheck();
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
      res.write(`data: ${JSON.stringify({ type: 'watch', state: watchState })}\n\n`);
      for (const job of ops.jobs()) res.write(`data: ${JSON.stringify({ type: 'job', ...job })}\n\n`);
      listeners.add(res);
      const beat = setInterval(() => res.write(': keep-alive\n\n'), 25000);
      res.on('close', () => {
        clearInterval(beat);
        listeners.delete(res);
      });
      return undefined;
    }
    if (route === 'journal') return json(res, 200, { journal: await ops.journal(), holding: await ops.holding() });
  }

  if (req.method === 'POST') {
    if (!String(req.headers['content-type'] || '').startsWith('application/json')) {
      throw new GuardError('ETYPE', 'Requests must be JSON.', 415);
    }
    const body = await readBody(req);
    if (route === 'op') return json(res, 200, await ops.run(body));
    if (route === 'undo') return json(res, 200, await ops.undo());
    if (route === 'restore') return json(res, 200, await ops.restore(body.ids || []));
    if (route === 'purge') return json(res, 200, await ops.purge());
    if (route === 'cancel') return json(res, 200, ops.cancel(String(body.job || '')));
    // Not queued with the changes, as Open is; refused in read-only mode.
    if (route === 'terminal') return json(res, 200, await ops.terminal(body.path));
    if (route === 'hash') {
      const paths = (body.paths || []).slice(0, 4000);
      const results = new Array(paths.length);
      let next = 0;
      const worker = async () => {
        while (next < paths.length) {
          const i = next++;
          try {
            const abs = guard.resolve(paths[i], { allowRoot: false });
            await guard.assertParentInside(abs);
            // Reading follows a link, so its end must be inside the root,
            // as for a preview.
            results[i] = await hashFile(await guard.realInside(abs));
          } catch (err) {
            results[i] = { error: err.code || 'EIO' };
          }
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
      return json(res, 200, { results });
    }
  }
  throw new GuardError('EROUTE', 'No such endpoint.', 404);
}

async function serveStatic(req, res, url) {
  let rel;
  try {
    rel = decodeURIComponent(url.pathname);
  } catch {
    throw new GuardError('EPATH', 'Not found.', 404);
  }
  if (rel === '/') rel = '/index.html';
  if (rel.includes('\0')) throw new GuardError('EPATH', 'Not found.', 404);
  const abs = path.join(WEB, rel);
  if (!abs.startsWith(WEB + path.sep)) throw new GuardError('EPATH', 'Not found.', 404);
  let st;
  try {
    st = await fsp.stat(abs);
  } catch {
    throw new GuardError('ENOENT', 'Not found.', 404);
  }
  if (!st.isFile()) throw new GuardError('ENOENT', 'Not found.', 404);
  const page = rel === '/index.html';
  const headers = {
    'Content-Type': MIME[path.extname(abs)] || 'application/octet-stream',
    // The page carries this session's token, so it is never stored. Every
    // other file is revalidated: the browser keeps it and asks with its
    // ETag, and an unchanged file costs a 304 instead of a download.
    'Cache-Control': page ? 'no-store' : 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  };
  if (!page) {
    const etag = `W/"${st.size.toString(36)}-${Math.trunc(st.mtimeMs).toString(36)}"`;
    headers.ETag = etag;
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, headers);
      return res.end();
    }
  }
  let data;
  try {
    data = await fsp.readFile(abs);
  } catch {
    throw new GuardError('ENOENT', 'Not found.', 404);
  }
  if (page) {
    data = Buffer.from(data.toString('utf8').replace('__TERRANE_TOKEN__', token));
    headers['Content-Security-Policy'] = "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'";
    headers['Referrer-Policy'] = 'no-referrer';
    // Lets thumbnail images authenticate without a token in their URL:
    // a secret of its own, named for this port, so another service on this
    // host never sees the session token and a second Terrane never
    // overwrites this one's cookie.
    headers['Set-Cookie'] = `terrane-${port}=${thumbKey}; Path=/api/; HttpOnly; SameSite=Strict`;
  }
  res.writeHead(200, headers);
  res.end(data);
}

const server = http.createServer(async (req, res) => {
  try {
    const host = String(req.headers.host || '');
    if (host !== `127.0.0.1:${port}` && host !== `localhost:${port}`) {
      throw new GuardError('EHOST', 'Terrane only answers on its loopback address.', 403);
    }
    const url = new URL(req.url, `http://${host}`);
    if (url.pathname.startsWith('/api/')) await api(req, res, url);
    else if (req.method === 'GET') await serveStatic(req, res, url);
    else throw new GuardError('EROUTE', 'Not found.', 404);
  } catch (err) {
    fail(res, err);
  }
});

const listen = (attempt = 0) => {
  server.once('error', (err) => {
    // A port another program holds is EADDRINUSE, or on Windows EACCES
    // when that program bound it exclusively (a system service on every
    // address, as on 5040): either way the next one is tried.
    if ((err.code === 'EADDRINUSE' || err.code === 'EACCES') && attempt < 20) {
      port += 1;
      listen(attempt + 1);
    } else {
      console.error(`\n  Could not start: ${err.message}\n`);
      process.exit(1);
    }
  });
  server.listen(port, '127.0.0.1', () => {
    const address = `http://127.0.0.1:${port}/`;
    console.log([
      '',
      `  Terrane ${VERSION}`,
      ...(snap
        ? [`  Snapshot of          : ${snapMeta.root}`,
          `  Taken                : ${new Date(snapMeta.takenAt).toLocaleString('en-US')} (${snapMeta.files.toLocaleString('en-US')} files)`,
          '  Mode                 : snapshot (no real file is read or changed)']
        : [`  Authorized directory : ${guard.root}`,
          `  Mode                 : ${readOnly ? 'read-only' : 'read and write (no overwrite, no direct delete)'}`,
          ...(warmBlocked ? [`  Warm start           : off. The dataset home (${warmPaths(guard.root).dir}) is inside the directory; set TERRANE_DATA to a folder outside it.`] : [])]),
      ...(flavorArg ? [`  Flavor               : ${flavorById(flavorArg).name}`] : []),
      `  Open                 : ${address}`,
      '',
      '  Ctrl+C to stop.',
      '',
    ].join('\n'));
    // A snapshot above the threshold is read into the service's tree at
    // once, so its regions are ready by the time the page asks for them.
    const entries = regions.info().entries;
    if (snap && entries !== null && (regionThreshold === 0 || entries > regionThreshold)) regions.startLoad();
    // A live directory whose kept tree is above it is read from that tree
    // at once and checked in place (TERRANE_CHECK_GATE, for checks, holds
    // the check while the file it names exists).
    if (!snap && warmOn) {
      readWarm(guard.root).then((kept) => {
        const n = kept ? kept.folders + kept.files : null;
        if (n !== null && (regionThreshold === 0 || n > regionThreshold)) regions.loadWarm({ broadcast, busy: changing, gate: process.env.TERRANE_CHECK_GATE || null });
      }, () => {});
    }
    if (!flag('--no-open')) {
      const [cmd, a] = process.platform === 'win32' ? ['explorer.exe', [address]]
        : process.platform === 'darwin' ? ['open', [address]] : ['xdg-open', [address]];
      const child = spawn(cmd, a, { detached: true, stdio: 'ignore', windowsHide: true });
      child.on('error', () => {});
      child.unref();
    }
  });
};
listen();

let stopping = false;
const stop = async () => {
  if (stopping) process.exit(1);
  stopping = true;
  regions.shutdown();
  sweeping?.abort();
  watcher?.close();
  server.close();
  if (ops?.jobs().length) {
    console.log('  Cancelling running operations and removing their partial output…');
    await ops.shutdown();
  }
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
