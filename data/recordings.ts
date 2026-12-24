/**
 * The coda: my own recordings, played on /coda (linked only from the Contact
 * footer). Order here is the order on the page.
 *
 * Files live in /public, so a path here starts at the site root:
 *   public/coda/audio/<id>.mp3    ->  src:   "/coda/audio/<id>.mp3"
 *   public/coda/covers/<id>.jpg   ->  cover: "/coda/covers/<id>.jpg"
 * A full https:// URL also works for either (e.g. a file on a CDN or bucket).
 *
 * `cover` is optional: without one the page draws a plain plate with the title.
 * The length is read from the file itself, so there is no duration to fill in.
 */
export type Recording = {
  /** unique, url-safe; also used as the file name */
  id: string;
  title: string;
  /** "cover" of someone else's song, or my own "original" */
  kind: "cover" | "original";
  /** who the song is by, for a cover */
  by?: string;
  /** the mp3 */
  src: string;
  /** square artwork, jpg/png/webp */
  cover?: string;
  /** where the cover image comes from (credited with a link on the plate) */
  coverSource?: string;
  year?: number;
  /** one line shown under the title while it plays */
  note?: string;
};

export const recordings: Recording[] = [
  {
    id: "sparks",
    title: "Sparks",
    kind: "cover",
    by: "Coldplay",
    src: "/coda/audio/sparks-f.mp3",
    cover: "/coda/covers/sparks.jpg",
    coverSource: "https://in.pinterest.com/pin/578923727134613663/",
    note: "A simple piano cover. Gloomy, heavy with guilt, just how the song feels.",
  },
  {
    id: "blue",
    title: "Blue",
    kind: "cover",
    by: "yung kai",
    src: "/coda/audio/blue.mp3",
    cover: "/coda/covers/blue.jpg",
    coverSource: "https://in.pinterest.com/pin/1003880573242403136/",
    note: "A simple piano cover. A quiet one, about love.",
  },
  {
    id: "baby",
    title: "Baby, Now That I Found You",
    kind: "cover",
    by: "Off Campus",
    src: "/coda/audio/baby.mp3",
    cover: "/coda/covers/baby.jpg",
    coverSource: "https://in.pinterest.com/pin/578923727143518539/",
    note: "A simple piano cover. About love, and finding your person.",
  },
  // {
  //   id: "example-song",
  //   title: "Example Song",
  //   kind: "cover",
  //   by: "Original Artist",
  //   src: "/coda/audio/example-song.mp3",
  //   cover: "/coda/covers/example-song.jpg",
  //   year: 2026,
  //   note: "Recorded at home, one take.",
  // },
];
