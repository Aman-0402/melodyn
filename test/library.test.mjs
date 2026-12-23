import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildOrder, formatSize, formatTime, groupSongs, hueOf, initials, makeId, mergeSongs, nextIndex, nextRepeat, parseFileName, prevIndex, searchSongs, songOfTheDay,
  shuffled, slug, sortSongs,
} from "../src/lib/library.js";
import { dominantColour, themeFrom } from "../src/lib/colour.js";
import { encodeWav } from "../src/lib/wav.js";

const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

test("slugs drop accents and punctuation", () => {
  assert.equal(slug("Arijit Singh"), "arijit-singh");
  assert.equal(slug("  Beyoncé & Jay-Z!! "), "beyonce-jay-z");
  assert.equal(makeId("Arijit Singh", "Tum Hi Ho"), "arijit-singh-tum-hi-ho");
  assert.equal(makeId("", ""), "song");
});

test("file names split into artist and title at the first dash", () => {
  assert.deepEqual(parseFileName("Arijit Singh - Tum Hi Ho.mp3"), { artist: "Arijit Singh", title: "Tum Hi Ho", known: true, id: "arijit-singh-tum-hi-ho" });
  // The first " - " wins, so a dash inside the artist name survives and later ones stay in the title.
  assert.equal(parseFileName("A-ha - Take On Me - Live.flac").artist, "A-ha");
  assert.equal(parseFileName("A-ha - Take On Me - Live.flac").title, "Take On Me - Live");
  assert.equal(parseFileName("Queen-Bohemian Rhapsody.m4a").title, "Bohemian Rhapsody");
  assert.equal(parseFileName("Queen_-_Radio_Ga_Ga.mp3").title, "Radio Ga Ga");
});

test("a name with no dash has no known artist", () => {
  const p = parseFileName("Just a title.wav");
  assert.equal(p.known, false);
  assert.equal(p.artist, "Unknown artist");
  assert.equal(p.title, "Just a title");
  assert.equal(parseFileName("- lonely.mp3").known, false);
});

test("listed songs are playable only when their audio is on the phone", () => {
  const listed = [
    { id: "a-one", title: "One", artist: "A", album: "Al", file: "A - One.mp3", duration: 100 },
    { id: "b-two", title: "Two", artist: "B", album: "", file: "B - Two.mp3", duration: 90 },
  ];
  const imported = [
    { id: "a-one", title: "One", artist: "A", album: "", file: "A - One.mp3", duration: 101 },
    { id: "c-three", title: "Three", artist: "C", album: "", file: "C - Three.mp3", duration: 80 },
  ];
  const lib = mergeSongs(listed, imported);
  assert.equal(lib.length, 3);
  const one = lib.find((s) => s.id === "a-one");
  assert.equal(one.available, true);
  assert.equal(one.album, "Al", "an album typed into songs.json is kept");
  assert.equal(lib.find((s) => s.id === "b-two").available, false);
  assert.equal(lib.find((s) => s.id === "c-three").listed, false);
});

test("sorting, grouping and searching", () => {
  const songs = [
    { id: "1", title: "Zebra", artist: "Mia", album: "Stripes" },
    { id: "2", title: "apple", artist: "Mia", album: "Stripes" },
    { id: "3", title: "Mango", artist: "Raj", album: "" },
    { id: "4", title: "Café", artist: "Raj", album: "Fruit" },
  ];
  assert.deepEqual(sortSongs(songs, "title").map((s) => s.id), ["2", "4", "3", "1"]);
  const artists = groupSongs(songs, "artist");
  assert.deepEqual(artists.map((a) => [a.name, a.count, a.slug]), [["Mia", 2, "mia"], ["Raj", 2, "raj"]]);
  assert.equal(groupSongs(songs, "album").find((g) => g.songs[0].id === "3").name, "Singles");
  assert.deepEqual(searchSongs(songs, "mia stripes").map((s) => s.id).sort(), ["1", "2"]);
  assert.deepEqual(searchSongs(songs, "cafe").map((s) => s.id), ["4"], "accents are ignored");
  assert.deepEqual(searchSongs(songs, "   "), []);
  assert.deepEqual(searchSongs(songs, "nothing here"), []);
});

test("times and sizes read well", () => {
  assert.equal(formatTime(0), "0:00");
  assert.equal(formatTime(262), "4:22");
  assert.equal(formatTime(3725), "1:02:05");
  assert.equal(formatTime(NaN), "0:00");
  assert.equal(formatSize(0), "0 MB");
  assert.equal(formatSize(2.5 * 1024 * 1024), "2.5 MB");
  assert.equal(formatSize(120 * 1024 * 1024), "120 MB");
  assert.equal(formatSize(3 * 1024 ** 3), "3.00 GB");
});

test("hues and initials are steady", () => {
  assert.equal(hueOf("Neon Tide"), hueOf("Neon Tide"));
  assert.ok(hueOf("x") >= 0 && hueOf("x") < 360);
  assert.equal(initials("Neon Tide"), "NT");
  assert.equal(initials("Madonna"), "M");
  assert.equal(initials(""), "♪");
});

test("shuffle keeps every song once, and the playing song stays first", () => {
  const base = ["a", "b", "c", "d", "e", "f"];
  const s = shuffled(base, seeded(7));
  assert.deepEqual([...s].sort(), base);
  assert.notDeepEqual(s, base);
  const order = buildOrder(base, "d", true, seeded(3));
  assert.equal(order[0], "d");
  assert.deepEqual([...order].sort(), base);
  assert.deepEqual(buildOrder(base, "d", false), base);
});

test("next and previous follow the repeat rules", () => {
  // Songs that end by themselves.
  assert.equal(nextIndex(0, 3, "off", true), 1);
  assert.equal(nextIndex(2, 3, "off", true), -1, "the queue stops at the end");
  assert.equal(nextIndex(2, 3, "all", true), 0);
  assert.equal(nextIndex(1, 3, "one", true), 1);
  // The next button always moves on and wraps.
  assert.equal(nextIndex(1, 3, "one", false), 2);
  assert.equal(nextIndex(2, 3, "off", false), 0);
  assert.equal(nextIndex(0, 0, "off", false), -1);
  // Previous restarts a song that has played for a while.
  assert.equal(prevIndex(2, 3, 10), 2);
  assert.equal(prevIndex(2, 3, 1), 1);
  assert.equal(prevIndex(0, 3, 1, "off"), 0);
  assert.equal(prevIndex(0, 3, 1, "all"), 2);
  assert.equal(nextRepeat("off"), "all");
  assert.equal(nextRepeat("all"), "one");
  assert.equal(nextRepeat("one"), "off");
});

test("the dominant colour is the colourful one, not the grey or the black", () => {
  const px = [];
  for (let i = 0; i < 80; i++) px.push(10, 10, 12, 255); // near black
  for (let i = 0; i < 80; i++) px.push(128, 128, 128, 255); // grey
  for (let i = 0; i < 30; i++) px.push(230, 40, 60, 255); // red
  const [r, g, b] = dominantColour(px);
  assert.ok(r > g + 40 && r > b + 40, `expected a red, got ${r},${g},${b}`);
  assert.deepEqual(dominantColour([]), [124, 92, 255]);
  assert.match(themeFrom([r, g, b]).accent, /^hsl\(\d+ \d+% 62%\)$/);
});

test("a WAV file has the right header and size", () => {
  const wav = encodeWav(new Float32Array([0, 1, -1, 0.5]), 22050);
  const v = new DataView(wav);
  assert.equal(String.fromCharCode(v.getUint8(0), v.getUint8(1), v.getUint8(2), v.getUint8(3)), "RIFF");
  assert.equal(wav.byteLength, 44 + 8);
  assert.equal(v.getUint32(24, true), 22050);
  assert.equal(v.getInt16(46, true), 0x7fff);
  assert.equal(v.getInt16(48, true), -0x8000);
});

import { activeLine, lyricsFromTags, parseLyrics } from "../src/lib/lyrics.js";

test("synced lyrics are read in time order, with tags and offset handled", () => {
  const out = parseLyrics("[ar:Someone]\n[offset:+500]\n[00:12.00]Second line\n[00:05.50][01:00.00]First and last\n");
  assert.equal(out.synced, true);
  assert.deepEqual(out.lines.map((l) => [l.time, l.text]), [[6, "First and last"], [12.5, "Second line"], [60.5, "First and last"]]);
});

test("plain lyrics keep their lines and lose blank edges", () => {
  const out = parseLyrics("\n\nLine one\n\nLine two\n\n");
  assert.equal(out.synced, false);
  assert.deepEqual(out.lines.map((l) => l.text), ["Line one", "", "Line two"]);
});

test("the active line follows the clock", () => {
  const lines = [{ time: 2 }, { time: 5 }, { time: 9 }];
  assert.equal(activeLine(lines, 1), -1);
  assert.equal(activeLine(lines, 2), 0);
  assert.equal(activeLine(lines, 8.9), 1);
  assert.equal(activeLine(lines, 100), 2);
});

test("lyrics tags become text", () => {
  assert.equal(lyricsFromTags([{ text: "hello" }]), "hello");
  assert.equal(lyricsFromTags([{ syncText: [{ timestamp: 65500, text: "late" }] }]), "[01:05.50]late");
  assert.equal(lyricsFromTags([]), "");
});

test("a song with a stream address plays without a file on the phone, and cannot be removed from it", () => {
  const listed = [{ id: "a-b", title: "B", artist: "A", file: "A - B.mp3", stream: "music/A%20-%20B.mp3" }];
  const [song] = mergeSongs(listed, []);
  assert.equal(song.available, true);
  assert.equal(song.onPhone, false);
  const [kept] = mergeSongs(listed, [{ id: "a-b", title: "B", artist: "A", file: "A - B.mp3" }]);
  assert.equal(kept.onPhone, true);
  const [waiting] = mergeSongs([{ id: "c-d", title: "D", artist: "C", file: "C - D.mp3" }], []);
  assert.equal(waiting.available, false);
});

test("the song of the day is the same all day and changes with the date", () => {
  const songs = Array.from({ length: 40 }, (_, i) => ({ id: `s${i}`, title: `T${i}` }));
  const morning = songOfTheDay(songs, new Date(2026, 11, 23, 7, 0));
  const night = songOfTheDay(songs, new Date(2026, 11, 23, 23, 30));
  assert.equal(morning.id, night.id);
  const week = new Set(Array.from({ length: 7 }, (_, d) => songOfTheDay(songs, new Date(2026, 11, 10 + d)).id));
  assert.ok(week.size >= 4, `only ${week.size} different songs in a week`);
  assert.equal(songOfTheDay([], new Date()), null);
  // The order the songs arrive in does not change the pick.
  assert.equal(songOfTheDay([...songs].reverse(), new Date(2026, 11, 23)).id, songOfTheDay(songs, new Date(2026, 11, 23)).id);
});

import { openingNotes } from "../src/lib/chime.js";
test("the opening sound fits the three second animation", () => {
  const notes = openingNotes();
  assert.ok(notes.length >= 8);
  for (const n of notes) {
    assert.ok(n.f > 20 && n.f < 5000, `pitch ${n.f}`);
    assert.ok(n.g > 0 && n.g <= 1, `gain ${n.g}`);
    assert.ok(n.t >= 0 && n.t + n.d <= 3.3, `${n.t}+${n.d} runs past the opening`);
  }
  const chord = notes.filter((n) => n.t === 1.4);
  const arpeggio = notes.filter((n) => n.type === "triangle");
  assert.ok(chord.length >= 4 && arpeggio.every((n) => n.t < 1.4), "the chord lands after the rising notes");
});
